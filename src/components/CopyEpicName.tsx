import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { tapFeedback } from '@/lib/haptics';
import { useToast } from '@/state/ToastContext';
import { colors } from '@/theme';

/** Zeigt den Epic-Namen, ein Tipp kopiert ihn. */
export function CopyEpicName({ epicName }: { epicName: string }) {
  const showToast = useToast();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await Clipboard.setStringAsync(epicName);
    } catch {
      showToast('Kopieren hat nicht geklappt.', 'error');
      return;
    }
    tapFeedback();
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Pressable
      onPress={copy}
      style={({ pressed }) => [styles.box, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`Epic-Name ${epicName} kopieren`}
    >
      <View style={styles.texts}>
        <Text style={styles.label}>Epic-Name</Text>
        <Text style={styles.name} numberOfLines={1}>
          {epicName}
        </Text>
      </View>
      <View style={styles.action}>
        <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={18} color={copied ? colors.success : colors.text} />
        <Text style={styles.actionText}>{copied ? 'Kopiert' : 'Kopieren'}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    alignSelf: 'stretch',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.7 },
  texts: { flex: 1 },
  label: { color: colors.textMuted, fontSize: 13 },
  name: { color: colors.text, fontSize: 18, fontWeight: '700' },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionText: { color: colors.text, fontSize: 14, fontWeight: '600' },
});
