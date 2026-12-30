import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { PlayerRow } from '@/components/PlayerRow';
import { EmptyState, Screen } from '@/components/ui';
import type { ChatMessage } from '@/domain/types';
import { formatAgo } from '@/lib/time';
import { useSquad } from '@/state/SquadContext';
import { colors } from '@/theme';

export default function ChatListScreen() {
  const router = useRouter();
  const { matches, messages, playersById } = useSquad().state;

  const chats = useMemo(() => {
    const lastByMatch = new Map<string, ChatMessage>();
    for (const message of messages) lastByMatch.set(message.matchId, message);
    return matches
      .map((match) => {
        const last = lastByMatch.get(match.id);
        return { match, last, sortKey: last?.createdAt ?? match.createdAt };
      })
      .sort((a, b) => b.sortKey - a.sortKey);
  }, [matches, messages]);

  return (
    <Screen title="Chat">
      <FlatList
        data={chats}
        keyExtractor={({ match }) => match.id}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={Separator}
        ListEmptyComponent={
          <EmptyState icon="chatbubbles-outline" title="Noch keine Chats" text="Nach einem Match könnt ihr euch hier schreiben." />
        }
        renderItem={({ item: { match, last, sortKey } }) => {
          const player = playersById[match.playerId];
          if (!player) return null;
          const preview = last ? `${last.sender === 'me' ? 'Du: ' : ''}${last.text}` : 'Neues Match, sag kurz Hallo.';
          return (
            <Pressable
              onPress={() => router.push({ pathname: '/chat/[id]', params: { id: match.id } })}
              style={({ pressed }) => pressed && styles.pressed}
              accessibilityRole="button"
              accessibilityLabel={`Chat mit ${match.epicName} öffnen`}
            >
              <PlayerRow player={player} title={match.epicName} subtitle={preview} meta={formatAgo(sortKey)} />
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  list: { flexGrow: 1, paddingHorizontal: 20 },
  separator: { height: 1, backgroundColor: colors.surface },
  pressed: { opacity: 0.6 },
});
