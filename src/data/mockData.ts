import type { ChatMessage, Match, Meetup, Player, SquadRequest, UserProfile } from '@/domain/types';

const MINUTE = 60_000;
const ago = (minutes: number) => Date.now() - minutes * MINUTE;

export const mockPlayers: Player[] = [
  { id: 'p01', imageKey: 'p01', tag: 4821, squadSize: 'Trio', buildMode: 'Zero Build', platform: 'PC', region: 'EU', ageGroup: '21–24', hasMic: true, playStyle: 'Taktisch', activeTimes: 'Mo bis Do ab 20 Uhr', bio: 'Suche zwei Leute für entspannte Abendrunden. Ich mache Calls, ihr macht die Kills.' },
  { id: 'p02', imageKey: 'p02', tag: 1177, squadSize: 'Duo', buildMode: 'Battle Royale', platform: 'PlayStation', region: 'EU', ageGroup: '18–20', hasMic: true, playStyle: 'Aggressiv', activeTimes: 'Täglich ab 17 Uhr', bio: 'Heiße Landung oder gar nicht. Wer mit mir springt, braucht gute Nerven.' },
  { id: 'p03', imageKey: 'p03', tag: 9034, squadSize: 'Squad', buildMode: 'Zero Build', platform: 'Xbox', region: 'EU', ageGroup: '25–29', hasMic: false, playStyle: 'Entspannt', activeTimes: 'Am Wochenende', bio: 'Kein Mikro, weil das Baby schläft. Pinge dafür wie ein Weltmeister.' },
  { id: 'p04', imageKey: 'p04', tag: 2560, squadSize: 'Trio', buildMode: 'Ranked', platform: 'PC', region: 'EU', ageGroup: '21–24', hasMic: true, playStyle: 'Kompetitiv', activeTimes: 'Di, Do und So ab 19 Uhr', bio: 'Diamant 2, will diese Season Elite schaffen. Rotationen sitzen, Aim ist okay.' },
  { id: 'p05', imageKey: 'p05', tag: 7318, squadSize: 'Duo', buildMode: 'Zero Build', platform: 'Switch', region: 'EU', ageGroup: '30+', hasMic: true, playStyle: 'Entspannt', activeTimes: 'Abends nach 21 Uhr', bio: 'Feierabendspieler. Zwei, drei Runden, dabei bisschen quatschen, dann ab ins Bett.' },
  { id: 'p06', imageKey: 'p06', tag: 6642, squadSize: 'Squad', buildMode: 'Battle Royale', platform: 'PlayStation', region: 'Naher Osten', ageGroup: '18–20', hasMic: true, playStyle: 'Aggressiv', activeTimes: 'Freitag und Samstag nachts', bio: 'Ich pushe alles, was sich bewegt. Suche ein Squad, das mitzieht.' },
  { id: 'p07', imageKey: 'p07', tag: 3095, squadSize: 'Trio', buildMode: 'Zero Build', platform: 'Mobile', region: 'EU', ageGroup: '18–20', hasMic: false, playStyle: 'Taktisch', activeTimes: 'Nachmittags', bio: 'Spiele am Handy, treffe trotzdem. Schreib mir einfach im Chat.' },
  { id: 'p08', imageKey: 'p08', tag: 5209, squadSize: 'Duo', buildMode: 'Ranked', platform: 'PC', region: 'NA-Ost', ageGroup: '25–29', hasMic: true, playStyle: 'Kompetitiv', activeTimes: 'Ab 22 Uhr deutscher Zeit', bio: 'Wohne gerade in Boston und suche deutschsprachige Mates für Ranked.' },
  { id: 'p09', imageKey: 'p09', tag: 8456, squadSize: 'Squad', buildMode: 'Zero Build', platform: 'Xbox', region: 'EU', ageGroup: '21–24', hasMic: true, playStyle: 'Entspannt', activeTimes: 'Mittwochs und am Wochenende', bio: 'Quests, Quatsch und ab und zu ein Sieg. Tilt gibt es bei mir nicht.' },
  { id: 'p10', imageKey: 'p10', tag: 1903, squadSize: 'Duo', buildMode: 'Zero Build', platform: 'PC', region: 'EU', ageGroup: '21–24', hasMic: true, playStyle: 'Aggressiv', activeTimes: 'Täglich ab 18 Uhr', bio: 'Mein Duo hat aufgehört. Wer übernimmt?' },
  { id: 'p11', imageKey: 'p11', tag: 4477, squadSize: 'Trio', buildMode: 'Battle Royale', platform: 'PlayStation', region: 'EU', ageGroup: '25–29', hasMic: true, playStyle: 'Taktisch', activeTimes: 'Werktags ab 20 Uhr', bio: 'Wir sind schon zu zweit und suchen noch jemanden, der bauen kann.' },
  { id: 'p12', imageKey: 'p12', tag: 7781, squadSize: 'Squad', buildMode: 'Ranked', platform: 'Xbox', region: 'EU', ageGroup: '18–20', hasMic: false, playStyle: 'Kompetitiv', activeTimes: 'Sonntags ab 14 Uhr', bio: 'Höre alles, rede wenig. Platin 3 und auf dem Weg nach oben.' },
];

/** Liegt später nur auf dem Server. Der Client bekommt den Namen erst beim Match. */
export const mockEpicNames: Record<string, string> = {
  p01: 'NachtFalke_21', p02: 'PixelMiezeTTV', p03: 'LeiserPapa88', p04: 'RotorKalle',
  p05: 'FeierabendFinn', p06: 'GlutHerz_X', p07: 'DaumenProfi', p08: 'BostonBiene',
  p09: 'KnudderBot', p10: 'DuoGesucht99', p11: 'GelbeGefahr_', p12: 'StummerJaeger',
};

export const mockDeckIds = ['p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p07', 'p08', 'p09'];

export const createMockIncoming = (): SquadRequest[] => [
  { id: 'req-in-1', playerId: 'p10', createdAt: ago(12) },
  { id: 'req-in-2', playerId: 'p11', createdAt: ago(95) },
];

export const createMockMatches = (): Match[] => [
  { id: 'match-p12', playerId: 'p12', epicName: 'StummerJaeger', partnerBusy: [], createdAt: ago(60 * 26) },
];

export const createMockMessages = (): ChatMessage[] => [
  { id: 'msg-1', matchId: 'match-p12', sender: 'them', text: 'Hey, Sonntag Ranked?', createdAt: ago(60 * 25) },
  { id: 'msg-2', matchId: 'match-p12', sender: 'me', text: 'Klar, ab 14 Uhr passt.', createdAt: ago(60 * 25 - 4) },
  { id: 'msg-3', matchId: 'match-p12', sender: 'them', text: 'Top, ich lade dich dann ein.', createdAt: ago(60 * 24) },
];

/** Morgen um 17:30 Uhr, damit man das Annehmen gleich ausprobieren kann. */
export const createMockMeetups = (): Meetup[] => {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  start.setHours(17, 30, 0, 0);
  const startsAt = start.getTime();
  return [
    { id: 'meetup-1', matchId: 'match-p12', proposer: 'them', status: 'pending', startsAt, endsAt: startsAt + 120 * MINUTE, createdAt: ago(5) },
  ];
};

export const mockProfile: UserProfile = {
  epicName: 'DemoFuchs',
  platform: 'PC',
  squadSize: 'Trio',
  buildMode: 'Zero Build',
  region: 'EU',
  hasMic: true,
  playStyle: 'Entspannt',
  ageGroup: '21–24',
  activeTimes: '',
  bio: '',
};
