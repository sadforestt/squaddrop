import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';

import { initialSquadState, squadReducer } from './squadReducer';
import type { SquadState } from './squadReducer';
import { useToast } from './ToastContext';

import { repository } from '@/data';
import { playerName } from '@/domain/types';
import type { Match, SquadRequest, SwipeDirection, UserProfile } from '@/domain/types';

const GENERIC_ERROR = 'Das hat nicht geklappt. Versuch es noch mal.';

interface SquadActions {
  reload: () => Promise<void>;
  swipe: (playerId: string, direction: SwipeDirection) => Promise<void>;
  undoSwipe: () => Promise<void>;
  restoreSkipped: () => void;
  acceptRequest: (request: SquadRequest) => Promise<void>;
  declineRequest: (request: SquadRequest) => Promise<void>;
  simulateAcceptance: (request: SquadRequest) => Promise<void>;
  sendMessage: (matchId: string, text: string) => Promise<boolean>;
  saveProfile: (profile: UserProfile) => Promise<void>;
  dismissMatch: () => void;
}

interface SquadContextValue {
  state: SquadState;
  /** Frisches Match, für das gerade das Modal offen ist. */
  newMatch: Match | null;
  actions: SquadActions;
}

const SquadContext = createContext<SquadContextValue | null>(null);

export function SquadProvider({ children }: PropsWithChildren) {
  const showToast = useToast();
  const [state, dispatch] = useReducer(squadReducer, initialSquadState);
  const [newMatch, setNewMatch] = useState<Match | null>(null);

  // Aktionen lesen den aktuellen State über das Ref und bleiben dadurch stabil.
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  /** Laufende Sendevorgänge, damit "Zurück" auf die Server-ID warten kann. */
  const pendingSends = useRef(new Map<string, Promise<SquadRequest | null>>());
  /** Verhindert doppelte Aufrufe bei schnellem Doppeltippen. */
  const busyKeys = useRef(new Set<string>());

  const runOnce = useCallback(
    async (key: string, task: () => Promise<void>) => {
      if (busyKeys.current.has(key)) return;
      busyKeys.current.add(key);
      try {
        await task();
      } catch {
        showToast(GENERIC_ERROR, 'error');
      } finally {
        busyKeys.current.delete(key);
      }
    },
    [showToast],
  );

  const reload = useCallback(async () => {
    try {
      dispatch({ type: 'loaded', snapshot: await repository.loadSnapshot() });
    } catch {
      dispatch({ type: 'loadFailed' });
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const actions = useMemo<SquadActions>(() => {
    const openMatch = (match: Match) => {
      dispatch({ type: 'matched', match });
      setNewMatch(match);
    };

    return {
      reload,

      async swipe(playerId, direction) {
        const player = stateRef.current.playersById[playerId];
        if (!player || !stateRef.current.deckIds.includes(playerId)) return;
        dispatch({ type: 'swiped', playerId, direction });
        if (direction === 'left') return;

        const send = repository.sendRequest(playerId).catch(() => null);
        pendingSends.current.set(playerId, send);
        const request = await send;
        pendingSends.current.delete(playerId);
        if (request) {
          dispatch({ type: 'requestSent', request });
          showToast(`Anfrage an ${playerName(player)} gesendet! Wartet auf Bestätigung.`, 'success');
        } else {
          dispatch({ type: 'swipeReverted', playerId });
          showToast(GENERIC_ERROR, 'error');
        }
      },

      undoSwipe: () =>
        runOnce('undo', async () => {
          const last = stateRef.current.history.at(-1);
          if (!last) return;
          if (last.direction === 'right') {
            const request =
              (await pendingSends.current.get(last.playerId)) ??
              stateRef.current.sent.find(({ playerId }) => playerId === last.playerId);
            if (!request) return;
            await repository.withdrawRequest(request.id);
            showToast('Anfrage zurückgezogen.');
          }
          dispatch({ type: 'swipeReverted', playerId: last.playerId });
        }),

      restoreSkipped: () => dispatch({ type: 'skippedRestored' }),

      acceptRequest: (request) =>
        runOnce(request.id, async () => openMatch(await repository.acceptRequest(request))),

      declineRequest: (request) =>
        runOnce(request.id, async () => {
          await repository.declineRequest(request.id);
          dispatch({ type: 'requestDeclined', requestId: request.id });
          showToast('Anfrage abgelehnt.');
        }),

      simulateAcceptance: (request) =>
        runOnce(request.id, async () => openMatch(await repository.simulateAcceptance(request))),

      async sendMessage(matchId, text) {
        try {
          const message = await repository.sendMessage(matchId, text);
          dispatch({ type: 'messageSent', message });
          return true;
        } catch {
          showToast('Nachricht wurde nicht gesendet.', 'error');
          return false;
        }
      },

      saveProfile: (profile) =>
        runOnce('profile', async () => {
          dispatch({ type: 'profileSaved', profile: await repository.saveProfile(profile) });
          showToast('Profil gespeichert.', 'success');
        }),

      dismissMatch: () => setNewMatch(null),
    };
  }, [reload, runOnce, showToast]);

  const value = useMemo(() => ({ state, newMatch, actions }), [state, newMatch, actions]);
  return <SquadContext.Provider value={value}>{children}</SquadContext.Provider>;
}

export function useSquad(): SquadContextValue {
  const context = useContext(SquadContext);
  if (!context) throw new Error('useSquad braucht einen SquadProvider');
  return context;
}
