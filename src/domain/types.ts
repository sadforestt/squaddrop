export const PLATFORMS = ['PC', 'PlayStation', 'Xbox', 'Switch', 'Mobile'] as const;
export type Platform = (typeof PLATFORMS)[number];

export const SQUAD_SIZES = ['Duo', 'Trio', 'Squad'] as const;
export type SquadSize = (typeof SQUAD_SIZES)[number];

export const BUILD_MODES = ['Zero Build', 'Battle Royale', 'Ranked'] as const;
export type BuildMode = (typeof BUILD_MODES)[number];

export const PLAY_STYLES = ['Entspannt', 'Aggressiv', 'Taktisch', 'Kompetitiv'] as const;
export type PlayStyle = (typeof PLAY_STYLES)[number];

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
  region: string;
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

export interface Match {
  id: string;
  playerId: string;
  epicName: string;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  matchId: string;
  sender: 'me' | 'them';
  text: string;
  createdAt: number;
}

export interface UserProfile {
  epicName: string;
  platform: Platform;
  squadSize: SquadSize;
  buildMode: BuildMode;
  playStyle: PlayStyle;
  ageGroup: AgeGroup;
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
