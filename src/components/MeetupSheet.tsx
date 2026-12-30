import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BottomSheet, SheetHeader } from './BottomSheet';
import { Button, Field, SingleChoice } from './ui';

import { bookedSlots, overlaps, startTimes } from '@/domain/meetups';
import type { Match } from '@/domain/types';
import { formatClock, formatDay } from '@/lib/time';
import { useSquad } from '@/state/SquadContext';
import { colors } from '@/theme';

const DAYS = ['0', '1', '2', '3', '4', '5', '6'] as const;
const DURATIONS = ['1', '2', '3'] as const;
const HOUR = 3_600_000;
const TIME_WIDTH = 76;
const TIME_GAP = 8;

interface Props {
  visible: boolean;
  match: Match;
  onClose: () => void;
}

export function MeetupSheet({ visible, match, onClose }: Props) {
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <MeetupForm match={match} onClose={onClose} />
    </BottomSheet>
  );
}

function MeetupForm({ match, onClose }: Omit<Props, 'visible'>) {
  const { state, actions } = useSquad();
  const [now] = useState(() => Date.now());
  // Kurz vor Mitternacht hat der heutige Tag keine freie Zeit mehr.
  const days = DAYS.filter((day) => startTimes(Number(day), now).length > 0);
  const [day, setDay] = useState<(typeof DAYS)[number]>(days[0] ?? '1');
  const [hours, setHours] = useState<(typeof DURATIONS)[number]>('2');
  const [picked, setPicked] = useState<number | null>(null);

  const timeList = useRef<ComponentRef<typeof ScrollView>>(null);

  const booked = bookedSlots(state.meetups, match);
  const times = startTimes(Number(day), now);
  const slotFor = (startsAt: number) => ({ startsAt, endsAt: startsAt + Number(hours) * HOUR });
  const isFree = (startsAt: number) => !booked.some((slot) => overlaps(slot, slotFor(startsAt)));
  // Der Abend ist die übliche Zeit, also dorthin scrollen statt bei 0 Uhr anzufangen.
  const evening = Math.max(0, times.findIndex((time) => new Date(time).getHours() >= 17));
  const selected = picked !== null && times.includes(picked) && isFree(picked) ? picked : null;

  return (
    <>
      <SheetHeader title="Wann wollt ihr zocken?" />
      <SingleChoice
        label="Tag"
        options={days}
        value={day}
        onChange={(next) => {
          setDay(next);
          setPicked(null);
        }}
        format={(option) => formatDay(startTimes(Number(option), now)[0] ?? now, now)}
      />
      <Field label="Uhrzeit">
        <ScrollView
          key={day}
          ref={timeList}
          horizontal
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={() => timeList.current?.scrollTo({ x: evening * (TIME_WIDTH + TIME_GAP), animated: false })}
          contentContainerStyle={styles.times}
        >
          {times.map((time) => {
            const free = isFree(time);
            const active = time === selected;
            return (
              <Pressable
                key={time}
                disabled={!free}
                onPress={() => setPicked(time)}
                style={[styles.time, active && styles.timeActive, !free && styles.timeTaken]}
                accessibilityRole="radio"
                accessibilityState={{ checked: active, disabled: !free }}
                accessibilityLabel={free ? formatClock(time) : `${formatClock(time)}, schon vergeben`}
              >
                <Text style={[styles.timeText, !free && styles.timeTextTaken]}>{formatClock(time)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        {times.some((time) => !isFree(time)) && (
          <Text style={styles.hint}>Durchgestrichen: Da ist einer von euch schon verabredet.</Text>
        )}
      </Field>
      <SingleChoice
        label="Wie lange?"
        options={DURATIONS}
        value={hours}
        onChange={setHours}
        format={(option) => (option === '1' ? '1 Stunde' : `${option} Stunden`)}
      />
      <View style={styles.footer}>
        <Text style={styles.hint}>
          Nach der Zusage gehört die Zeit euch. Andere können dann nichts mit euch ausmachen, und während ihr spielt, sind
          eure anderen Chats pausiert.
        </Text>
        <Button
          label={selected === null ? 'Uhrzeit auswählen' : `${formatDay(selected, now)}, ${formatClock(selected)} Uhr vorschlagen`}
          disabled={selected === null}
          onPress={() => {
            if (selected === null) return;
            onClose();
            void actions.proposeMeetup(match.id, slotFor(selected));
          }}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  times: { gap: TIME_GAP },
  time: {
    width: TIME_WIDTH,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  timeActive: { borderColor: colors.purple, backgroundColor: 'rgba(139,92,246,0.32)' },
  timeTaken: { backgroundColor: 'transparent', borderColor: colors.surface },
  timeText: { color: colors.text, fontSize: 16, fontWeight: '700' },
  timeTextTaken: { color: colors.textMuted, textDecorationLine: 'line-through' },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  footer: { gap: 14 },
});
