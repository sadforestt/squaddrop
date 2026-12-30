export const PLATFORMS = ['PC', 'PlayStation', 'Xbox', 'Switch', 'Mobile'] as const;
export type Platform = (typeof PLATFORMS)[number];

export const SQUAD_SIZES = ['Duo', 'Trio', 'Squad'] as const;
export type SquadSize = (typeof SQUAD_SIZES)[number];

export const BUILD_MODES = ['Zero Build', 'Battle Royale', 'Ranked'] as const;
export type BuildMode = (typeof BUILD_MODES)[number];

export const PLAY_STYLES = ['Entspannt', 'Aggressiv', 'Taktisch', 'Kompetitiv'] as const;
export type PlayStyle = (typeof PLAY_STYLES)[number];

export const REGIONS = ['EU', 'NA-Ost', 'NA-West', 'Brasilien', 'Naher Osten', 'Asien', 'Ozeanien'] as const;
export type Region = (typeof REGIONS)[number];

export const REPORT_REASONS = ['Beleidigung', 'Belästigung', 'Betrug oder Cheats', 'Unter 18', 'Etwas anderes'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** Bewusst nur Volljährige: Die App vermittelt Kontakte zwischen Fremden. */
export const AGE_GROUPS = ['18–20', '21–24', '25–29', '30+'] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

/**
 * Öffentliche Kartendaten. Der Epic-Name fehlt hier absichtlich:
 * Er kommt erst mit einem `Match` vom Backend.
 */
export interface Player {
  id: string;
  tag: number;
  /** Schlüssel in `playerImages`, später z. B. ein Pfad in Supabase Storage. */
  imageKey: string;
  squadSize: SquadSize;
  buildMode: BuildMode;
  platform: Platform;
  region: Region;
  ageGroup: AgeGroup;
  hasMic: boolean;
  playStyle: PlayStyle;
  activeTimes: string;
  bio: string;
}

export interface SquadRequest {
  id: string;
  playerId: string;
  createdAt: number;
}

export interface TimeSlot {
  startsAt: number;
  endsAt: number;
}

export interface Match {
  id: string;
  playerId: string;
  epicName: string;
  /** Wann der andere mit jemand anderem verabredet ist. Mit wem, erfährt man nicht. */
  partnerBusy: TimeSlot[];
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  matchId: string;
  sender: 'me' | 'them';
  text: string;
  createdAt: number;
}

/** `cancelled`: zugesagt und dann abgesagt. `taken`: Die Zeit ging an eine andere Verabredung. */
export type MeetupStatus = 'pending' | 'accepted' | 'declined' | 'cancelled' | 'taken' | 'withdrawn';

export interface Meetup extends TimeSlot {
  id: string;
  matchId: string;
  proposer: 'me' | 'them';
  status: MeetupStatus;
  createdAt: number;
}

export interface UserProfile {
  epicName: string;
  platform: Platform;
  squadSize: SquadSize;
  buildMode: BuildMode;
  region: Region;
  hasMic: boolean;
  playStyle: PlayStyle;
  ageGroup: AgeGroup;
  activeTimes: string;
  bio: string;
}

export type MicFilter = 'egal' | 'mit' | 'ohne';

/** Leere Listen bedeuten: keine Einschränkung. */
export interface DeckFilters {
  squadSizes: SquadSize[];
  buildModes: BuildMode[];
  mic: MicFilter;
  platforms: Platform[];
}

export type SwipeDirection = 'left' | 'right';

export const playerName = (player: Player) => `Spieler #${player.tag}`;

export const EPIC_NAME_MIN = 3;
export const EPIC_NAME_MAX = 16;

/** Ohne Epic-Namen gäbe es beim Match nichts zu zeigen, darum ist er Pflicht. */
export const isProfileComplete = (profile: UserProfile | null) =>
  profile !== null && profile.epicName.length >= EPIC_NAME_MIN;
