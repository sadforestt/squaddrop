import type { Match, Meetup, TimeSlot } from './types';

export const overlaps = (a: TimeSlot, b: TimeSlot) => a.startsAt < b.endsAt && a.endsAt > b.startsAt;

export const isRunning = (slot: TimeSlot, now: number) => slot.startsAt <= now && slot.endsAt > now;

/** Die neueste Verabredung im Chat, solange sie noch etwas bedeutet. */
export function currentMeetup(meetups: Meetup[], matchId: string, now: number): Meetup | undefined {
  const relevant = meetups.filter(
    (meetup) =>
      meetup.matchId === matchId && meetup.endsAt > now && !(meetup.status === 'pending' && meetup.startsAt <= now),
  );
  return (
    relevant.find(({ status }) => status === 'accepted') ??
    relevant.reduce<Meetup | undefined>((latest, meetup) => (!latest || meetup.createdAt > latest.createdAt ? meetup : latest), undefined)
  );
}

/** Zeiten, zu denen einer von beiden schon fest verabredet ist. */
export const bookedSlots = (meetups: Meetup[], match: Match): TimeSlot[] => [
  ...meetups.filter(({ status }) => status === 'accepted'),
  ...match.partnerBusy,
];

/** Läuft gerade eine Verabredung mit jemand anderem? Dann ist dieser Chat pausiert. */
export function chatPause(meetups: Meetup[], match: Match, now: number): { until: number; who: 'me' | 'them' } | null {
  const mine = meetups.find((meetup) => meetup.status === 'accepted' && meetup.matchId !== match.id && isRunning(meetup, now));
  if (mine) return { until: mine.endsAt, who: 'me' };
  const theirs = match.partnerBusy.find((slot) => isRunning(slot, now));
  return theirs ? { until: theirs.endsAt, who: 'them' } : null;
}

/** Alle halben Stunden eines Tages, die noch in der Zukunft liegen. */
export function startTimes(dayOffset: number, now: number): number[] {
  const day = new Date(now);
  const times: number[] = [];
  for (let half = 0; half < 48; half += 1) {
    // Über Kalenderfelder gerechnet, damit die Zeitumstellung nichts verschiebt.
    const time = new Date(day.getFullYear(), day.getMonth(), day.getDate() + dayOffset, Math.floor(half / 2), (half % 2) * 30);
    if (time.getTime() > now) times.push(time.getTime());
  }
  return [...new Set(times)];
}

