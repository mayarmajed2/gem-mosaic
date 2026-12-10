import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateJourneyPlan } from "./journeyEngine";
import { mutateDnaVector } from "./dnaEngine";
import { getAsymmetricTilesForStop, getBestCuratedEchoForStop } from "./livingMosaicData";
import {
  buildElasticSplitOffer,
  applyLiveDnaMutation,
  buildSmartDetourDeal,
  applySmartDetourDeal,
  reanchorJourneyToGate,
} from "./livingMosaicEngine";

const BASE_ACC = {
  wheelchairFriendly: false,
  avoidStairs: false,
  audioFirst: false,
  sensoryFriendly: false,
  childFriendly: false,
};

describe("Living Mosaic Phase 1 — DNA Mutation, Asymmetric Tiles, Child-Safe Split & Smart Detour", () => {
  it("mutateDnaVector smoothly shifts DNA by 8%-15% toward stop dominant dimensions and bounds values", () => {
    const start = {
      monumentality: 0.5,
      artisticDetail: 0.5,
      mystery: 0.5,
      humanStories: 0.5,
      powerRoyalty: 0.5,
      engineeringInnovation: 0.5,
    };
    const stopVec = {
      monumentality: 0.78,
      artisticDetail: 0.45,
      mystery: 0.6,
      humanStories: 0.4,
      powerRoyalty: 0.45,
      engineeringInnovation: 0.99,
    };

    const res = mutateDnaVector(start, stopVec, "amazed");
    assert.equal(res.dimensionChanged, "engineeringInnovation");
    assert.ok(res.deltaPercent >= 8 && res.deltaPercent <= 16, `Expected 8..16% shift, got ${res.deltaPercent}`);
    assert.equal(res.crossedThreshold, true);
    assert.ok(res.updatedVector.engineeringInnovation > start.engineeringInnovation);

    const neg = mutateDnaVector(start, stopVec, "skipped");
    assert.ok(neg.deltaPercent <= -7, `Expected negative shift on skip, got ${neg.deltaPercent}`);
  });

  it("provides curated Asymmetric Mosaic Tiles and Solo DNA-Twin Echoes for flagship stops", () => {
    const khufu = getAsymmetricTilesForStop("khufu-boats-museum", "Khufu's Solar Boats", "مراكب خوفو");
    assert.ok(khufu.tiles.length >= 3);
    assert.ok(khufu.combinedReveal.synthesizedStoryEn.includes("1,224"));

    const echo = getBestCuratedEchoForStop("tutankhamun-galleries", "Tutankhamun", "توت عنخ آمون", "artisticDetail");
    assert.ok(echo.primary.matchPercent >= 90);
    assert.ok(echo.primary.secretEn.length > 20);
  });

  it("STRICT CHILD-SAFETY GUARDRAIL: disables Elastic Split whenever any group member is a child", () => {
    const familyJourney = generateJourneyPlan({
      id: "jrn_family_safe",
      mode: "group",
      members: [
        {
          name: "Layla",
          ageGroup: "adult",
          vector: { monumentality: 0.2, artisticDetail: 0.9, mystery: 0.85, humanStories: 0.8, powerRoyalty: 0.2, engineeringInnovation: 0.3 },
          title: "Art Observer",
        },
        {
          name: "Omar",
          ageGroup: "child",
          vector: { monumentality: 0.95, artisticDetail: 0.2, mystery: 0.3, humanStories: 0.2, powerRoyalty: 0.9, engineeringInnovation: 0.95 },
          title: "Young Builder",
        },
      ],
      availableMinutes: 150,
      entryGate: "1",
      previousVisits: 0,
      accessibility: { ...BASE_ACC, childFriendly: true },
      includeDining: true,
    });

    const splitOffer = buildElasticSplitOffer(familyJourney);
    assert.equal(splitOffer, null, "Elastic split MUST be strictly null when a child is in the group");
  });

  it("generates an Adult-Only 15-min Elastic Split with Synchronized Reunion Card when adults have high DNA divergence", () => {
    const adultGroup = generateJourneyPlan({
      id: "jrn_adults_split",
      mode: "group",
      members: [
        {
          name: "Nadia",
          ageGroup: "adult",
          vector: { monumentality: 0.2, artisticDetail: 0.95, mystery: 0.88, humanStories: 0.82, powerRoyalty: 0.25, engineeringInnovation: 0.2 },
          title: "Detail Observer",
        },
        {
          name: "Karim",
          ageGroup: "adult",
          vector: { monumentality: 0.95, artisticDetail: 0.2, mystery: 0.25, humanStories: 0.2, powerRoyalty: 0.85, engineeringInnovation: 0.96 },
          title: "Silent Engineer",
        },
      ],
      availableMinutes: 150,
      entryGate: "1",
      previousVisits: 0,
      accessibility: BASE_ACC,
      includeDining: true,
    });

    const splitOffer = buildElasticSplitOffer(adultGroup);
    assert.ok(splitOffer, "Expected adult-only Elastic Split offer for divergent adults");
    assert.equal(splitOffer.durationMinutes, 15);
    assert.equal(splitOffer.branches.length, 2);
    assert.notEqual(splitOffer.branches[0].stopId, splitOffer.branches[1].stopId);
    assert.ok(splitOffer.reunionCard.promptEn.includes(splitOffer.reunionStopName));
  });

  it("builds and applies an Anti-Queue Smart Detour Deal and Live DNA Mutation upgrade cleanly", () => {
    const solo = generateJourneyPlan({
      id: "jrn_detour_test",
      mode: "solo",
      members: [
        {
          name: "Sameh",
          ageGroup: "adult",
          vector: { monumentality: 0.7, artisticDetail: 0.6, mystery: 0.65, humanStories: 0.5, powerRoyalty: 0.8, engineeringInnovation: 0.85 },
          title: "Explorer",
        },
      ],
      availableMinutes: 150,
      entryGate: "1",
      previousVisits: 0,
      accessibility: BASE_ACC,
      includeDining: false,
    });

    const deal = buildSmartDetourDeal(solo, "tutankhamun-galleries");
    assert.equal(deal.congestedStopId, "tutankhamun-galleries");
    assert.ok(deal.currentWaitMinutes >= 20);
    assert.ok(deal.dnaMatchPercent >= 84);
    assert.notEqual(deal.detourStop.stopId, "tutankhamun-galleries");

    const updated = applySmartDetourDeal(solo, deal);
    const currentStop = updated.stops.find((s) => s.status === "current");
    assert.equal(currentStop?.stopId, deal.detourStop.stopId);

    const mut = applyLiveDnaMutation(solo, "khufu-boats-museum", "deep_dive_opened");
    assert.ok(mut.dnaShiftSummary.deltaPercent >= 8);
    assert.ok(mut.updatedJourney.evolvedVector.engineeringInnovation > solo.evolvedVector.engineeringInnovation);
  });

  it("re-anchors journey origin, walking minutes, and opening sequence across official GEM Access Gates (Gate 2, Gate 7, Zone 10)", () => {
    const base = generateJourneyPlan({
      id: "jrn_gate_aware_test",
      mode: "solo",
      members: [
        {
          name: "Mayar",
          ageGroup: "adult",
          vector: { monumentality: 0.8, artisticDetail: 0.7, mystery: 0.6, humanStories: 0.6, powerRoyalty: 0.7, engineeringInnovation: 0.75 },
          title: "Explorer",
        },
      ],
      availableMinutes: 180,
      entryGate: "gate-2",
      previousVisits: 0,
      accessibility: BASE_ACC,
      includeDining: true,
    });

    const g2 = reanchorJourneyToGate(base, "gate-2");
    assert.equal(g2.gateProfile.id, "gate-2");
    assert.equal(g2.updatedJourney.stops[0].walkingMinutesFromPrev, 2);

    const g7 = reanchorJourneyToGate(base, "gate-7");
    assert.equal(g7.gateProfile.id, "gate-7");
    assert.ok(g7.gateProfile.exitReturnCueEn.includes("Gate 7"));

    const z10 = reanchorJourneyToGate(base, "zone-10");
    assert.equal(z10.gateProfile.id, "zone-10");
    assert.equal(z10.updatedJourney.stops[0].walkingMinutesFromPrev, 5);
    assert.ok(z10.updatedJourney.stops[0].directionsFromPrev.signageCue.includes("Zone 10"));
  });
});
