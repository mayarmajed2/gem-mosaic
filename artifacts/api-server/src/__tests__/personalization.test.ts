import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MUSEUM_STOPS, VISIT_MODES, type DnaVector } from "../lib/gemData";
import {
  computeDnaAffinity,
  filterByHardConstraints,
  resolveEffectiveConstraints,
  resolveMemberContentDepth,
  SCORING_WEIGHTS,
} from "../lib/scoringEngine";
import {
  generateJourneyPlan,
  previewDynamicReplan,
  applyDynamicReplan,
  applyStopInteraction,
  buildDirectionsFromPrev,
  computeWalkingMinutes,
  type AccessibilityPrefs,
  type GroupMember,
} from "../lib/journeyEngine";

const BASE_ACC: AccessibilityPrefs = {
  wheelchairFriendly: false,
  avoidStairs: false,
  audioFirst: false,
  sensoryFriendly: false,
  childFriendly: false,
};

const ENGINEERING_DNA: DnaVector = {
  monumentality: 0.92,
  artisticDetail: 0.35,
  mystery: 0.35,
  humanStories: 0.25,
  powerRoyalty: 0.5,
  engineeringInnovation: 0.96,
};

const HUMAN_MYSTERY_DNA: DnaVector = {
  monumentality: 0.18,
  artisticDetail: 0.88,
  mystery: 0.95,
  humanStories: 0.96,
  powerRoyalty: 0.28,
  engineeringInnovation: 0.22,
};

const BALANCED_DNA: DnaVector = {
  monumentality: 0.6,
  artisticDetail: 0.6,
  mystery: 0.6,
  humanStories: 0.6,
  powerRoyalty: 0.6,
  engineeringInnovation: 0.6,
};

describe("Museum Stop Metadata & 5-Level Content Depth", () => {
  it("provides all 5 historically grounded content depth levels and honest verification flags for every stop", () => {
    assert.ok(MUSEUM_STOPS.length >= 15, "Expected at least 15 curated GEM stops");
    for (const stop of MUSEUM_STOPS) {
      assert.ok(stop.contentLevels.quick_story.body.length > 20, `${stop.id} missing quick_story`);
      assert.ok(stop.contentLevels.explore.keyTakeaway.length > 10, `${stop.id} missing explore`);
      assert.ok(stop.contentLevels.deep_dive.scholarlyContext.length > 10, `${stop.id} missing deep_dive`);
      assert.ok(
        stop.contentLevels.young_explorer.observationActivity.length > 15,
        `${stop.id} missing young_explorer observationActivity`
      );
      assert.ok(
        stop.contentLevels.young_explorer.safetyNote.length > 10,
        `${stop.id} missing young_explorer safetyNote`
      );
      assert.ok(
        stop.contentLevels.accessible_alternative.audioDescription.length > 15,
        `${stop.id} missing accessible_alternative`
      );
      // Never fabricate unverified elevator locations or photography permissions
      assert.equal(stop.verification.elevatorLocationVerified, false, `${stop.id} must not fabricate elevator coordinates`);
      assert.equal(stop.verification.photographyVerified, false, `${stop.id} must not fabricate photography rules`);
      assert.equal(stop.verification.photographyPolicy, "unverified_check_onsite");
      assert.ok(stop.thematicTags.length >= 3, `${stop.id} should have thematic tags`);
      assert.ok(stop.recommendedVisitModes.length >= 1, `${stop.id} should have recommended visit modes`);
    }
  });

  it("documents normalized positive scoring weights summing to 1.0", () => {
    const positiveSum =
      SCORING_WEIGHTS.dnaAffinity +
      SCORING_WEIGHTS.visitModeRelevance +
      SCORING_WEIGHTS.curatorialSignificance +
      SCORING_WEIGHTS.discoveryValue +
      SCORING_WEIGHTS.groupFairness;
    assert.ok(Math.abs(positiveSum - 1.0) < 0.001, `Expected positive weights to sum to 1.0, got ${positiveSum}`);
  });
});

describe("Composable Personalization & Visit Mode Influence", () => {
  it("supports all 11 visit modes combined with independent visitor context attributes", () => {
    assert.equal(VISIT_MODES.length, 11);
    for (const visitMode of VISIT_MODES) {
      const journey = generateJourneyPlan({
        id: `test_${visitMode}`,
        mode: "solo",
        members: [{ name: "Laila", ageGroup: "adult", vector: BALANCED_DNA, title: "Explorer" }],
        availableMinutes: 120,
        entryGate: "Gate 2",
        previousVisits: 0,
        accessibility: BASE_ACC,
        includeDining: false,
        visitMode,
        visitorContext: {
          origin: "local_egyptian",
          familiarity: "some_familiarity",
          companionType: "solo",
          photographyInterest: true,
          interestTags: ["architecture"],
        },
      });
      assert.equal(journey.visitMode, visitMode);
      assert.ok(journey.stops.length >= 1, `Expected stops for visitMode=${visitMode}`);
      assert.ok(journey.totalPlannedMinutes <= journey.availableMinutes);
    }
  });

  it("produces meaningfully different journeys for identical visitor categories and DNA under different visit modes", () => {
    const sharedMember: GroupMember = { name: "Nour", ageGroup: "adult", vector: BALANCED_DNA, title: "Explorer" };
    const sharedContext = { origin: "international" as const, familiarity: "first_time" as const, companionType: "solo" as const };

    const photoJourney = generateJourneyPlan({
      id: "j_photo",
      mode: "solo",
      members: [sharedMember],
      availableMinutes: 120,
      entryGate: "Gate 2",
      previousVisits: 0,
      accessibility: BASE_ACC,
      includeDining: false,
      visitMode: "photography_architecture",
      visitorContext: sharedContext,
    });

    const hiddenJourney = generateJourneyPlan({
      id: "j_hidden",
      mode: "solo",
      members: [sharedMember],
      availableMinutes: 120,
      entryGate: "Gate 2",
      previousVisits: 0,
      accessibility: BASE_ACC,
      includeDining: false,
      visitMode: "hidden_gems",
      visitorContext: sharedContext,
    });

    const photoIds = photoJourney.stops.map((s) => s.stopId);
    const hiddenIds = hiddenJourney.stops.map((s) => s.stopId);
    assert.notDeepEqual(photoIds, hiddenIds, "Different visit modes should produce distinct stop selections");
  });

  it("produces distinct journeys for identical visitor categories and visit mode when Visual DNA differs", () => {
    const sharedContext = { origin: "international" as const, familiarity: "first_time" as const, companionType: "solo" as const };

    const engJourney = generateJourneyPlan({
      id: "j_eng",
      mode: "solo",
      members: [{ name: "Tarek", ageGroup: "adult", vector: ENGINEERING_DNA, title: "Engineer" }],
      availableMinutes: 120,
      entryGate: "Gate 2",
      previousVisits: 0,
      accessibility: BASE_ACC,
      includeDining: false,
      visitMode: "deep_cultural",
      visitorContext: sharedContext,
    });

    const humanJourney = generateJourneyPlan({
      id: "j_hum",
      mode: "solo",
      members: [{ name: "Mona", ageGroup: "adult", vector: HUMAN_MYSTERY_DNA, title: "Storyteller" }],
      availableMinutes: 120,
      entryGate: "Gate 2",
      previousVisits: 0,
      accessibility: BASE_ACC,
      includeDining: false,
      visitMode: "deep_cultural",
      visitorContext: sharedContext,
    });

    assert.notDeepEqual(
      engJourney.stops.map((s) => s.stopId),
      humanJourney.stops.map((s) => s.stopId),
      "Contrasting Visual DNA vectors must yield distinct routes even with identical category and visit mode"
    );
    assert.notEqual(engJourney.narrativeThread.title, humanJourney.narrativeThread.title);
  });

  it("never lets age restrict or override explicit content depth preferences", () => {
    const seniorScholar: GroupMember = {
      name: "Dr. Hassan",
      ageGroup: "senior",
      vector: HUMAN_MYSTERY_DNA,
      title: "Scholar",
      preferredContentDepth: "deep_dive",
    };
    const curiousChild: GroupMember = {
      name: "Zain",
      ageGroup: "child",
      vector: ENGINEERING_DNA,
      title: "Builder",
      preferredContentDepth: "explore",
    };
    const busyAdult: GroupMember = {
      name: "Sara",
      ageGroup: "adult",
      vector: BALANCED_DNA,
      title: "Traveler",
      preferredContentDepth: "quick_story",
    };

    assert.equal(resolveMemberContentDepth(seniorScholar, "quick_story", BASE_ACC), "deep_dive");
    assert.equal(resolveMemberContentDepth(curiousChild, "young_explorer", BASE_ACC), "explore");
    assert.equal(resolveMemberContentDepth(busyAdult, "deep_dive", BASE_ACC), "quick_story");
  });
});

describe("Hard Constraints: Accessibility, Express 15–30 Min Time Budgets & Essential Rests", () => {
  it("enforces verified step-free accessibility as a hard constraint and discloses unverified elevator details", () => {
    const journey = generateJourneyPlan({
      id: "j_acc",
      mode: "solo",
      members: [{ name: "Amira", ageGroup: "adult", vector: ENGINEERING_DNA, title: "Explorer" }],
      availableMinutes: 180,
      entryGate: "Gate 2",
      previousVisits: 0,
      accessibility: {
        ...BASE_ACC,
        wheelchairFriendly: true,
        stepFreeRequired: true,
      },
      includeDining: false,
      visitMode: "academic_study",
    });

    assert.equal(journey.effectiveConstraints.stepFreeRequired, true);
    for (const js of journey.stops) {
      assert.equal(js.stop.accessibility.wheelchairFriendly, true, `${js.stopId} must be wheelchairFriendly`);
      assert.equal(js.stop.accessibility.stepFree, true, `${js.stopId} must be stepFree`);
      assert.equal(js.stop.verification.accessibilityVerified, true, `${js.stopId} must have verified accessibility`);
      assert.equal(js.stop.verification.stepFreeVerified, true, `${js.stopId} must have verified step-free access`);
    }
    assert.ok(
      journey.feasibilityNotices.some((n) => n.code === "UNVERIFIED_ELEVATOR_DETAILS"),
      "Must disclose unverified elevator coordinates honestly"
    );
    assert.ok(
      journey.feasibilityNotices.some((n) => n.code === "UNVERIFIED_ACCESSIBILITY_EXCLUDED"),
      "Must explain exclusion of unverified stops"
    );
  });

  it("strictly enforces 15-minute and 30-minute express time budgets", () => {
    for (const budget of [15, 20, 30]) {
      const journey = generateJourneyPlan({
        id: `j_express_${budget}`,
        mode: "solo",
        members: [{ name: "Karim", ageGroup: "adult", vector: BALANCED_DNA, title: "Express Explorer" }],
        availableMinutes: budget,
        entryGate: "Gate 2",
        previousVisits: 0,
        accessibility: BASE_ACC,
        includeDining: false,
        visitMode: "quick_express",
      });
      assert.ok(journey.stops.length >= 1, `Expected at least 1 stop for ${budget} min`);
      assert.ok(
        journey.totalPlannedMinutes <= budget,
        `totalPlannedMinutes (${journey.totalPlannedMinutes}) exceeded hard budget (${budget})`
      );
      assert.ok(journey.feasibilityNotices.some((n) => n.code === "EXPRESS_MODE_APPLIED"));
    }
  });

  it("emits clear constraint_conflict notice and practical alternative when essentialRests conflicts with 20-min budget", () => {
    const journey = generateJourneyPlan({
      id: "j_conflict",
      mode: "solo",
      members: [{ name: "Nadia", ageGroup: "senior", vector: BALANCED_DNA, title: "Explorer" }],
      availableMinutes: 20,
      entryGate: "Gate 2",
      previousVisits: 0,
      accessibility: {
        ...BASE_ACC,
        essentialRests: true,
        restPreference: "essential",
      },
      includeDining: false,
    });

    assert.ok(journey.totalPlannedMinutes <= 20);
    const conflict = journey.feasibilityNotices.find((n) => n.severity === "constraint_conflict");
    assert.ok(conflict, "Expected a constraint_conflict feasibility notice");
    assert.ok(conflict.practicalAlternative.length > 15, "Expected a practical alternative explanation");
  });

  it("guarantees a verified rest stop when essentialRests is active with sufficient time", () => {
    const journey = generateJourneyPlan({
      id: "j_rest",
      mode: "solo",
      members: [{ name: "Hoda", ageGroup: "adult", vector: HUMAN_MYSTERY_DNA, title: "Explorer" }],
      availableMinutes: 90,
      entryGate: "Gate 2",
      previousVisits: 0,
      accessibility: {
        ...BASE_ACC,
        essentialRests: true,
        restPreference: "essential",
      },
      includeDining: false,
    });

    const restStops = journey.stops.filter((s) => s.role === "break" && s.stop.verification.seatingVerified);
    assert.ok(restStops.length >= 1, "Expected at least one verified seated rest stop");
    assert.ok(journey.totalPlannedMinutes <= 90);
  });
});

describe("Universal Group Harmony & Returning Visitor History", () => {
  it("preserves independent member profiles, enforces strictest group constraints, and balances avg + min utility", () => {
    const seniorMember: GroupMember = {
      name: "Grandma Salma",
      ageGroup: "senior",
      vector: HUMAN_MYSTERY_DNA,
      title: "Seeker of Stories",
      preferredContentDepth: "deep_dive",
      walkingPace: "gentle",
      restPreference: "essential",
      accessibility: { ...BASE_ACC, stepFreeRequired: true, essentialRests: true },
    };
    const teenMember: GroupMember = {
      name: "Omar",
      ageGroup: "teen",
      vector: ENGINEERING_DNA,
      title: "Builder",
      preferredContentDepth: "quick_story",
      walkingPace: "brisk",
      restPreference: "minimal",
    };

    const journey = generateJourneyPlan({
      id: "j_group",
      mode: "group",
      members: [seniorMember, teenMember],
      availableMinutes: 180,
      entryGate: "Gate 2",
      previousVisits: 0,
      accessibility: BASE_ACC,
      includeDining: false,
      visitMode: "social_group_harmony",
    });

    // Strictest practical constraints enforced across the group
    assert.equal(journey.effectiveConstraints.stepFreeRequired, true);
    assert.equal(journey.effectiveConstraints.essentialRests, true);
    assert.equal(journey.effectiveConstraints.walkingPace, "gentle");
    assert.equal(journey.effectiveConstraints.restPreference, "essential");

    // Independent member perspectives retain each member's depth & DNA dimension
    const firstStopPerspectives = journey.stops[0].memberPerspectives;
    const salmaPersp = firstStopPerspectives.find((p) => p.memberName === "Grandma Salma");
    const omarPersp = firstStopPerspectives.find((p) => p.memberName === "Omar");
    assert.equal(salmaPersp?.contentDepth, "deep_dive");
    assert.equal(omarPersp?.contentDepth, "quick_story");
    assert.notEqual(salmaPersp?.dimension, omarPersp?.dimension);

    // Fairness & roles preserved
    assert.equal(journey.fairnessScores.length, 2);
    assert.ok(journey.minMemberSatisfaction >= 55);
    assert.ok(journey.avgMemberSatisfaction >= journey.minMemberSatisfaction);
    assert.ok(journey.stops.some((s) => s.role === "your_moment"));
    assert.ok(journey.stops.some((s) => s.role === "break"));
  });

  it("respects returning-visitor completed-stop history to reduce repetition and surface fresh stops & Chapter 2 thread", () => {
    const previouslyCompleted = ["grand-hall-ramses", "tutankhamun-galleries", "grand-staircase", "giza-panoramic-window"];
    const journey = generateJourneyPlan({
      id: "j_return",
      mode: "solo",
      members: [{ name: "Youssef", ageGroup: "adult", vector: HUMAN_MYSTERY_DNA, title: "Explorer" }],
      availableMinutes: 120,
      entryGate: "Gate 2",
      previousVisits: 1,
      accessibility: BASE_ACC,
      includeDining: false,
      visitMode: "returning_visitor",
      completedStopIds: previouslyCompleted,
    });

    const repeated = journey.stops.filter((s) => previouslyCompleted.includes(s.stopId));
    assert.equal(repeated.length, 0, `Expected no repeated stops from history, got: ${repeated.map((r) => r.stopId)}`);
    assert.ok(journey.stops.some((s) => s.stop.isHiddenGem), "Expected returning visitor route to surface Hidden Gems");
    assert.ok(journey.narrativeThread.title.startsWith("Chapter 2:"), "Expected alternative Chapter 2 narrative thread");
  });
});

describe("Dynamic Replanning, Preview Mode & Missing-Data Safety", () => {
  it("preserves completed stops, enforces active hard constraints, and supports preview across living-context triggers", () => {
    const base = generateJourneyPlan({
      id: "j_replan",
      mode: "solo",
      members: [{ name: "Dina", ageGroup: "adult", vector: BALANCED_DNA, title: "Explorer" }],
      availableMinutes: 150,
      entryGate: "Gate 2",
      previousVisits: 0,
      accessibility: { ...BASE_ACC, stepFreeRequired: true },
      includeDining: false,
    });

    const firstStopId = base.stops[0].stopId;
    const afterComplete = applyStopInteraction(base, firstStopId, "complete").journey;
    assert.equal(afterComplete.stops[0].status, "completed");

    // Preview mode must return structured diff without altering completed stops
    const { proposedJourney, preview } = previewDynamicReplan(afterComplete, {
      trigger: "need_break",
      preview: true,
    });
    assert.deepEqual(preview.preservedCompletedStopIds, [firstStopId]);
    assert.ok(preview.activeHardConstraints.some((c) => c.includes("step-free")));
    assert.equal(proposedJourney.stops[0].stopId, firstStopId);
    assert.equal(proposedJourney.stops[0].status, "completed");
    assert.equal(proposedJourney.stops[1].role, "break");

    // Reject swapping in an unverified stop when stepFreeRequired is active
    const targetUpcomingId = afterComplete.stops[1].stopId;
    const badSwap = previewDynamicReplan(afterComplete, {
      trigger: "swap_stop",
      swapStopId: targetUpcomingId,
      replacementStopId: "conservation-center-overlook",
    });
    assert.ok(
      badSwap.preview.feasibilityNotices.some((n) => n.code === "CONFLICTING_CONSTRAINTS"),
      "Swapping in an unverified stop under stepFreeRequired must emit CONFLICTING_CONSTRAINTS"
    );
    assert.ok(
      !badSwap.proposedJourney.stops.some((s) => s.stopId === "conservation-center-overlook"),
      "Unverified stop must not be added when stepFreeRequired is active"
    );

    // Test additional living-context triggers preserve completed stop
    const triggers = [
      { trigger: "getting_tired" as const },
      { trigger: "child_tired" as const },
      { trigger: "learn_more" as const },
      { trigger: "want_to_eat" as const },
      { trigger: "something_different" as const },
      { trigger: "change_walking_pace" as const, newWalkingPace: "gentle" as const },
      { trigger: "accessible_route" as const },
      { trigger: "change_visit_mode" as const, newVisitMode: "quiet_mindful" as const },
      { trigger: "less_time" as const, newAvailableMinutes: 45 },
    ];
    for (const t of triggers) {
      const updated = applyDynamicReplan(afterComplete, t);
      assert.equal(updated.stops[0].stopId, firstStopId, `Trigger ${t.trigger} must preserve completed stop`);
      assert.equal(updated.stops[0].status, "completed", `Trigger ${t.trigger} must keep completed status`);
      for (const s of updated.stops) {
        if (s.status !== "completed" && s.status !== "skipped") {
          assert.equal(s.stop.verification.stepFreeVerified, true, `Trigger ${t.trigger} must keep step-free invariant`);
        }
      }
    }
  });

  it("handles missing or empty verified accessibility data safely without crashing", () => {
    const unverifiedOnly = MUSEUM_STOPS.slice(0, 3).map((s) => ({
      ...s,
      verification: { ...s.verification, accessibilityVerified: false, stepFreeVerified: false },
    }));
    const constraints = resolveEffectiveConstraints({
      accessibility: { ...BASE_ACC, stepFreeRequired: true },
      members: [{ name: "Test", ageGroup: "adult", vector: BALANCED_DNA, title: "Test" }],
      availableMinutes: 60,
      visitMode: "first_time_highlights",
    });

    const result = filterByHardConstraints(unverifiedOnly, constraints);
    assert.ok(result.eligible.length > 0, "Should return a safe fallback instead of empty list");
    assert.ok(
      result.notices.some((n) => n.code === "NO_MATCHING_STOPS_FALLBACK" && n.severity === "constraint_conflict"),
      "Must surface constraint_conflict notice when no stops pass verification"
    );

    // Zero vector safety
    const zeroVec: DnaVector = {
      monumentality: 0,
      artisticDetail: 0,
      mystery: 0,
      humanStories: 0,
      powerRoyalty: 0,
      engineeringInnovation: 0,
    };
    assert.equal(computeDnaAffinity(zeroVec, BALANCED_DNA), 0.5);
  });

  it("computes floor changes from structured floorId even when floorLevel display labels are reworded", () => {
    const l1Stop = MUSEUM_STOPS.find((s) => s.id === "grand-hall-ramses")!;
    const l2Stop = MUSEUM_STOPS.find((s) => s.id === "tutankhamun-galleries")!;
    const l1Peer = MUSEUM_STOPS.find((s) => s.id === "hanging-obelisk")!;

    // Reword labels to omit "Upper" and use arbitrary curator phrasing
    const rewordedL1 = { ...l1Stop, floorLevel: "Main Entry Atrium" };
    const rewordedL2 = { ...l2Stop, floorLevel: "Royal Galleries Mezzanine" };
    const rewordedL1Peer = { ...l1Peer, floorLevel: "Sunlit Courtyard Promenade" };

    // Entry gate -> L2 stop must still report a floor change
    const fromGateToL2 = buildDirectionsFromPrev(null, rewordedL2, "Gate 2", BASE_ACC);
    assert.equal(fromGateToL2.floorChange, "Ground Level → Upper Gallery Level");

    // L1 -> L2 must detect ascent and include floorChange
    const ascent = buildDirectionsFromPrev(rewordedL1, rewordedL2, "Gate 2", {
      ...BASE_ACC,
      stepFreeRequired: true,
    });
    assert.equal(ascent.floorChange, "Main Entry Atrium → Royal Galleries Mezzanine");
    assert.ok(ascent.steps.some((s) => s.includes("step-free lifts up")));

    // L2 -> L1 must detect descent and include floorChange
    const descent = buildDirectionsFromPrev(rewordedL2, rewordedL1, "Gate 2", BASE_ACC);
    assert.equal(descent.floorChange, "Royal Galleries Mezzanine → Main Entry Atrium");
    assert.ok(descent.steps.some((s) => s.includes("down to Ground Level")));

    // L1 -> L1 with different display labels must NOT report a floor change or extra lift penalty
    const sameFloor = buildDirectionsFromPrev(rewordedL1, rewordedL1Peer, "Gate 2", BASE_ACC);
    assert.equal(sameFloor.floorChange, null);

    const stepFreeSameFloor = computeWalkingMinutes(rewordedL1, rewordedL1Peer, {
      ...BASE_ACC,
      stepFreeRequired: true,
    });
    const stepFreeCrossFloor = computeWalkingMinutes(
      rewordedL1,
      { ...rewordedL1Peer, floorId: "L2" },
      { ...BASE_ACC, stepFreeRequired: true }
    );
    assert.equal(stepFreeCrossFloor, stepFreeSameFloor + 1);
  });
});
