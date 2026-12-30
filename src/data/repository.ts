import type { ChatMessage, Match, Player, SquadRequest, UserProfile } from '@/domain/types';

export interface SquadSnapshot {
  profile: UserProfile;
  players: Player[];
  deckIds: string[];
  incoming: SquadRequest[];
  sent: SquadRequest[];
  matches: Match[];
  messages: ChatMessage[];
}

/**
 * Einzige Schnittstelle zwischen App und Daten.
 * Für Supabase: diese Methoden in einer neuen Klasse umsetzen und
 * unten in `src/data/index.ts` austauschen. Screens und State bleiben gleich.
 */
export interface SquadRepository {
  loadSnapshot(): Promise<SquadSnapshot>;
  sendRequest(playerId: string): Promise<SquadRequest>;
  withdrawRequest(requestId: string): Promise<void>;
  /** Nimmt eine eingehende Anfrage an. Erst die Antwort enthält den Epic-Namen. */
  acceptRequest(request: SquadRequest): Promise<Match>;
  declineRequest(requestId: string): Promise<void>;
  sendMessage(matchId: string, text: string): Promise<ChatMessage>;
  saveProfile(profile: UserProfile): Promise<UserProfile>;
  /** Nur Entwicklung: tut so, als hätte die andere Seite angenommen. */
  simulateAcceptance(request: SquadRequest): Promise<Match>;
}
