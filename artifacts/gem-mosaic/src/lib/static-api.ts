import {
  MUSEUM_STOPS,
  VERIFIED_ACCESS_GATES,
  DEMONSTRATION_DAILY_HIGHLIGHTS,
  SOURCE_REGISTRY,
  LEGACY_PROGRAM_ACTIVITIES,
  type DnaVector,
} from '@api-lib/gemData';
import { GEM_ACCESS_GATES } from '@api-lib/accessGate';
import { GEM_DAILY_EVENTS, GEM_AMENITIES } from '@api-lib/gemExperiences';
import {
  estimatePosterior,
  selectNextPair,
  deriveArchetype,
  type LiveDnaInteractionType,
} from '@api-lib/dnaEngine';
import {
  generateJourneyPlan,
  previewDynamicReplan,
  applyStopInteraction,
  buildMosaicKeepsake,
  buildDirectionsFromPrev,
  switchJourneyEntryGate,
  topDimensionOf,
  type JourneyData,
  type GroupMember,
  type JourneyStopData,
} from '@api-lib/journeyEngine';
import { computeElasticRipple, type ElasticPulseInput } from '@api-lib/elasticEngine';
import {
  getLivingBridgeForStop,
  getAsymmetricTilesForStop,
  getBestCuratedEchoForStop,
  CURATED_MOOD_TAGS,
} from '@api-lib/livingMosaicData';
import {
  buildElasticSplitOffer,
  applyLiveDnaMutation,
  buildSmartDetourDeal,
  applySmartDetourDeal,
} from '@api-lib/livingMosaicEngine';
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
  type CrowdDemoScenarioId,
  type JourneyRewardsWallet,
} from '@api-lib/crowdRewardsEngine';

interface StoredDnaProfile {
  id: string;
  visitorName: string;
  title: string;
  arabicTitle: string;
  description: string;
  topDimensions: string[];
  vector: DnaVector;
  isInitialEstimate: boolean;
  skipped: boolean;
  createdAt: string;
}

interface StoredJourneyRecord {
  id: string;
  journey: JourneyData;
  replanTriggers: string[];
  chapterTwoCode: string;
  createdAt: string;
}

interface LivingMosaicJourneyState {
  lockedTileStopIds: string[];
  passedEchoes: { stopId: string; echoId: string; moodTag: string; passedAt: string }[];
  lastPreMutationJourney: JourneyData | null;
}

interface LivingMosaicOperationalMetrics {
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

interface PersistedState {
  profiles: Record<string, StoredDnaProfile>;
  journeys: Record<string, StoredJourneyRecord>;
  livingMosaic: Record<string, LivingMosaicJourneyState>;
  rewardsWallets: Record<string, JourneyRewardsWallet>;
  crowdScenarios: Record<string, CrowdDemoScenarioId>;
  ops: LivingMosaicOperationalMetrics;
}

const STORAGE_KEY = 'gem-mosaic-static-api-v1';

const DEFAULT_OPS: LivingMosaicOperationalMetrics = {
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

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        profiles: parsed.profiles ?? {},
        journeys: parsed.journeys ?? {},
        livingMosaic: parsed.livingMosaic ?? {},
        rewardsWallets: parsed.rewardsWallets ?? {},
        crowdScenarios: parsed.crowdScenarios ?? {},
        ops: { ...DEFAULT_OPS, ...(parsed.ops ?? {}) },
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    profiles: {},
    journeys: {},
    livingMosaic: {},
    rewardsWallets: {},
    crowdScenarios: {},
    ops: { ...DEFAULT_OPS },
  };
}

let stateCache: PersistedState | null = null;

function getState(): PersistedState {
  if (!stateCache) {
    stateCache = loadState();
  }
  return stateCache;
}

function saveState(): void {
  if (!stateCache) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateCache));
  } catch {
    // ignore quota errors
  }
}

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

const staticCrowdProviders = new Map<string, SimulatedCrowdProvider>();

function getStaticCrowdProvider(journeyId: string): SimulatedCrowdProvider {
  let p = staticCrowdProviders.get(journeyId);
  if (!p) {
    const savedScenario = getState().crowdScenarios[journeyId] ?? 'normal';
    p = new SimulatedCrowdProvider(savedScenario);
    staticCrowdProviders.set(journeyId, p);
  }
  return p;
}

function getStaticRewardsWallet(journeyId: string, mode: 'solo' | 'group' = 'solo'): JourneyRewardsWallet {
  const s = getState();
  let w = s.rewardsWallets[journeyId];
  if (!w) {
    w = createEmptyRewardsWallet(journeyId, mode);
    s.rewardsWallets[journeyId] = w;
    saveState();
  }
  return w;
}

function saveStaticRewardsWallet(journeyId: string, wallet: JourneyRewardsWallet): void {
  const s = getState();
  s.rewardsWallets[journeyId] = wallet;
  saveState();
}

function findStaticJourneyRecord(id: string): StoredJourneyRecord | undefined {
  const s = getState();
  if (s.journeys[id]) return s.journeys[id];
  try {
    const raw = localStorage.getItem(`gem-journey-${id}`);
    if (raw) {
      const journey = JSON.parse(raw) as JourneyData;
      if (journey && journey.id) {
        const hydrated: StoredJourneyRecord = {
          id: journey.id,
          journey,
          replanTriggers: [],
          chapterTwoCode: `GEM-${id.slice(-4).toUpperCase()}`,
          createdAt: journey.createdAt || new Date().toISOString(),
        };
        s.journeys[id] = hydrated;
        saveState();
        return hydrated;
      }
    }
  } catch {
    // ignore storage errors
  }
  return undefined;
}

function getLivingMosaicState(journeyId: string): LivingMosaicJourneyState {
  const s = getState();
  let lm = s.livingMosaic[journeyId];
  if (!lm) {
    lm = { lockedTileStopIds: [], passedEchoes: [], lastPreMutationJourney: null };
    s.livingMosaic[journeyId] = lm;
  }
  return lm;
}

function recordOps(patch: Partial<LivingMosaicOperationalMetrics>): void {
  const ops = getState().ops;
  if (patch.detoursOffered) ops.detoursOffered += patch.detoursOffered;
  if (patch.detoursAccepted) ops.detoursAccepted += patch.detoursAccepted;
  if (patch.minutesSavedTotal) ops.minutesSavedTotal += patch.minutesSavedTotal;
  if (patch.commercialRedirections) ops.commercialRedirections += patch.commercialRedirections;
  if (patch.workshopsBridged) ops.workshopsBridged += patch.workshopsBridged;
  if (patch.diningCommercialBridged) ops.diningCommercialBridged += patch.diningCommercialBridged;
  if (patch.tilesLocked) ops.tilesLocked += patch.tilesLocked;
  if (patch.echoesPassed) ops.echoesPassed += patch.echoesPassed;
  if (patch.dnaMutationsTriggered) ops.dnaMutationsTriggered += patch.dnaMutationsTriggered;
  saveState();
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const VALID_DIMS = new Set([
  'monumentality',
  'artisticDetail',
  'mystery',
  'humanStories',
  'powerRoyalty',
  'engineeringInnovation',
]);

function parseElasticPulseBody(raw: unknown): ElasticPulseInput {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const data: ElasticPulseInput = {};
  if (typeof obj.remainingMinutesTarget === 'number' && Number.isFinite(obj.remainingMinutesTarget)) {
    data.remainingMinutesTarget = Math.max(15, Math.min(360, obj.remainingMinutesTarget));
  }
  if (typeof obj.lingeredMinutes === 'number' && Number.isFinite(obj.lingeredMinutes)) {
    data.lingeredMinutes = Math.max(0, Math.min(180, obj.lingeredMinutes));
  }
  if (typeof obj.energyLevel === 'number' && Number.isFinite(obj.energyLevel)) {
    data.energyLevel = Math.max(10, Math.min(100, obj.energyLevel));
  }
  if (obj.crowdSensitivity === 'normal' || obj.crowdSensitivity === 'avoid_crowds') {
    data.crowdSensitivity = obj.crowdSensitivity;
  }
  if (typeof obj.curiosityBoostDimension === 'string' && VALID_DIMS.has(obj.curiosityBoostDimension)) {
    data.curiosityBoostDimension = obj.curiosityBoostDimension as ElasticPulseInput['curiosityBoostDimension'];
  }
  if (obj.paceOverride === 'gentle' || obj.paceOverride === 'moderate' || obj.paceOverride === 'brisk') {
    data.paceOverride = obj.paceOverride;
  }
  if (typeof obj.preview === 'boolean') {
    data.preview = obj.preview;
  }
  return data;
}

function extractApiPath(urlStr: string): string | null {
  try {
    const parsed = new URL(urlStr, window.location.origin);
    if (parsed.origin !== window.location.origin) return null;
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    let pathname = parsed.pathname;
    if (base && pathname.startsWith(`${base}/api/`)) {
      return pathname.slice(base.length + 4); // strip `${base}/api`
    }
    if (pathname.startsWith('/api/')) {
      return pathname.slice(4); // strip `/api`
    }
    return null;
  } catch {
    return null;
  }
}

async function handleStaticApi(apiPath: string, method: string, body: Record<string, unknown>): Promise<Response> {
  const s = getState();

  // GET /healthz
  if (method === 'GET' && apiPath === '/healthz') {
    return jsonResponse({ status: 'ok', mode: 'static-browser-engine' });
  }

  // GET /stops
  if (method === 'GET' && apiPath === '/stops') {
    return jsonResponse(MUSEUM_STOPS);
  }

  // GET /stops/:id
  const stopMatch = method === 'GET' ? apiPath.match(/^\/stops\/([^/]+)$/) : null;
  if (stopMatch) {
    const id = decodeURIComponent(stopMatch[1]);
    const stop = MUSEUM_STOPS.find((item) => item.id === id);
    if (!stop) return jsonResponse({ error: 'Museum stop not found' }, 404);
    return jsonResponse(stop);
  }

  // GET /gates
  if (method === 'GET' && apiPath === '/gates') {
    return jsonResponse({
      gates: VERIFIED_ACCESS_GATES,
      dailyHighlights: DEMONSTRATION_DAILY_HIGHLIGHTS,
      dataDisclaimer:
        'Access gates (Gates 1–10) are verified from the official GEM Layout + Access PDF (Page 6). Daily highlight time windows are clearly labeled demonstration schedules until connected to live GEM operations.',
    });
  }

  // GET /access-gates
  if (method === 'GET' && apiPath === '/access-gates') {
    return jsonResponse({
      gates: GEM_ACCESS_GATES,
      legacyPrograms: LEGACY_PROGRAM_ACTIVITIES,
    });
  }

  // GET /sources
  if (method === 'GET' && apiPath === '/sources') {
    return jsonResponse(SOURCE_REGISTRY);
  }

  // GET /events
  if (method === 'GET' && apiPath === '/events') {
    return jsonResponse({
      events: GEM_DAILY_EVENTS,
      dataDisclaimer:
        'Daily events, timings, availability, and pricing are clearly labeled demonstration schedules until connected to live GEM ticketing and programming APIs.',
    });
  }

  // GET /amenities
  if (method === 'GET' && apiPath === '/amenities') {
    return jsonResponse({
      amenities: GEM_AMENITIES,
      dataDisclaimer:
        'Dining hours, price ranges, and facility notes are clearly labeled demonstration data grounded in verified GEM campus zones.',
    });
  }

  // POST /dna/next-pair
  if (method === 'POST' && apiPath === '/dna/next-pair') {
    const history = Array.isArray(body.history) ? (body.history as Parameters<typeof selectNextPair>[0]) : [];
    const maxRounds = typeof body.maxRounds === 'number' ? body.maxRounds : 4;
    return jsonResponse(selectNextPair(history, maxRounds));
  }

  // POST /dna/profile
  if (method === 'POST' && apiPath === '/dna/profile') {
    const skipped = Boolean(body.skipped);
    const visitorName = typeof body.visitorName === 'string' && body.visitorName.trim() ? body.visitorName.trim() : 'Explorer';
    let vector: DnaVector;
    if (body.manualVector && typeof body.manualVector === 'object') {
      vector = body.manualVector as DnaVector;
    } else if (skipped) {
      vector = {
        monumentality: 0.55,
        artisticDetail: 0.55,
        mystery: 0.55,
        humanStories: 0.55,
        powerRoyalty: 0.55,
        engineeringInnovation: 0.55,
      };
    } else {
      const history = Array.isArray(body.history) ? (body.history as Parameters<typeof estimatePosterior>[0]) : [];
      vector = estimatePosterior(history).vector;
    }

    const archetype = deriveArchetype(vector, skipped);
    const id = `dna_${randomHex(6)}`;
    const payload: StoredDnaProfile = {
      id,
      visitorName,
      title: archetype.title,
      arabicTitle: archetype.arabicTitle,
      description: archetype.description,
      topDimensions: archetype.topDimensions,
      vector,
      isInitialEstimate: true,
      skipped,
      createdAt: new Date().toISOString(),
    };
    s.profiles[id] = payload;
    saveState();

    const { createdAt: _createdAt, ...responsePayload } = payload;
    return jsonResponse(responsePayload, 201);
  }

  // POST /journeys/generate
  if (method === 'POST' && apiPath === '/journeys/generate') {
    const id = `jrn_${randomHex(6)}`;
    const chapterTwoCode = `GEM-CH2-${randomHex(3).toUpperCase()}`;

    const journey = generateJourneyPlan({
      id,
      mode: body.mode === 'group' ? 'group' : 'solo',
      members: (body.members as GroupMember[]) ?? [],
      availableMinutes: typeof body.availableMinutes === 'number' ? body.availableMinutes : 120,
      entryGate: typeof body.entryGate === 'string' ? body.entryGate : 'gate-3',
      entryGateId: typeof body.entryGateId === 'string' ? body.entryGateId : null,
      exitGateId: typeof body.exitGateId === 'string' ? body.exitGateId : null,
      previousVisits: typeof body.previousVisits === 'number' ? body.previousVisits : 0,
      accessibility: body.accessibility as Parameters<typeof generateJourneyPlan>[0]['accessibility'],
      includeDining: Boolean(body.includeDining),
      chapterTwoFromCode: typeof body.chapterTwoFromCode === 'string' ? body.chapterTwoFromCode : null,
      visitMode: body.visitMode as Parameters<typeof generateJourneyPlan>[0]['visitMode'],
      visitorContext: body.visitorContext as Parameters<typeof generateJourneyPlan>[0]['visitorContext'],
      preferredContentDepth: body.preferredContentDepth as Parameters<typeof generateJourneyPlan>[0]['preferredContentDepth'],
      completedStopIds: Array.isArray(body.completedStopIds) ? (body.completedStopIds as string[]) : [],
    });

    s.journeys[id] = {
      id,
      journey,
      replanTriggers: [],
      chapterTwoCode,
      createdAt: journey.createdAt || new Date().toISOString(),
    };
    saveState();

    return jsonResponse(journey, 201);
  }

  // GET /journeys/:id
  const journeyGetMatch = method === 'GET' ? apiPath.match(/^\/journeys\/([^/]+)$/) : null;
  if (journeyGetMatch) {
    const id = decodeURIComponent(journeyGetMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    return jsonResponse(rec.journey);
  }

  // POST /journeys/:id/elastic
  const elasticMatch = method === 'POST' ? apiPath.match(/^\/journeys\/([^/]+)\/elastic$/) : null;
  if (elasticMatch) {
    const id = decodeURIComponent(elasticMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const pulse = parseElasticPulseBody(body);
    const result = computeElasticRipple(rec.journey, pulse);
    if (!pulse.preview) {
      const triggerLabel =
        pulse.crowdSensitivity === 'avoid_crowds'
          ? 'elastic_avoid_crowds'
          : (pulse.energyLevel ?? 100) <= 45
            ? 'elastic_low_energy'
            : pulse.curiosityBoostDimension
              ? `elastic_curiosity_${pulse.curiosityBoostDimension}`
              : 'elastic_time_ripple';
      rec.journey = result.proposedJourney;
      rec.replanTriggers = [...rec.replanTriggers, triggerLabel];
      saveState();
    }
    return jsonResponse(result);
  }

  // POST /journeys/:id/replan/preview
  const replanPreviewMatch = method === 'POST' ? apiPath.match(/^\/journeys\/([^/]+)\/replan\/preview$/) : null;
  if (replanPreviewMatch) {
    const id = decodeURIComponent(replanPreviewMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const result = previewDynamicReplan(rec.journey, body as unknown as Parameters<typeof previewDynamicReplan>[1]);
    return jsonResponse(result);
  }

  // POST /journeys/:id/replan
  const replanMatch = method === 'POST' ? apiPath.match(/^\/journeys\/([^/]+)\/replan$/) : null;
  if (replanMatch) {
    const id = decodeURIComponent(replanMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const { proposedJourney: updated, preview } = previewDynamicReplan(
      rec.journey,
      body as unknown as Parameters<typeof previewDynamicReplan>[1],
    );
    if (body.preview === true) {
      return jsonResponse({ ...updated, replanPreview: preview });
    }
    rec.journey = updated;
    if (typeof body.trigger === 'string') {
      rec.replanTriggers = [...rec.replanTriggers, body.trigger];
    }
    saveState();
    return jsonResponse(updated);
  }

  // POST /journeys/:id/gate
  const gateMatch = method === 'POST' ? apiPath.match(/^\/journeys\/([^/]+)\/gate$/) : null;
  if (gateMatch) {
    const id = decodeURIComponent(gateMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const entryGateId =
      typeof body.entryGateId === 'string'
        ? body.entryGateId
        : typeof body.entryGate === 'string'
          ? body.entryGate
          : '';
    if (!entryGateId) return jsonResponse({ error: 'entryGateId is required' }, 400);
    const exitGateId = typeof body.exitGateId === 'string' ? body.exitGateId : null;
    const updated = switchJourneyEntryGate(rec.journey, entryGateId, exitGateId);
    rec.journey = updated;
    rec.replanTriggers = [...rec.replanTriggers, `switch_gate_${updated.entryGateId}`];
    saveState();
    return jsonResponse(updated);
  }

  // POST /journeys/:id/stops/:stopId/interact
  const interactMatch = method === 'POST' ? apiPath.match(/^\/journeys\/([^/]+)\/stops\/([^/]+)\/interact$/) : null;
  if (interactMatch) {
    const id = decodeURIComponent(interactMatch[1]);
    const stopId = decodeURIComponent(interactMatch[2]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    if (!rec.journey.stops.some((st) => st.stopId === stopId)) {
      return jsonResponse({ error: 'Stop not found in this journey' }, 404);
    }
    const action = body.action as Parameters<typeof applyStopInteraction>[2];
    const result = applyStopInteraction(rec.journey, stopId, action);
    rec.journey = result.journey;
    saveState();
    return jsonResponse(result);
  }

  // GET /journeys/:id/living-mosaic
  const lmGetMatch = method === 'GET' ? apiPath.match(/^\/journeys\/([^/]+)\/living-mosaic$/) : null;
  if (lmGetMatch) {
    const id = decodeURIComponent(lmGetMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const lm = getLivingMosaicState(id);
    const topDim = topDimensionOf(rec.journey.evolvedVector);
    const tilesByStop: Record<string, ReturnType<typeof getAsymmetricTilesForStop>> = {};
    const echoesByStop: Record<string, ReturnType<typeof getBestCuratedEchoForStop>> = {};
    const livingBridgesByStop: Record<string, ReturnType<typeof getLivingBridgeForStop>> = {};
    for (const js of rec.journey.stops) {
      tilesByStop[js.stopId] = getAsymmetricTilesForStop(js.stopId, js.stop.name, js.stop.arabicName);
      echoesByStop[js.stopId] = getBestCuratedEchoForStop(js.stopId, js.stop.name, js.stop.arabicName, topDim);
      livingBridgesByStop[js.stopId] = getLivingBridgeForStop(js.stopId);
    }
    return jsonResponse({
      journeyId: id,
      tilesByStop,
      echoesByStop,
      livingBridgesByStop,
      moodTags: CURATED_MOOD_TAGS,
      elasticSplitOffer: buildElasticSplitOffer(rec.journey),
      lockedTileStopIds: lm.lockedTileStopIds,
      passedEchoes: lm.passedEchoes,
      canUndoDnaShift: Boolean(lm.lastPreMutationJourney),
    });
  }

  // POST /journeys/:id/living-mosaic/bridge-add
  const bridgeMatch = method === 'POST' ? apiPath.match(/^\/journeys\/([^/]+)\/living-mosaic\/bridge-add$/) : null;
  if (bridgeMatch) {
    const id = decodeURIComponent(bridgeMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const sourceStopId = typeof body.sourceStopId === 'string' ? body.sourceStopId : '';
    const bridge = getLivingBridgeForStop(sourceStopId);
    const targetStop = MUSEUM_STOPS.find((st) => st.id === bridge.targetStopId);
    if (!targetStop) return jsonResponse({ error: 'Target bridge stop not found' }, 404);

    const alreadyIn = rec.journey.stops.some((st) => st.stopId === targetStop.id);
    let updatedJourney = rec.journey;

    if (!alreadyIn) {
      const currentIdx = Math.max(
        0,
        rec.journey.stops.findIndex((st) => st.status === 'current'),
      );
      const prevStop = rec.journey.stops[currentIdx]?.stop ?? null;
      const newStopEntry: JourneyStopData = {
        stopId: targetStop.id,
        stop: targetStop,
        order: currentIdx + 2,
        estimatedMinutes: bridge.durationMinutes,
        walkingMinutesFromPrev: bridge.walkMinutes,
        role: bridge.ringTag === 'dining_contemporary' ? 'break' : 'shared_discovery',
        assignedToMember: null,
        whyRecommended: bridge.quickHookEn,
        status: 'upcoming',
        fascinated: false,
        deepDiveOpened: false,
        lookUpDone: false,
        memberPerspectives: rec.journey.members.map((m) => ({
          memberName: m.name,
          dimension: 'humanStories',
          angleTitle: bridge.presentExtensionEn,
          story: bridge.quickHookEn,
          deepDive: bridge.futureExtensionEn,
          audioScript: bridge.quickHookEn,
        })),
        directionsFromPrev: buildDirectionsFromPrev(
          prevStop,
          targetStop,
          rec.journey.entryGateId ?? rec.journey.entryGate,
          rec.journey.accessibility,
        ),
      };

      const nextStops = [...rec.journey.stops];
      nextStops.splice(currentIdx + 1, 0, newStopEntry);
      const reindexed = nextStops.map((st, idx) => ({ ...st, order: idx + 1 }));
      updatedJourney = {
        ...rec.journey,
        stops: reindexed,
        totalPlannedMinutes: rec.journey.totalPlannedMinutes + bridge.durationMinutes + bridge.walkMinutes,
        replanCount: rec.journey.replanCount + 1,
        lastReplanReason: `Bridged Past → Present: added ${bridge.presentExtensionEn} (${bridge.walkMinutes}m away).`,
      };
      rec.journey = updatedJourney;
      rec.replanTriggers = [...rec.replanTriggers, `bridge_${bridge.ringTag}`];
    }

    recordOps({
      commercialRedirections: 1,
      workshopsBridged: bridge.ringTag === 'programming_learning' ? 1 : 0,
      diningCommercialBridged: bridge.ringTag === 'dining_contemporary' ? 1 : 0,
    });
    saveState();

    return jsonResponse({
      journey: updatedJourney,
      bridge,
      added: !alreadyIn,
    });
  }

  // POST /journeys/:id/living-mosaic/lock-tile
  const lockTileMatch = method === 'POST' ? apiPath.match(/^\/journeys\/([^/]+)\/living-mosaic\/lock-tile$/) : null;
  if (lockTileMatch) {
    const id = decodeURIComponent(lockTileMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const stopId = typeof body.stopId === 'string' ? body.stopId : '';
    if (!stopId) return jsonResponse({ error: 'stopId is required' }, 400);
    const lm = getLivingMosaicState(id);
    if (!lm.lockedTileStopIds.includes(stopId)) {
      lm.lockedTileStopIds.push(stopId);
      recordOps({ tilesLocked: 1 });
    }
    const result = applyStopInteraction(rec.journey, stopId, 'lookup_done');
    rec.journey = result.journey;
    saveState();
    return jsonResponse({ lockedTileStopIds: lm.lockedTileStopIds, journey: result.journey });
  }

  // POST /journeys/:id/living-mosaic/pass-echo
  const passEchoMatch = method === 'POST' ? apiPath.match(/^\/journeys\/([^/]+)\/living-mosaic\/pass-echo$/) : null;
  if (passEchoMatch) {
    const id = decodeURIComponent(passEchoMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const stopId = typeof body.stopId === 'string' ? body.stopId : '';
    const echoId = typeof body.echoId === 'string' ? body.echoId : '';
    const moodTag = typeof body.moodTag === 'string' ? body.moodTag : 'awestruck';
    if (!stopId || !echoId) return jsonResponse({ error: 'stopId and echoId are required' }, 400);
    const lm = getLivingMosaicState(id);
    if (!lm.passedEchoes.some((e) => e.stopId === stopId)) {
      lm.passedEchoes.push({ stopId, echoId, moodTag, passedAt: new Date().toISOString() });
      recordOps({ echoesPassed: 1 });
    }
    if (!lm.lockedTileStopIds.includes(stopId)) {
      lm.lockedTileStopIds.push(stopId);
    }
    const result = applyStopInteraction(rec.journey, stopId, 'lookup_done');
    rec.journey = result.journey;
    saveState();
    return jsonResponse({
      passedEchoes: lm.passedEchoes,
      lockedTileStopIds: lm.lockedTileStopIds,
      journey: result.journey,
    });
  }

  // POST /journeys/:id/living-mosaic/mutate-dna
  const mutateDnaMatch = method === 'POST' ? apiPath.match(/^\/journeys\/([^/]+)\/living-mosaic\/mutate-dna$/) : null;
  if (mutateDnaMatch) {
    const id = decodeURIComponent(mutateDnaMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const lm = getLivingMosaicState(id);

    if (body.undo === true && lm.lastPreMutationJourney) {
      const restored = lm.lastPreMutationJourney;
      lm.lastPreMutationJourney = null;
      rec.journey = restored;
      saveState();
      return jsonResponse({ undone: true, journey: restored, dnaShiftSummary: null });
    }

    const stopId = typeof body.stopId === 'string' ? body.stopId : rec.journey.stops[0]?.stopId ?? '';
    const rawType = typeof body.interactionType === 'string' ? body.interactionType : '';
    const validTypes = new Set(['amazed', 'deep_dive_opened', 'extended_dwell', 'skipped', 'too_crowded']);
    const interactionType = (validTypes.has(rawType) ? rawType : 'amazed') as LiveDnaInteractionType;

    lm.lastPreMutationJourney = rec.journey;
    const { updatedJourney, dnaShiftSummary } = applyLiveDnaMutation(rec.journey, stopId, interactionType);
    rec.journey = updatedJourney;
    recordOps({ dnaMutationsTriggered: 1 });
    saveState();
    return jsonResponse({ undone: false, journey: updatedJourney, dnaShiftSummary });
  }

  // POST /journeys/:id/living-mosaic/detour-deal
  const detourMatch = method === 'POST' ? apiPath.match(/^\/journeys\/([^/]+)\/living-mosaic\/detour-deal$/) : null;
  if (detourMatch) {
    const id = decodeURIComponent(detourMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const congestedStopId = typeof body.congestedStopId === 'string' ? body.congestedStopId : null;
    const action = body.action === 'accept' ? 'accept' : 'preview';
    const deal = buildSmartDetourDeal(rec.journey, congestedStopId);

    if (action === 'preview') {
      recordOps({ detoursOffered: 1 });
      return jsonResponse({ deal, accepted: false, journey: rec.journey });
    }

    const updated = applySmartDetourDeal(rec.journey, deal);
    rec.journey = updated;
    rec.replanTriggers = [...rec.replanTriggers, 'smart_detour_accepted'];
    recordOps({
      detoursAccepted: 1,
      minutesSavedTotal: deal.minutesSaved,
      commercialRedirections: deal.isCommercialOrAmenity ? 1 : 0,
    });
    saveState();
    return jsonResponse({ deal, accepted: true, journey: updated });
  }

  // GET /journeys/:id/keepsake
  const keepsakeMatch = method === 'GET' ? apiPath.match(/^\/journeys\/([^/]+)\/keepsake$/) : null;
  if (keepsakeMatch) {
    const id = decodeURIComponent(keepsakeMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    return jsonResponse(buildMosaicKeepsake(rec.journey, rec.chapterTwoCode));
  }

  // GET /analytics/summary
  if (method === 'GET' && apiPath === '/analytics/summary') {
    const journeys = Object.values(s.journeys);
    const profiles = Object.values(s.profiles);

    const demoBaselineJourneys = 18;
    const liveSolo = journeys.filter((j) => j.journey.mode === 'solo').length;
    const liveGroup = journeys.filter((j) => j.journey.mode === 'group').length;

    const totalJourneys = demoBaselineJourneys + journeys.length;
    const soloCount = 11 + liveSolo;
    const groupCount = 7 + liveGroup;

    const harmonyValues = [89, 92, 87, 94, 91, ...journeys.map((j) => j.journey.fairnessHarmonyIndex)];
    const avgFairnessHarmony = Number(
      (harmonyValues.reduce((a, b) => a + b, 0) / harmonyValues.length).toFixed(1),
    );

    const archetypeCounts = new Map<string, number>([
      ['Explorer of Silent Engineering', 6],
      ['Discoverer of Human Stories', 5],
      ['Seeker of Ancient Mysteries', 4],
      ['Observer of Timeless Details', 3],
      ['Guardian of Royal Legacies', 3],
      ['Witness of Monumental Scale', 2],
    ]);
    for (const p of profiles) {
      archetypeCounts.set(p.title, (archetypeCounts.get(p.title) ?? 0) + 1);
    }
    const topArchetypes = Array.from(archetypeCounts.entries())
      .map(([title, count]) => ({ title, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const triggerCounts = new Map<string, number>([
      ['hungry', 7],
      ['tired', 6],
      ['less_time', 5],
      ['avoid_crowds', 4],
      ['surprise_me', 4],
      ['more_time', 2],
    ]);
    for (const j of journeys) {
      for (const t of j.replanTriggers ?? []) {
        triggerCounts.set(t, (triggerCounts.get(t) ?? 0) + 1);
      }
    }
    const replanTriggers = Array.from(triggerCounts.entries())
      .map(([trigger, count]) => ({ trigger, count }))
      .sort((a, b) => b.count - a.count);

    const stopStats = new Map<string, { visits: number; fascinated: number }>();
    for (const st of MUSEUM_STOPS) {
      stopStats.set(st.id, {
        visits: st.isSignature ? 14 : st.isHiddenGem ? 7 : 9,
        fascinated: st.isHiddenGem ? 6 : st.isSignature ? 11 : 6,
      });
    }
    for (const j of journeys) {
      for (const js of j.journey.stops) {
        const entry = stopStats.get(js.stopId);
        if (entry && js.status !== 'skipped') {
          entry.visits += 1;
          if (js.fascinated) entry.fascinated += 1;
        }
      }
    }
    const stopEngagement = MUSEUM_STOPS.map((st) => {
      const stat = stopStats.get(st.id)!;
      return {
        stopId: st.id,
        name: st.name,
        zone: st.zone,
        visits: stat.visits,
        fascinationRate: Number((stat.fascinated / Math.max(1, stat.visits)).toFixed(2)),
      };
    }).sort((a, b) => b.fascinationRate - a.fascinationRate);

    const ops = s.ops;
    const detourAcceptanceRate =
      ops.detoursOffered > 0 ? Math.round((ops.detoursAccepted / ops.detoursOffered) * 100) : 0;
    const avgMinutesSavedPerDetour =
      ops.detoursAccepted > 0 ? Number((ops.minutesSavedTotal / ops.detoursAccepted).toFixed(1)) : 0;
    const peakQueueDeflectionPercent = Math.min(48, Math.round(14 + ops.detoursAccepted * 1.4));
    const eyesUpEngagementRate = Math.min(
      96,
      Math.round(((ops.tilesLocked + ops.echoesPassed) / Math.max(1, totalJourneys * 3.1)) * 100),
    );
    const heritageToWorkshopsPct = Math.min(
      78,
      Math.round((ops.workshopsBridged / Math.max(1, totalJourneys)) * 100),
    );
    const heritageToDiningCraftsPct = Math.min(
      72,
      Math.round(((ops.diningCommercialBridged + ops.commercialRedirections) / Math.max(1, totalJourneys)) * 100),
    );
    const queueHoursConverted = Number((ops.minutesSavedTotal / 60).toFixed(1));

    return jsonResponse({
      totalJourneys,
      soloCount,
      groupCount,
      avgFairnessHarmony,
      topArchetypes,
      replanTriggers,
      stopEngagement,
      dataDisclaimer:
        'Aggregated, privacy-preserving operational insights combining live Living Mosaic sessions with a clearly labeled demonstration baseline. Zero personal visitor identifiers are collected.',
      livingMosaicOps: {
        peakQueueDeflectionPercent,
        detoursOffered: ops.detoursOffered,
        detoursAccepted: ops.detoursAccepted,
        detourAcceptanceRate,
        avgMinutesSavedPerDetour,
        minutesSavedTotal: ops.minutesSavedTotal,
        commercialRedirections: ops.commercialRedirections,
        workshopsBridged: ops.workshopsBridged,
        diningCommercialBridged: ops.diningCommercialBridged,
        heritageToWorkshopsPct,
        heritageToDiningCraftsPct,
        queueHoursConverted,
        tilesLocked: ops.tilesLocked,
        echoesPassed: ops.echoesPassed,
        dnaMutationsTriggered: ops.dnaMutationsTriggered,
        eyesUpEngagementRate,
      },
    });
  }

  // GEM Rewards — Intelligent Crowd Redistribution static routes
  const crowdStatusMatch = apiPath.match(/^\/journeys\/([^/]+)\/crowd-status(?:\?.*)?$/);
  if (crowdStatusMatch && method === 'GET') {
    const id = decodeURIComponent(crowdStatusMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const provider = getStaticCrowdProvider(id);
    const wallet = getStaticRewardsWallet(id, rec.journey.mode);
    const urlObj = new URL(`https://local${apiPath}`);
    const requestedStopId = urlObj.searchParams.get('stopId');
    const active =
      rec.journey.stops.find((s) => s.status === 'current') ??
      rec.journey.stops.find((s) => s.status === 'upcoming');
    const targetStopId = requestedStopId || active?.stop.id || 'tutankhamun-galleries';
    const rawAdvisory = evaluateCrowdRedistribution(rec.journey, targetStopId, provider);
    const dismissed = wallet.dismissedCongestionStopIds.includes(targetStopId);
    const advisory =
      dismissed && rawAdvisory.status === 'congested'
        ? { ...rawAdvisory, status: 'clear' as const, options: [] }
        : rawAdvisory;
    const returnPrompt = evaluateReturnToGalleryPrompt(rec.journey, wallet, provider);
    return jsonResponse({
      scenario: provider.getScenario(),
      isSimulated: provider.isSimulated,
      targetStopId,
      advisory,
      returnPrompt,
      wallet,
      demoRewardsCatalog: GEM_DEMO_REWARDS,
      snapshots: provider.getAllSnapshots(),
    });
  }

  const crowdScenarioMatch = apiPath.match(/^\/journeys\/([^/]+)\/crowd-scenario$/);
  if (crowdScenarioMatch && method === 'POST') {
    const id = decodeURIComponent(crowdScenarioMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const validScenarios: CrowdDemoScenarioId[] = [
      'normal',
      'tutankhamun_surge',
      'tutankhamun_cleared',
      'cafe_full_displacement_test',
      'stale_data',
    ];
    const scenario = validScenarios.includes(body.scenario as CrowdDemoScenarioId)
      ? (body.scenario as CrowdDemoScenarioId)
      : 'tutankhamun_surge';
    const provider = getStaticCrowdProvider(id);
    provider.setScenario(scenario);
    getState().crowdScenarios[id] = scenario;
    const wallet = getStaticRewardsWallet(id, rec.journey.mode);
    if (scenario === 'tutankhamun_surge' || scenario === 'cafe_full_displacement_test') {
      saveStaticRewardsWallet(id, {
        ...wallet,
        dismissedCongestionStopIds: wallet.dismissedCongestionStopIds.filter(
          (sid) => sid !== 'tutankhamun-galleries'
        ),
      });
    } else {
      saveState();
    }
    const active =
      rec.journey.stops.find((s) => s.status === 'current') ??
      rec.journey.stops.find((s) => s.status === 'upcoming');
    const targetStopId =
      typeof body.stopId === 'string'
        ? body.stopId
        : scenario === 'tutankhamun_surge' || scenario === 'cafe_full_displacement_test'
          ? 'tutankhamun-galleries'
          : active?.stop.id || 'tutankhamun-galleries';
    const updatedWallet = getStaticRewardsWallet(id, rec.journey.mode);
    const advisory = evaluateCrowdRedistribution(rec.journey, targetStopId, provider);
    const returnPrompt = evaluateReturnToGalleryPrompt(rec.journey, updatedWallet, provider);
    return jsonResponse({
      scenario: provider.getScenario(),
      isSimulated: provider.isSimulated,
      targetStopId,
      advisory,
      returnPrompt,
      wallet: updatedWallet,
      demoRewardsCatalog: GEM_DEMO_REWARDS,
      snapshots: provider.getAllSnapshots(),
    });
  }

  const crowdAcceptMatch = apiPath.match(/^\/journeys\/([^/]+)\/crowd-redistribution\/accept$/);
  if (crowdAcceptMatch && method === 'POST') {
    const id = decodeURIComponent(crowdAcceptMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const chosenStopId = typeof body.chosenStopId === 'string' ? body.chosenStopId : '';
    const active =
      rec.journey.stops.find((s) => s.status === 'current') ??
      rec.journey.stops.find((s) => s.status === 'upcoming');
    const targetStopId =
      typeof body.targetStopId === 'string' ? body.targetStopId : active?.stop.id || 'tutankhamun-galleries';
    const provider = getStaticCrowdProvider(id);
    const advisory = evaluateCrowdRedistribution(rec.journey, targetStopId, provider);
    const result = applyCrowdAlternativeToJourney(rec.journey, chosenStopId, advisory, provider);
    if (!result.ok || !result.commitment) {
      return jsonResponse({ error: result.error ?? 'Unable to apply alternative' }, 400);
    }
    let wallet = getStaticRewardsWallet(id, rec.journey.mode);
    wallet = registerPendingReward(wallet, result.commitment);
    saveStaticRewardsWallet(id, wallet);
    rec.journey = result.updatedJourney;
    rec.replanTriggers = [...rec.replanTriggers, 'crowd_redistribution_accepted'];
    getState().ops.detoursOffered += 1;
    getState().ops.detoursAccepted += 1;
    getState().ops.minutesSavedTotal += advisory.crowd?.estimatedWaitMinutes ?? 15;
    if (result.commitment.rewardType === 'cafe_break') {
      getState().ops.commercialRedirections += 1;
    }
    saveState();
    return jsonResponse({
      ok: true,
      journey: result.updatedJourney,
      commitment: result.commitment,
      wallet,
      explanationEn: result.explanationEn,
      explanationAr: result.explanationAr,
      revisitRescheduled: result.revisitRescheduled,
    });
  }

  const crowdDeclineMatch = apiPath.match(/^\/journeys\/([^/]+)\/crowd-redistribution\/decline$/);
  if (crowdDeclineMatch && method === 'POST') {
    const id = decodeURIComponent(crowdDeclineMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const active =
      rec.journey.stops.find((s) => s.status === 'current') ??
      rec.journey.stops.find((s) => s.status === 'upcoming');
    const targetStopId =
      typeof body.targetStopId === 'string' ? body.targetStopId : active?.stop.id || 'tutankhamun-galleries';
    const wallet = getStaticRewardsWallet(id, rec.journey.mode);
    const nextWallet = wallet.dismissedCongestionStopIds.includes(targetStopId)
      ? wallet
      : {
          ...wallet,
          dismissedCongestionStopIds: [...wallet.dismissedCongestionStopIds, targetStopId],
        };
    saveStaticRewardsWallet(id, nextWallet);
    return jsonResponse({ ok: true, wallet: nextWallet });
  }

  const rewardVerifyMatch = apiPath.match(/^\/journeys\/([^/]+)\/rewards\/verify-checkin$/);
  if (rewardVerifyMatch && method === 'POST') {
    const id = decodeURIComponent(rewardVerifyMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const stopId = typeof body.stopId === 'string' ? body.stopId : '';
    const bypassCooldownForDemo = body.bypassCooldownForDemo === true;
    const wallet = getStaticRewardsWallet(id, rec.journey.mode);
    const result = verifyAndAwardReward(wallet, stopId, { bypassCooldownForDemo });
    if (!result.ok) {
      return jsonResponse(result, 400);
    }
    saveStaticRewardsWallet(id, result.wallet);
    const provider = getStaticCrowdProvider(id);
    provider.releaseRedirectSlot(stopId);
    rec.journey = applyStopInteraction(rec.journey, stopId, 'complete').journey;
    saveState();
    const returnPrompt = evaluateReturnToGalleryPrompt(rec.journey, result.wallet, provider);
    return jsonResponse({
      ok: true,
      awarded: result.awarded,
      pointsAwarded: result.pointsAwarded,
      wallet: result.wallet,
      journey: rec.journey,
      returnPrompt,
      messageEn: result.messageEn,
      messageAr: result.messageAr,
    });
  }

  const rewardRedeemMatch = apiPath.match(/^\/journeys\/([^/]+)\/rewards\/redeem$/);
  if (rewardRedeemMatch && method === 'POST') {
    const id = decodeURIComponent(rewardRedeemMatch[1]);
    const rec = findStaticJourneyRecord(id);
    if (!rec) return jsonResponse({ error: 'Journey not found' }, 404);
    const rewardOfferId = typeof body.rewardOfferId === 'string' ? body.rewardOfferId : '';
    const wallet = getStaticRewardsWallet(id, rec.journey.mode);
    const result = redeemDemoReward(wallet, rewardOfferId);
    if (!result.ok) {
      return jsonResponse(result, 400);
    }
    saveStaticRewardsWallet(id, result.wallet);
    return jsonResponse(result);
  }

  return jsonResponse({ error: `Not found: ${method} ${apiPath}` }, 404);
}

let installed = false;

export function installStaticApiInterceptor(): void {
  if (installed || typeof window === 'undefined') return;
  const isStaticEnv =
    import.meta.env.VITE_STATIC_DEMO === 'true' ||
    window.location.hostname.endsWith('.github.io');
  if (!isStaticEnv) return;

  installed = true;
  const nativeFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;

    const apiPath = extractApiPath(urlStr);
    if (!apiPath) {
      return nativeFetch(input, init);
    }

    const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
    let parsedBody: Record<string, unknown> = {};
    if (init?.body && typeof init.body === 'string') {
      try {
        parsedBody = JSON.parse(init.body) as Record<string, unknown>;
      } catch {
        parsedBody = {};
      }
    } else if (input instanceof Request && method !== 'GET' && method !== 'HEAD') {
      try {
        const text = await input.clone().text();
        if (text) parsedBody = JSON.parse(text) as Record<string, unknown>;
      } catch {
        parsedBody = {};
      }
    }

    try {
      return await handleStaticApi(apiPath, method, parsedBody);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return jsonResponse({ error: message }, 500);
    }
  };
}
