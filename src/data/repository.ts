import type { ChatMessage, Match, Meetup, Player, ReportReason, SquadRequest, TimeSlot, UserProfile } from '@/domain/types';

export interface SquadSnapshot {
  profile: UserProfile;
  players: Player[];
  deckIds: string[];
  incoming: SquadRequest[];
  sent: SquadRequest[];
  matches: Match[];
  messages: ChatMessage[];
  meetups: Meetup[];
}

/** Vom Server abgelehnt, mit einem Grund, den man dem Nutzer erklären kann. */
export type RejectionReason = 'slot_taken' | 'chat_paused' | 'invalid_time' | 'meetup_unavailable';

export class RejectedError extends Error {
  constructor(readonly reason: RejectionReason) {
    super(reason);
  }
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
  /** Ersetzt einen noch offenen Vorschlag im selben Chat. */
  proposeMeetup(matchId: string, slot: TimeSlot): Promise<Meetup>;
  respondMeetup(meetup: Meetup, accept: boolean): Promise<Meetup>;
  /** Nimmt den eigenen Vorschlag zurück oder sagt eine zugesagte Verabredung ab. */
  cancelMeetup(meetup: Meetup): Promise<Meetup>;
  saveProfile(profile: UserProfile): Promise<UserProfile>;
  reportPlayer(playerId: string, reason: ReportReason): Promise<void>;
  /** Beendet auch ein bestehendes Match. */
  blockPlayer(playerId: string): Promise<void>;
  /** Nur Demo: tut so, als hätte die andere Seite angenommen. */
  simulateAcceptance?(request: SquadRequest): Promise<Match>;
  simulateMeetupAcceptance?(meetup: Meetup): Promise<Meetup>;
}
