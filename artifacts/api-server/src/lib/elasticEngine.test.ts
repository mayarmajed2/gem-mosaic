import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateJourneyPlan } from "./journeyEngine";
import { computeElasticRipple, computeEnergyTrajectory } from "./elasticEngine";

const BASE_ACC = {
  wheelchairFriendly: false,
  avoidStairs: false,
  audioFirst: false,
  sensoryFriendly: false,
  childFriendly: false,
};

function makeSoloJourney(availableMinutes = 150, wheelchairFriendly = false) {
  return generateJourneyPlan({
    id: "jrn_elastic_test",
    mode: "solo",
    members: [
      {
        name: "Sameh",
        ageGroup: "adult",
        vector: {
          monumentality: 0.85,
          artisticDetail: 0.72,
          mystery: 0.68,
          humanStories: 0.45,
          powerRoyalty: 0.82,
          engineeringInnovation: 0.78,
        },
        title: "Architect of Eternity",
      },
    ],
    availableMinutes,
    entryGate: "1",
    previousVisits: 0,
    accessibility: { ...BASE_ACC, wheelchairFriendly, avoidStairs: wheelchairFriendly },
    includeDining: false,
  });
}

describe("Living Elastic Journey Engine — Time-Windowed Orienteering & Fatigue Model", () => {
  it("compresses dwell times first and strictly fits shrunk time budget while locking completed stops", () => {
    const j = makeSoloJourney(180);
    // Mark first stop completed
    j.stops[0].status = "completed";
    if (j.stops[1]) j.stops[1].status = "current";

    const result = computeElasticRipple(j, {
      remainingMinutesTarget: 55,
      energyLevel: 80,
      preview: true,
    });

    assert.equal(result.proposedJourney.stops[0].stopId, j.stops[0].stopId);
    assert.equal(result.proposedJourney.stops[0].status, "completed");
    assert.ok(
      result.diff.remainingMinutesAfter <= 55,
      `Expected remainingMinutesAfter <= 55, got ${result.diff.remainingMinutesAfter}`
    );
    assert.ok(
      result.diff.compressedStops.length > 0 || result.diff.removedStops.length > 0,
      "Expected elastic compression or pruning when shrinking budget to 55m"
    );
    // Compressed stops should auto-adapt content depth to quick_story
    for (const c of result.diff.compressedStops) {
      const stopInRoute = result.proposedJourney.stops.find((s) => s.stopId === c.stopId);
      assert.ok(stopInRoute);
      assert.ok((c.afterMinutes ?? 999) < (c.beforeMinutes ?? 0));
    }
  });

  it("inserts a verified seated rest stop when visitor energy drops low", () => {
    const j = makeSoloJourney(150);
    const result = computeElasticRipple(j, {
      remainingMinutesTarget: 120,
      energyLevel: 30,
      preview: true,
    });

    const hasRest = result.proposedJourney.stops.some(
      (s) => s.status !== "completed" && (s.role === "break" || s.stop.restAndFatigue?.isRestStop)
    );
    assert.ok(hasRest, "Expected a verified seated rest stop when energyLevel is 30");
    assert.ok(
      result.diff.projectedEndEnergyAfter >= result.diff.projectedEndEnergyBefore,
      "Expected projected end energy to improve or stabilize after rest insertion"
    );
  });

  it("strictly preserves verified step-free accessibility across every elastic ripple", () => {
    const j = makeSoloJourney(150, true);
    const result = computeElasticRipple(j, {
      remainingMinutesTarget: 70,
      energyLevel: 35,
      crowdSensitivity: "avoid_crowds",
      curiosityBoostDimension: "engineeringInnovation",
      preview: true,
    });

    for (const js of result.proposedJourney.stops) {
      assert.equal(js.stop.accessibility.wheelchairFriendly, true);
      assert.equal(js.stop.accessibility.stepFree, true);
      assert.equal(js.stop.verification.accessibilityVerified, true);
    }
  });

  it("swaps busy stops for calmer alternatives when crowdSensitivity is avoid_crowds", () => {
    const j = makeSoloJourney(150);
    const busyBefore = j.stops.filter((s) => s.stop.simulatedCrowdLevel === "busy").length;
    const result = computeElasticRipple(j, {
      remainingMinutesTarget: 140,
      energyLevel: 75,
      crowdSensitivity: "avoid_crowds",
      preview: true,
    });
    const busyAfter = result.proposedJourney.stops.filter((s) => s.stop.simulatedCrowdLevel === "busy").length;
    assert.ok(busyAfter <= busyBefore, "Expected equal or fewer busy stops when avoiding crowds");
  });

  it("computes bounded energy trajectory metrics", () => {
    const j = makeSoloJourney(120);
    const traj = computeEnergyTrajectory(j.stops, 85, false);
    assert.equal(traj.startEnergy, 85);
    assert.ok(traj.endEnergy >= 5 && traj.endEnergy <= 100);
    assert.ok(traj.totalWalkingMeters > 0);
  });
});
