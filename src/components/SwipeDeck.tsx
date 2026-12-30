import { useImperativeHandle, useRef } from 'react';
import type { Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { SwipeCard } from './SwipeCard';
import type { SwipeCardHandle } from './SwipeCard';

import type { Player, SwipeDirection } from '@/domain/types';

export interface RestoredCard {
  playerId: string;
  from: SwipeDirection;
}

interface Props {
  players: Player[];
  restored: RestoredCard | null;
  /** Wie oft eine Karte schon zurückkam, siehe `SquadState.returns`. */
  returns: Record<string, number>;
  onSwiped: (playerId: string, direction: SwipeDirection) => void;
  ref?: Ref<SwipeCardHandle>;
}

/**
 * Zeigt nur die oberste und die nächste Karte. Beide haben den Spieler als Key,
 * dadurch rückt die nächste Karte ohne Neuaufbau (und ohne Flackern) nach oben.
 */
export function SwipeDeck({ players, restored, returns, onSwiped, ref }: Props) {
  const progress = useSharedValue(0);
  const topCard = useRef<SwipeCardHandle>(null);

  useImperativeHandle(ref, () => ({
    swipe: (direction) => topCard.current?.swipe(direction),
  }));

  return (
    <View style={styles.deck}>
      {players.slice(0, 2).map((player, index) => (
        <SwipeCard
          key={`${player.id}:${returns[player.id] ?? 0}`}
          ref={index === 0 ? topCard : undefined}
          player={player}
          isTop={index === 0}
          progress={progress}
          enterFrom={restored?.playerId === player.id ? restored.from : null}
          onSwiped={onSwiped}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  deck: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
});
