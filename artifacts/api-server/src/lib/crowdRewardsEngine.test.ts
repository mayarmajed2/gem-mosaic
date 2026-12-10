import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateJourneyPlan, applyStopInteraction } from "./journeyEngine";
import {
  SimulatedCrowdProvider,
  createEmptyRewardsWallet,
  evaluateCrowdRedistribution,
  applyCrowdAlternativeToJourney,
  registerPendingReward,
  verifyAndAwardReward,
  redeemDemoReward,
  evaluateReturnToGalleryPrompt,
  GEM_DEMO_REWARDS,
  MAX_REWARDS_PER_VISIT,
} from "./crowdRewardsEngine";

const BASE_ACC = {
  wheelchairFriendly: false,
  avoidStairs: false,
  stepFreeRequired: false,
  audioFirst: false,
  sensoryFriendly: false,
  childFriendly: false,
};

function makeJohnFamily() {
  return generateJourneyPlan({
    id: "test_john_family",
    mode: "group",
    members: [
      {
        name: "John",
        ageGroup: "adult",
        vector: { monumentality: 0.85, artisticDetail: 0.3, mystery: 0.4, humanStories: 0.75, powerRoyalty: 0.85, engineeringInnovation: 0.7 },
      },
      {
        name: "Sarah",
        ageGroup: "adult",
        vector: { monumentality: 0.6, artisticDetail: 0.96, mystery: 0.5, humanStories: 0.75, powerRoyalty: 0.6, engineeringInnovation: 0.4 },
      },
      {
        name: "Emma",
        ageGroup: "child",
        vector: { monumentality: 0.4, artisticDetail: 0.6, mystery: 0.96, humanStories: 0.7, powerRoyalty: 0.45, engineeringInnovation: 0.5 },
      },
      {
        name: "Adam",
        ageGroup: "child",
        vector: { monumentality: 0.6, artisticDetail: 0.35, mystery: 0.65, humanStories: 0.45, powerRoyalty: 0.4, engineeringInnovation: 0.96 },
      },
    ],
    availableMinutes: 120,
    entryGate: "Gate 2",
    entryGateId: "gate-2",
    previousVisits: 0,
    accessibility: { ...BASE_ACC, childFriendly: true },
    includeDining: false,
  });
}

function makeSamehSolo90() {
  return generateJourneyPlan({
    id: "test_sameh_solo",
    mode: "solo",
    members: [
      {
        name: "Sameh",
        ageGroup: "adult",
        vector: { monumentality: 0.72, artisticDetail: 0.35, mystery: 0.55, humanStories: 0.78, powerRoyalty: 0.65, engineeringInnovation: 0.96 },
      },
    ],
    availableMinutes: 90,
    entryGate: "Gate 2",
    entryGateId: "gate-2",
    previousVisits: 0,
    accessibility: BASE_ACC,
    includeDining: false,
  });
}

describe("GEM Rewards — Intelligent Crowd Redistribution", () => {
  it("runs John & Family end-to-end: surge -> café break -> verified +50 pts -> crowd clears -> return prompt", () => {
    const john = makeJohnFamily();
    const provider = new SimulatedCrowdProvider("tutankhamun_surge");
    let wallet = createEmptyRewardsWallet(john.id, "group");
    assert.equal(wallet.isSharedFamilyBalance, true);
    assert.equal(wallet.balance, 0);

    const advisory = evaluateCrowdRedistribution(john, "tutankhamun-galleries", provider);
    assert.equal(advisory.status, "congested");
    assert.ok(advisory.options.length <= 3 && advisory.options.length >= 2);
    const cafeOpt = advisory.options.find((o) => o.kind === "cafe_break");
    const gemOpt = advisory.options.find((o) => o.kind === "hidden_gem");
    const keepOpt = advisory.options.find((o) => o.kind === "keep_plan");
    assert.ok(cafeOpt && cafeOpt.pointsReward === 50);
    assert.ok(gemOpt && gemOpt.pointsReward === 30);
    assert.ok(keepOpt && keepOpt.pointsReward === 0);

    // Accept café break -> itinerary updates, NO points awarded yet
    const applied = applyCrowdAlternativeToJourney(john, cafeOpt.stopId!, advisory, provider);
    assert.equal(applied.ok, true);
    assert.ok(applied.commitment);
    assert.equal(applied.commitment!.status, "pending_checkin");
    wallet = registerPendingReward(wallet, applied.commitment!);
    assert.equal(wallet.balance, 0, "Points must NOT be awarded simply for clicking Accept");

    // Verify check-in completion -> +50 GEM Points awarded
    const verified = verifyAndAwardReward(wallet, cafeOpt.stopId!, { bypassCooldownForDemo: true });
    assert.equal(verified.ok, true);
    assert.equal(verified.pointsAwarded, 50);
    assert.equal(verified.wallet.balance, 50);
    wallet = verified.wallet;

    // Duplicate check-in is blocked
    const dup = verifyAndAwardReward(wallet, cafeOpt.stopId!, { bypassCooldownForDemo: true });
    assert.equal(dup.ok, false);
    assert.equal(dup.pointsAwarded, 0);
    assert.equal(dup.wallet.balance, 50);

    // Mark break completed & simulate Tutankhamun crowd clearing -> return prompt appears
    const afterBreak = applyStopInteraction(applied.updatedJourney, cafeOpt.stopId!, "complete").journey;
    provider.setScenario("tutankhamun_cleared");
    const returnPrompt = evaluateReturnToGalleryPrompt(afterBreak, wallet, provider);
    assert.ok(returnPrompt, "Should suggest returning to Tutankhamun once crowd clears");
    assert.equal(returnPrompt!.originalStopId, "tutankhamun-galleries");
    assert.equal(returnPrompt!.occupancyLevel, "moderate");
  });

  it("adapts recommendations for Sameh (solo 90 min) by skipping long café break and prioritizing nearby hidden gem", () => {
    const sameh = makeSamehSolo90();
    const provider = new SimulatedCrowdProvider("tutankhamun_surge");
    const advisory = evaluateCrowdRedistribution(sameh, "tutankhamun-galleries", provider);
    assert.equal(advisory.status, "congested");
    assert.equal(
      advisory.options.some((o) => o.kind === "cafe_break"),
      false,
      "Long café break should not be pushed on tight 90-min solo schedule"
    );
    assert.ok(advisory.timeBudgetNoteEn, "Should explain why café break was skipped");
    assert.ok(advisory.options.some((o) => o.kind === "hidden_gem" && o.pointsReward === 30));
    assert.ok(advisory.options.some((o) => o.kind === "keep_plan" && o.pointsReward === 0));
  });

  it("prevents crowd displacement by skipping full/capped cafés and routing to available capacity", () => {
    const john = makeJohnFamily();
    const provider = new SimulatedCrowdProvider("cafe_full_displacement_test");
    const advisory = evaluateCrowdRedistribution(john, "tutankhamun-galleries", provider);
    assert.equal(advisory.status, "congested");
    const cafeOpt = advisory.options.find((o) => o.kind === "cafe_break");
    assert.ok(cafeOpt);
    assert.notEqual(
      cafeOpt!.stopId,
      "glass-court-bazaar",
      "Must never redirect visitors to an already overcrowded / capped café"
    );
    assert.ok(
      cafeOpt!.stopId === "fine-dining-terrace" || cafeOpt!.stopId === "land-of-egypt-gardens",
      `Expected a low-crowd break alternative, got ${cafeOpt!.stopId}`
    );
    assert.equal(cafeOpt!.occupancyLevel, "low");
  });

  it("enforces wheelchair & step-free accessibility over rewards", () => {
    const nadia = generateJourneyPlan({
      id: "test_nadia_acc",
      mode: "solo",
      members: [
        {
          name: "Nadia",
          ageGroup: "senior",
          vector: { monumentality: 0.45, artisticDetail: 0.96, mystery: 0.5, humanStories: 0.82, powerRoyalty: 0.65, engineeringInnovation: 0.3 },
        },
      ],
      availableMinutes: 150,
      entryGate: "Gate 1",
      entryGateId: "gate-1",
      previousVisits: 0,
      accessibility: {
        ...BASE_ACC,
        wheelchairFriendly: true,
        avoidStairs: true,
        stepFreeRequired: true,
      },
      includeDining: false,
    });
    const provider = new SimulatedCrowdProvider("tutankhamun_surge");
    const advisory = evaluateCrowdRedistribution(nadia, "tutankhamun-galleries", provider);
    assert.equal(advisory.status, "congested");
    for (const opt of advisory.options) {
      if (opt.kind !== "keep_plan") {
        assert.equal(opt.wheelchairAccessible, true);
        assert.equal(opt.stepFree, true);
      }
    }
  });

  it("enforces demo reward redemption bounds and visit reward caps", () => {
    let wallet = createEmptyRewardsWallet("test_redeem", "solo");
    // Cannot redeem 50-pt reward with 0 balance
    const failRedeem = redeemDemoReward(wallet, GEM_DEMO_REWARDS[0].id);
    assert.equal(failRedeem.ok, false);
    assert.equal(failRedeem.voucherCode, null);

    // Award 50 points and redeem 50-pt beverage discount
    wallet = registerPendingReward(wallet, {
      id: "c1",
      journeyId: "test_redeem",
      stopId: "glass-court-bazaar",
      stopName: "Glass Court",
      stopArabicName: "الساحة الزجاجية",
      originalStopId: "tutankhamun-galleries",
      originalStopName: "Tutankhamun Galleries",
      originalStopArabicName: "قاعات توت عنخ آمون",
      rewardType: "cafe_break",
      points: 50,
      status: "pending_checkin",
      acceptedAt: new Date().toISOString(),
      dedupeKey: "test_redeem:glass-court-bazaar:cafe_break",
      canRevisitOriginal: true,
    });
    wallet = verifyAndAwardReward(wallet, "glass-court-bazaar", { bypassCooldownForDemo: true }).wallet;
    const okRedeem = redeemDemoReward(wallet, GEM_DEMO_REWARDS[0].id);
    assert.equal(okRedeem.ok, true);
    assert.ok(okRedeem.voucherCode?.startsWith("GEM-DEMO-"));
    assert.equal(okRedeem.wallet.balance, 0);

    // Visit cap enforcement
    const cappedWallet = { ...wallet, rewardsEarnedCount: MAX_REWARDS_PER_VISIT };
    const cappedCommit = registerPendingReward(cappedWallet, {
      id: "c4",
      journeyId: "test_redeem",
      stopId: "daily-life-ostraca",
      stopName: "Daily Life",
      stopArabicName: "الحياة اليومية",
      originalStopId: "tutankhamun-galleries",
      originalStopName: "Tutankhamun Galleries",
      originalStopArabicName: "قاعات توت عنخ آمون",
      rewardType: "less_crowded_gallery",
      points: 30,
      status: "pending_checkin",
      acceptedAt: new Date().toISOString(),
      dedupeKey: "test_redeem:daily-life-ostraca:less_crowded_gallery",
      canRevisitOriginal: true,
    });
    const capRes = verifyAndAwardReward(cappedCommit, "daily-life-ostraca", { bypassCooldownForDemo: true });
    assert.equal(capRes.ok, false);
    assert.equal(capRes.pointsAwarded, 0);
  });

  it("handles stale and unavailable crowd readings gracefully", () => {
    const john = makeJohnFamily();
    const staleProvider = new SimulatedCrowdProvider("stale_data");
    const staleAdv = evaluateCrowdRedistribution(john, "tutankhamun-galleries", staleProvider);
    assert.equal(staleAdv.status, "stale");
    assert.equal(staleAdv.options.length, 0);

    const normalProvider = new SimulatedCrowdProvider("normal");
    const missingAdv = evaluateCrowdRedistribution(john, "non-existent-gallery", normalProvider);
    assert.equal(missingAdv.status, "unavailable");
    assert.equal(missingAdv.options.length, 0);
  });
});
