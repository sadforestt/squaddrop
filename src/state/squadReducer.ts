import type { SquadSnapshot } from '@/data/repository';
import type {
  ChatMessage,
  Match,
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
  profile: UserProfile | null;
  playersById: Record<string, Player>;
  deckIds: string[];
  /** Verlauf für den Zurück-Button, der neueste Swipe steht hinten. */
  history: SwipeRecord[];
  incoming: SquadRequest[];
  sent: SquadRequest[];
  matches: Match[];
  messages: ChatMessage[];
}

export type SquadAction =
  | { type: 'loaded'; snapshot: SquadSnapshot }
  | { type: 'loadFailed' }
  | { type: 'swiped'; playerId: string; direction: SwipeDirection }
  | { type: 'swipeReverted'; playerId: string }
  | { type: 'requestSent'; request: SquadRequest }
  | { type: 'requestDeclined'; requestId: string }
  | { type: 'matched'; match: Match }
  | { type: 'messageSent'; message: ChatMessage }
  | { type: 'profileSaved'; profile: UserProfile }
  | { type: 'skippedRestored' };

export const initialSquadState: SquadState = {
  status: 'loading',
  profile: null,
  playersById: {},
  deckIds: [],
  history: [],
  incoming: [],
  sent: [],
  matches: [],
  messages: [],
};

export function squadReducer(state: SquadState, action: SquadAction): SquadState {
  switch (action.type) {
    case 'loaded': {
      const { players, ...rest } = action.snapshot;
      return {
        ...initialSquadState,
        ...rest,
        status: 'ready',
        playersById: Object.fromEntries(players.map((player) => [player.id, player])),
      };
    }
    case 'loadFailed':
      return { ...state, status: 'error' };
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
      };
    }
    case 'requestSent':
      return { ...state, sent: [action.request, ...state.sent] };
    case 'requestDeclined':
      return { ...state, incoming: state.incoming.filter(({ id }) => id !== action.requestId) };
    case 'matched': {
      const { match } = action;
      const isOther = ({ playerId }: { playerId: string }) => playerId !== match.playerId;
      return {
        ...state,
        incoming: state.incoming.filter(isOther),
        sent: state.sent.filter(isOther),
        // Ein Match lässt sich nicht mehr per Zurück-Button aufheben.
        history: state.history.filter(isOther),
        matches: [match, ...state.matches.filter(isOther)],
      };
    }
    case 'messageSent':
      return { ...state, messages: [...state.messages, action.message] };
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
  }
}
