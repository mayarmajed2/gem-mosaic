import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  applyDynamicReplan,
  applyStopInteraction,
  averageVectors,
  buildDirectionsFromPrev,
  computeAffinity,
  generateJourneyPlan,
  switchJourneyEntryGate,
  type AccessibilityPrefs,
  type GroupMember,
  type JourneyData,
} from "./journeyEngine";
import { DNA_DIMENSIONS, MUSEUM_STOPS, type DnaVector } from "./gemData";

const DEFAULT_ACCESSIBILITY: AccessibilityPrefs = {
  wheelchairFriendly: false,
  avoidStairs: false,
  audioFirst: false,
  sensoryFriendly: false,
  childFriendly: false,
};

const SOLO_MEMBER: GroupMember = {
  name: "Layla",
  ageGroup: "adult",
  title: "Explorer of Silent Engineering",
  vector: {
    monumentality: 0.65,
    artisticDetail: 0.55,
    mystery: 0.7,
    humanStories: 0.5,
    powerRoyalty: 0.6,
    engineeringInnovation: 0.94,
  },
};

const GROUP_MEMBERS: GroupMember[] = [
  SOLO_MEMBER,
  {
    name: "Omar",
    ageGroup: "adult",
    title: "Discoverer of Human Stories",
    vector: {
      monumentality: 0.35,
      artisticDetail: 0.85,
      mystery: 0.55,
      humanStories: 0.95,
      powerRoyalty: 0.4,
      engineeringInnovation: 0.45,
    },
  },
  {
    name: "Nour",
    ageGroup: "child",
    title: "Seeker of Ancient Mysteries",
    vector: {
      monumentality: 0.5,
      artisticDetail: 0.6,
      mystery: 0.96,
      humanStories: 0.72,
      powerRoyalty: 0.68,
      engineeringInnovation: 0.4,
    },
  },
];

function assertJourneyInvariants(journey: JourneyData) {
  const minExpectedStops = journey.availableMinutes >= 90 ? 3 : 2;
  assert.ok(
    journey.stops.length >= minExpectedStops,
    `Expected at least ${minExpectedStops} stops for ${journey.availableMinutes} min, got ${journey.stops.length}`
  );

  const seenIds = new Set<string>();
  let summedMinutes = 0;

  journey.stops.forEach((js, index) => {
    assert.ok(!seenIds.has(js.stopId), `Duplicate stopId in journey: ${js.stopId}`);
    seenIds.add(js.stopId);
    assert.equal(js.order, index + 1, "Stop orders must be sequential 1..N");
    assert.equal(
      js.status,
      index === 0 ? "current" : "upcoming",
      "First stop must be current and subsequent stops upcoming"
    );
    assert.equal(
      js.memberPerspectives.length,
      journey.members.length,
      "Each stop must include a perspective for every member"
    );
    summedMinutes += js.walkingMinutesFromPrev + js.estimatedMinutes;
  });

  assert.equal(
    journey.totalPlannedMinutes,
    summedMinutes,
    "totalPlannedMinutes must equal sum of walking + estimated minutes"
  );

  // When more than the minimum 3 stops are scheduled, time budget (+15 min grace) is respected
  if (journey.stops.length > 3) {
    assert.ok(
      journey.totalPlannedMinutes <= journey.availableMinutes + 15,
      `totalPlannedMinutes (${journey.totalPlannedMinutes}) exceeded availableMinutes + 15 (${journey.availableMinutes + 15})`
    );
  }
}

describe("journeyEngine math helpers", () => {
  it("computes cosine affinity in [0, 1] and handles zero vectors safely", () => {
    assert.equal(computeAffinity(SOLO_MEMBER.vector, SOLO_MEMBER.vector), 1);

    const zero: DnaVector = {
      monumentality: 0,
      artisticDetail: 0,
      mystery: 0,
      humanStories: 0,
      powerRoyalty: 0,
      engineeringInnovation: 0,
    };
    assert.equal(computeAffinity(zero, SOLO_MEMBER.vector), 0.5);
    assert.equal(computeAffinity(SOLO_MEMBER.vector, zero), 0.5);

    const aff = computeAffinity(SOLO_MEMBER.vector, GROUP_MEMBERS[1].vector);
    assert.ok(aff >= 0 && aff <= 1);
  });

  it("averages member vectors accurately across all 6 dimensions", () => {
    const avg = averageVectors(GROUP_MEMBERS);
    for (const dim of DNA_DIMENSIONS) {
      const expected = Number(
        (GROUP_MEMBERS.reduce((sum, m) => sum + m.vector[dim], 0) / GROUP_MEMBERS.length).toFixed(3)
      );
      assert.equal(avg[dim], expected);
    }
  });
});

describe("journeyEngine wheelchair-friendly and step-free accessibility", () => {
  const accessibilityModes: { label: string; prefs: AccessibilityPrefs }[] = [
    {
      label: "wheelchairFriendly",
      prefs: { ...DEFAULT_ACCESSIBILITY, wheelchairFriendly: true },
    },
    {
      label: "avoidStairs",
      prefs: { ...DEFAULT_ACCESSIBILITY, avoidStairs: true },
    },
    {
      label: "wheelchairFriendly + avoidStairs",
      prefs: { ...DEFAULT_ACCESSIBILITY, wheelchairFriendly: true, avoidStairs: true },
    },
  ];

  for (const { label, prefs } of accessibilityModes) {
    it(`respects ${label} constraints in both solo and group modes`, () => {
      for (const mode of ["solo", "group"] as const) {
        const members = mode === "solo" ? [SOLO_MEMBER] : GROUP_MEMBERS;
        const journey = generateJourneyPlan({
          id: `test-${mode}-${label}`,
          mode,
          members,
          availableMinutes: 180,
          entryGate: "Gate 1 (Main)",
          previousVisits: 0,
          accessibility: prefs,
          includeDining: true,
        });

        assertJourneyInvariants(journey);

        for (const js of journey.stops) {
          assert.equal(
            js.stop.accessibility.wheelchairFriendly,
            true,
            `Stop ${js.stopId} must be wheelchairFriendly`
          );
          assert.equal(
            js.stop.accessibility.stepFree,
            true,
            `Stop ${js.stopId} must be stepFree`
          );
          assert.match(
            js.directionsFromPrev.accessibleRouteNote,
            /step-free/i,
            `Expected step-free route note for ${js.stopId}`
          );
        }
      }
    });
  }

  it("uses panoramic elevators instead of stairs and adds accessible walking buffer", () => {
    const grandHall = MUSEUM_STOPS.find((s) => s.id === "grand-hall-ramses")!;
    const grandStaircase = MUSEUM_STOPS.find((s) => s.id === "grand-staircase")!;

    const standardDirs = buildDirectionsFromPrev(
      grandHall,
      grandStaircase,
      "Gate 1 (Main)",
      DEFAULT_ACCESSIBILITY
    );
    const stepFreeDirs = buildDirectionsFromPrev(grandHall, grandStaircase, "Gate 1 (Main)", {
      ...DEFAULT_ACCESSIBILITY,
      avoidStairs: true,
    });

    assert.match(standardDirs.steps.join(" "), /travelators|stepped terraces/i);
    assert.match(stepFreeDirs.steps.join(" "), /step-free lift|elevator/i);
    assert.doesNotMatch(stepFreeDirs.steps.join(" "), /stepped terraces/i);

    const standardJourney = generateJourneyPlan({
      id: "walk-standard",
      mode: "solo",
      members: [SOLO_MEMBER],
      availableMinutes: 180,
      entryGate: "Gate 1 (Main)",
      previousVisits: 0,
      accessibility: DEFAULT_ACCESSIBILITY,
      includeDining: false,
    });
    const stepFreeJourney = generateJourneyPlan({
      id: "walk-stepfree",
      mode: "solo",
      members: [SOLO_MEMBER],
      availableMinutes: 180,
      entryGate: "Gate 1 (Main)",
      previousVisits: 0,
      accessibility: { ...DEFAULT_ACCESSIBILITY, wheelchairFriendly: true, avoidStairs: true },
      includeDining: false,
    });

    // Compare a shared consecutive transition (stop[0] -> stop[1]) if identical
    if (
      standardJourney.stops[0].stopId === stepFreeJourney.stops[0].stopId &&
      standardJourney.stops[1].stopId === stepFreeJourney.stops[1].stopId
    ) {
      assert.ok(
        stepFreeJourney.stops[1].walkingMinutesFromPrev >
          standardJourney.stops[1].walkingMinutesFromPrev,
        "Step-free mode should add an accessible walking buffer between stops"
      );
    }
  });

  it("adds quiet garden break when sensoryFriendly is enabled and family-friendly perspectives when childFriendly is enabled", () => {
    const sensoryAndChild = generateJourneyPlan({
      id: "sensory-child",
      mode: "solo",
      members: [SOLO_MEMBER],
      availableMinutes: 240,
      entryGate: "Gate 1 (Main)",
      previousVisits: 0,
      accessibility: {
        ...DEFAULT_ACCESSIBILITY,
        sensoryFriendly: true,
        childFriendly: true,
      },
      preferredContentDepth: "young_explorer",
      includeDining: false,
    });

    assertJourneyInvariants(sensoryAndChild);
    assert.ok(
      sensoryAndChild.stops.some((s) => s.stopId === "land-of-egypt-gardens" && s.role === "break"),
      "sensoryFriendly should schedule Land of Egypt Gardens as a break"
    );
    for (const js of sensoryAndChild.stops) {
      assert.equal(js.memberPerspectives[0].contentDepth, "young_explorer");
      assert.ok(js.memberPerspectives[0].story.trim().length > 0);
    }
  });
});

describe("journeyEngine time-budget constraints across solo and group modes", () => {
  const budgets = [60, 90, 120, 150, 180, 240, 300] as const;

  for (const mode of ["solo", "group"] as const) {
    it(`respects time budgets across ${budgets.join(", ")} minutes in ${mode} mode`, () => {
      const members = mode === "solo" ? [SOLO_MEMBER] : GROUP_MEMBERS;
      const stopCounts = new Map<number, number>();

      for (const availableMinutes of budgets) {
        const journey = generateJourneyPlan({
          id: `budget-${mode}-${availableMinutes}`,
          mode,
          members,
          availableMinutes,
          entryGate: "Gate 2 (Uber / Drop-off)",
          previousVisits: 0,
          accessibility: DEFAULT_ACCESSIBILITY,
          includeDining: false,
        });

        assertJourneyInvariants(journey);
        stopCounts.set(availableMinutes, journey.stops.length);

        if (availableMinutes >= 150) {
          assert.ok(
            journey.stops.some((s) => s.role === "break"),
            `Expected a scheduled break for ${availableMinutes}-minute ${mode} visit`
          );
        }
      }

      assert.ok(
        (stopCounts.get(240) ?? 0) >= (stopCounts.get(90) ?? 0),
        "A 240-minute visit should schedule at least as many stops as a 90-minute visit"
      );
    });
  }

  it("assigns dedicated moments and computes bounded group fairness in group mode", () => {
    const groupJourney = generateJourneyPlan({
      id: "group-fairness",
      mode: "group",
      members: GROUP_MEMBERS,
      availableMinutes: 240,
      entryGate: "Gate 1 (Main)",
      previousVisits: 0,
      accessibility: { ...DEFAULT_ACCESSIBILITY, wheelchairFriendly: true },
      includeDining: true,
    });

    assertJourneyInvariants(groupJourney);
    assert.equal(groupJourney.fairnessScores.length, GROUP_MEMBERS.length);
    assert.ok(
      groupJourney.fairnessHarmonyIndex >= 60 && groupJourney.fairnessHarmonyIndex <= 99,
      `fairnessHarmonyIndex out of bounds: ${groupJourney.fairnessHarmonyIndex}`
    );

    for (const fs of groupJourney.fairnessScores) {
      assert.ok(
        fs.satisfactionScore >= 0 && fs.satisfactionScore <= 99,
        `satisfactionScore out of bounds for ${fs.memberName}: ${fs.satisfactionScore}`
      );
    }

    const assignedMembers = new Set(
      groupJourney.stops
        .filter((s) => s.role === "your_moment" && s.assignedToMember)
        .map((s) => s.assignedToMember!)
    );
    assert.ok(assignedMembers.size >= 2, "Group journey should assign dedicated moments across members");
  });

  it("compresses remaining stops on less_time replan while preserving completed stops", () => {
    const base = generateJourneyPlan({
      id: "replan-time",
      mode: "group",
      members: GROUP_MEMBERS,
      availableMinutes: 240,
      entryGate: "Gate 1 (Main)",
      previousVisits: 0,
      accessibility: { ...DEFAULT_ACCESSIBILITY, avoidStairs: true },
      includeDining: true,
    });

    const firstStopId = base.stops[0].stopId;
    const afterComplete = applyStopInteraction(base, firstStopId, "complete").journey;
    const beforeRemainingCount = afterComplete.stops.filter(
      (s) => s.status === "current" || s.status === "upcoming"
    ).length;

    const replanned = applyDynamicReplan(afterComplete, {
      trigger: "less_time",
      newAvailableMinutes: 120,
    });

    assert.equal(replanned.availableMinutes, 120);
    assert.equal(replanned.replanCount, 1);
    assert.equal(replanned.stops[0].stopId, firstStopId);
    assert.equal(replanned.stops[0].status, "completed");

    const afterRemainingCount = replanned.stops.filter(
      (s) => s.status === "current" || s.status === "upcoming"
    ).length;
    assert.ok(
      afterRemainingCount < beforeRemainingCount,
      `Expected fewer remaining stops after less_time (${afterRemainingCount} vs ${beforeRemainingCount})`
    );
    for (const js of replanned.stops) {
      assert.equal(js.stop.accessibility.stepFree, true);
      assert.match(js.directionsFromPrev.accessibleRouteNote, /step-free/i);
    }
  });
});

describe("journeyEngine DNA evolution bounds via applyStopInteraction", () => {
  it("evolves evolvedVector within [0.08, 0.98] without mutating initialVector", () => {
    let journey = generateJourneyPlan({
      id: "dna-evolve",
      mode: "solo",
      members: [SOLO_MEMBER],
      availableMinutes: 150,
      entryGate: "Gate 1 (Main)",
      previousVisits: 0,
      accessibility: DEFAULT_ACCESSIBILITY,
      includeDining: false,
    });

    const initialSnapshot = { ...journey.initialVector };
    const targetStopId = journey.stops[0].stopId;

    for (let i = 0; i < 40; i++) {
      const action = i % 2 === 0 ? "fascinated" : "deep_dive";
      const result = applyStopInteraction(journey, targetStopId, action);
      journey = result.journey;

      for (const dim of DNA_DIMENSIONS) {
        const val = journey.evolvedVector[dim];
        assert.ok(Number.isFinite(val), `evolvedVector.${dim} must be finite`);
        assert.ok(
          val >= 0.08 && val <= 0.98,
          `evolvedVector.${dim} must remain within [0.08, 0.98], got ${val}`
        );
      }
    }

    assert.deepEqual(
      journey.initialVector,
      initialSnapshot,
      "initialVector must remain unchanged after stop interactions"
    );
  });

  it("advances current stop on complete/skip and ignores unknown stop IDs", () => {
    const journey = generateJourneyPlan({
      id: "advance-stop",
      mode: "solo",
      members: [SOLO_MEMBER],
      availableMinutes: 120,
      entryGate: "Gate 1 (Main)",
      previousVisits: 0,
      accessibility: DEFAULT_ACCESSIBILITY,
      includeDining: false,
    });

    const unknown = applyStopInteraction(journey, "does-not-exist", "complete");
    assert.equal(unknown.journey, journey);
    assert.equal(unknown.dnaShiftNote, null);

    const firstId = journey.stops[0].stopId;
    const secondId = journey.stops[1].stopId;
    const { journey: afterComplete } = applyStopInteraction(journey, firstId, "complete");
    assert.equal(afterComplete.stops[0].status, "completed");
    assert.equal(afterComplete.stops[1].stopId, secondId);
    assert.equal(afterComplete.stops[1].status, "current");
  });
});

describe("journeyEngine GEM Access Gate-aware routing", () => {
  it("anchors origin, recalculates first-leg walk times, and adapts opening sequence per gate", () => {
    const gate2 = generateJourneyPlan({
      id: "gate-2-test",
      mode: "solo",
      members: [SOLO_MEMBER],
      availableMinutes: 180,
      entryGate: "Gate 2 (Uber / Drop-off)",
      entryGateId: "gate-2",
      previousVisits: 0,
      accessibility: DEFAULT_ACCESSIBILITY,
      includeDining: true,
    });

    const gate34 = generateJourneyPlan({
      id: "gate-34-test",
      mode: "solo",
      members: [SOLO_MEMBER],
      availableMinutes: 180,
      entryGate: "Gates 3 & 4 (EGOTH 1)",
      entryGateId: "gate-3-4",
      previousVisits: 0,
      accessibility: DEFAULT_ACCESSIBILITY,
      includeDining: true,
    });

    const gate7 = generateJourneyPlan({
      id: "gate-7-test",
      mode: "solo",
      members: [SOLO_MEMBER],
      availableMinutes: 180,
      entryGate: "Gate 7 (Fine Dining)",
      entryGateId: "gate-7",
      previousVisits: 0,
      accessibility: DEFAULT_ACCESSIBILITY,
      includeDining: true,
    });

    const zone10 = generateJourneyPlan({
      id: "zone-10-test",
      mode: "solo",
      members: [SOLO_MEMBER],
      availableMinutes: 180,
      entryGate: "Zone 10 (Bus Pick-up)",
      entryGateId: "zone-10",
      previousVisits: 0,
      accessibility: DEFAULT_ACCESSIBILITY,
      includeDining: true,
    });

    assertJourneyInvariants(gate2);
    assertJourneyInvariants(gate34);
    assertJourneyInvariants(gate7);
    assertJourneyInvariants(zone10);

    assert.equal(gate2.entryGateId, "gate-2");
    assert.equal(gate34.entryGateId, "gate-3-4");
    assert.equal(gate7.entryGateId, "gate-7");
    assert.equal(zone10.entryGateId, "zone-10");

    // Parking P1 (Gates 3-4) has a longer approach walk than Gate 2 drop-off
    assert.ok(
      gate34.stops[0].walkingMinutesFromPrev > gate2.stops[0].walkingMinutesFromPrev,
      `Expected Gates 3-4 walk (${gate34.stops[0].walkingMinutesFromPrev}m) > Gate 2 walk (${gate2.stops[0].walkingMinutesFromPrev}m)`
    );

    // Gate 7 (Fine Dining) adapts opening sequence to start at Fine Dining or South/Panorama side
    assert.ok(
      ["fine-dining-terrace", "giza-panoramic-window", "conservation-center-overlook"].includes(
        gate7.stops[0].stopId
      ),
      `Expected Gate 7 to open near Fine Dining / South Wing, got ${gate7.stops[0].stopId}`
    );

    // Every gate provides a tailored Exit Gate Return Cue
    assert.match(gate2.exitGateCue ?? "", /Gate 2/i);
    assert.match(gate34.exitGateCue ?? "", /EGOTH 1|Gates 3/i);
    assert.match(gate7.exitGateCue ?? "", /Gate 7/i);
    assert.match(zone10.exitGateCue ?? "", /Zone 10|Bus/i);
  });

  it("supports switching entry gate live mid-visit while preserving completed stops", () => {
    const base = generateJourneyPlan({
      id: "gate-switch-test",
      mode: "solo",
      members: [SOLO_MEMBER],
      availableMinutes: 180,
      entryGate: "Gate 2 (Uber / Drop-off)",
      entryGateId: "gate-2",
      previousVisits: 0,
      accessibility: { ...DEFAULT_ACCESSIBILITY, wheelchairFriendly: true },
      includeDining: true,
    });

    const switched = switchJourneyEntryGate(base, "gate-7");
    assert.equal(switched.entryGateId, "gate-7");
    assert.equal(switched.exitGateId, "gate-7");
    assert.match(switched.exitGateCue ?? "", /Gate 7/i);
    assert.match(switched.stops[0].directionsFromPrev.summary, /Gate 7/i);
    assert.match(switched.stops[0].directionsFromPrev.accessibleRouteNote, /step-free|level/i);
    assert.equal(switched.replanCount, base.replanCount + 1);

    const switchedToBus = switchJourneyEntryGate(switched, "zone-10");
    assert.equal(switchedToBus.entryGateId, "zone-10");
    assert.match(switchedToBus.exitGateCue ?? "", /Zone 10/i);
  });
});
