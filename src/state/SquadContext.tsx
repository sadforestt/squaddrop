import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { AppState } from 'react-native';

import { initialSquadState, squadReducer } from './squadReducer';
import type { SquadState } from './squadReducer';
import { useToast } from './ToastContext';

import { repository } from '@/data';
import { playerName } from '@/domain/types';
import type { Match, ReportReason, SquadRequest, SwipeDirection, UserProfile } from '@/domain/types';

/** Ab so wenigen Karten wird das Deck nachgeladen. */
const DECK_LOW = 5;
const GENERIC_ERROR = 'Das hat nicht geklappt. Versuch es noch mal.';

function errorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) return String(error.message);
  return String(error);
}

interface SquadActions {
  reload: () => Promise<void>;
  swipe: (playerId: string, direction: SwipeDirection) => Promise<void>;
  undoSwipe: () => Promise<void>;
  restoreSkipped: () => Promise<void>;
  acceptRequest: (request: SquadRequest) => Promise<void>;
  declineRequest: (request: SquadRequest) => Promise<void>;
  /** Nur in der Demo vorhanden. */
  simulateAcceptance?: (request: SquadRequest) => Promise<void>;
  reportPlayer: (playerId: string, reason: ReportReason) => Promise<void>;
  blockPlayer: (playerId: string) => Promise<void>;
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

  /** Laufende Swipes, damit "Zurück" auf den Server warten kann. */
  const pendingSends = useRef(new Map<string, Promise<SquadRequest | null>>());
  const sync = useRef({ running: false, again: false });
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
    // Immer nur ein Abgleich gleichzeitig. Kommt währenddessen etwas Neues, läuft danach noch einer.
    const { current: status } = sync;
    if (status.running) {
      status.again = true;
      return;
    }
    status.running = true;
    try {
      do {
        status.again = false;
        const snapshot = await repository.loadSnapshot();
        const before = stateRef.current;
        dispatch({ type: 'synced', snapshot });
        // Jemand hat meine Anfrage angenommen, während die App offen war.
        const accepted = snapshot.matches.find(
          (match) =>
            before.sent.some(({ playerId }) => playerId === match.playerId) &&
            !before.matches.some(({ id }) => id === match.id),
        );
        if (before.status === 'ready' && accepted) setNewMatch(accepted);
      } while (status.again);
    } catch (error) {
      if (__DEV__) console.warn('Laden fehlgeschlagen', error);
      dispatch({ type: 'loadFailed', message: errorMessage(error) });
    } finally {
      status.running = false;
    }
  }, []);

  useEffect(() => {
    void reload();
    const unsubscribe = repository.subscribe(() => void reload());
    // Im Hintergrund kappt das System die Live-Verbindung, darum beim Zurückkommen abgleichen.
    const appState = AppState.addEventListener('change', (status) => {
      if (status === 'active' && !repository.isDemo) void reload();
    });
    return () => {
      unsubscribe();
      appState.remove();
    };
  }, [reload]);

  const actions = useMemo<SquadActions>(() => {
    const simulate = repository.simulateAcceptance;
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
        if (!repository.isDemo && stateRef.current.deckIds.length <= DECK_LOW) void reload();
        if (direction === 'left') {
          // Geht das schief, taucht die Karte beim nächsten Start einfach wieder auf.
          const skip = repository.skipPlayer(playerId).then(() => null, () => null);
          pendingSends.current.set(playerId, skip);
          await skip;
          pendingSends.current.delete(playerId);
          return;
        }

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
          const pending = await pendingSends.current.get(last.playerId);
          if (last.direction === 'left') {
            await repository.undoSkip(last.playerId);
          } else {
            const request =
              pending ??
              stateRef.current.sent.find(({ playerId }) => playerId === last.playerId);
            if (!request) {
              dispatch({ type: 'swipeSettled', playerId: last.playerId });
              showToast('Auf diese Anfrage gab es schon eine Antwort.');
              return;
            }
            await repository.withdrawRequest(request.id);
            showToast('Anfrage zurückgezogen.');
          }
          dispatch({ type: 'swipeReverted', playerId: last.playerId });
        }),

      restoreSkipped: () =>
        runOnce('restore', async () => {
          await repository.restoreSkips();
          dispatch({ type: 'skippedRestored' });
          if (!repository.isDemo) await reload();
        }),

      acceptRequest: (request) =>
        runOnce(request.id, async () => openMatch(await repository.acceptRequest(request))),

      declineRequest: (request) =>
        runOnce(request.id, async () => {
          await repository.declineRequest(request.id);
          dispatch({ type: 'requestDeclined', requestId: request.id });
          showToast('Anfrage abgelehnt.');
        }),

      simulateAcceptance:
        simulate && ((request) => runOnce(request.id, async () => openMatch(await simulate(request)))),

      reportPlayer: (playerId, reason) =>
        runOnce('report', async () => {
          await repository.reportPlayer(playerId, reason);
          showToast('Danke, deine Meldung ist angekommen.', 'success');
        }),

      blockPlayer: (playerId) =>
        runOnce('block', async () => {
          await repository.blockPlayer(playerId);
          dispatch({ type: 'blocked', playerId });
          showToast('Blockiert. Ihr seht euch nicht mehr.');
        }),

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
