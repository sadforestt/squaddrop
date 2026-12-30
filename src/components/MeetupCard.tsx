import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from './ui';

import { isRunning } from '@/domain/meetups';
import type { Meetup } from '@/domain/types';
import { formatClock, formatDay } from '@/lib/time';
import { useSquad } from '@/state/SquadContext';
import { accentText, colors } from '@/theme';

function describe(meetup: Meetup, now: number): string {
  switch (meetup.status) {
    case 'accepted':
      return isRunning(meetup, now) ? 'Läuft gerade, viel Spaß!' : 'Abgemacht, die Zeit ist für euch reserviert.';
    case 'pending':
      return meetup.proposer === 'me' ? 'Dein Vorschlag, wartet auf Antwort.' : 'Neuer Vorschlag für dich.';
    case 'declined':
      return meetup.proposer === 'me' ? 'Wurde abgelehnt.' : 'Hast du abgelehnt.';
    case 'taken':
      return 'Die Zeit ist inzwischen vergeben.';
    default:
      return 'Abgesagt.';
  }
}

interface Props {
  meetup: Meetup;
  now: number;
  onPropose: () => void;
}

export function MeetupCard({ meetup, now, onPropose }: Props) {
  const { actions } = useSquad();
  const { simulateMeetupAcceptance } = actions;
  const accepted = meetup.status === 'accepted';
  const pending = meetup.status === 'pending';

  return (
    <View style={[styles.card, accepted && styles.accepted]}>
      <View style={styles.row}>
        <Ionicons name={accepted ? 'calendar' : 'calendar-outline'} size={24} color={accepted ? colors.success : accentText} />
        <View style={styles.texts}>
          <Text style={[styles.time, !accepted && !pending && styles.over]}>
            {formatDay(meetup.startsAt, now)}, {formatClock(meetup.startsAt)} bis {formatClock(meetup.endsAt)} Uhr
          </Text>
          <Text style={styles.status}>{describe(meetup, now)}</Text>
        </View>
      </View>
      <View style={styles.buttons}>
        {pending && meetup.proposer === 'them' && (
          <>
            <Button compact style={styles.grow} variant="secondary" label="Ablehnen" onPress={() => void actions.respondMeetup(meetup, false)} />
            <Button compact style={styles.grow} variant="secondary" label="Ändern" onPress={onPropose} />
            <Button compact style={styles.grow} label="Zusagen" onPress={() => void actions.respondMeetup(meetup, true)} />
          </>
        )}
        {pending && meetup.proposer === 'me' && (
          <>
            <Button compact style={styles.grow} variant="secondary" label="Zurücknehmen" onPress={() => void actions.cancelMeetup(meetup)} />
            {simulateMeetupAcceptance && (
              <Button compact style={styles.grow} variant="secondary" label="Test: Zusage" onPress={() => void simulateMeetupAcceptance(meetup)} />
            )}
          </>
        )}
        {accepted && (
          <Button compact style={styles.grow} variant="secondary" label="Absagen" onPress={() => void actions.cancelMeetup(meetup)} />
        )}
        {!pending && !accepted && <Button compact style={styles.grow} variant="secondary" label="Neue Zeit vorschlagen" onPress={onPropose} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 12, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  accepted: { borderColor: colors.success },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  texts: { flex: 1, gap: 2 },
  time: { color: colors.text, fontSize: 16, fontWeight: '700' },
  over: { color: colors.textMuted, textDecorationLine: 'line-through' },
  status: { color: colors.textMuted, fontSize: 14 },
  buttons: { flexDirection: 'row', gap: 8 },
  grow: { flex: 1 },
});
