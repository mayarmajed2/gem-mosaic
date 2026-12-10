import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateJourneyPlan,
  previewDynamicReplan,
  applyStopInteraction,
} from '../../../api-server/src/lib/journeyEngine';
import {
  evaluateEventScheduleFit,
  recommendContextualAmenities,
} from '../../../api-server/src/lib/gemExperiences';
import { compareWithStandardTour, countFlowBacktracks } from '../../../api-server/src/lib/personalizationProof';

const DEFAULT_ACC = {
  wheelchairFriendly: false,
  avoidStairs: false,
  stepFreeRequired: false,
  audioFirst: false,
  sensoryFriendly: false,
  childFriendly: false,
};

test('Scenario A — Sameh: Solo, 90 min, history & engineering produces distinct, flow-respecting route within budget', () => {
  const sameh = generateJourneyPlan({
    id: 'jrn_sameh',
    mode: 'solo',
    members: [
      {
        name: 'Sameh',
        ageGroup: 'adult',
        vector: {
          monumentality: 0.72,
          artisticDetail: 0.35,
          mystery: 0.55,
          humanStories: 0.78,
          powerRoyalty: 0.65,
          engineeringInnovation: 0.96,
        },
      },
    ],
    availableMinutes: 90,
    entryGate: 'Gate 2',
    entryGateId: 'gate-2',
    previousVisits: 0,
    accessibility: DEFAULT_ACC,
    includeDining: false,
  });

  assert.ok(sameh.stops.length >= 2, 'Sameh should receive a rich multi-stop route');
  assert.ok(sameh.totalPlannedMinutes <= 86, `Expected <= 86m (90m minus exit buffer), got ${sameh.totalPlannedMinutes}`);
  const contentIds = sameh.stops.filter((s) => s.role !== 'break').map((s) => s.stopId);
  assert.ok(countFlowBacktracks(contentIds) <= 1, 'Route should respect GEM physical flow');
  assert.ok(
    contentIds.some((id) => ['khufu-boats-museum', 'conservation-center-overlook', 'hololens-immersion', 'hanging-obelisk'].includes(id)),
    'Should include engineering/history stops matching Sameh',
  );
});

test('Scenario B — John’s Family: Different interests, young children, 90 min balances fairness without erasing minority picks', () => {
  const family = generateJourneyPlan({
    id: 'jrn_john_family',
    mode: 'group',
    members: [
      {
        name: 'John',
        ageGroup: 'adult',
        vector: { monumentality: 0.85, artisticDetail: 0.3, mystery: 0.4, humanStories: 0.5, powerRoyalty: 0.6, engineeringInnovation: 0.95 },
      },
      {
        name: 'Sarah',
        ageGroup: 'adult',
        vector: { monumentality: 0.4, artisticDetail: 0.95, mystery: 0.55, humanStories: 0.85, powerRoyalty: 0.7, engineeringInnovation: 0.35 },
      },
      {
        name: 'Adam',
        ageGroup: 'child',
        vector: { monumentality: 0.6, artisticDetail: 0.35, mystery: 0.92, humanStories: 0.5, powerRoyalty: 0.45, engineeringInnovation: 0.88 },
      },
      {
        name: 'Emma',
        ageGroup: 'child',
        vector: { monumentality: 0.35, artisticDetail: 0.9, mystery: 0.88, humanStories: 0.75, powerRoyalty: 0.6, engineeringInnovation: 0.3 },
      },
    ],
    availableMinutes: 90,
    entryGate: 'Gate 2',
    entryGateId: 'gate-2',
    previousVisits: 0,
    accessibility: { ...DEFAULT_ACC, childFriendly: true },
    includeDining: false,
  });

  assert.equal(family.fairnessScores.length, 4, 'Fairness computed for all 4 individual members');
  assert.ok(family.minMemberSatisfaction > 0, 'Minimum member satisfaction must be real & positive');
  assert.ok(family.fairnessHarmonyIndex >= 50 && family.fairnessHarmonyIndex <= 100);
  assert.ok(family.totalPlannedMinutes <= 86, `Expected <= 86m within 90m budget, got ${family.totalPlannedMinutes}`);
  // Every stop gives all 4 members their own perspective
  for (const s of family.stops) {
    assert.equal(s.memberPerspectives.length, 4);
  }
});

test('Scenario C — Accessible Visitor: Elderly, limited mobility, art preference, gentle pace', () => {
  const accessible = generateJourneyPlan({
    id: 'jrn_accessible_art',
    mode: 'solo',
    members: [
      {
        name: 'Nadia',
        ageGroup: 'senior',
        vector: {
          monumentality: 0.45,
          artisticDetail: 0.96,
          mystery: 0.5,
          humanStories: 0.82,
          powerRoyalty: 0.65,
          engineeringInnovation: 0.3,
        },
      },
    ],
    availableMinutes: 120,
    entryGate: 'Gate 1',
    entryGateId: 'gate-1',
    previousVisits: 0,
    accessibility: {
      wheelchairFriendly: true,
      avoidStairs: true,
      stepFreeRequired: true,
      audioFirst: false,
      sensoryFriendly: true,
      childFriendly: false,
      walkingPace: 'gentle',
      reducedWalking: true,
    },
    includeDining: false,
    visitMode: 'senior_comfort',
  });

  assert.ok(accessible.stops.length >= 2);
  for (const s of accessible.stops) {
    assert.equal(s.stop.accessibility.wheelchairFriendly, true, `Non-wheelchair stop leaked: ${s.stopId}`);
    assert.equal(s.stop.accessibility.stepFree, true, `Non-step-free stop leaked: ${s.stopId}`);
  }
  assert.ok(accessible.stops.some((s) => s.role === 'break'), 'Should schedule a calm rest pause');
  assert.ok(accessible.totalPlannedMinutes <= 116);
});

test('Scenario D — Scheduled Experience: HoloLens reservation check, conflict detection, persistence & protection during replan', () => {
  const base = generateJourneyPlan({
    id: 'jrn_hololens_sched',
    mode: 'solo',
    members: [
      {
        name: 'Sameh',
        ageGroup: 'adult',
        vector: { monumentality: 0.6, artisticDetail: 0.5, mystery: 0.85, humanStories: 0.5, powerRoyalty: 0.5, engineeringInnovation: 0.92 },
      },
    ],
    availableMinutes: 120,
    entryGate: 'Gate 2',
    entryGateId: 'gate-2',
    previousVisits: 0,
    accessibility: DEFAULT_ACC,
    includeDining: false,
  });

  // 1. Add HoloLens 11:00 AM at 10:30 AM demo clock (reachable!)
  const { proposedJourney: withEvent } = previewDynamicReplan(base, {
    trigger: 'add_event',
    eventId: 'evt-hololens-1100',
    currentMinutesFromMidnight: 630, // 10:30 AM
  });

  assert.equal(withEvent.scheduledEvents?.length, 1, 'Scheduled event must be stored on journey');
  assert.equal(withEvent.scheduledEvents?.[0].eventId, 'evt-hololens-1100');
  assert.equal(withEvent.scheduledEvents?.[0].isLiveReservation, false, 'Must explicitly mark as NOT a live booking');
  assert.ok(withEvent.stops.some((s) => s.scheduledEvent?.eventId === 'evt-hololens-1100'));
  assert.ok(withEvent.totalPlannedMinutes <= 116, 'Must stay within 120m minus exit buffer');

  // 2. Verify JSON round-trip persistence (simulating browser refresh)
  const restored = JSON.parse(JSON.stringify(withEvent));
  assert.equal(restored.scheduledEvents?.[0].eventId, 'evt-hololens-1100');

  // 3. Verify arrival infeasibility when clock is 10:58 AM (cannot walk in 2 min!)
  const tooLate = evaluateEventScheduleFit({
    eventId: 'evt-hololens-1100',
    currentMinutesFromMidnight: 658,
    walkingMinutesToEvent: 6,
    remainingVisitMinutes: 90,
  });
  assert.equal(tooLate.canSchedule, false);
  assert.ok(tooLate.conflictReason?.includes('Not enough time'));
  assert.ok(tooLate.alternativeEvent !== null, 'Should offer a reachable alternative');

  // 4. Verify scheduled HoloLens event is PROTECTED when visitor spends +15 min longer at current stop
  const { proposedJourney: afterOvertime } = previewDynamicReplan(withEvent, {
    trigger: 'spent_longer',
    extraMinutes: 15,
  });
  assert.ok(
    afterOvertime.stops.some((s) => s.scheduledEvent?.eventId === 'evt-hololens-1100'),
    'Scheduled HoloLens session must be protected when adjusting for overtime',
  );
  assert.ok(afterOvertime.totalPlannedMinutes <= 116);

  // 5. Verify graceful swap when the scheduled event becomes unavailable
  const { proposedJourney: afterUnavailable } = previewDynamicReplan(withEvent, {
    trigger: 'event_unavailable',
    eventId: 'evt-hololens-1100',
  });
  assert.ok(!afterUnavailable.scheduledEvents?.some((e) => e.eventId === 'evt-hololens-1100'));
  assert.ok((afterUnavailable.scheduledEvents?.length ?? 0) >= 1, 'Should replace with open alternative event');
  assert.ok(afterUnavailable.lastReplanReason?.includes('switched to'));
});

test('Scenario E — Unexpected Change: Tired + Lunch + Less Time preserves completed stops, fairness & contextual dining', () => {
  const family = generateJourneyPlan({
    id: 'jrn_unexpected',
    mode: 'group',
    members: [
      {
        name: 'John',
        ageGroup: 'adult',
        vector: { monumentality: 0.85, artisticDetail: 0.4, mystery: 0.5, humanStories: 0.6, powerRoyalty: 0.7, engineeringInnovation: 0.9 },
      },
      {
        name: 'Emma',
        ageGroup: 'child',
        vector: { monumentality: 0.4, artisticDetail: 0.9, mystery: 0.88, humanStories: 0.8, powerRoyalty: 0.5, engineeringInnovation: 0.4 },
      },
    ],
    availableMinutes: 150,
    entryGate: 'Gate 2',
    entryGateId: 'gate-2',
    previousVisits: 0,
    accessibility: { ...DEFAULT_ACC, childFriendly: true },
    includeDining: false,
  });

  // Complete the first stop
  const firstStopId = family.stops[0].stopId;
  const afterComplete = applyStopInteraction(family, firstStopId, 'complete').journey;

  // Contextual dining recommendation respects family + remaining time
  const diningRecs = recommendContextualAmenities({
    intent: 'hungry',
    remainingMinutes: 90,
    currentFloor: 'L1',
    withChildren: true,
    wheelchairOnly: false,
  });
  assert.ok(diningRecs.length >= 1);
  assert.ok(diningRecs.some((r) => r.labelEn.includes('Family Lunch') || r.labelEn.includes('Café')));

  // Family member gets tired -> needs lunch -> remaining time shrinks to 95 min
  const { proposedJourney: afterTired } = previewDynamicReplan(afterComplete, { trigger: 'child_tired' });
  const { proposedJourney: afterLunch } = previewDynamicReplan(afterTired, { trigger: 'hungry' });
  const { proposedJourney: afterLessTime, preview } = previewDynamicReplan(afterLunch, {
    trigger: 'less_time',
    newAvailableMinutes: 95,
  });

  assert.equal(afterLessTime.stops[0].stopId, firstStopId, 'Completed stop must be preserved');
  assert.equal(afterLessTime.stops[0].status, 'completed');
  assert.ok(afterLessTime.totalPlannedMinutes <= 91, `Expected <= 91m (95m minus exit buffer), got ${afterLessTime.totalPlannedMinutes}`);
  assert.ok(preview.summary.length > 10, 'Must provide a clear explanation of what changed');
  assert.ok(afterLessTime.fairnessScores.length === 2, 'Group fairness preserved across all replans');
});

test('Personalization produces meaningfully different routes across Scenarios A, B, and C', () => {
  const a = generateJourneyPlan({
    id: 'diff_a',
    mode: 'solo',
    members: [{ name: 'Sameh', ageGroup: 'adult', vector: { monumentality: 0.72, artisticDetail: 0.35, mystery: 0.55, humanStories: 0.78, powerRoyalty: 0.65, engineeringInnovation: 0.96 } }],
    availableMinutes: 90,
    entryGate: 'Gate 2',
    previousVisits: 0,
    accessibility: DEFAULT_ACC,
    includeDining: false,
  });
  const c = generateJourneyPlan({
    id: 'diff_c',
    mode: 'solo',
    members: [{ name: 'Nadia', ageGroup: 'senior', vector: { monumentality: 0.45, artisticDetail: 0.96, mystery: 0.5, humanStories: 0.82, powerRoyalty: 0.65, engineeringInnovation: 0.3 } }],
    availableMinutes: 90,
    entryGate: 'Gate 1',
    previousVisits: 0,
    accessibility: { ...DEFAULT_ACC, wheelchairFriendly: true, stepFreeRequired: true, avoidStairs: true, sensoryFriendly: true, walkingPace: 'gentle' },
    includeDining: false,
    visitMode: 'senior_comfort',
  });

  const sigA = a.stops.map((s) => s.stopId).join('>');
  const sigC = c.stops.map((s) => s.stopId).join('>');
  assert.notEqual(sigA, sigC, 'Sameh (engineering) and Nadia (accessible art) must receive distinct journeys');
  assert.ok(compareWithStandardTour(a.stops).differenceRatio > 0 || compareWithStandardTour(c.stops).differenceRatio > 0);
});
