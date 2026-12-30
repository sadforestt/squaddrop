import { useEffect, useImperativeHandle } from 'react';
import type { Ref } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { PlayerCard } from './PlayerCard';

import type { Player, SwipeDirection } from '@/domain/types';
import { colors } from '@/theme';

/** Anteil der Bildschirmbreite, ab dem Loslassen als Swipe zählt. */
const SWIPE_THRESHOLD = 0.28;
const SWIPE_VELOCITY = 850;
const EXIT_DISTANCE = 1.35;
const MAX_ROTATION = 9;
/** `mass` steht hier bewusst: Reanimated 4 nimmt sonst 4, und die Karte wackelt nach. */
const SNAP_BACK = { mass: 1, damping: 26, stiffness: 260 };

export interface SwipeCardHandle {
  swipe: (direction: SwipeDirection) => void;
}

interface Props {
  player: Player;
  isTop: boolean;
  /** 0 = oberste Karte liegt mittig, 1 = sie ist weg. Schreibt nur die oberste Karte. */
  progress: SharedValue<number>;
  /** Gesetzt, wenn die Karte per Zurück-Button von dieser Seite wieder reinkommt. */
  enterFrom: SwipeDirection | null;
  onSwiped: (playerId: string, direction: SwipeDirection) => void;
  ref?: Ref<SwipeCardHandle>;
}

export function SwipeCard({ player, isTop, progress, enterFrom, onSwiped, ref }: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const playerId = player.id;

  const x = useSharedValue(
    enterFrom === null ? 0 : (enterFrom === 'right' ? 1 : -1) * width * EXIT_DISTANCE,
  );
  const y = useSharedValue(0);
  const leaving = useSharedValue(false);

  useEffect(() => {
    if (enterFrom !== null) x.set(withTiming(0, { duration: 280, easing: Easing.out(Easing.cubic) }));
    // Nur beim Einblenden der Karte.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flyOut = (direction: SwipeDirection) => {
    'worklet';
    if (leaving.get()) return;
    leaving.set(true);
    const target = (direction === 'right' ? 1 : -1) * width * EXIT_DISTANCE;
    x.set(
      withTiming(target, { duration: 260, easing: Easing.out(Easing.quad) }, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(onSwiped, playerId, direction);
      }),
    );
  };

  useImperativeHandle(ref, () => ({ swipe: flyOut }));

  useAnimatedReaction(
    () => Math.min(Math.abs(x.get()) / width, 1),
    (value) => {
      if (isTop) progress.set(value);
    },
    [isTop, width],
  );

  const pan = usePanGesture({
    enabled: isTop,
    maxPointers: 1,
    activeOffsetX: [-12, 12],
    failOffsetY: [-24, 24],
    onUpdate: (event) => {
      'worklet';
      if (leaving.get()) return;
      x.set(event.translationX);
      y.set(event.translationY * 0.2);
    },
    onDeactivate: (event) => {
      'worklet';
      if (leaving.get()) return;
      const { translationX, velocityX } = event;
      const farEnough = Math.abs(translationX) > width * SWIPE_THRESHOLD;
      const isFlick = Math.abs(velocityX) > SWIPE_VELOCITY && velocityX * translationX > 0;
      // Wer weit zieht und dann zurückschnippt, will abbrechen.
      const pullsBack = Math.abs(velocityX) > SWIPE_VELOCITY && velocityX * translationX < 0;
      if (!event.canceled && !pullsBack && (farEnough || isFlick)) {
        flyOut(translationX > 0 ? 'right' : 'left');
      } else {
        x.set(withSpring(0, SNAP_BACK));
        y.set(withSpring(0, SNAP_BACK));
      }
    },
  });

  const cardStyle = useAnimatedStyle(() => {
    if (!isTop) {
      return { transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }, { scale: 0.94 + progress.get() * 0.06 }] };
    }
    const rotation = interpolate(x.get(), [-width, width], [-MAX_ROTATION, MAX_ROTATION], Extrapolation.CLAMP);
    return {
      transform: [{ translateX: x.get() }, { translateY: y.get() }, { rotate: `${rotation}deg` }, { scale: 1 }],
    };
  });

  const teamUpStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [20, width * SWIPE_THRESHOLD], [0, 1], Extrapolation.CLAMP),
  }));
  const skipStyle = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [-width * SWIPE_THRESHOLD, -20], [1, 0], Extrapolation.CLAMP),
  }));

  const stampTop = insets.top + 148;

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[StyleSheet.absoluteFill, { zIndex: isTop ? 2 : 1 }, cardStyle]}
        pointerEvents={isTop ? 'auto' : 'none'}
        accessibilityElementsHidden={!isTop}
        importantForAccessibility={isTop ? 'auto' : 'no-hide-descendants'}
        testID={isTop ? 'top-card' : 'next-card'}
      >
        <PlayerCard player={player} />
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Animated.View style={[styles.stamp, styles.teamUp, { top: stampTop }, teamUpStyle]}>
            <Text style={[styles.stampText, { color: colors.success }]} maxFontSizeMultiplier={1}>
              TEAM UP
            </Text>
          </Animated.View>
          <Animated.View style={[styles.stamp, styles.skip, { top: stampTop }, skipStyle]}>
            <Text style={[styles.stampText, { color: colors.danger }]} maxFontSizeMultiplier={1}>
              SKIP
            </Text>
          </Animated.View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  stamp: {
    position: 'absolute',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderWidth: 5,
    borderRadius: 10,
    backgroundColor: 'rgba(15,23,42,0.72)',
  },
  teamUp: { left: 24, borderColor: colors.success, transform: [{ rotate: '-14deg' }] },
  skip: { right: 24, borderColor: colors.danger, transform: [{ rotate: '14deg' }] },
  stampText: { fontSize: 38, fontWeight: '900', letterSpacing: 1 },
});
