import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { accentGradient, colors } from '@/theme';

const BUTTON_SIZE = 64;
const BOTTOM_GAP = 18;

/** So viel Platz lässt die Spielerkarte unten für die Buttons frei. */
export const ACTION_BAR_SPACE = BUTTON_SIZE + BOTTOM_GAP + 20;

interface Props {
  canUndo: boolean;
  canSwipe: boolean;
  onUndo: () => void;
  onSkip: () => void;
  onTeamUp: () => void;
}

export function SwipeActionBar({ canUndo, canSwipe, onUndo, onSkip, onTeamUp }: Props) {
  return (
    <View style={styles.bar} pointerEvents="box-none">
      <Pressable
        onPress={onUndo}
        disabled={!canUndo}
        style={({ pressed }) => [styles.button, styles.dark, pressed && styles.pressed, !canUndo && styles.disabled]}
        accessibilityRole="button"
        accessibilityLabel="Zurück, letzten Swipe rückgängig machen"
      >
        <Ionicons name="arrow-undo" size={26} color={colors.text} />
      </Pressable>
      <Pressable
        onPress={onSkip}
        disabled={!canSwipe}
        style={({ pressed }) => [styles.button, styles.dark, pressed && styles.pressed, !canSwipe && styles.disabled]}
        accessibilityRole="button"
        accessibilityLabel="Spieler überspringen"
      >
        <Ionicons name="close" size={34} color="#F87171" />
      </Pressable>
      <Pressable
        onPress={onTeamUp}
        disabled={!canSwipe}
        style={({ pressed }) => [styles.button, pressed && styles.pressed, !canSwipe && styles.disabled]}
        accessibilityRole="button"
        accessibilityLabel="Squad-Anfrage senden"
      >
        <LinearGradient
          colors={accentGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          <Ionicons name="game-controller" size={30} color={colors.text} />
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: BOTTOM_GAP,
    zIndex: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 28,
  },
  button: { width: BUTTON_SIZE, height: BUTTON_SIZE, borderRadius: BUTTON_SIZE / 2 },
  dark: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  gradient: { flex: 1, borderRadius: BUTTON_SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.92 }] },
  disabled: { opacity: 0.4 },
});
