-- Verabredungen im Chat. Eine angenommene Verabredung reserviert die Zeit für beide:
-- Niemand sonst kann mit ihnen etwas für diese Zeit ausmachen, und solange sie läuft,
-- sind ihre anderen Chats pausiert.

create table public.meetups (
  id          uuid primary key default gen_random_uuid(),
  match_id    uuid not null references public.matches (id) on delete cascade,
  proposer_id uuid not null references public.players (id) on delete cascade,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  -- withdrawn: Vorschlag zurückgenommen oder ersetzt. cancelled: zugesagt und dann abgesagt.
  -- taken: Einer der beiden hat für die Zeit woanders zugesagt.
  status      text not null default 'pending'
              check (status in ('pending', 'accepted', 'declined', 'withdrawn', 'cancelled', 'taken')),
  created_at  timestamptz not null default clock_timestamp(),
  check (ends_at > starts_at)
);
create index meetups_match on public.meetups (match_id);
create index meetups_proposer on public.meetups (proposer_id);
create index meetups_accepted on public.meetups (starts_at, ends_at) where status = 'accepted';
-- Pro Chat höchstens ein offener Vorschlag.
create unique index meetups_one_pending on public.meetups (match_id) where status = 'pending';

alter table public.meetups enable row level security;
revoke all on public.meetups from anon, authenticated;
grant select on public.meetups to authenticated;

create policy "Verabredungen offener Matches lesen" on public.meetups for select to authenticated
  using (exists (
    select 1 from public.matches m
    where m.id = match_id and m.closed_at is null and (select auth.uid()) in (m.player_a, m.player_b)
  ));

-- Interne Helfer ---------------------------------------------------------------

create function private.meetup_json(u public.meetups, me uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', u.id, 'matchId', u.match_id, 'status', u.status,
    'proposer', case when u.proposer_id = me then 'me' else 'them' end,
    'startsAt', private.epoch_ms(u.starts_at), 'endsAt', private.epoch_ms(u.ends_at),
    'createdAt', private.epoch_ms(u.created_at));
$$;

-- Zugesagte Verabredungen, die sich mit der Zeit überschneiden, für einen von beiden.
create function private.is_booked(a uuid, b uuid, t_from timestamptz, t_to timestamptz, except_match uuid default null)
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.meetups u join public.matches m on m.id = u.match_id
    where u.status = 'accepted' and m.closed_at is null
      and u.starts_at < t_to and u.ends_at > t_from
      and (m.player_a in (a, b) or m.player_b in (a, b))
      and (except_match is null or m.id <> except_match)
  );
$$;

-- Prüft die Teilnahme und sperrt beide Spieler in fester Reihenfolge. Dadurch laufen Zusagen,
-- die dieselbe Person betreffen, nacheinander, und eine Zeit wird nie doppelt vergeben.
create function private.lock_match(match uuid, me uuid) returns public.matches
language plpgsql set search_path = '' as $$
declare m public.matches;
begin
  select * into m from public.matches x where x.id = match and me in (x.player_a, x.player_b);
  if m.id is null then raise exception 'chat_unavailable'; end if;
  perform 1 from public.players p where p.id in (m.player_a, m.player_b) order by p.id for no key update;
  select * into m from public.matches x where x.id = match and x.closed_at is null;
  if m.id is null then raise exception 'chat_unavailable'; end if;
  return m;
end $$;

-- Ein Match bringt jetzt mit, wann der andere schon verplant ist. Nur die Zeiten, nicht mit wem.
create or replace function private.match_json(m public.matches, me uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'createdAt', private.epoch_ms(m.created_at),
    'playerId', e.player_id, 'epicName', e.epic_name,
    'partnerBusy', (
      select coalesce(jsonb_agg(jsonb_build_object('startsAt', private.epoch_ms(u.starts_at),
                                                   'endsAt', private.epoch_ms(u.ends_at)) order by u.starts_at), '[]')
      from public.meetups u join public.matches o on o.id = u.match_id
      where u.status = 'accepted' and o.closed_at is null and o.id <> m.id
        and u.ends_at > now() and e.player_id in (o.player_a, o.player_b)))
  from public.player_epic_names e
  where e.player_id = case when m.player_a = me then m.player_b else m.player_a end;
$$;

-- Funktionen für die App ---------------------------------------------------------

create function public.propose_meetup(match_id uuid, starts_at timestamptz, minutes integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  m public.matches := private.lock_match(propose_meetup.match_id, me);
  t_from timestamptz := propose_meetup.starts_at;
  t_to timestamptz := propose_meetup.starts_at + make_interval(mins => minutes);
  u public.meetups;
begin
  if minutes is null or minutes not between 30 and 360
     or t_from is null or t_from < now() or t_from > now() + interval '14 days' then
    raise exception 'invalid_time';
  end if;
  if private.is_booked(m.player_a, m.player_b, t_from, t_to) then raise exception 'slot_taken'; end if;
  update public.meetups x set status = 'withdrawn' where x.match_id = m.id and x.status = 'pending';
  insert into public.meetups (match_id, proposer_id, starts_at, ends_at) values (m.id, me, t_from, t_to)
  returning * into u;
  return private.meetup_json(u, me);
end $$;

create function public.respond_meetup(meetup_id uuid, accept boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  u public.meetups;
  m public.matches;
begin
  select * into u from public.meetups x where x.id = meetup_id;
  m := private.lock_match(u.match_id, me);
  select * into u from public.meetups x where x.id = meetup_id for update; -- nach der Sperre neu lesen
  if u.proposer_id = me or u.status <> 'pending' then raise exception 'meetup_unavailable'; end if;

  if not coalesce(accept, false) then
    update public.meetups x set status = 'declined' where x.id = u.id returning * into u;
    return private.meetup_json(u, me);
  end if;

  if u.starts_at < now() then raise exception 'invalid_time'; end if;
  if private.is_booked(m.player_a, m.player_b, u.starts_at, u.ends_at) then raise exception 'slot_taken'; end if;
  update public.meetups x set status = 'accepted' where x.id = u.id returning * into u;
  -- Offene Vorschläge anderer für dieselbe Zeit haben sich damit erledigt.
  update public.meetups x set status = 'taken'
  from public.matches o
  where o.id = x.match_id and x.status = 'pending' and x.id <> u.id
    and x.starts_at < u.ends_at and x.ends_at > u.starts_at
    and (o.player_a in (m.player_a, m.player_b) or o.player_b in (m.player_a, m.player_b));
  return private.meetup_json(u, me);
end $$;

-- Offenen eigenen Vorschlag zurücknehmen oder eine Zusage absagen (das dürfen beide).
create function public.cancel_meetup(meetup_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  u public.meetups;
begin
  select * into u from public.meetups x where x.id = meetup_id;
  perform private.lock_match(u.match_id, me);
  update public.meetups x set status = case when x.status = 'accepted' then 'cancelled' else 'withdrawn' end
  where x.id = meetup_id and (x.status = 'accepted' or (x.status = 'pending' and x.proposer_id = me))
  returning * into u;
  if u.id is null then raise exception 'meetup_unavailable'; end if;
  return private.meetup_json(u, me);
end $$;

create or replace function public.send_message(match_id uuid, message text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  m public.matches;
  g public.messages;
begin
  select * into m from public.matches x
  where x.id = send_message.match_id and x.closed_at is null and me in (x.player_a, x.player_b);
  if m.id is null then raise exception 'chat_unavailable'; end if;
  if private.is_booked(m.player_a, m.player_b, now(), now() + interval '1 millisecond', m.id) then
    raise exception 'chat_paused';
  end if;
  insert into public.messages (match_id, sender_id, text) values (m.id, me, btrim(message))
  returning * into g;
  return private.message_json(g, me);
end $$;

-- Der bisherige Snapshot wird intern weiterverwendet und um die Verabredungen ergänzt.
alter function public.get_snapshot() rename to base_snapshot;
alter function public.base_snapshot() set schema private;

create function public.get_snapshot() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  base jsonb := private.base_snapshot();
begin
  return base || jsonb_build_object('meetups', (
    select coalesce(jsonb_agg(private.meetup_json(u, me) order by u.created_at), '[]')
    from public.meetups u join public.matches m on m.id = u.match_id
    where me in (m.player_a, m.player_b) and m.closed_at is null
      and u.status <> 'withdrawn' and u.ends_at > now()));
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.get_snapshot(), public.propose_meetup(uuid, timestamptz, integer),
  public.respond_meetup(uuid, boolean), public.cancel_meetup(uuid) from public, anon;
grant execute on function public.get_snapshot(), public.propose_meetup(uuid, timestamptz, integer),
  public.respond_meetup(uuid, boolean), public.cancel_meetup(uuid) to authenticated;

alter publication supabase_realtime add table public.meetups;
