import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from './ui';

import type { Player } from '@/domain/types';
import { colors } from '@/theme';

interface Props {
  player: Player;
  title: string;
  subtitle: string;
  meta?: string;
  /** Buttons unter der Zeile. */
  footer?: ReactNode;
  children?: ReactNode;
}

export function PlayerRow({ player, title, subtitle, meta, footer, children }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.main}>
        <Avatar imageKey={player.imageKey} size={60} />
        <View style={styles.texts}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {meta && <Text style={styles.meta}>{meta}</Text>}
          </View>
          <Text style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>
          {children}
        </View>
      </View>
      {footer && <View style={styles.footer}>{footer}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 16, gap: 14 },
  main: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  texts: { flex: 1, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  title: { flex: 1, color: colors.text, fontSize: 17, fontWeight: '700' },
  meta: { color: colors.textMuted, fontSize: 13 },
  subtitle: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  footer: { flexDirection: 'row', gap: 10 },
});
