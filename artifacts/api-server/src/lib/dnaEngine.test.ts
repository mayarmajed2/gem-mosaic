import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DNA_STIMULI,
  deriveArchetype,
  estimatePosterior,
  selectNextPair,
  type DnaAnswerInput,
} from "./dnaEngine";
import { DNA_DIMENSIONS, type DnaVector } from "./gemData";

function assertVectorInBounds(vector: DnaVector, min: number, max: number, label: string) {
  for (const dim of DNA_DIMENSIONS) {
    const val = vector[dim];
    assert.ok(Number.isFinite(val), `${label}.${dim} must be finite, got ${val}`);
    assert.ok(
      val >= min && val <= max,
      `${label}.${dim} must be within [${min}, ${max}], got ${val}`
    );
  }
}

describe("dnaEngine stimuli integrity", () => {
  it("defines 8 stimuli with valid normalized vectors across all 6 dimensions", () => {
    assert.equal(DNA_STIMULI.length, 8);
    const ids = new Set<string>();
    for (const stim of DNA_STIMULI) {
      assert.ok(!ids.has(stim.id), `Duplicate stimulus id: ${stim.id}`);
      ids.add(stim.id);
      assertVectorInBounds(stim.vector, 0, 1, `stimulus(${stim.id})`);
      assert.ok(stim.dominantDimensions.length >= 1);
    }
  });
});

describe("dnaEngine estimatePosterior normalization and bounds", () => {
  it("returns uniform 0.5 prior and 1.0 uncertainty for empty history", () => {
    const { vector, uncertainty } = estimatePosterior([]);
    for (const dim of DNA_DIMENSIONS) {
      assert.equal(vector[dim], 0.5);
      assert.equal(uncertainty[dim], 1.0);
    }
  });

  it("ignores skip choices and unknown stimulus IDs without mutating prior", () => {
    const history: DnaAnswerInput[] = [
      { leftId: "stim-colossus", rightId: "stim-artisan-ostraca", choice: "skip" },
      { leftId: "non-existent-left", rightId: "stim-colossus", choice: "left" },
      { leftId: "stim-colossus", rightId: "non-existent-right", choice: "right" },
    ];
    const { vector, uncertainty } = estimatePosterior(history);
    for (const dim of DNA_DIMENSIONS) {
      assert.equal(vector[dim], 0.5);
      assert.equal(uncertainty[dim], 1.0);
    }
  });

  it("shifts preferences in the direction of chosen stimulus and lowers uncertainty", () => {
    const leftChoice = estimatePosterior([
      { leftId: "stim-colossus", rightId: "stim-artisan-ostraca", choice: "left" },
    ]);
    const rightChoice = estimatePosterior([
      { leftId: "stim-colossus", rightId: "stim-artisan-ostraca", choice: "right" },
    ]);

    assert.ok(
      leftChoice.vector.monumentality > 0.5,
      "Choosing colossus should raise monumentality above prior"
    );
    assert.ok(
      leftChoice.vector.humanStories < 0.5,
      "Choosing colossus over ostraca should lower humanStories below prior"
    );
    assert.ok(
      rightChoice.vector.humanStories > 0.5,
      "Choosing ostraca should raise humanStories above prior"
    );
    assert.ok(
      rightChoice.vector.monumentality < 0.5,
      "Choosing ostraca over colossus should lower monumentality below prior"
    );

    assertVectorInBounds(leftChoice.vector, 0.08, 0.96, "leftChoice.vector");
    assertVectorInBounds(leftChoice.uncertainty, 0.2, 1.0, "leftChoice.uncertainty");
    assert.ok(leftChoice.uncertainty.monumentality < 1.0);
    assert.ok(rightChoice.uncertainty.humanStories < 1.0);
  });

  it("pulls neutral answers toward 0.5 and keeps uncertainty >= 0.25", () => {
    const biased = estimatePosterior([
      { leftId: "stim-colossus", rightId: "stim-artisan-ostraca", choice: "left" },
    ]);
    const afterNeutral = estimatePosterior([
      { leftId: "stim-colossus", rightId: "stim-artisan-ostraca", choice: "left" },
      ...Array.from({ length: 20 }, (): DnaAnswerInput => ({
        leftId: "stim-colossus",
        rightId: "stim-artisan-ostraca",
        choice: "neutral",
      })),
    ]);

    assert.ok(
      Math.abs(afterNeutral.vector.monumentality - 0.5) <
        Math.abs(biased.vector.monumentality - 0.5),
      "Neutral choices should pull biased dimensions back toward 0.5"
    );
    assertVectorInBounds(afterNeutral.vector, 0.08, 0.96, "afterNeutral.vector");
    assertVectorInBounds(afterNeutral.uncertainty, 0.2, 1.0, "afterNeutral.uncertainty");

    const pureNeutral = estimatePosterior(
      Array.from({ length: 30 }, (): DnaAnswerInput => ({
        leftId: "stim-colossus",
        rightId: "stim-artisan-ostraca",
        choice: "neutral",
      }))
    );
    assertVectorInBounds(pureNeutral.uncertainty, 0.25, 1.0, "pureNeutral.uncertainty");
  });

  it("clamps vector values to [0.08, 0.96] and uncertainty to [0.2, 1.0] under extreme repeated inputs", () => {
    const repeatedLeft: DnaAnswerInput[] = Array.from({ length: 50 }, () => ({
      leftId: "stim-colossus",
      rightId: "stim-artisan-ostraca",
      choice: "left",
    }));
    const repeatedRight: DnaAnswerInput[] = Array.from({ length: 50 }, () => ({
      leftId: "stim-colossus",
      rightId: "stim-artisan-ostraca",
      choice: "right",
    }));

    const leftRes = estimatePosterior(repeatedLeft);
    const rightRes = estimatePosterior(repeatedRight);

    assertVectorInBounds(leftRes.vector, 0.08, 0.96, "repeatedLeft.vector");
    assertVectorInBounds(leftRes.uncertainty, 0.2, 1.0, "repeatedLeft.uncertainty");
    assertVectorInBounds(rightRes.vector, 0.08, 0.96, "repeatedRight.vector");
    assertVectorInBounds(rightRes.uncertainty, 0.2, 1.0, "repeatedRight.uncertainty");

    assert.equal(leftRes.vector.monumentality, 0.96);
    assert.equal(leftRes.vector.humanStories, 0.08);
    assert.equal(leftRes.uncertainty.monumentality, 0.2);

    assert.equal(rightRes.vector.humanStories, 0.96);
    assert.equal(rightRes.vector.monumentality, 0.08);
    assert.equal(rightRes.uncertainty.humanStories, 0.2);
  });
});

describe("dnaEngine selectNextPair active elicitation", () => {
  it("clamps totalRounds to [3, 4] and completes cleanly over a full 4-round session", () => {
    assert.equal(selectNextPair([], 1).totalRounds, 3);
    assert.equal(selectNextPair([], 10).totalRounds, 4);

    const history: DnaAnswerInput[] = [];
    const seenPairs = new Set<string>();

    for (let round = 1; round <= 4; round++) {
      const next = selectNextPair(history, 4);
      assert.equal(next.isComplete, false);
      assert.equal(next.round, round);
      assert.ok(next.pair !== null, `Expected pair on round ${round}`);
      assert.notEqual(next.pair.left.id, next.pair.right.id);

      const pairKey = [next.pair.left.id, next.pair.right.id].sort().join("|");
      assert.ok(!seenPairs.has(pairKey), `Repeated pair ${pairKey} on round ${round}`);
      seenPairs.add(pairKey);

      assertVectorInBounds(next.currentVector, 0.08, 0.96, `round${round}.currentVector`);
      assertVectorInBounds(next.uncertainty, 0.2, 1.0, `round${round}.uncertainty`);

      history.push({
        leftId: next.pair.left.id,
        rightId: next.pair.right.id,
        choice: round % 2 === 1 ? "left" : "right",
      });
    }

    const done = selectNextPair(history, 4);
    assert.equal(done.isComplete, true);
    assert.equal(done.pair, null);
    assert.equal(done.round, 4);
    assertVectorInBounds(done.currentVector, 0.08, 0.96, "done.currentVector");
    assertVectorInBounds(done.uncertainty, 0.2, 1.0, "done.uncertainty");
  });
});

describe("dnaEngine deriveArchetype", () => {
  it("returns Open-Horizon Explorer when skipped is true", () => {
    const vector: DnaVector = {
      monumentality: 0.9,
      artisticDetail: 0.2,
      mystery: 0.2,
      humanStories: 0.2,
      powerRoyalty: 0.2,
      engineeringInnovation: 0.2,
    };
    const archetype = deriveArchetype(vector, true);
    assert.equal(archetype.title, "Open-Horizon Explorer");
    assert.deepEqual(archetype.topDimensions, ["monumentality", "humanStories"]);
  });

  it("derives primary and secondary dimensions matching the highest vector scores", () => {
    const vector: DnaVector = {
      monumentality: 0.25,
      artisticDetail: 0.4,
      mystery: 0.85,
      humanStories: 0.3,
      powerRoyalty: 0.5,
      engineeringInnovation: 0.95,
    };
    const archetype = deriveArchetype(vector, false);
    assert.equal(archetype.title, "Explorer of Silent Engineering");
    assert.deepEqual(archetype.topDimensions, ["engineeringInnovation", "mystery"]);
    assert.ok(archetype.arabicTitle.length > 0);
    assert.ok(archetype.description.includes("Mystery"));
  });
});
