-- SquadDrop: Tabellen, Zugriffsregeln und Funktionen.
--
-- Grundsatz: Die App schreibt nie direkt in Tabellen. Alles läuft über die Funktionen unten,
-- die jeweils selbst prüfen, wer fragt (auth.uid()). Direkt lesen darf ein Nutzer nur seine
-- eigenen Anfragen, Matches und Nachrichten, und das auch nur, weil Realtime es braucht.
-- Epic-Namen liegen in einer eigenen Tabelle ohne jeden Lesezugriff und kommen erst mit
-- einem Match aus get_snapshot() bzw. accept_request().

-- Tabellen -------------------------------------------------------------------

create table public.players (
  id           uuid primary key references auth.users (id) on delete cascade,
  tag          integer not null unique,
  image_key    text not null default 'p' || lpad((1 + floor(random() * 12))::int::text, 2, '0'),
  squad_size   text not null default 'Trio' check (squad_size in ('Duo', 'Trio', 'Squad')),
  build_mode   text not null default 'Zero Build' check (build_mode in ('Zero Build', 'Battle Royale', 'Ranked')),
  platform     text not null default 'PC' check (platform in ('PC', 'PlayStation', 'Xbox', 'Switch', 'Mobile')),
  region       text not null default 'EU' check (region in ('EU', 'NA-Ost', 'NA-West', 'Brasilien', 'Naher Osten', 'Asien', 'Ozeanien')),
  age_group    text not null default '18–20' check (age_group in ('18–20', '21–24', '25–29', '30+')),
  has_mic      boolean not null default true,
  play_style   text not null default 'Entspannt' check (play_style in ('Entspannt', 'Aggressiv', 'Taktisch', 'Kompetitiv')),
  active_times text not null default '' check (char_length(active_times) <= 60),
  bio          text not null default '' check (char_length(bio) <= 140),
  updated_at   timestamptz not null default now()
);

-- Eine Zeile gibt es erst, wenn das Profil gespeichert wurde. Ohne Zeile taucht niemand im Deck auf.
create table public.player_epic_names (
  player_id uuid primary key references public.players (id) on delete cascade,
  epic_name text not null check (char_length(epic_name) between 3 and 16)
);

create table public.squad_requests (
  id          uuid primary key default gen_random_uuid(),
  from_player uuid not null references public.players (id) on delete cascade,
  to_player   uuid not null references public.players (id) on delete cascade,
  status      text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  created_at  timestamptz not null default now(),
  unique (from_player, to_player),
  check (from_player <> to_player)
);
create index squad_requests_to_player on public.squad_requests (to_player);

create table public.skips (
  player_id  uuid not null references public.players (id) on delete cascade,
  skipped_id uuid not null references public.players (id) on delete cascade,
  primary key (player_id, skipped_id)
);
create index skips_skipped on public.skips (skipped_id);

create table public.matches (
  id         uuid primary key default gen_random_uuid(),
  player_a   uuid not null references public.players (id) on delete cascade,
  player_b   uuid not null references public.players (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- Gesetzt nach einer Blockierung. Der Verlauf bleibt für Meldungen erhalten.
  closed_at  timestamptz,
  unique (player_a, player_b),
  check (player_a < player_b)
);
create index matches_player_b on public.matches (player_b);

create table public.messages (
  id         uuid primary key default gen_random_uuid(),
  match_id   uuid not null references public.matches (id) on delete cascade,
  sender_id  uuid not null references public.players (id) on delete cascade,
  text       text not null check (char_length(text) between 1 and 500),
  created_at timestamptz not null default clock_timestamp()
);
create index messages_match on public.messages (match_id, created_at desc);
create index messages_sender on public.messages (sender_id);

create table public.blocks (
  blocker_id uuid not null references public.players (id) on delete cascade,
  blocked_id uuid not null references public.players (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked on public.blocks (blocked_id);

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  -- Meldungen überleben gelöschte Konten.
  reporter_id uuid references public.players (id) on delete set null,
  reported_id uuid references public.players (id) on delete set null,
  reason      text not null check (reason in ('Beleidigung', 'Belästigung', 'Betrug oder Cheats', 'Unter 18', 'Etwas anderes')),
  created_at  timestamptz not null default now()
);
create index reports_reporter on public.reports (reporter_id);
create index reports_reported on public.reports (reported_id);

-- Zugriff --------------------------------------------------------------------

alter table public.players           enable row level security;
alter table public.player_epic_names enable row level security;
alter table public.squad_requests    enable row level security;
alter table public.skips             enable row level security;
alter table public.matches           enable row level security;
alter table public.messages          enable row level security;
alter table public.blocks            enable row level security;
alter table public.reports           enable row level security;

revoke all on public.players, public.player_epic_names, public.squad_requests, public.skips,
  public.matches, public.messages, public.blocks, public.reports from anon, authenticated;
grant select on public.squad_requests, public.matches, public.messages to authenticated;

create policy "eigene Anfragen lesen" on public.squad_requests for select to authenticated
  using ((select auth.uid()) in (from_player, to_player));

create policy "eigene Matches lesen" on public.matches for select to authenticated
  using ((select auth.uid()) in (player_a, player_b));

create policy "Nachrichten offener Matches lesen" on public.messages for select to authenticated
  using (exists (
    select 1 from public.matches m
    where m.id = match_id and m.closed_at is null and (select auth.uid()) in (m.player_a, m.player_b)
  ));

-- Interne Helfer (für die App nicht aufrufbar) ---------------------------------

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create function private.require_user() returns uuid
language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  return auth.uid();
end $$;

create function private.is_blocked(a uuid, b uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.blocks
                 where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;

create function private.epoch_ms(t timestamptz) returns bigint
language sql immutable set search_path = '' as $$
  select (extract(epoch from t) * 1000)::bigint;
$$;

create function private.request_json(r public.squad_requests, me uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', r.id, 'createdAt', private.epoch_ms(r.created_at),
    'playerId', case when r.from_player = me then r.to_player else r.from_player end);
$$;

create function private.match_json(m public.matches, me uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'createdAt', private.epoch_ms(m.created_at),
    'playerId', e.player_id, 'epicName', e.epic_name)
  from public.player_epic_names e
  where e.player_id = case when m.player_a = me then m.player_b else m.player_a end;
$$;

create function private.message_json(m public.messages, me uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', m.id, 'matchId', m.match_id, 'text', m.text,
    'sender', case when m.sender_id = me then 'me' else 'them' end,
    'createdAt', private.epoch_ms(m.created_at));
$$;

create function private.card_json(p public.players) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'tag', p.tag, 'imageKey', p.image_key, 'squadSize', p.squad_size,
    'buildMode', p.build_mode, 'platform', p.platform, 'region', p.region, 'ageGroup', p.age_group,
    'hasMic', p.has_mic, 'playStyle', p.play_style, 'activeTimes', p.active_times, 'bio', p.bio);
$$;

create function private.profile_json(me uuid) returns jsonb
language sql stable set search_path = '' as $$
  select private.card_json(p) - 'id' - 'tag' - 'imageKey' || jsonb_build_object('epicName', coalesce(e.epic_name, ''))
  from public.players p left join public.player_epic_names e on e.player_id = p.id
  where p.id = me;
$$;

create function private.ensure_player(me uuid) returns void
language plpgsql set search_path = '' as $$
begin
  while not exists (select 1 from public.players where id = me) loop
    insert into public.players (id, tag) values (me, 1000 + floor(random() * 99000)::int)
    on conflict do nothing; -- Nummer schon vergeben: neu würfeln
  end loop;
end $$;

-- Funktionen für die App -------------------------------------------------------

create function public.get_snapshot() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  deck uuid[];
  incoming jsonb; sent jsonb; matched jsonb; msgs jsonb; cards jsonb;
begin
  perform private.ensure_player(me);

  select coalesce(array_agg(d.id), '{}') into deck from (
    select p.id from public.players p
    join public.player_epic_names e on e.player_id = p.id
    where p.id <> me
      and not exists (select 1 from public.skips s where s.player_id = me and s.skipped_id = p.id)
      and not exists (select 1 from public.squad_requests r where r.status <> 'withdrawn'
                      and ((r.from_player = me and r.to_player = p.id) or (r.from_player = p.id and r.to_player = me)))
      and not exists (select 1 from public.matches m
                      where m.player_a = least(me, p.id) and m.player_b = greatest(me, p.id))
      and not private.is_blocked(me, p.id)
    order by p.updated_at desc
    limit 50
  ) d;

  select coalesce(jsonb_agg(private.request_json(r, me) order by r.created_at desc), '[]') into incoming
  from public.squad_requests r
  where r.to_player = me and r.status = 'pending' and not private.is_blocked(me, r.from_player);

  -- Wer blockiert wurde, erfährt es nicht: Die eigene Anfrage bleibt einfach offen.
  select coalesce(jsonb_agg(private.request_json(r, me) order by r.created_at desc), '[]') into sent
  from public.squad_requests r
  where r.from_player = me and r.status = 'pending'
    and not exists (select 1 from public.blocks b where b.blocker_id = me and b.blocked_id = r.to_player)
    and not exists (select 1 from public.matches m
                    where m.player_a = least(me, r.to_player) and m.player_b = greatest(me, r.to_player));

  select coalesce(jsonb_agg(private.match_json(m, me) order by m.created_at desc), '[]') into matched
  from public.matches m where me in (m.player_a, m.player_b) and m.closed_at is null;

  select coalesce(jsonb_agg(private.message_json(x.msg, me) order by (x.msg).created_at), '[]') into msgs
  from public.matches m
  cross join lateral (
    select g as msg from public.messages g where g.match_id = m.id order by g.created_at desc limit 100
  ) x
  where me in (m.player_a, m.player_b) and m.closed_at is null;

  select coalesce(jsonb_agg(private.card_json(p)), '[]') into cards
  from public.players p
  where p.id = any (deck)
     or p.id::text in (select v ->> 'playerId' from jsonb_array_elements(incoming || sent || matched) v);

  return jsonb_build_object('profile', private.profile_json(me), 'players', cards, 'deckIds', to_jsonb(deck),
    'incoming', incoming, 'sent', sent, 'matches', matched, 'messages', msgs);
end $$;

create function public.save_profile(profile jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  perform private.ensure_player(me);
  update public.players set
    squad_size = profile ->> 'squadSize', build_mode = profile ->> 'buildMode', platform = profile ->> 'platform',
    region = profile ->> 'region', age_group = profile ->> 'ageGroup', has_mic = (profile ->> 'hasMic')::boolean,
    play_style = profile ->> 'playStyle', active_times = btrim(profile ->> 'activeTimes'),
    bio = btrim(profile ->> 'bio'), updated_at = now()
  where id = me;
  insert into public.player_epic_names (player_id, epic_name) values (me, btrim(profile ->> 'epicName'))
  on conflict (player_id) do update set epic_name = excluded.epic_name;
  return private.profile_json(me);
end $$;

create function public.send_request(player_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  r public.squad_requests;
begin
  if not exists (select 1 from public.player_epic_names e where e.player_id = me) then
    raise exception 'profile_incomplete';
  end if;
  insert into public.squad_requests as s (from_player, to_player) values (me, send_request.player_id)
  on conflict (from_player, to_player) do update
    set status = 'pending', created_at = now() where s.status = 'withdrawn'
  returning s.* into r;
  if r.id is null then -- lief schon, z. B. weil die Antwort beim ersten Versuch verloren ging
    select * into r from public.squad_requests s where s.from_player = me and s.to_player = send_request.player_id;
  end if;
  return private.request_json(r, me);
end $$;

create function public.withdraw_request(request_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  -- Eine schon abgelehnte Anfrage bleibt abgelehnt, sonst ließe sie sich endlos neu schicken.
  update public.squad_requests set status = 'withdrawn'
  where id = request_id and from_player = me and status = 'pending';
end $$;

create function public.accept_request(request_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  r public.squad_requests;
  m public.matches;
begin
  if not exists (select 1 from public.player_epic_names e where e.player_id = me) then
    raise exception 'profile_incomplete';
  end if;
  select * into r from public.squad_requests s
  where s.id = request_id and s.to_player = me and s.status in ('pending', 'accepted') for update;
  if r.id is null or private.is_blocked(me, r.from_player) then raise exception 'request_unavailable'; end if;

  update public.squad_requests set status = 'accepted'
  where status = 'pending'
    and ((from_player = r.from_player and to_player = me) or (from_player = me and to_player = r.from_player));
  insert into public.matches (player_a, player_b) values (least(me, r.from_player), greatest(me, r.from_player))
  on conflict do nothing;
  select * into m from public.matches x
  where x.player_a = least(me, r.from_player) and x.player_b = greatest(me, r.from_player) and x.closed_at is null;
  if m.id is null then raise exception 'request_unavailable'; end if;
  return private.match_json(m, me);
end $$;

create function public.decline_request(request_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  update public.squad_requests set status = 'declined'
  where id = request_id and to_player = me and status = 'pending';
end $$;

create function public.skip_player(player_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  insert into public.skips values (me, skip_player.player_id) on conflict do nothing;
end $$;

-- Ohne Argument kommen alle Übersprungenen zurück.
create function public.restore_skips(player_id uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  delete from public.skips s
  where s.player_id = me and (restore_skips.player_id is null or s.skipped_id = restore_skips.player_id);
end $$;

create function public.send_message(match_id uuid, message text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  g public.messages;
begin
  if not exists (select 1 from public.matches m
                 where m.id = send_message.match_id and m.closed_at is null and me in (m.player_a, m.player_b)) then
    raise exception 'chat_unavailable';
  end if;
  insert into public.messages (match_id, sender_id, text) values (send_message.match_id, me, btrim(message))
  returning * into g;
  return private.message_json(g, me);
end $$;

create function public.block_player(player_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  insert into public.blocks (blocker_id, blocked_id) values (me, block_player.player_id) on conflict do nothing;
  update public.matches m set closed_at = now()
  where m.player_a = least(me, block_player.player_id) and m.player_b = greatest(me, block_player.player_id)
    and m.closed_at is null;
end $$;

create function public.report_player(player_id uuid, reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  insert into public.reports (reporter_id, reported_id, reason) values (me, report_player.player_id, report_player.reason);
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function
  public.get_snapshot(), public.save_profile(jsonb), public.send_request(uuid), public.withdraw_request(uuid),
  public.accept_request(uuid), public.decline_request(uuid), public.skip_player(uuid), public.restore_skips(uuid),
  public.send_message(uuid, text), public.block_player(uuid), public.report_player(uuid, text)
from public, anon;
grant execute on function
  public.get_snapshot(), public.save_profile(jsonb), public.send_request(uuid), public.withdraw_request(uuid),
  public.accept_request(uuid), public.decline_request(uuid), public.skip_player(uuid), public.restore_skips(uuid),
  public.send_message(uuid, text), public.block_player(uuid), public.report_player(uuid, text)
to authenticated;

-- Live-Updates -------------------------------------------------------------------

alter publication supabase_realtime add table public.squad_requests, public.matches, public.messages;
