import { eq } from "drizzle-orm";
import { db, hasDatabase, dnaProfilesTable, journeysTable } from "@workspace/db";
import type { DnaVector } from "./gemData";
import type { JourneyData } from "./journeyEngine";
import {
  SimulatedCrowdProvider,
  createEmptyRewardsWallet,
  type JourneyRewardsWallet,
} from "./crowdRewardsEngine";

export interface StoredDnaProfile {
  id: string;
  visitorName: string;
  title: string;
  arabicTitle: string;
  description: string;
  topDimensions: string[];
  vector: DnaVector;
  isInitialEstimate: boolean;
  skipped: boolean;
  createdAt: Date;
}

export interface StoredJourneyRecord {
  id: string;
  journey: JourneyData;
  replanTriggers: string[];
  chapterTwoCode: string;
  createdAt: Date;
}

const memoryProfiles = new Map<string, StoredDnaProfile>();
const memoryJourneys = new Map<string, StoredJourneyRecord>();

export interface LivingMosaicJourneyState {
  lockedTileStopIds: string[];
  passedEchoes: { stopId: string; echoId: string; moodTag: string; passedAt: string }[];
  lastPreMutationJourney: JourneyData | null;
}

export interface LivingMosaicOperationalMetrics {
  detoursOffered: number;
  detoursAccepted: number;
  minutesSavedTotal: number;
  commercialRedirections: number;
  workshopsBridged: number;
  diningCommercialBridged: number;
  tilesLocked: number;
  echoesPassed: number;
  dnaMutationsTriggered: number;
}

const livingMosaicStateByJourney = new Map<string, LivingMosaicJourneyState>();
const rewardsWalletByJourney = new Map<string, JourneyRewardsWallet>();
const crowdProviderByJourney = new Map<string, SimulatedCrowdProvider>();

export function getRewardsWallet(
  journeyId: string,
  mode: "solo" | "group" = "solo"
): JourneyRewardsWallet {
  let wallet = rewardsWalletByJourney.get(journeyId);
  if (!wallet) {
    wallet = createEmptyRewardsWallet(journeyId, mode);
    rewardsWalletByJourney.set(journeyId, wallet);
  }
  return wallet;
}

export function saveRewardsWallet(
  journeyId: string,
  wallet: JourneyRewardsWallet
): JourneyRewardsWallet {
  rewardsWalletByJourney.set(journeyId, wallet);
  return wallet;
}

export function getCrowdProvider(journeyId: string): SimulatedCrowdProvider {
  let provider = crowdProviderByJourney.get(journeyId);
  if (!provider) {
    provider = new SimulatedCrowdProvider("normal");
    crowdProviderByJourney.set(journeyId, provider);
  }
  return provider;
}
const operationalMetrics: LivingMosaicOperationalMetrics = {
  detoursOffered: 14,
  detoursAccepted: 11,
  minutesSavedTotal: 198,
  commercialRedirections: 6,
  workshopsBridged: 9,
  diningCommercialBridged: 7,
  tilesLocked: 29,
  echoesPassed: 23,
  dnaMutationsTriggered: 17,
};

export function getLivingMosaicState(journeyId: string): LivingMosaicJourneyState {
  let state = livingMosaicStateByJourney.get(journeyId);
  if (!state) {
    state = { lockedTileStopIds: [], passedEchoes: [], lastPreMutationJourney: null };
    livingMosaicStateByJourney.set(journeyId, state);
  }
  return state;
}

export function recordOperationalMetric(
  patch: Partial<LivingMosaicOperationalMetrics>
): LivingMosaicOperationalMetrics {
  if (patch.detoursOffered) operationalMetrics.detoursOffered += patch.detoursOffered;
  if (patch.detoursAccepted) operationalMetrics.detoursAccepted += patch.detoursAccepted;
  if (patch.minutesSavedTotal) operationalMetrics.minutesSavedTotal += patch.minutesSavedTotal;
  if (patch.commercialRedirections) operationalMetrics.commercialRedirections += patch.commercialRedirections;
  if (patch.workshopsBridged) operationalMetrics.workshopsBridged += patch.workshopsBridged;
  if (patch.diningCommercialBridged) operationalMetrics.diningCommercialBridged += patch.diningCommercialBridged;
  if (patch.tilesLocked) operationalMetrics.tilesLocked += patch.tilesLocked;
  if (patch.echoesPassed) operationalMetrics.echoesPassed += patch.echoesPassed;
  if (patch.dnaMutationsTriggered) operationalMetrics.dnaMutationsTriggered += patch.dnaMutationsTriggered;
  return { ...operationalMetrics };
}

export function getOperationalMetrics(): LivingMosaicOperationalMetrics {
  return { ...operationalMetrics };
}

export function isUsingMemoryStore(): boolean {
  return !hasDatabase || !db;
}

export async function insertDnaProfile(profile: Omit<StoredDnaProfile, "createdAt">): Promise<void> {
  if (hasDatabase && db) {
    await db.insert(dnaProfilesTable).values({
      id: profile.id,
      visitorName: profile.visitorName,
      title: profile.title,
      arabicTitle: profile.arabicTitle,
      description: profile.description,
      topDimensions: profile.topDimensions,
      vector: profile.vector,
      isInitialEstimate: profile.isInitialEstimate,
      skipped: profile.skipped,
    });
    return;
  }
  memoryProfiles.set(profile.id, { ...profile, createdAt: new Date() });
}

export async function listDnaProfiles(): Promise<StoredDnaProfile[]> {
  if (hasDatabase && db) {
    const rows = await db.select().from(dnaProfilesTable);
    return rows.map((r) => ({
      id: r.id,
      visitorName: r.visitorName,
      title: r.title,
      arabicTitle: r.arabicTitle,
      description: r.description,
      topDimensions: r.topDimensions ?? [],
      vector: r.vector as unknown as DnaVector,
      isInitialEstimate: r.isInitialEstimate,
      skipped: r.skipped,
      createdAt: r.createdAt,
    }));
  }
  return Array.from(memoryProfiles.values());
}

export async function insertJourneyRecord(record: {
  journey: JourneyData;
  chapterTwoCode: string;
  replanTriggers?: string[];
}): Promise<void> {
  const { journey, chapterTwoCode, replanTriggers = [] } = record;
  if (hasDatabase && db) {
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
      replanTriggers,
      chapterTwoCode,
    });
    return;
  }
  memoryJourneys.set(journey.id, {
    id: journey.id,
    journey,
    replanTriggers,
    chapterTwoCode,
    createdAt: new Date(journey.createdAt || Date.now()),
  });
}

export async function getJourneyRowOrRecord(
  id: string
): Promise<
  | { kind: "db"; row: typeof journeysTable.$inferSelect }
  | { kind: "memory"; record: StoredJourneyRecord }
  | null
> {
  if (hasDatabase && db) {
    const [row] = await db.select().from(journeysTable).where(eq(journeysTable.id, id));
    return row ? { kind: "db", row } : null;
  }
  const rec = memoryJourneys.get(id);
  return rec ? { kind: "memory", record: rec } : null;
}

export async function updateJourneyRecord(
  id: string,
  updated: JourneyData,
  replanTriggers?: string[]
): Promise<void> {
  if (hasDatabase && db) {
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
        evolvedVector: updated.evolvedVector,
        stops: updated.stops,
        discoveryBalance: updated.discoveryBalance,
        fairnessScores: updated.fairnessScores,
        fairnessHarmonyIndex: updated.fairnessHarmonyIndex,
        replanCount: updated.replanCount,
        lastReplanReason: updated.lastReplanReason,
        ...(replanTriggers ? { replanTriggers } : {}),
      })
      .where(eq(journeysTable.id, id));
    return;
  }
  const existing = memoryJourneys.get(id);
  if (existing) {
    memoryJourneys.set(id, {
      ...existing,
      journey: updated,
      replanTriggers: replanTriggers ?? existing.replanTriggers,
    });
  }
}

export async function listJourneyRecords(): Promise<
  {
    mode: string;
    fairnessHarmonyIndex: number;
    replanTriggers: string[];
    stops: unknown[];
  }[]
> {
  if (hasDatabase && db) {
    const rows = await db.select().from(journeysTable);
    return rows.map((r) => ({
      mode: r.mode,
      fairnessHarmonyIndex: r.fairnessHarmonyIndex,
      replanTriggers: r.replanTriggers ?? [],
      stops: (r.stops ?? []) as unknown[],
    }));
  }
  return Array.from(memoryJourneys.values()).map((r) => ({
    mode: r.journey.mode,
    fairnessHarmonyIndex: r.journey.fairnessHarmonyIndex,
    replanTriggers: r.replanTriggers,
    stops: r.journey.stops as unknown[],
  }));
}
