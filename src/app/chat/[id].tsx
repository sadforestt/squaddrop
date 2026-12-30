import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CopyEpicName } from '@/components/CopyEpicName';
import { MeetupCard } from '@/components/MeetupCard';
import { MeetupSheet } from '@/components/MeetupSheet';
import { SafetySheet } from '@/components/SafetySheet';
import { Avatar, Button, EmptyState } from '@/components/ui';
import { chatPause, currentMeetup } from '@/domain/meetups';
import { playerName } from '@/domain/types';
import { formatClock } from '@/lib/time';
import { useKeyboardVisible } from '@/lib/useKeyboardVisible';
import { useNow } from '@/lib/useNow';
import { useSquad } from '@/state/SquadContext';
import { colors } from '@/theme';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const { state, actions } = useSquad();
  const [draft, setDraft] = useState('');
  const now = useNow();
  const [meetupOpen, setMeetupOpen] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);

  const match = state.matches.find((entry) => entry.id === id);
  const player = match && state.playersById[match.playerId];
  // Die Liste ist umgedreht, darum steht die neueste Nachricht vorne.
  const messages = useMemo(
    () => state.messages.filter((message) => message.matchId === id).reverse(),
    [state.messages, id],
  );

  // Ob der andere inzwischen verplant ist, meldet der Server nicht von sich aus.
  useEffect(() => actions.refresh(), [actions, meetupOpen]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/chat'));

  if (!match || !player) {
    if (state.status === 'loading') return null;
    return (
      <EmptyState
        icon="chatbubble-outline"
        title="Chat nicht gefunden"
        text="Schreiben könnt ihr erst nach einem Match."
        action={<Button label="Zu deinen Chats" onPress={() => router.replace('/chat')} />}
      />
    );
  }

  const meetup = currentMeetup(state.meetups, match.id, now);
  const pause = chatPause(state.meetups, match, now);
  const text = draft.trim();
  const send = async () => {
    if (!text) return;
    setDraft('');
    const sent = await actions.sendMessage(match.id, text);
    if (!sent) setDraft((current) => current || text);
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={goBack} hitSlop={8} style={styles.back} accessibilityRole="button" accessibilityLabel="Zurück">
            <Ionicons name="chevron-back" size={26} color={colors.text} />
          </Pressable>
          <Avatar imageKey={player.imageKey} size={42} />
          <View style={styles.headerTexts}>
            <Text style={styles.title} numberOfLines={1}>
              {playerName(player)}
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {player.squadSize} • {player.buildMode} • {player.platform}
            </Text>
          </View>
          <Pressable
            onPress={() => setSafetyOpen(true)}
            hitSlop={8}
            style={styles.more}
            accessibilityRole="button"
            accessibilityLabel="Melden oder blockieren"
          >
            <Ionicons name="ellipsis-horizontal" size={22} color={colors.text} />
          </Pressable>
        </View>
        <CopyEpicName epicName={match.epicName} />
        {meetup ? (
          <MeetupCard meetup={meetup} now={now} onPropose={() => setMeetupOpen(true)} />
        ) : (
          <Button compact variant="secondary" icon="calendar-outline" label="Verabreden" onPress={() => setMeetupOpen(true)} />
        )}
      </View>

      {messages.length === 0 ? (
        <EmptyState icon="hand-right-outline" title="Ihr seid ein Match" text="Schreib kurz, wann du zocken willst." />
      ) : (
        <FlatList
          inverted
          data={messages}
          keyExtractor={(message) => message.id}
          contentContainerStyle={styles.messages}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const mine = item.sender === 'me';
            return (
              <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                <Text style={styles.messageText}>{item.text}</Text>
                <Text style={[styles.time, mine && styles.timeMine]}>{formatClock(item.createdAt)}</Text>
              </View>
            );
          }}
        />
      )}

      {pause ? (
        <View style={[styles.paused, { paddingBottom: insets.bottom + 16 }]}>
          <Ionicons name="game-controller" size={22} color={colors.textMuted} />
          <Text style={styles.pausedText}>
            {pause.who === 'me' ? 'Du spielst gerade mit jemand anderem.' : `${match.epicName} spielt gerade.`} Schreiben
            geht wieder ab {formatClock(pause.until)} Uhr.
          </Text>
        </View>
      ) : (
        <View style={[styles.composer, { paddingBottom: (keyboardVisible ? 0 : insets.bottom) + 10 }]}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Nachricht schreiben"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            multiline
            maxLength={500}
            accessibilityLabel="Nachricht"
          />
          <Pressable
            onPress={() => void send()}
            disabled={!text}
            style={({ pressed }) => [styles.send, pressed && styles.pressed, !text && styles.disabled]}
            accessibilityRole="button"
            accessibilityLabel="Senden"
          >
            <Ionicons name="send" size={20} color={colors.text} />
          </Pressable>
        </View>
      )}
      <MeetupSheet visible={meetupOpen} match={match} onClose={() => setMeetupOpen(false)} />
      <SafetySheet visible={safetyOpen} player={player} onClose={() => setSafetyOpen(false)} onBlocked={goBack} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: 16, paddingBottom: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: colors.surface },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { width: 36, height: 44, justifyContent: 'center' },
  more: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTexts: { flex: 1 },
  title: { color: colors.text, fontSize: 17, fontWeight: '700' },
  subtitle: { color: colors.textMuted, fontSize: 13 },
  messages: { padding: 16, gap: 8 },
  bubble: { maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18, gap: 2 },
  mine: { alignSelf: 'flex-end', backgroundColor: '#6D4AD9', borderBottomRightRadius: 5 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderBottomLeftRadius: 5 },
  messageText: { color: colors.text, fontSize: 16, lineHeight: 22 },
  time: { color: colors.textMuted, fontSize: 12, alignSelf: 'flex-end' },
  timeMine: { color: '#E4DBFF' },
  paused: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.surface },
  pausedText: { flex: 1, color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.surface },
  input: { flex: 1, minHeight: 46, maxHeight: 120, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, borderRadius: 23, backgroundColor: colors.surface, color: colors.text, fontSize: 16 },
  send: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purple },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
});
