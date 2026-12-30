import { overlaps } from '@/domain/meetups';
import type { SquadSnapshot } from '@/data/repository';
import type {
  ChatMessage,
  Match,
  Meetup,
  Player,
  SquadRequest,
  SwipeDirection,
  UserProfile,
} from '@/domain/types';

export interface SwipeRecord {
  playerId: string;
  direction: SwipeDirection;
}

export interface SquadState {
  status: 'loading' | 'ready' | 'error';
  /** Technische Meldung, wird nur beim Entwickeln angezeigt. */
  loadError: string | null;
  profile: UserProfile | null;
  playersById: Record<string, Player>;
  deckIds: string[];
  /** Verlauf für den Zurück-Button, der neueste Swipe steht hinten. */
  history: SwipeRecord[];
  /** Wie oft eine Karte zurückkam. Teil des Karten-Keys, damit sie neu aufgebaut wird. */
  returns: Record<string, number>;
  incoming: SquadRequest[];
  sent: SquadRequest[];
  matches: Match[];
  messages: ChatMessage[];
  meetups: Meetup[];
}

export type SquadAction =
  /** Erster Stand und jeder spätere Abgleich mit dem Server. */
  | { type: 'synced'; snapshot: SquadSnapshot }
  | { type: 'loadFailed'; message: string }
  | { type: 'swiped'; playerId: string; direction: SwipeDirection }
  | { type: 'swipeReverted'; playerId: string }
  /** Der Swipe lässt sich nicht mehr zurücknehmen. */
  | { type: 'swipeSettled'; playerId: string }
  | { type: 'requestSent'; request: SquadRequest }
  | { type: 'requestDeclined'; requestId: string }
  | { type: 'matched'; match: Match }
  | { type: 'messageSent'; message: ChatMessage }
  | { type: 'meetupChanged'; meetup: Meetup }
  | { type: 'profileSaved'; profile: UserProfile }
  | { type: 'skippedRestored' }
  | { type: 'blocked'; playerId: string };

export const initialSquadState: SquadState = {
  status: 'loading',
  loadError: null,
  profile: null,
  playersById: {},
  deckIds: [],
  history: [],
  returns: {},
  incoming: [],
  sent: [],
  matches: [],
  messages: [],
  meetups: [],
};

export function squadReducer(state: SquadState, action: SquadAction): SquadState {
  switch (action.type) {
    case 'synced': {
      const { players, deckIds, messages, ...rest } = action.snapshot;
      const taken = new Set([
        ...[...rest.incoming, ...rest.sent, ...rest.matches].map(({ playerId }) => playerId),
        ...state.history.map(({ playerId }) => playerId),
      ]);
      const matched = new Set(rest.matches.map(({ playerId }) => playerId));
      const openMatches = new Set(rest.matches.map(({ id }) => id));
      // Vereinigung statt Austausch: Eine gerade gesendete Nachricht fehlt eventuell noch im Snapshot.
      const byId = new Map([...state.messages, ...messages].map((message) => [message.id, message]));
      return {
        ...state,
        ...rest,
        status: 'ready',
        loadError: null,
        playersById: {
          ...state.playersById,
          ...Object.fromEntries(players.map((player) => [player.id, player])),
        },
        history: state.history.filter(({ playerId }) => !matched.has(playerId)),
        // Reihenfolge behalten, damit die oberste Karte nicht unter dem Finger wechselt.
        deckIds: [...new Set([...state.deckIds, ...deckIds])].filter((id) => !taken.has(id)),
        messages: [...byId.values()]
          .filter(({ matchId }) => openMatches.has(matchId))
          .sort((a, b) => a.createdAt - b.createdAt),
      };
    }
    case 'loadFailed':
      // Ein fehlgeschlagener Abgleich im Hintergrund lässt den alten Stand stehen.
      return state.status === 'ready' ? state : { ...state, status: 'error', loadError: action.message };
    case 'swiped': {
      const { playerId, direction } = action;
      if (!state.deckIds.includes(playerId)) return state;
      return {
        ...state,
        deckIds: state.deckIds.filter((id) => id !== playerId),
        history: [...state.history, { playerId, direction }],
      };
    }
    case 'swipeReverted': {
      const { playerId } = action;
      if (state.deckIds.includes(playerId)) return state;
      return {
        ...state,
        deckIds: [playerId, ...state.deckIds],
        history: state.history.filter((entry) => entry.playerId !== playerId),
        sent: state.sent.filter((request) => request.playerId !== playerId),
        returns: { ...state.returns, [playerId]: (state.returns[playerId] ?? 0) + 1 },
      };
    }
    case 'swipeSettled':
      return { ...state, history: state.history.filter(({ playerId }) => playerId !== action.playerId) };
    case 'requestSent':
      return {
        ...state,
        sent: [action.request, ...state.sent.filter(({ id }) => id !== action.request.id)],
      };
    case 'requestDeclined':
      return { ...state, incoming: state.incoming.filter(({ id }) => id !== action.requestId) };
    case 'matched': {
      const { match } = action;
      const isOther = ({ playerId }: { playerId: string }) => playerId !== match.playerId;
      return {
        ...state,
        incoming: state.incoming.filter(isOther),
        sent: state.sent.filter(isOther),
        deckIds: state.deckIds.filter((id) => id !== match.playerId),
        // Ein Match lässt sich nicht mehr per Zurück-Button aufheben.
        history: state.history.filter(isOther),
        matches: [match, ...state.matches.filter(isOther)],
      };
    }
    case 'messageSent':
      return {
        ...state,
        messages: [...state.messages.filter(({ id }) => id !== action.message.id), action.message],
      };
    case 'meetupChanged': {
      const { meetup } = action;
      const others = state.meetups
        .filter(({ id }) => id !== meetup.id)
        // Ein neuer Vorschlag ersetzt den offenen im selben Chat.
        .filter(({ matchId, status }) => !(meetup.status === 'pending' && matchId === meetup.matchId && status === 'pending'))
        // Eine Zusage erledigt offene Vorschläge für dieselbe Zeit.
        .map((other) =>
          meetup.status === 'accepted' && other.status === 'pending' && overlaps(other, meetup)
            ? { ...other, status: 'taken' as const }
            : other,
        );
      return { ...state, meetups: meetup.status === 'withdrawn' ? others : [...others, meetup] };
    }
    case 'profileSaved':
      return { ...state, profile: action.profile };
    case 'skippedRestored': {
      const skipped = state.history.filter((entry) => entry.direction === 'left');
      return {
        ...state,
        deckIds: [...state.deckIds, ...skipped.map((entry) => entry.playerId)],
        history: state.history.filter((entry) => entry.direction === 'right'),
      };
    }
    case 'blocked': {
      const isOther = ({ playerId }: { playerId: string }) => playerId !== action.playerId;
      const matches = state.matches.filter(isOther);
      return {
        ...state,
        deckIds: state.deckIds.filter((id) => id !== action.playerId),
        history: state.history.filter(isOther),
        incoming: state.incoming.filter(isOther),
        sent: state.sent.filter(isOther),
        matches,
        messages: state.messages.filter(({ matchId }) => matches.some(({ id }) => id === matchId)),
        meetups: state.meetups.filter(({ matchId }) => matches.some(({ id }) => id === matchId)),
      };
    }
  }
}
