import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FilterSheet } from '@/components/FilterSheet';
import { SwipeActionBar } from '@/components/SwipeActionBar';
import type { SwipeCardHandle } from '@/components/SwipeCard';
import { SwipeDeck } from '@/components/SwipeDeck';
import type { RestoredCard } from '@/components/SwipeDeck';
import { Button, EmptyState } from '@/components/ui';
import { countActiveFilters, EMPTY_FILTERS, matchesFilters } from '@/domain/filters';
import { isProfileComplete } from '@/domain/types';
import type { Player, SwipeDirection } from '@/domain/types';
import { tapFeedback } from '@/lib/haptics';
import { useSquad } from '@/state/SquadContext';
import { colors } from '@/theme';

export default function DiscoverScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { state, actions } = useSquad();
  const { deckIds, playersById, history } = state;
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [restored, setRestored] = useState<RestoredCard | null>(null);
  const deck = useRef<SwipeCardHandle>(null);

  const deckPlayers = useMemo(
    () => deckIds.map((id) => playersById[id]).filter((player): player is Player => player !== undefined),
    [deckIds, playersById],
  );
  const visiblePlayers = useMemo(
    () => deckPlayers.filter((player) => matchesFilters(player, filters)),
    [deckPlayers, filters],
  );
  const activeFilters = countActiveFilters(filters);

  const handleSwiped = useCallback(
    (playerId: string, direction: SwipeDirection) => {
      tapFeedback();
      setRestored(null);
      void actions.swipe(playerId, direction);
    },
    [actions],
  );

  const handleUndo = () => {
    const last = history.at(-1);
    const player = last && playersById[last.playerId];
    if (!last || !player) return;
    // Sonst käme die Karte zurück und bliebe trotzdem unsichtbar.
    if (!matchesFilters(player, filters)) setFilters(EMPTY_FILTERS);
    setRestored({ playerId: last.playerId, from: last.direction });
    void actions.undoSwipe();
  };

  const profileReady = isProfileComplete(state.profile);

  return (
    <View style={styles.screen}>
      {!profileReady ? (
        <EmptyState
          icon="person-circle-outline"
          title="Erst kurz dein Profil"
          text="Trag deinen Epic-Namen ein, dann geht es los. Andere sehen ihn erst nach einem Match."
          action={<Button label="Zum Profil" onPress={() => router.navigate('/profil')} />}
        />
      ) : visiblePlayers.length > 0 ? (
        <SwipeDeck ref={deck} players={visiblePlayers} restored={restored} returns={state.returns} onSwiped={handleSwiped} />
      ) : deckPlayers.length > 0 ? (
        <EmptyState
          icon="options-outline"
          title="Kein Treffer"
          text="Zu deinen Filtern passt gerade niemand."
          action={<Button label="Filter zurücksetzen" onPress={() => setFilters(EMPTY_FILTERS)} />}
        />
      ) : (
        <EmptyState
          icon="albums-outline"
          title="Du hast alle gesehen"
          text="Schau später noch mal rein oder check deine Anfragen."
          action={
            <Button
              label="Übersprungene zurückholen"
              variant="secondary"
              onPress={() => {
                setRestored(null);
                void actions.restoreSkipped();
              }}
            />
          }
        />
      )}

      <View style={[styles.header, { top: insets.top + 8 }]} pointerEvents="box-none">
        <Text style={styles.logo} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
          SQUADDROP
        </Text>
        <Pressable
          onPress={() => setSheetOpen(true)}
          hitSlop={6}
          style={({ pressed }) => [styles.filterPill, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={activeFilters > 0 ? `Filter, ${activeFilters} aktiv` : 'Filter'}
        >
          <Ionicons name="options" size={16} color={colors.text} />
          <Text style={styles.filterText} maxFontSizeMultiplier={1.2}>
            {activeFilters > 0 ? `Filter (${activeFilters})` : 'Filter'}
          </Text>
        </Pressable>
      </View>

      <SwipeActionBar
        canUndo={profileReady && history.length > 0}
        canSwipe={profileReady && visiblePlayers.length > 0}
        onUndo={handleUndo}
        onSkip={() => deck.current?.swipe('left')}
        onTeamUp={() => deck.current?.swipe('right')}
      />

      <FilterSheet
        visible={sheetOpen}
        filters={filters}
        players={deckPlayers}
        onApply={(next) => {
          setFilters(next);
          setSheetOpen(false);
        }}
        onClose={() => setSheetOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    position: 'absolute',
    left: 20,
    right: 16,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: { color: colors.text, fontSize: 22, fontWeight: '900', fontStyle: 'italic', letterSpacing: 0.5 },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    backgroundColor: 'rgba(15,23,42,0.7)',
    borderWidth: 1,
    borderColor: 'rgba(248,250,252,0.3)',
  },
  filterText: { color: colors.text, fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
