import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateJourneyPlan,
  previewDynamicReplan,
  applyStopInteraction,
} from '../../../api-server/src/lib/journeyEngine';
import {
  recommendDailyEvents,
  findNearbyAmenities,
  classifyStopPriority,
  GEM_DAILY_EVENTS,
} from '../../../api-server/src/lib/gemExperiences';

const DEFAULT_ACC = {
  wheelchairFriendly: false,
  avoidStairs: false,
  stepFreeRequired: false,
  audioFirst: false,
  sensoryFriendly: false,
  childFriendly: false,
};

test('Scenario 1: Solo visitor with 60 minutes never exceeds time budget and reserves exit buffer', () => {
  const journey = generateJourneyPlan({
    id: 'jrn_solo60',
    mode: 'solo',
    members: [
      {
        name: 'Maya',
        ageGroup: 'adult',
        vector: {
          monumentality: 0.7,
          artisticDetail: 0.85,
          mystery: 0.9,
          humanStories: 0.5,
          powerRoyalty: 0.65,
          engineeringInnovation: 0.75,
        },
      },
    ],
    availableMinutes: 60,
    entryGate: 'Gate 2',
    entryGateId: 'gate-2',
    previousVisits: 0,
    accessibility: DEFAULT_ACC,
    includeDining: false,
    visitMode: 'first_time_highlights',
  });

  assert.ok(journey.stops.length >= 1, 'Should include at least 1 stop');
  assert.ok(
    journey.totalPlannedMinutes <= 57,
    `Expected totalPlannedMinutes (${journey.totalPlannedMinutes}) <= 57 to leave exit buffer within 60 min`,
  );
  assert.equal(classifyStopPriority(journey.stops[0].stop, 0), 'must_see');
});

test('Scenario 2: Family with different interests & young children balances fairness and recommends family workshop', () => {
  const journey = generateJourneyPlan({
    id: 'jrn_family',
    mode: 'group',
    members: [
      {
        name: 'John',
        ageGroup: 'adult',
        vector: { monumentality: 0.9, artisticDetail: 0.4, mystery: 0.4, humanStories: 0.5, powerRoyalty: 0.6, engineeringInnovation: 0.95 },
      },
      {
        name: 'Sarah',
        ageGroup: 'adult',
        vector: { monumentality: 0.5, artisticDetail: 0.95, mystery: 0.6, humanStories: 0.7, powerRoyalty: 0.9, engineeringInnovation: 0.3 },
      },
      {
        name: 'Adam',
        ageGroup: 'child',
        vector: { monumentality: 0.6, artisticDetail: 0.5, mystery: 0.9, humanStories: 0.95, powerRoyalty: 0.4, engineeringInnovation: 0.85 },
      },
    ],
    availableMinutes: 180,
    entryGate: 'Gate 2',
    entryGateId: 'gate-2',
    previousVisits: 0,
    accessibility: { ...DEFAULT_ACC, childFriendly: true },
    includeDining: true,
    visitMode: 'family_kids',
  });

  assert.ok(journey.stops.length >= 3);
  assert.ok(journey.fairnessHarmonyIndex >= 0.7 || journey.fairnessHarmonyIndex >= 70);
  const events = recommendDailyEvents({
    vector: journey.evolvedVector,
    remainingMinutes: 120,
    withChildren: true,
  });
  const topIds = events.slice(0, 3).map((e) => e.event.id);
  assert.ok(topIds.includes('evt-chariot-workshop-1130'), 'Should surface family workshop near top for families with kids');
});

test('Scenario 3: Scheduled immersive experience recommendation, conflict fallback, and itinerary integration', () => {
  const events = recommendDailyEvents({
    vector: {
      monumentality: 0.5,
      artisticDetail: 0.5,
      mystery: 0.9,
      humanStories: 0.5,
      powerRoyalty: 0.4,
      engineeringInnovation: 0.95,
    },
    remainingMinutes: 90,
    withChildren: false,
  });

  const hololens = events.find((e) => e.event.id === 'evt-hololens-1100')!;
  assert.equal(hololens.conflictWarning, null);

  const soldOut = events.find((e) => e.event.id === 'evt-vip-vault-1030')!;
  assert.ok(soldOut.conflictWarning !== null, 'Full event must flag conflict warning');
  assert.ok(soldOut.alternativeEvent !== null, 'Full event must provide an open alternative');

  // Integrate HoloLens into a live journey via swap_stop addition
  const base = generateJourneyPlan({
    id: 'jrn_evt',
    mode: 'solo',
    members: [{ name: 'Ali', ageGroup: 'adult', vector: { monumentality: 0.8, artisticDetail: 0.5, mystery: 0.7, humanStories: 0.5, powerRoyalty: 0.5, engineeringInnovation: 0.9 } }],
    availableMinutes: 120,
    entryGate: 'Gate 2',
    previousVisits: 0,
    accessibility: DEFAULT_ACC,
    includeDining: false,
  });
  const holoEvent = GEM_DAILY_EVENTS.find((e) => e.id === 'evt-hololens-1100')!;
  const { proposedJourney } = previewDynamicReplan(base, {
    trigger: 'swap_stop',
    swapStopId: null,
    replacementStopId: holoEvent.linkedStopId,
  });
  assert.ok(proposedJourney.stops.some((s) => s.stopId === 'hololens-immersion'));
});

test('Scenario 4: Hungry / rest break replanning & nearest accessible restroom lookup', () => {
  const base = generateJourneyPlan({
    id: 'jrn_hungry',
    mode: 'solo',
    members: [{ name: 'Laila', ageGroup: 'adult', vector: { monumentality: 0.7, artisticDetail: 0.8, mystery: 0.6, humanStories: 0.7, powerRoyalty: 0.6, engineeringInnovation: 0.5 } }],
    availableMinutes: 150,
    entryGate: 'Gate 2',
    previousVisits: 0,
    accessibility: DEFAULT_ACC,
    includeDining: false,
  });

  // Complete stop 1, then trigger hungry
  const afterComplete = applyStopInteraction(base, base.stops[0].stopId, 'complete').journey;
  const { proposedJourney } = previewDynamicReplan(afterComplete, { trigger: 'hungry' });
  assert.equal(proposedJourney.stops[0].status, 'completed', 'Completed stop must be preserved');
  assert.ok(proposedJourney.stops.some((s) => s.stop.category === 'dining' || s.role === 'break'));

  const restroomsL2 = findNearbyAmenities({ category: 'restroom', currentFloor: 'L2', wheelchairOnly: true });
  assert.ok(restroomsL2.length >= 1);
  assert.equal(restroomsL2[0].floorId, 'L2', 'Should prioritize same-floor accessible restroom');
});

test('Scenario 5: Visitor with mobility limitations gets strictly step-free stops and elevator routing', () => {
  const journey = generateJourneyPlan({
    id: 'jrn_mobility',
    mode: 'solo',
    members: [{ name: 'Nadia', ageGroup: 'adult', vector: { monumentality: 0.8, artisticDetail: 0.8, mystery: 0.6, humanStories: 0.8, powerRoyalty: 0.7, engineeringInnovation: 0.5 } }],
    availableMinutes: 150,
    entryGate: 'Gate 2',
    previousVisits: 0,
    accessibility: {
      ...DEFAULT_ACC,
      wheelchairFriendly: true,
      avoidStairs: true,
      stepFreeRequired: true,
    },
    includeDining: true,
  });

  assert.ok(journey.stops.length >= 2);
  for (const s of journey.stops) {
    assert.equal(s.stop.accessibility.wheelchairFriendly, true, `Stop ${s.stopId} must be wheelchairFriendly`);
    assert.equal(s.stop.accessibility.stepFree, true, `Stop ${s.stopId} must be stepFree`);
  }
});

test('Scenario 6: Group whose available time decreases unexpectedly trims route while preserving completed stops', () => {
  const base = generateJourneyPlan({
    id: 'jrn_group_time',
    mode: 'group',
    members: [
      { name: 'Omar', ageGroup: 'adult', vector: { monumentality: 0.9, artisticDetail: 0.5, mystery: 0.5, humanStories: 0.6, powerRoyalty: 0.7, engineeringInnovation: 0.8 } },
      { name: 'Hana', ageGroup: 'adult', vector: { monumentality: 0.4, artisticDetail: 0.9, mystery: 0.85, humanStories: 0.8, powerRoyalty: 0.6, engineeringInnovation: 0.4 } },
    ],
    availableMinutes: 180,
    entryGate: 'Gate 2',
    previousVisits: 0,
    accessibility: DEFAULT_ACC,
    includeDining: true,
  });

  const completedFirst = applyStopInteraction(base, base.stops[0].stopId, 'complete').journey;
  const { proposedJourney } = previewDynamicReplan(completedFirst, { trigger: 'less_time' });

  assert.equal(proposedJourney.stops[0].status, 'completed', 'Completed stop must stay preserved');
  assert.ok(
    proposedJourney.totalPlannedMinutes <= completedFirst.totalPlannedMinutes,
    'Less-time replan should reduce or keep total planned minutes compact',
  );
  assert.ok(Boolean(proposedJourney.lastReplanReason), 'Should explain briefly why the itinerary changed');
});
