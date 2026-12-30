import type { SupabaseClient } from '@supabase/supabase-js';

import type { SquadRepository, SquadSnapshot } from './repository';

import type { ChatMessage, Match, SquadRequest, UserProfile } from '@/domain/types';

const LIVE_TABLES = ['squad_requests', 'matches', 'messages'] as const;

/** Die SQL-Funktionen liegen in `supabase/migrations` und liefern genau die Typen aus `domain/types`. */
export function createSupabaseRepository(client: SupabaseClient): SquadRepository {
  let signingIn: Promise<string> | null = null;

  async function signIn(): Promise<string> {
    const { data, error } = await client.auth.getSession();
    // Bei einem Fehler (z. B. offline) nie neu anmelden: Das würde ein zweites, leeres Konto anlegen.
    if (error) throw error;
    if (data.session) return data.session.user.id;
    const created = await client.auth.signInAnonymously();
    if (created.error) throw created.error;
    if (!created.data.user) throw new Error('Anmeldung ohne Nutzer');
    return created.data.user.id;
  }

  const ensureUser = () => {
    signingIn ??= signIn().finally(() => {
      signingIn = null;
    });
    return signingIn;
  };

  async function call<T>(name: string, args?: Record<string, unknown>): Promise<T> {
    await ensureUser();
    const { data, error } = await client.rpc(name, args);
    if (error) throw error;
    return data as T;
  }

  return {
    isDemo: false,
    loadSnapshot: () => call<SquadSnapshot>('get_snapshot'),

    subscribe(onChange) {
      let channel = client.channel('squad-changes');
      for (const table of LIVE_TABLES) {
        // Kein Filter nötig: Die Zugriffsregeln lassen nur eigene Zeilen durch.
        channel = channel.on('postgres_changes', { event: '*', schema: 'public', table }, onChange);
      }
      let active = true;
      ensureUser()
        .then(() => client.realtime.setAuth())
        .then(() => {
          if (!active) return;
          channel.subscribe((status) => {
            // Auch nach einem Verbindungsabbruch nachladen, was in der Lücke passiert ist.
            if (status === 'SUBSCRIBED') onChange();
          });
        })
        .catch((error: unknown) => console.warn('Live-Updates nicht verfügbar', error));
      return () => {
        active = false;
        void client.removeChannel(channel);
      };
    },

    sendRequest: (playerId) => call<SquadRequest>('send_request', { player_id: playerId }),
    withdrawRequest: (requestId) => call<void>('withdraw_request', { request_id: requestId }),
    acceptRequest: (request) => call<Match>('accept_request', { request_id: request.id }),
    declineRequest: (requestId) => call<void>('decline_request', { request_id: requestId }),
    skipPlayer: (playerId) => call<void>('skip_player', { player_id: playerId }),
    undoSkip: (playerId) => call<void>('restore_skips', { player_id: playerId }),
    restoreSkips: () => call<void>('restore_skips'),
    sendMessage: (matchId, text) => call<ChatMessage>('send_message', { match_id: matchId, message: text }),
    saveProfile: (profile) => call<UserProfile>('save_profile', { profile }),
    reportPlayer: (playerId, reason) => call<void>('report_player', { player_id: playerId, reason }),
    blockPlayer: (playerId) => call<void>('block_player', { player_id: playerId }),
  };
}
