import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { JURY_SCENARIOS } from './jury-scenarios.ts';
import { generateJourneyPlan } from '../../../api-server/src/lib/journeyEngine.ts';
import type { GroupMember, AccessibilityPrefs, VisitorContext, VisitMode, ContentDepthLevel } from '../../../api-server/src/lib/journeyEngine.ts';

describe('Jury Demonstration Mode — 7 Live Scenarios', () => {
  it('defines all 7 required visitor scenarios with bilingual labels and distinct profiles', () => {
    assert.equal(JURY_SCENARIOS.length, 7);
    const ids = JURY_SCENARIOS.map((s) => s.id);
    assert.deepEqual(ids, [
      'international-tourist-90m',
      'egyptian-family-2h',
      'step-free-visitor-2h',
      'history-enthusiast-3h',
      'returning-visitor',
      'time-limited-solo-30m',
      'mixed-needs-group',
    ]);
    for (const sc of JURY_SCENARIOS) {
      assert.ok(sc.titleEn.trim().length > 0);
      assert.ok(sc.titleAr.trim().length > 0);
      assert.ok(sc.personaEn.trim().length > 0);
      assert.ok(sc.personaAr.trim().length > 0);
    }
  });

  it('executes all 7 scenarios through the live journey engine with distinct routes, pacing, constraints, and depth', () => {
    const outputs = JURY_SCENARIOS.map((sc) => {
      const payload = sc.buildPayload('1', 'en');
      const journey = generateJourneyPlan({
        id: `test_${sc.id}`,
        mode: payload.mode,
        members: payload.members as GroupMember[],
        availableMinutes: payload.availableMinutes,
        entryGate: payload.entryGate,
        previousVisits: payload.previousVisits,
        accessibility: payload.accessibility as AccessibilityPrefs,
        includeDining: payload.includeDining,
        visitMode: payload.visitMode as VisitMode,
        visitorContext: payload.visitorContext as VisitorContext,
        preferredContentDepth: payload.preferredContentDepth as ContentDepthLevel,
        completedStopIds: payload.completedStopIds ?? [],
      });
      return { sc, payload, journey };
    });

    // Verify all 7 produced non-empty routes
    for (const { sc, journey } of outputs) {
      assert.ok(journey.stops.length > 0, `Scenario ${sc.id} produced 0 stops`);
      assert.equal(journey.visitMode, sc.visitMode, `Scenario ${sc.id} visitMode mismatch`);
      assert.equal(journey.preferredContentDepth, sc.preferredContentDepth, `Scenario ${sc.id} depth mismatch`);
    }

    // Time-limited 30m solo explorer must be much shorter than 3h history enthusiast
    const solo30 = outputs.find((o) => o.sc.id === 'time-limited-solo-30m')!.journey;
    const hist3h = outputs.find((o) => o.sc.id === 'history-enthusiast-3h')!.journey;
    assert.ok(solo30.stops.length < hist3h.stops.length, '30m route should have fewer stops than 3h history route');
    assert.ok(solo30.totalPlannedMinutes <= 45, '30m route should stay tightly bounded');

    // Step-Free visitor and Mixed-Needs Group must enforce wheelchair/step-free hard constraints
    const stepFree = outputs.find((o) => o.sc.id === 'step-free-visitor-2h')!.journey;
    assert.equal(stepFree.effectiveConstraints.stepFreeRequired, true);
    assert.equal(stepFree.accessibility.avoidStairs, true);
    for (const js of stepFree.stops) {
      assert.equal(js.stop.accessibility.wheelchairFriendly, true, `Non-wheelchair stop ${js.stopId} in step-free route`);
    }

    const mixedGroup = outputs.find((o) => o.sc.id === 'mixed-needs-group')!.journey;
    assert.equal(mixedGroup.mode, 'group');
    assert.equal(mixedGroup.members.length, 3);
    assert.equal(mixedGroup.effectiveConstraints.stepFreeRequired, true);
    assert.ok(mixedGroup.fairnessScores.length === 3);

    // Returning visitor should suppress previously completed stops
    const returning = outputs.find((o) => o.sc.id === 'returning-visitor')!.journey;
    const returningIds = new Set(returning.stops.map((s) => s.stopId));
    assert.equal(returningIds.has('hanging-obelisk'), false, 'Returning visitor should avoid completed hanging-obelisk');
    assert.equal(returningIds.has('grand-hall-ramses'), false, 'Returning visitor should avoid completed grand-hall-ramses');

    // Routes across the 7 scenarios should be visibly distinct (at least 5 unique stop sequences)
    const uniqueSequences = new Set(outputs.map((o) => o.journey.stops.map((s) => s.stopId).join(',')));
    assert.ok(uniqueSequences.size >= 5, `Expected distinct routes across scenarios, got ${uniqueSequences.size}`);
  });
});
