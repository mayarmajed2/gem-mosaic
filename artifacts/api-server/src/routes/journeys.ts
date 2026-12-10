import crypto from "node:crypto";
import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, journeysTable } from "@workspace/db";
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
  type JourneyData,
  type GroupMember,
  type JourneyStopData,
  type AccessibilityPrefs,
  type VisitorContext,
  type EffectiveConstraints,
  type FeasibilityNotice,
} from "../lib/journeyEngine";
import { resolveEffectiveConstraints } from "../lib/scoringEngine";
import {
  MUSEUM_STOPS,
  type DnaVector,
  type VisitMode,
  type ContentDepthLevel,
  type FloorId,
} from "../lib/gemData";

const router: IRouter = Router();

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
    previousVisits: parsed.data.previousVisits,
    accessibility: parsed.data.accessibility,
    includeDining: parsed.data.includeDining,
    chapterTwoFromCode: parsed.data.chapterTwoFromCode ?? null,
    visitMode: parsed.data.visitMode,
    visitorContext: parsed.data.visitorContext,
    preferredContentDepth: parsed.data.preferredContentDepth,
    completedStopIds: parsed.data.completedStopIds ?? [],
  });

  await db.insert(journeysTable).values({
    id: journey.id,
    mode: journey.mode,
    visitMode: journey.visitMode,
    visitorContext: journey.visitorContext as Record<string, unknown>,
    preferredContentDepth: journey.preferredContentDepth,
    effectiveConstraints: journey.effectiveConstraints as unknown as Record<string, unknown>,
    completedHistoryStopIds: journey.completedHistoryStopIds,
    feasibilityNotices: journey.feasibilityNotices,
    entryGate: journey.entryGate,
    availableMinutes: journey.availableMinutes,
    totalPlannedMinutes: journey.totalPlannedMinutes,
    previousVisits: journey.previousVisits,
    accessibility: journey.accessibility as unknown as Record<string, unknown>,
    narrativeThread: journey.narrativeThread,
    members: journey.members,
    initialVector: journey.initialVector,
    evolvedVector: journey.evolvedVector,
    stops: journey.stops,
    discoveryBalance: journey.discoveryBalance,
    fairnessScores: journey.fairnessScores,
    fairnessHarmonyIndex: journey.fairnessHarmonyIndex,
    replanCount: journey.replanCount,
    lastReplanReason: journey.lastReplanReason,
    replanTriggers: [],
    chapterTwoCode,
  });

  res.status(201).json(GenerateJourneyResponse.parse(journey));
});

router.get("/journeys/:id", async (req, res): Promise<void> => {
  const params = GetJourneyParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db.select().from(journeysTable).where(eq(journeysTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  res.json(GetJourneyResponse.parse(rowToJourney(row)));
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

  const [row] = await db.select().from(journeysTable).where(eq(journeysTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  const current = rowToJourney(row);
  const { proposedJourney, preview } = previewDynamicReplan(current, body.data);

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

  const [row] = await db.select().from(journeysTable).where(eq(journeysTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  const current = rowToJourney(row);
  const { proposedJourney: updated, preview } = previewDynamicReplan(current, body.data);

  // If preview=true, return proposed journey + preview diff without mutating DB
  if (body.data.preview) {
    res.json(ReplanJourneyResponse.parse({ ...updated, replanPreview: preview }));
    return;
  }

  const triggers = [...(row.replanTriggers ?? []), body.data.trigger];

  await db
    .update(journeysTable)
    .set({
      visitMode: updated.visitMode,
      preferredContentDepth: updated.preferredContentDepth,
      accessibility: updated.accessibility as unknown as Record<string, unknown>,
      effectiveConstraints: updated.effectiveConstraints as unknown as Record<string, unknown>,
      feasibilityNotices: updated.feasibilityNotices,
      availableMinutes: updated.availableMinutes,
      totalPlannedMinutes: updated.totalPlannedMinutes,
      stops: updated.stops,
      discoveryBalance: updated.discoveryBalance,
      fairnessScores: updated.fairnessScores,
      fairnessHarmonyIndex: updated.fairnessHarmonyIndex,
      replanCount: updated.replanCount,
      lastReplanReason: updated.lastReplanReason,
      replanTriggers: triggers,
    })
    .where(eq(journeysTable.id, params.data.id));

  res.json(ReplanJourneyResponse.parse(updated));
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

  const [row] = await db.select().from(journeysTable).where(eq(journeysTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  const current = rowToJourney(row);
  const exists = current.stops.some((s) => s.stopId === params.data.stopId);
  if (!exists) {
    res.status(404).json({ error: "Stop not found in this journey" });
    return;
  }

  const result = applyStopInteraction(current, params.data.stopId, body.data.action);

  await db
    .update(journeysTable)
    .set({
      evolvedVector: result.journey.evolvedVector,
      stops: result.journey.stops,
      discoveryBalance: result.journey.discoveryBalance,
    })
    .where(eq(journeysTable.id, params.data.id));

  res.json(InteractWithStopResponse.parse(result));
});

router.get("/journeys/:id/keepsake", async (req, res): Promise<void> => {
  const params = GetJourneyKeepsakeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db.select().from(journeysTable).where(eq(journeysTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Journey not found" });
    return;
  }

  const keepsake = buildMosaicKeepsake(rowToJourney(row), row.chapterTwoCode);
  res.json(GetJourneyKeepsakeResponse.parse(keepsake));
});

export default router;
