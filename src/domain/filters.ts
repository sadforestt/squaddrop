import type { DeckFilters, Player } from './types';

export const EMPTY_FILTERS: DeckFilters = {
  squadSizes: [],
  buildModes: [],
  mic: 'egal',
  platforms: [],
};

const allows = <T>(selected: T[], value: T) => selected.length === 0 || selected.includes(value);

export function matchesFilters(player: Player, filters: DeckFilters): boolean {
  return (
    allows(filters.squadSizes, player.squadSize) &&
    allows(filters.buildModes, player.buildMode) &&
    allows(filters.platforms, player.platform) &&
    (filters.mic === 'egal' || player.hasMic === (filters.mic === 'mit'))
  );
}

export function countActiveFilters(filters: DeckFilters): number {
  return (
    filters.squadSizes.length +
    filters.buildModes.length +
    filters.platforms.length +
    (filters.mic === 'egal' ? 0 : 1)
  );
}
