import type { ChatMessage, Match, Player, ReportReason, SquadRequest, UserProfile } from '@/domain/types';

export interface SquadSnapshot {
  profile: UserProfile;
  players: Player[];
  deckIds: string[];
  incoming: SquadRequest[];
  sent: SquadRequest[];
  matches: Match[];
  messages: ChatMessage[];
}

/** Einzige Schnittstelle zwischen App und Daten. Umsetzungen: Mock und Supabase. */
export interface SquadRepository {
  /** Demo ohne Backend: schaltet die Test-Buttons frei. */
  readonly isDemo: boolean;
  loadSnapshot(): Promise<SquadSnapshot>;
  /** Meldet, dass sich auf dem Server etwas geändert hat. Gibt die Abmeldefunktion zurück. */
  subscribe(onChange: () => void): () => void;
  sendRequest(playerId: string): Promise<SquadRequest>;
  withdrawRequest(requestId: string): Promise<void>;
  /** Nimmt eine eingehende Anfrage an. Erst die Antwort enthält den Epic-Namen. */
  acceptRequest(request: SquadRequest): Promise<Match>;
  declineRequest(requestId: string): Promise<void>;
  skipPlayer(playerId: string): Promise<void>;
  undoSkip(playerId: string): Promise<void>;
  /** Holt alle Übersprungenen zurück ins Deck. */
  restoreSkips(): Promise<void>;
  sendMessage(matchId: string, text: string): Promise<ChatMessage>;
  saveProfile(profile: UserProfile): Promise<UserProfile>;
  reportPlayer(playerId: string, reason: ReportReason): Promise<void>;
  /** Beendet auch ein bestehendes Match. */
  blockPlayer(playerId: string): Promise<void>;
  /** Nur Demo: tut so, als hätte die andere Seite angenommen. */
  simulateAcceptance?(request: SquadRequest): Promise<Match>;
}
