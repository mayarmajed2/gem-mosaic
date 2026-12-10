import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveVisitorPhase,
  buildHumanRecommendation,
  buildLivingDnaWhisper,
  parseStopCheckInParam,
  parseTicketEntryParams,
} from './journey-state';
import type { Journey, JourneyStop } from '@workspace/api-client-react';

const MOCK_STOP = {
  stopId: 'khufu-boats-museum',
  order: 2,
  estimatedMinutes: 20,
  walkingMinutesFromPrev: 4,
  role: 'your_moment',
  assignedToMember: 'Adam',
  whyRecommended: 'Built for engineering minds.',
  status: 'current',
  fascinated: false,
  deepDiveOpened: false,
  lookUpDone: false,
  stop: {
    id: 'khufu-boats-museum',
    name: "Khufu's Solar Boat",
    arabicName: 'مركب خوفو الشمسي',
    zone: 'West Pavilion',
  },
  memberPerspectives: [{ memberName: 'Adam', dimension: 'engineeringInnovation' }],
} as unknown as JourneyStop;

const MOCK_GROUP_JOURNEY = {
  id: 'jrn_1',
  mode: 'group',
  members: [{ name: 'John' }, { name: 'Adam' }],
} as unknown as Journey;

test('resolveVisitorPhase prioritizes replanning > comfort > completion > manual phase', () => {
  assert.equal(
    resolveVisitorPhase({
      currentStop: MOCK_STOP,
      manualPhase: 'walking',
      justCompletedStop: null,
      comfortActive: false,
      replanNotice: 'Route shortened by 20 min',
      hasDetourOffer: false,
    }),
    'replanning',
  );

  assert.equal(
    resolveVisitorPhase({
      currentStop: MOCK_STOP,
      manualPhase: 'discovery',
      justCompletedStop: null,
      comfortActive: true,
      replanNotice: null,
      hasDetourOffer: false,
    }),
    'comfort',
  );

  assert.equal(
    resolveVisitorPhase({
      currentStop: MOCK_STOP,
      manualPhase: 'walking',
      justCompletedStop: MOCK_STOP,
      comfortActive: false,
      replanNotice: null,
      hasDetourOffer: false,
    }),
    'completion',
  );

  assert.equal(
    resolveVisitorPhase({
      currentStop: MOCK_STOP,
      manualPhase: 'arrival',
      justCompletedStop: null,
      comfortActive: false,
      replanNotice: null,
      hasDetourOffer: false,
    }),
    'arrival',
  );
});

test('buildHumanRecommendation reflects group Crossroads and Your Moment without raw scores', () => {
  const yourMomentText = buildHumanRecommendation(MOCK_STOP, MOCK_GROUP_JOURNEY, false);
  assert.ok(yourMomentText.includes('Adam'));
  assert.ok(!yourMomentText.includes('%'));

  const crossroadsStop = { ...MOCK_STOP, role: 'crossroads' } as unknown as JourneyStop;
  const sharedText = buildHumanRecommendation(crossroadsStop, MOCK_GROUP_JOURNEY, false);
  assert.ok(sharedText.toLowerCase().includes('shared discovery'));
});

test('buildLivingDnaWhisper produces natural language EN and AR messages', () => {
  const en = buildLivingDnaWhisper('Ancient Engineering', 'الهندسة القديمة', "Khufu's Boat", 'مركب خوفو', false, false);
  assert.ok(en.includes('ancient engineering'));
  assert.ok(en.includes("Khufu's Boat"));

  const ar = buildLivingDnaWhisper('Ancient Engineering', 'الهندسة القديمة', null, null, true, true);
  assert.ok(ar.includes('عائلتك'));
  assert.ok(ar.includes('الهندسة القديمة'));
});

test('parseTicketEntryParams detects physical QR and digital e-ticket query parameters', () => {
  const qr = parseTicketEntryParams('?ticket=qr&mode=group&gate=gate-2');
  assert.equal(qr.fromTicket, true);
  assert.equal(qr.ticketType, 'physical');
  assert.equal(qr.suggestedMode, 'group');
  assert.equal(qr.gateHint, 'gate-2');

  const digital = parseTicketEntryParams('?ticket=digital&mode=solo');
  assert.equal(digital.fromTicket, true);
  assert.equal(digital.ticketType, 'digital');
  assert.equal(digital.suggestedMode, 'solo');

  const plain = parseTicketEntryParams('');
  assert.equal(plain.fromTicket, false);
  assert.equal(plain.ticketType, null);
});

test('parseStopCheckInParam parses gallery plaque QR stop check-ins', () => {
  assert.equal(parseStopCheckInParam('?stop=khufu-boats-museum'), 'khufu-boats-museum');
  assert.equal(parseStopCheckInParam('?checkin=tutankhamun-galleries'), 'tutankhamun-galleries');
  assert.equal(parseStopCheckInParam(''), null);
});
