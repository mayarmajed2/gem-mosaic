import test from 'node:test';
import assert from 'node:assert/strict';
import { generateJourneyPlan } from '../../../api-server/src/lib/journeyEngine';
import {
  compareWithStandardTour,
  countFlowBacktracks,
  buildStandardHighlightsTour,
} from '../../../api-server/src/lib/personalizationProof';
import { DNA_DIMENSIONS, type DnaDimensionKey } from '../../../api-server/src/lib/gemData';

const ACC = {
  wheelchairFriendly: false,
  avoidStairs: false,
  stepFreeRequired: false,
  audioFirst: false,
  sensoryFriendly: false,
  childFriendly: false,
};

function profileFor(dim: DnaDimensionKey) {
  const v = Object.fromEntries(DNA_DIMENSIONS.map((d) => [d, d === dim ? 0.95 : 0.25])) as Record<DnaDimensionKey, number>;
  return v;
}

function planFor(dim: DnaDimensionKey, minutes: number) {
  return generateJourneyPlan({
    id: `proof_${dim}_${minutes}`,
    mode: 'solo',
    members: [{ name: 'Visitor', ageGroup: 'adult', vector: profileFor(dim) }],
    availableMinutes: minutes,
    entryGate: 'Gate 2',
    entryGateId: 'gate-2',
    previousVisits: 0,
    accessibility: ACC,
    includeDining: false,
  });
}

test('Standard highlights tour is built from signature landmarks in physical order', () => {
  const tour = buildStandardHighlightsTour(4);
  assert.deepEqual(tour, ['hanging-obelisk', 'grand-hall-ramses', 'grand-staircase', 'giza-panoramic-window']);
});

test('Evidence: six curiosity profiles produce genuinely different routes than a fixed themed tour', () => {
  const report: string[] = [];
  for (const minutes of [60, 120, 180]) {
    const routes = DNA_DIMENSIONS.map((dim) => planFor(dim, minutes));
    const signatures = new Set(routes.map((r) => r.stops.map((s) => s.stopId).join('>')));
    const proofs = routes.map((r) => compareWithStandardTour(r.stops));
    const avgDiff = proofs.reduce((a, p) => a + p.differenceRatio, 0) / proofs.length;
    report.push(
      `${minutes} min: ${signatures.size}/6 distinct routes, avg ${(avgDiff * 100).toFixed(0)}% of stops differ from the standard tour`,
    );
    if (minutes >= 120) {
      assert.ok(signatures.size >= 5, `Expected >=5 distinct routes at ${minutes} min, got ${signatures.size}`);
      assert.ok(avgDiff >= 0.3, `Expected >=30% average difference at ${minutes} min, got ${avgDiff}`);
    }
  }
  console.log('\n[Personalization evidence]\n' + report.join('\n'));
});

test('Personalized routes respect GEM physical flow (no zig-zagging) from the main entrance', () => {
  for (const dim of DNA_DIMENSIONS) {
    const plan = planFor(dim, 180);
    const contentIds = plan.stops.filter((s) => s.role !== 'break').map((s) => s.stopId);
    assert.ok(
      countFlowBacktracks(contentIds) <= 1,
      `${dim} route backtracks too often: ${contentIds.join(' > ')}`,
    );
  }
});

test('compareWithStandardTour excludes breaks/dining and reports unique stops', () => {
  const proof = compareWithStandardTour([
    { stopId: 'hanging-obelisk', role: 'signature', stop: { category: 'monument' } },
    { stopId: 'fine-dining-terrace', role: 'break', stop: { category: 'dining' } },
    { stopId: 'senet-afterlife-mysteries', role: 'hidden_gem', stop: { category: 'gallery' } },
  ]);
  assert.deepEqual(proof.personalStopIds, ['hanging-obelisk', 'senet-afterlife-mysteries']);
  assert.deepEqual(proof.uniqueToVisitorIds, ['senet-afterlife-mysteries']);
  assert.equal(proof.differenceRatio, 0.5);
});
