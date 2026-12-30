import { Ionicons } from '@expo/vector-icons';
import { usePathname } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToastData } from '@/state/ToastContext';
import type { ToastTone } from '@/state/ToastContext';
import { accentText, colors } from '@/theme';

const TONES = {
  success: { icon: 'checkmark-circle', color: colors.success },
  info: { icon: 'information-circle', color: accentText },
  error: { icon: 'alert-circle', color: '#F87171' },
} as const satisfies Record<ToastTone, { icon: string; color: string }>;

export function ToastHost() {
  const toast = useToastData();
  const insets = useSafeAreaInsets();
  // Auf dem Deck unter Logo und Filter, sonst über dem Seitentitel, damit nichts Wichtiges verdeckt ist.
  const offset = usePathname() === '/' ? 60 : 6;
  return (
    <View style={[styles.host, { top: insets.top + offset }]} pointerEvents="none">
      {toast && (
        <Animated.View
          key={toast.id}
          entering={FadeInUp.duration(200)}
          exiting={FadeOutUp.duration(160)}
          style={styles.toast}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Ionicons name={TONES[toast.tone].icon} size={22} color={TONES[toast.tone].color} />
          <Text style={styles.text}>{toast.text}</Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 16, right: 16, zIndex: 100, alignItems: 'center' },
  toast: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: 480,
  },
  text: { color: colors.text, fontSize: 14, fontWeight: '600', lineHeight: 20, flexShrink: 1 },
});
