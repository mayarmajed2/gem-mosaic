import crypto from "node:crypto";
import { Router, type IRouter } from "express";
import { journeysTable } from "@workspace/db";
import {
  GenerateJourneyBody,
  GenerateJourneyResponse,
  GetJourneyParams,
  GetJourneyResponse,
  ReplanJourneyParams,
  ReplanJourneyBody,
  ReplanJourneyResponse,
  PreviewReplanJourneyParams,
  PreviewReplanJourneyBody,
  PreviewReplanJourneyResponse,
  InteractWithStopParams,
  InteractWithStopBody,
  InteractWithStopResponse,
  GetJourneyKeepsakeParams,
  GetJourneyKeepsakeResponse,
} from "@workspace/api-zod";
import {
  generateJourneyPlan,
  previewDynamicReplan,
  applyStopInteraction,
  buildMosaicKeepsake,
  buildDirectionsFromPrev,
  computeGroupFairness,
  switchJourneyEntryGate,
  type JourneyData,
  type GroupMember,
  type JourneyStopData,
  type AccessibilityPrefs,
  type VisitorContext,
  type EffectiveConstraints,
  type FeasibilityNotice,
} from "../lib/journeyEngine";
import { computeElasticRipple, type ElasticPulseInput } from "../lib/elasticEngine";
import { getLivingBridgeForStop } from "../lib/livingMosaicData";
import {
  getAsymmetricTilesForStop,
  getBestCuratedEchoForStop,
  CURATED_MOOD_TAGS,
} from "../lib/livingMosaicData";
import {
  buildElasticSplitOffer,
  applyLiveDnaMutation,
  buildSmartDetourDeal,
  applySmartDetourDeal,
} from "../lib/livingMosaicEngine";
import type { LiveDnaInteractionType } from "../lib/dnaEngine";
import { topDimensionOf } from "../lib/journeyEngine";
import {
  getJourneyRowOrRecord,
  insertJourneyRecord,
  updateJourneyRecord,
  getLivingMosaicState,
  recordOperationalMetric,
  getRewardsWallet,
  saveRewardsWallet,
  getCrowdProvider,
} from "../lib/store";
import {
  evaluateCrowdRedistribution,
  applyCrowdAlternativeToJourney,
  registerPendingReward,
  verifyAndAwardReward,
  redeemDemoReward,
  evaluateReturnToGalleryPrompt,
  GEM_DEMO_REWARDS,
  type CrowdDemoScenarioId,
} from "../lib/crowdRewardsEngine";
import { resolveEffectiveConstraints } from "../lib/scoringEngine";
import {
  MUSEUM_STOPS,
  type DnaVector,
  type VisitMode,
  type ContentDepthLevel,
  type FloorId,
} from "../lib/gemData";

const router: IRouter = Router();

const VALID_DIMS = new Set([
  "monumentality",
  "artisticDetail",
  "mystery",
  "humanStories",
  "powerRoyalty",
  "engineeringInnovation",
]);

function parseElasticPulseBody(raw: unknown): { ok: true; data: ElasticPulseInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid elastic pulse payload" };
  }
  const obj = raw as Record<string, unknown>;
  const data: ElasticPulseInput = {};
  if (typeof obj.remainingMinutesTarget === "number" && Number.isFinite(obj.remainingMinutesTarget)) {
    data.remainingMinutesTarget = Math.max(15, Math.min(360, obj.remainingMinutesTarget));
  }
  if (typeof obj.lingeredMinutes === "number" && Number.isFinite(obj.lingeredMinutes)) {
    data.lingeredMinutes = Math.max(0, Math.min(180, obj.lingeredMinutes));
  }
  if (typeof obj.energyLevel === "number" && Number.isFinite(obj.energyLevel)) {
    data.energyLevel = Math.max(10, Math.min(100, obj.energyLevel));
  }
  if (obj.crowdSensitivity === "normal" || obj.crowdSensitivity === "avoid_crowds") {
    data.crowdSensitivity = obj.crowdSensitivity;
  }
  if (typeof obj.curiosityBoostDimension === "string" && VALID_DIMS.has(obj.curiosityBoostDimension)) {
    data.curiosityBoostDimension = obj.curiosityBoostDimension as ElasticPulseInput["curiosityBoostDimension"];
  }
  if (obj.paceOverride === "gentle" || obj.paceOverride === "moderate" || obj.paceOverride === "brisk") {
    data.paceOverride = obj.paceOverride;
  }
  if (typeof obj.preview === "boolean") {
    data.preview = obj.preview;
  }
  return { ok: true, data };
}

const CATALOG_FLOOR_BY_ID = new Map<string, FloorId>(
  MUSEUM_STOPS.map((stop) => [stop.id, stop.floorId])
);

function rowToJourney(row: typeof journeysTable.$inferSelect): JourneyData {
  const accessibility = row.accessibility as unknown as AccessibilityPrefs;
  const members = row.members as unknown as GroupMember[];
  const visitMode = (row.visitMode || "first_time_highlights") as VisitMode;
  const visitorContext = (row.visitorContext ?? {}) as VisitorContext;
  const preferredContentDepth = (row.preferredContentDepth || "explore") as ContentDepthLevel;

  const rawEffective = row.effectiveConstraints as Partial<EffectiveConstraints> | null;
  const effectiveConstraints: EffectiveConstraints =
    rawEffective && typeof rawEffective.timeBudgetMinutes === "number"
      ? (rawEffective as EffectiveConstraints)
      : resolveEffectiveConstraints({
          accessibility,
          members,
          availableMinutes: row.availableMinutes,
          visitMode,
        });

  const rawStops = row.stops as unknown as JourneyStopData[];
  const hydratedStops: JourneyStopData[] = rawStops.map((s) => {
    const floorId: FloorId =
      s.stop.floorId === "L1" || s.stop.floorId === "L2"
        ? s.stop.floorId
        : (CATALOG_FLOOR_BY_ID.get(s.stop.id) ?? "L1");
    return {
      ...s,
      stop: {
        ...s.stop,
        floorId,
      },
    };
  });
  const stops = hydratedStops.map((s, idx) => ({
    ...s,
    directionsFromPrev:
      s.directionsFromPrev ??
      buildDirectionsFromPrev(idx > 0 ? hydratedStops[idx - 1].stop : null, s.stop, row.entryGate, accessibility),
  }));

  const fairness = computeGroupFairness(stops, members);

  return {
    id: row.id,
    mode: row.mode as "solo" | "group",
    visitMode,
    visitorContext,
    preferredContentDepth,
    effectiveConstraints,
    completedHistoryStopIds: row.completedHistoryStopIds ?? [],
    feasibilityNotices: (row.feasibilityNotices ?? []) as FeasibilityNotice[],
    avgMemberSatisfaction: fairness.avgMemberSatisfaction,
    minMemberSatisfaction: fairness.minMemberSatisfaction,
    entryGate: row.entryGate,
    availableMinutes: row.availableMinutes,
    totalPlannedMinutes: row.totalPlannedMinutes,
    previousVisits: row.previousVisits,
    accessibility,
    narrativeThread: row.narrativeThread,
    members,
    initialVector: row.initialVector as unknown as DnaVector,
    evolvedVector: row.evolvedVector as unknown as DnaVector,
    stops,
    discoveryBalance: row.discoveryBalance,
    fairnessScores: fairness.fairnessScores,
    fairnessHarmonyIndex: row.fairnessHarmonyIndex,
    replanCount: row.replanCount,
    lastReplanReason: row.lastReplanReason ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

async function loadJourneyContext(id: string): Promise<{
  journey: JourneyData;
  replanTriggers: string[];
  chapterTwoCode: string;
} | null> {
  const found = await getJourneyRowOrRecord(id);
  if (!found) return null;
  if (found.kind === "db") {
    return {
      journey: rowToJourney(found.row),
      replanTriggers: found.row.replanTriggers ?? [],
      chapterTwoCode: found.row.chapterTwoCode,
    };
  }
  return {
    journey: found.record.journey,
    replanTriggers: found.record.replanTriggers,
    chapterTwoCode: found.record.chapterTwoCode,
  };
}

router.post("/journeys/generate", async (req, res): Promise<void> => {
  const parsed = GenerateJourneyBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid journey generate payload");
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const id = `jrn_${crypto.randomBytes(6).toString("hex")}`;
  const chapterTwoCode = `GEM-CH2-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const journey = generateJourneyPlan({
    id,
    mode: parsed.data.mode,
    members: parsed.data.members as GroupMember[],
    availableMinutes: parsed.data.availableMinutes,
    entryGate: parsed.data.entryGate,
    entryGateId: parsed.data.entryGateId ?? null,
    exitGateId: parsed.data.exitGateId ?? null,
    previousVisits: parsed.data.previousVisits,
    accessibility: parsed.data.accessibility,
    includeDining: parsed.data.includeDining,
    chapterTwoFromCode: parsed.data.chapterTwoFromCode ?? null,
    visitMode: parsed.data.visitMode,
    visitorContext: parsed.data.visitorContext,
    preferredContentDepth: parsed.data.preferredContentDepth,
    completedStopIds: parsed.data.completedStopIds ?? [],
  });

  await insertJourneyRecord({ journey, chapterTwoCode, replanTriggers: [] });

  res.status(201).json(GenerateJourneyResponse.parse(journey));
});

router.get("/journeys/:id", async (req, res): Promise<void> => {
  const params = GetJourneyParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const ctx = await loadJourneyContext(params.data.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  res.json(GetJourneyResponse.parse(ctx.journey));
});

router.post("/journeys/:id/elastic", async (req, res): Promise<void> => {
  const params = GetJourneyParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = parseElasticPulseBody(req.body);
  if (!body.ok) {
    res.status(400).json({ error: body.error });
    return;
  }

  const ctx = await loadJourneyContext(params.data.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  const result = computeElasticRipple(ctx.journey, body.data);

  if (!body.data.preview) {
    const triggerLabel =
      body.data.crowdSensitivity === "avoid_crowds"
        ? "elastic_avoid_crowds"
        : (body.data.energyLevel ?? 100) <= 45
          ? "elastic_low_energy"
          : body.data.curiosityBoostDimension
            ? `elastic_curiosity_${body.data.curiosityBoostDimension}`
            : "elastic_time_ripple";
    await updateJourneyRecord(params.data.id, result.proposedJourney, [
      ...ctx.replanTriggers,
      triggerLabel,
    ]);
  }

  res.json(result);
});

router.post("/journeys/:id/replan/preview", async (req, res): Promise<void> => {
  const params = PreviewReplanJourneyParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = PreviewReplanJourneyBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const ctx = await loadJourneyContext(params.data.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  const { proposedJourney, preview } = previewDynamicReplan(ctx.journey, body.data);

  res.json(PreviewReplanJourneyResponse.parse({ proposedJourney, preview }));
});

router.post("/journeys/:id/replan", async (req, res): Promise<void> => {
  const params = ReplanJourneyParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = ReplanJourneyBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const ctx = await loadJourneyContext(params.data.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  const { proposedJourney: updated, preview } = previewDynamicReplan(ctx.journey, body.data);

  if (body.data.preview) {
    res.json(ReplanJourneyResponse.parse({ ...updated, replanPreview: preview }));
    return;
  }

  const triggers = [...ctx.replanTriggers, body.data.trigger];
  await updateJourneyRecord(params.data.id, updated, triggers);

  res.json(ReplanJourneyResponse.parse(updated));
});

router.post("/journeys/:id/gate", async (req, res): Promise<void> => {
  const params = GetJourneyParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const entryGateId =
    typeof req.body?.entryGateId === "string"
      ? req.body.entryGateId
      : typeof req.body?.entryGate === "string"
        ? req.body.entryGate
        : "";
  if (!entryGateId) {
    res.status(400).json({ error: "entryGateId is required" });
    return;
  }
  const exitGateId = typeof req.body?.exitGateId === "string" ? req.body.exitGateId : null;

  const ctx = await loadJourneyContext(params.data.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  const updated = switchJourneyEntryGate(ctx.journey, entryGateId, exitGateId);
  await updateJourneyRecord(params.data.id, updated, [...ctx.replanTriggers, `switch_gate_${updated.entryGateId}`]);

  res.json(GetJourneyResponse.parse(updated));
});

router.post("/journeys/:id/stops/:stopId/interact", async (req, res): Promise<void> => {
  const params = InteractWithStopParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = InteractWithStopBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const ctx = await loadJourneyContext(params.data.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  const exists = ctx.journey.stops.some((s) => s.stopId === params.data.stopId);
  if (!exists) {
    res.status(404).json({ error: "Stop not found in this journey" });
    return;
  }

  const result = applyStopInteraction(ctx.journey, params.data.stopId, body.data.action);
  await updateJourneyRecord(params.data.id, result.journey);

  res.json(InteractWithStopResponse.parse(result));
});

router.get("/journeys/:id/living-mosaic", async (req, res): Promise<void> => {
  const ctx = await loadJourneyContext(req.params.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  const state = getLivingMosaicState(ctx.journey.id);
  const topDim = topDimensionOf(ctx.journey.evolvedVector);

  const tilesByStop: Record<string, ReturnType<typeof getAsymmetricTilesForStop>> = {};
  const echoesByStop: Record<string, ReturnType<typeof getBestCuratedEchoForStop>> = {};
  const livingBridgesByStop: Record<string, ReturnType<typeof getLivingBridgeForStop>> = {};

  for (const js of ctx.journey.stops) {
    tilesByStop[js.stopId] = getAsymmetricTilesForStop(js.stopId, js.stop.name, js.stop.arabicName);
    echoesByStop[js.stopId] = getBestCuratedEchoForStop(js.stopId, js.stop.name, js.stop.arabicName, topDim);
    livingBridgesByStop[js.stopId] = getLivingBridgeForStop(js.stopId);
  }

  const elasticSplitOffer = buildElasticSplitOffer(ctx.journey);

  res.json({
    journeyId: ctx.journey.id,
    tilesByStop,
    echoesByStop,
    livingBridgesByStop,
    moodTags: CURATED_MOOD_TAGS,
    elasticSplitOffer,
    lockedTileStopIds: state.lockedTileStopIds,
    passedEchoes: state.passedEchoes,
    canUndoDnaShift: Boolean(state.lastPreMutationJourney),
  });
});

router.post("/journeys/:id/living-mosaic/bridge-add", async (req, res): Promise<void> => {
  const ctx = await loadJourneyContext(req.params.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }
  const sourceStopId = typeof req.body?.sourceStopId === "string" ? req.body.sourceStopId : "";
  const bridge = getLivingBridgeForStop(sourceStopId);
  const targetStop = MUSEUM_STOPS.find((s) => s.id === bridge.targetStopId);
  if (!targetStop) {
    res.status(404).json({ error: "Target bridge stop not found" });
    return;
  }

  const alreadyIn = ctx.journey.stops.some((s) => s.stopId === targetStop.id);
  let updatedJourney = ctx.journey;

  if (!alreadyIn) {
    const currentIdx = Math.max(
      0,
      ctx.journey.stops.findIndex((s) => s.status === "current")
    );
    const prevStop = ctx.journey.stops[currentIdx]?.stop ?? null;
    const newStopEntry: JourneyStopData = {
      stopId: targetStop.id,
      stop: targetStop,
      order: currentIdx + 2,
      estimatedMinutes: bridge.durationMinutes,
      walkingMinutesFromPrev: bridge.walkMinutes,
      role: bridge.ringTag === "dining_contemporary" ? "break" : "shared_discovery",
      assignedToMember: null,
      whyRecommended: bridge.quickHookEn,
      status: "upcoming",
      fascinated: false,
      deepDiveOpened: false,
      lookUpDone: false,
      memberPerspectives: ctx.journey.members.map((m) => ({
        memberName: m.name,
        dimension: "humanStories",
        angleTitle: bridge.presentExtensionEn,
        story: bridge.quickHookEn,
        deepDive: bridge.futureExtensionEn,
        audioScript: bridge.quickHookEn,
      })),
      directionsFromPrev: buildDirectionsFromPrev(
        prevStop,
        targetStop,
        ctx.journey.entryGateId ?? ctx.journey.entryGate,
        ctx.journey.accessibility
      ),
    };

    const nextStops = [...ctx.journey.stops];
    nextStops.splice(currentIdx + 1, 0, newStopEntry);
    const reindexed = nextStops.map((s, idx) => ({ ...s, order: idx + 1 }));
    updatedJourney = {
      ...ctx.journey,
      stops: reindexed,
      totalPlannedMinutes: ctx.journey.totalPlannedMinutes + bridge.durationMinutes + bridge.walkMinutes,
      replanCount: ctx.journey.replanCount + 1,
      lastReplanReason: `Bridged Past → Present: added ${bridge.presentExtensionEn} (${bridge.walkMinutes}m away).`,
    };
    await updateJourneyRecord(ctx.journey.id, updatedJourney, [
      ...ctx.replanTriggers,
      `bridge_${bridge.ringTag}`,
    ]);
  }

  recordOperationalMetric({
    commercialRedirections: 1,
    workshopsBridged: bridge.ringTag === "programming_learning" ? 1 : 0,
    diningCommercialBridged: bridge.ringTag === "dining_contemporary" ? 1 : 0,
  });

  res.json({
    journey: GetJourneyResponse.parse(updatedJourney),
    bridge,
    added: !alreadyIn,
  });
});

router.post("/journeys/:id/living-mosaic/lock-tile", async (req, res): Promise<void> => {
  const ctx = await loadJourneyContext(req.params.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }
  const stopId = typeof req.body?.stopId === "string" ? req.body.stopId : "";
  if (!stopId) {
    res.status(400).json({ error: "stopId is required" });
    return;
  }

  const state = getLivingMosaicState(ctx.journey.id);
  if (!state.lockedTileStopIds.includes(stopId)) {
    state.lockedTileStopIds.push(stopId);
    recordOperationalMetric({ tilesLocked: 1 });
  }

  // Also stamp lookUpDone on the stop so keepsake and progress reflect it
  const result = applyStopInteraction(ctx.journey, stopId, "lookup_done");
  await updateJourneyRecord(ctx.journey.id, result.journey);

  res.json({
    lockedTileStopIds: state.lockedTileStopIds,
    journey: result.journey,
  });
});

router.post("/journeys/:id/living-mosaic/pass-echo", async (req, res): Promise<void> => {
  const ctx = await loadJourneyContext(req.params.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }
  const stopId = typeof req.body?.stopId === "string" ? req.body.stopId : "";
  const echoId = typeof req.body?.echoId === "string" ? req.body.echoId : "";
  const moodTag = typeof req.body?.moodTag === "string" ? req.body.moodTag : "awestruck";
  if (!stopId || !echoId) {
    res.status(400).json({ error: "stopId and echoId are required" });
    return;
  }

  const state = getLivingMosaicState(ctx.journey.id);
  if (!state.passedEchoes.some((e) => e.stopId === stopId)) {
    state.passedEchoes.push({
      stopId,
      echoId,
      moodTag,
      passedAt: new Date().toISOString(),
    });
    recordOperationalMetric({ echoesPassed: 1 });
  }
  if (!state.lockedTileStopIds.includes(stopId)) {
    state.lockedTileStopIds.push(stopId);
  }

  const result = applyStopInteraction(ctx.journey, stopId, "lookup_done");
  await updateJourneyRecord(ctx.journey.id, result.journey);

  res.json({
    passedEchoes: state.passedEchoes,
    lockedTileStopIds: state.lockedTileStopIds,
    journey: result.journey,
  });
});

router.post("/journeys/:id/living-mosaic/mutate-dna", async (req, res): Promise<void> => {
  const ctx = await loadJourneyContext(req.params.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  const state = getLivingMosaicState(ctx.journey.id);

  if (req.body?.undo === true && state.lastPreMutationJourney) {
    const restored = state.lastPreMutationJourney;
    state.lastPreMutationJourney = null;
    await updateJourneyRecord(ctx.journey.id, restored);
    res.json({
      undone: true,
      journey: restored,
      dnaShiftSummary: null,
    });
    return;
  }

  const stopId = typeof req.body?.stopId === "string" ? req.body.stopId : ctx.journey.stops[0]?.stopId ?? "";
  const rawType = req.body?.interactionType;
  const validTypes = new Set(["amazed", "deep_dive_opened", "extended_dwell", "skipped", "too_crowded"]);
  const interactionType: LiveDnaInteractionType = validTypes.has(rawType) ? rawType : "amazed";

  state.lastPreMutationJourney = ctx.journey;
  const { updatedJourney, dnaShiftSummary } = applyLiveDnaMutation(ctx.journey, stopId, interactionType);
  recordOperationalMetric({ dnaMutationsTriggered: 1 });
  await updateJourneyRecord(ctx.journey.id, updatedJourney);

  res.json({
    undone: false,
    journey: updatedJourney,
    dnaShiftSummary,
  });
});

router.post("/journeys/:id/living-mosaic/detour-deal", async (req, res): Promise<void> => {
  const ctx = await loadJourneyContext(req.params.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  const congestedStopId = typeof req.body?.congestedStopId === "string" ? req.body.congestedStopId : null;
  const action = req.body?.action === "accept" ? "accept" : "preview";
  const deal = buildSmartDetourDeal(ctx.journey, congestedStopId);

  if (action === "preview") {
    recordOperationalMetric({ detoursOffered: 1 });
    res.json({ deal, accepted: false, journey: ctx.journey });
    return;
  }

  const updated = applySmartDetourDeal(ctx.journey, deal);
  recordOperationalMetric({
    detoursAccepted: 1,
    minutesSavedTotal: deal.minutesSaved,
    commercialRedirections: deal.isCommercialOrAmenity ? 1 : 0,
  });
  await updateJourneyRecord(ctx.journey.id, updated, [...ctx.replanTriggers, "smart_detour_accepted"]);

  res.json({ deal, accepted: true, journey: updated });
});

// ---------------------------------------------------------------------------
// GEM Rewards — Intelligent Crowd Redistribution Routes
// ---------------------------------------------------------------------------

function resolveNextCongestionTarget(journey: JourneyData, explicitStopId?: string | null): string {
  if (explicitStopId) return explicitStopId;
  const active =
    journey.stops.find((s) => s.status === "current") ??
    journey.stops.find((s) => s.status === "upcoming");
  return active?.stop.id ?? "tutankhamun-galleries";
}

router.get("/journeys/:id/crowd-status", async (req, res): Promise<void> => {
  const ctx = await loadJourneyContext(req.params.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }
  const provider = getCrowdProvider(ctx.journey.id);
  const wallet = getRewardsWallet(ctx.journey.id, ctx.journey.mode);
  const requestedStopId =
    typeof req.query.stopId === "string" ? req.query.stopId : null;
  const targetStopId = resolveNextCongestionTarget(ctx.journey, requestedStopId);
  const rawAdvisory = evaluateCrowdRedistribution(ctx.journey, targetStopId, provider);
  const dismissed = wallet.dismissedCongestionStopIds.includes(targetStopId);
  const advisory = dismissed && rawAdvisory.status === "congested"
    ? { ...rawAdvisory, status: "clear" as const, options: [] }
    : rawAdvisory;
  const returnPrompt = evaluateReturnToGalleryPrompt(ctx.journey, wallet, provider);

  res.json({
    scenario: provider.getScenario(),
    isSimulated: provider.isSimulated,
    targetStopId,
    advisory,
    returnPrompt,
    wallet,
    demoRewardsCatalog: GEM_DEMO_REWARDS,
    snapshots: provider.getAllSnapshots(),
  });
});

router.post("/journeys/:id/crowd-scenario", async (req, res): Promise<void> => {
  const ctx = await loadJourneyContext(req.params.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }
  const validScenarios: CrowdDemoScenarioId[] = [
    "normal",
    "tutankhamun_surge",
    "tutankhamun_cleared",
    "cafe_full_displacement_test",
    "stale_data",
  ];
  const scenario = validScenarios.includes(req.body?.scenario)
    ? (req.body.scenario as CrowdDemoScenarioId)
    : "tutankhamun_surge";

  const provider = getCrowdProvider(ctx.journey.id);
  provider.setScenario(scenario);

  // If a surge scenario is triggered, clear prior dismissal for Tutankhamun so the jury sees it cleanly
  const wallet = getRewardsWallet(ctx.journey.id, ctx.journey.mode);
  if (scenario === "tutankhamun_surge" || scenario === "cafe_full_displacement_test") {
    const cleaned = {
      ...wallet,
      dismissedCongestionStopIds: wallet.dismissedCongestionStopIds.filter(
        (id) => id !== "tutankhamun-galleries"
      ),
    };
    saveRewardsWallet(ctx.journey.id, cleaned);
  }

  const targetStopId =
    typeof req.body?.stopId === "string"
      ? req.body.stopId
      : scenario === "tutankhamun_surge" || scenario === "cafe_full_displacement_test"
        ? "tutankhamun-galleries"
        : resolveNextCongestionTarget(ctx.journey);

  const updatedWallet = getRewardsWallet(ctx.journey.id, ctx.journey.mode);
  const advisory = evaluateCrowdRedistribution(ctx.journey, targetStopId, provider);
  const returnPrompt = evaluateReturnToGalleryPrompt(ctx.journey, updatedWallet, provider);

  res.json({
    scenario: provider.getScenario(),
    isSimulated: provider.isSimulated,
    targetStopId,
    advisory,
    returnPrompt,
    wallet: updatedWallet,
    demoRewardsCatalog: GEM_DEMO_REWARDS,
    snapshots: provider.getAllSnapshots(),
  });
});

router.post("/journeys/:id/crowd-redistribution/accept", async (req, res): Promise<void> => {
  const ctx = await loadJourneyContext(req.params.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }
  const chosenStopId = typeof req.body?.chosenStopId === "string" ? req.body.chosenStopId : "";
  const targetStopId = resolveNextCongestionTarget(
    ctx.journey,
    typeof req.body?.targetStopId === "string" ? req.body.targetStopId : null
  );
  const provider = getCrowdProvider(ctx.journey.id);
  const advisory = evaluateCrowdRedistribution(ctx.journey, targetStopId, provider);
  const result = applyCrowdAlternativeToJourney(ctx.journey, chosenStopId, advisory, provider);

  if (!result.ok || !result.commitment) {
    res.status(400).json({ error: result.error ?? "Unable to apply alternative" });
    return;
  }

  let wallet = getRewardsWallet(ctx.journey.id, ctx.journey.mode);
  wallet = registerPendingReward(wallet, result.commitment);
  saveRewardsWallet(ctx.journey.id, wallet);

  await updateJourneyRecord(
    ctx.journey.id,
    result.updatedJourney,
    [...ctx.replanTriggers, "crowd_redistribution_accepted"]
  );
  recordOperationalMetric({
    detoursOffered: 1,
    detoursAccepted: 1,
    minutesSavedTotal: advisory.crowd?.estimatedWaitMinutes ?? 15,
    commercialRedirections: result.commitment.rewardType === "cafe_break" ? 1 : 0,
  });

  res.json({
    ok: true,
    journey: result.updatedJourney,
    commitment: result.commitment,
    wallet,
    explanationEn: result.explanationEn,
    explanationAr: result.explanationAr,
    revisitRescheduled: result.revisitRescheduled,
  });
});

router.post("/journeys/:id/crowd-redistribution/decline", async (req, res): Promise<void> => {
  const ctx = await loadJourneyContext(req.params.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }
  const targetStopId = resolveNextCongestionTarget(
    ctx.journey,
    typeof req.body?.targetStopId === "string" ? req.body.targetStopId : null
  );
  const wallet = getRewardsWallet(ctx.journey.id, ctx.journey.mode);
  const nextWallet = wallet.dismissedCongestionStopIds.includes(targetStopId)
    ? wallet
    : {
        ...wallet,
        dismissedCongestionStopIds: [...wallet.dismissedCongestionStopIds, targetStopId],
      };
  saveRewardsWallet(ctx.journey.id, nextWallet);
  res.json({ ok: true, wallet: nextWallet });
});

router.post("/journeys/:id/rewards/verify-checkin", async (req, res): Promise<void> => {
  const ctx = await loadJourneyContext(req.params.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }
  const stopId = typeof req.body?.stopId === "string" ? req.body.stopId : "";
  const bypassCooldownForDemo = req.body?.bypassCooldownForDemo === true;
  const wallet = getRewardsWallet(ctx.journey.id, ctx.journey.mode);
  const result = verifyAndAwardReward(wallet, stopId, { bypassCooldownForDemo });

  if (!result.ok) {
    res.status(400).json({
      ok: false,
      awarded: false,
      pointsAwarded: 0,
      wallet: result.wallet,
      messageEn: result.messageEn,
      messageAr: result.messageAr,
    });
    return;
  }

  saveRewardsWallet(ctx.journey.id, result.wallet);
  const provider = getCrowdProvider(ctx.journey.id);
  provider.releaseRedirectSlot(stopId);

  // Also mark the alternative stop completed in the journey if not already completed
  const updatedJourney = applyStopInteraction(ctx.journey, stopId, "complete").journey;
  await updateJourneyRecord(ctx.journey.id, updatedJourney);

  const returnPrompt = evaluateReturnToGalleryPrompt(updatedJourney, result.wallet, provider);
  res.json({
    ok: true,
    awarded: result.awarded,
    pointsAwarded: result.pointsAwarded,
    wallet: result.wallet,
    journey: updatedJourney,
    returnPrompt,
    messageEn: result.messageEn,
    messageAr: result.messageAr,
  });
});

router.post("/journeys/:id/rewards/redeem", async (req, res): Promise<void> => {
  const ctx = await loadJourneyContext(req.params.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }
  const rewardOfferId = typeof req.body?.rewardOfferId === "string" ? req.body.rewardOfferId : "";
  const wallet = getRewardsWallet(ctx.journey.id, ctx.journey.mode);
  const result = redeemDemoReward(wallet, rewardOfferId);
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  saveRewardsWallet(ctx.journey.id, result.wallet);
  res.json(result);
});

router.get("/journeys/:id/keepsake", async (req, res): Promise<void> => {
  const params = GetJourneyKeepsakeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const ctx = await loadJourneyContext(params.data.id);
  if (!ctx) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  const keepsake = buildMosaicKeepsake(ctx.journey, ctx.chapterTwoCode);
  res.json(GetJourneyKeepsakeResponse.parse(keepsake));
});

export default router;
