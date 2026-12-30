import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { memo, useState } from 'react';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ACTION_BAR_SPACE } from './SwipeActionBar';

import { getPlayerImage } from '@/data/playerImages';
import { playerName } from '@/domain/types';
import type { Player } from '@/domain/types';
import { tapFeedback } from '@/lib/haptics';
import { colors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const MAX_FONT_SCALE = 1.25;

function Tag({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.tag}>
      <Ionicons name={icon} size={14} color={colors.text} />
      <Text style={styles.tagText} maxFontSizeMultiplier={MAX_FONT_SCALE}>
        {label}
      </Text>
    </View>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel} maxFontSizeMultiplier={MAX_FONT_SCALE}>
        {label}
      </Text>
      <Text style={styles.detailValue} maxFontSizeMultiplier={MAX_FONT_SCALE}>
        {value}
      </Text>
    </View>
  );
}

/** Randlose Spielerkarte. Füllt ihr Elternelement komplett aus. */
export const PlayerCard = memo(function PlayerCard({ player }: { player: Player }) {
  const [expanded, setExpanded] = useState(false);
  const name = playerName(player);

  return (
    <View style={styles.card}>
      {/* Ohne pointerEvents="none" startet der Browser sein eigenes Bild-Drag und bricht den Swipe ab. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Image
          source={getPlayerImage(player.imageKey)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition="top"
          accessibilityLabel={`Avatar von ${name}`}
        />
      </View>
      <LinearGradient
        colors={['rgba(15,23,42,0.75)', 'rgba(15,23,42,0)']}
        style={styles.topScrim}
        pointerEvents="none"
      />
      <LinearGradient
        colors={['rgba(15,23,42,0)', 'rgba(15,23,42,0.78)', 'rgba(15,23,42,0.96)', colors.background]}
        locations={[0, 0.32, 0.68, 1]}
        style={styles.info}
        pointerEvents="box-none"
      >
        <View style={styles.titleRow}>
          <View style={styles.titleText}>
            <Text style={styles.name} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_SCALE}>
              {name}
            </Text>
            <Text style={styles.search} maxFontSizeMultiplier={MAX_FONT_SCALE}>
              Suche {player.squadSize} • {player.buildMode}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              tapFeedback();
              setExpanded((current) => !current);
            }}
            hitSlop={8}
            style={({ pressed }) => [styles.expand, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={expanded ? 'Weniger anzeigen' : 'Mehr anzeigen'}
            accessibilityState={{ expanded }}
          >
            <Ionicons name={expanded ? 'chevron-down' : 'information'} size={22} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.tags}>
          <Tag icon="hardware-chip-outline" label={player.platform} />
          <Tag icon="globe-outline" label={player.region} />
          <Tag icon="person-outline" label={player.ageGroup} />
          <Tag
            icon={player.hasMic ? 'mic' : 'mic-off'}
            label={player.hasMic ? 'Mikro an' : 'Kein Mikro'}
          />
        </View>

        {player.bio !== '' && <Text
          style={styles.bio}
          numberOfLines={expanded ? undefined : 2}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
        >
          „{player.bio}“
        </Text>}

        {expanded && (
          <View style={styles.details}>
            <Detail label="Spielstil" value={player.playStyle} />
            {player.activeTimes !== '' && <Detail label="Online" value={player.activeTimes} />}
          </View>
        )}
      </LinearGradient>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    flex: 1,
    width: '100%',
    borderRadius: 0,
    margin: 0,
    padding: 0,
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  topScrim: { position: 'absolute', top: 0, left: 0, right: 0, height: 170 },
  info: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 110,
    paddingHorizontal: 20,
    paddingBottom: ACTION_BAR_SPACE,
    gap: 12,
  },
  titleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  titleText: { flex: 1, gap: 2 },
  name: { color: colors.text, fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
  search: { color: colors.text, fontSize: 17, fontWeight: '600' },
  expand: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15,23,42,0.6)',
    borderWidth: 1,
    borderColor: 'rgba(248,250,252,0.35)',
  },
  pressed: { opacity: 0.6 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(51,65,85,0.8)',
  },
  tagText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  bio: { color: '#DCE4EF', fontSize: 15, lineHeight: 21 },
  details: { gap: 6 },
  detailRow: { flexDirection: 'row', gap: 12 },
  detailLabel: { width: 72, color: colors.textMuted, fontSize: 14 },
  detailValue: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '600' },
});
