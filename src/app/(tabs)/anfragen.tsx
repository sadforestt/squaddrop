import { useRouter } from 'expo-router';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { PlayerRow } from '@/components/PlayerRow';
import { Button, EmptyState, Screen } from '@/components/ui';
import { isProfileComplete, playerName } from '@/domain/types';
import type { Match, Player, SquadRequest } from '@/domain/types';
import { formatAgo } from '@/lib/time';
import { useSquad } from '@/state/SquadContext';
import { useToast } from '@/state/ToastContext';
import { colors } from '@/theme';

type TabKey = 'incoming' | 'sent' | 'active';

const describe = (player: Player) =>
  `${player.squadSize} • ${player.buildMode} • ${player.platform} • ${player.hasMic ? 'Mikro an' : 'Kein Mikro'}`;

export default function RequestsScreen() {
  const router = useRouter();
  const { state, actions } = useSquad();
  const { simulateAcceptance } = actions;
  const showToast = useToast();
  const [tab, setTab] = useState<TabKey>('incoming');

  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: 'incoming', label: 'Eingehend', count: state.incoming.length },
    { key: 'sent', label: 'Gesendet', count: state.sent.length },
    { key: 'active', label: 'Aktiv', count: state.matches.length },
  ];

  const accept = (request: SquadRequest) => {
    if (isProfileComplete(state.profile)) {
      void actions.acceptRequest(request);
    } else {
      showToast('Trag erst deinen Epic-Namen ein.');
      router.navigate('/profil');
    }
  };

  const renderIncoming = (request: SquadRequest, player: Player) => (
    <PlayerRow
      player={player}
      title={playerName(player)}
      subtitle={describe(player)}
      meta={formatAgo(request.createdAt)}
      footer={
        <>
          <Button compact style={styles.grow} variant="secondary" label="Ablehnen" onPress={() => void actions.declineRequest(request)} />
          <Button compact style={styles.grow} label="Annehmen" onPress={() => accept(request)} />
        </>
      }
    >
      {player.bio !== '' && <Text style={styles.bio}>„{player.bio}“</Text>}
    </PlayerRow>
  );

  const renderSent = (request: SquadRequest, player: Player) => (
    <PlayerRow
      player={player}
      title={playerName(player)}
      subtitle={describe(player)}
      meta={formatAgo(request.createdAt)}
      footer={
        <View style={styles.sentFooter}>
          <Text style={styles.pending}>Wartet auf Antwort</Text>
          {simulateAcceptance && (
            <Pressable
              onPress={() => void simulateAcceptance(request)}
              hitSlop={8}
              style={({ pressed }) => [styles.testButton, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Text style={styles.testText}>Test: Annahme simulieren</Text>
            </Pressable>
          )}
        </View>
      }
    />
  );

  const renderActive = (match: Match, player: Player) => (
    <PlayerRow
      player={player}
      title={match.epicName}
      subtitle={`${playerName(player)}\n${player.squadSize} • ${player.buildMode}`}
      footer={
        <Button
          compact
          style={styles.grow}
          icon="chatbubble-ellipses"
          label="Zum Chat"
          onPress={() => router.push({ pathname: '/chat/[id]', params: { id: match.id } })}
        />
      }
    />
  );

  return (
    <Screen title="Anfragen">
      <View style={styles.tabs} accessibilityRole="tablist">
        {tabs.map(({ key, label, count }) => {
          const selected = key === tab;
          return (
            <Pressable
              key={key}
              onPress={() => setTab(key)}
              style={[styles.tab, selected && styles.tabSelected]}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
            >
              <Text style={[styles.tabText, selected && styles.tabTextSelected]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {count > 0 ? `${label} ${count}` : label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tab === 'incoming' && (
        <EntryList
          items={state.incoming}
          render={renderIncoming}
          empty={<EmptyState icon="mail-open-outline" title="Keine neuen Anfragen" text="Sobald dich jemand im Squad haben will, siehst du es hier." />}
        />
      )}
      {tab === 'sent' && (
        <EntryList
          items={state.sent}
          render={renderSent}
          empty={
            <EmptyState
              icon="paper-plane-outline"
              title="Noch nichts gesendet"
              text="Wisch beim Entdecken nach rechts, um jemanden anzufragen."
              action={<Button label="Spieler entdecken" onPress={() => router.navigate('/')} />}
            />
          }
        />
      )}
      {tab === 'active' && (
        <EntryList
          items={state.matches}
          render={renderActive}
          empty={<EmptyState icon="people-outline" title="Noch keine Mitspieler" text="Nimm eine Anfrage an, dann taucht ihr hier auf." />}
        />
      )}
    </Screen>
  );
}

interface EntryListProps<T> {
  items: T[];
  render: (item: T, player: Player) => ReactElement;
  empty: ReactElement;
}

function EntryList<T extends { id: string; playerId: string }>({ items, render, empty }: EntryListProps<T>) {
  const { playersById } = useSquad().state;
  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => {
        const player = playersById[item.playerId];
        return player ? render(item, player) : null;
      }}
      ItemSeparatorComponent={Separator}
      ListEmptyComponent={empty}
      contentContainerStyle={styles.list}
    />
  );
}

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', marginHorizontal: 20, padding: 4, borderRadius: 12, backgroundColor: colors.surface },
  tab: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  tabSelected: { backgroundColor: '#6D4AD9' },
  tabText: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  tabTextSelected: { color: colors.text },
  list: { flexGrow: 1, paddingHorizontal: 20, paddingVertical: 8 },
  separator: { height: 1, backgroundColor: colors.surface },
  grow: { flex: 1 },
  bio: { color: '#DCE4EF', fontSize: 14, lineHeight: 20 },
  sentFooter: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' },
  pending: { color: '#FBBF24', fontSize: 14, fontWeight: '600' },
  testButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.textMuted },
  testText: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  pressed: { opacity: 0.6 },
});
