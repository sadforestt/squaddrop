import {
  createMockIncoming,
  createMockMatches,
  createMockMeetups,
  createMockMessages,
  mockDeckIds,
  mockEpicNames,
  mockPlayers,
  mockProfile,
} from './mockData';
import type { SquadRepository } from './repository';

import type { Match, SquadRequest } from '@/domain/types';

let counter = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now()}-${++counter}`;

function createMatch(request: SquadRequest): Match {
  const epicName = mockEpicNames[request.playerId];
  if (!epicName) throw new Error(`Kein Epic-Name für ${request.playerId}`);
  // Feste ID pro Spieler, damit doppeltes Annehmen kein zweites Match erzeugt.
  return { id: `match-${request.playerId}`, playerId: request.playerId, epicName, partnerBusy: [], createdAt: Date.now() };
}

export const mockRepository: SquadRepository = {
  isDemo: true,
  subscribe: () => () => {},
  async loadSnapshot() {
    return {
      profile: mockProfile,
      players: mockPlayers,
      deckIds: mockDeckIds,
      incoming: createMockIncoming(),
      sent: [],
      matches: createMockMatches(),
      messages: createMockMessages(),
      meetups: createMockMeetups(),
    };
  },
  async sendRequest(playerId) {
    return { id: nextId('req-out'), playerId, createdAt: Date.now() };
  },
  async withdrawRequest() {},
  async skipPlayer() {},
  async undoSkip() {},
  async restoreSkips() {},
  async reportPlayer() {},
  async blockPlayer() {},
  async acceptRequest(request) {
    return createMatch(request);
  },
  async declineRequest() {},
  async sendMessage(matchId, text) {
    return { id: nextId('msg'), matchId, sender: 'me', text, createdAt: Date.now() };
  },
  async proposeMeetup(matchId, slot) {
    return { id: nextId('meetup'), matchId, proposer: 'me', status: 'pending', ...slot, createdAt: Date.now() };
  },
  async respondMeetup(meetup, accept) {
    return { ...meetup, status: accept ? 'accepted' : 'declined' };
  },
  async cancelMeetup(meetup) {
    return { ...meetup, status: meetup.status === 'accepted' ? 'cancelled' : 'withdrawn' };
  },
  async simulateMeetupAcceptance(meetup) {
    return { ...meetup, status: 'accepted' };
  },
  async saveProfile(profile) {
    return profile;
  },
  async simulateAcceptance(request) {
    return createMatch(request);
  },
};
