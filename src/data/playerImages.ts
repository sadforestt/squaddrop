import type { ImageSource } from 'expo-image';

/** Metro braucht statische `require`-Aufrufe, darum die feste Liste. */
const playerImages: Record<string, ImageSource> = {
  p01: require('@/assets/players/p01.jpg'),
  p02: require('@/assets/players/p02.jpg'),
  p03: require('@/assets/players/p03.jpg'),
  p04: require('@/assets/players/p04.jpg'),
  p05: require('@/assets/players/p05.jpg'),
  p06: require('@/assets/players/p06.jpg'),
  p07: require('@/assets/players/p07.jpg'),
  p08: require('@/assets/players/p08.jpg'),
  p09: require('@/assets/players/p09.jpg'),
  p10: require('@/assets/players/p10.jpg'),
  p11: require('@/assets/players/p11.jpg'),
  p12: require('@/assets/players/p12.jpg'),
};

export const getPlayerImage = (imageKey: string) => playerImages[imageKey];
