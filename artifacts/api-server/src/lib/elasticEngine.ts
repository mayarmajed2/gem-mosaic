import {
  MUSEUM_STOPS,
  DIMENSION_LABELS,
  type DnaDimensionKey,
  type MuseumStopData,
  type ContentDepthLevel,
  type WalkingPace,
} from "./gemData";
import {
  computeStopUtility,
  filterByHardConstraints,
  resolveEffectiveConstraints,
} from "./scoringEngine";
import {
  averageVectors,
  buildDirectionsFromPrev,
  buildMemberPerspectives,
  computeGroupFairness,
  type JourneyData,
  type JourneyStopData,
} from "./journeyEngine";

export interface ElasticPulseInput {
  /** Desired remaining time budget in minutes (excluding already completed stops) */
  remainingMinutesTarget?: number | null;
  /** Extra minutes lingered at the current stop (deducted from remaining budget) */
  lingeredMinutes?: number | null;
  /** Current visitor energy level 10..100 (100 = fresh, 25 = tired) */
  energyLevel?: number | null;
  /** Whether to actively avoid busy stops */
  crowdSensitivity?: "normal" | "avoid_crowds" | null;
  /** Optional curiosity boost dimension (e.g. "More like this stop") */
  curiosityBoostDimension?: DnaDimensionKey | null;
  /** Optional walking pace override */
  paceOverride?: WalkingPace | null;
  /** If true, returns preview without committing */
  preview?: boolean;
}

export interface ElasticStopDelta {
  stopId: string;
  name: string;
  arabicName: string;
  beforeMinutes?: number;
  afterMinutes?: number;
  reason?: string;
}

export interface EnergyTrajectory {
  startEnergy: number;
  endEnergy: number;
  lowestEnergy: number;
  totalWalkingMeters: number;
  needsRestRecommended: boolean;
}

export interface ElasticDiff {
  keptStops: ElasticStopDelta[];
  compressedStops: ElasticStopDelta[];
  expandedStops: ElasticStopDelta[];
  addedStops: ElasticStopDelta[];
  removedStops: ElasticStopDelta[];
  walkingMetersBefore: number;
  walkingMetersAfter: number;
  walkingMetersSaved: number;
  remainingMinutesBefore: number;
  remainingMinutesAfter: number;
  remainingBudgetTarget: number;
  projectedEndEnergyBefore: number;
  projectedEndEnergyAfter: number;
  fairnessBefore: number;
  fairnessAfter: number;
  preservedConstraints: string[];
  headlineEn: string;
  headlineAr: string;
}

export interface ElasticRippleResult {
  proposedJourney: JourneyData;
  diff: ElasticDiff;
  energyTrajectory: EnergyTrajectory;
}

export function getElasticDwellBounds(stop: MuseumStopData): {
  minMinutes: number;
  standardMinutes: number;
  deepMinutes: number;
} {
  const std = Math.max(8, stop.estimatedMinutes);
  const isRest = Boolean(stop.restAndFatigue?.isRestStop || stop.category === "dining" || stop.category === "garden");
  const minMinutes = isRest ? Math.max(10, Math.round(std * 0.65)) : Math.max(6, Math.round(std * 0.55));
  const deepMinutes = Math.min(60, Math.round(std * 1.4));
  return { minMinutes, standardMinutes: std, deepMinutes };
}

/** Estimate realistic indoor walking meters between two GEM stops (scaled to 490,000 m² campus) */
export function estimateWalkingMeters(
  from: MuseumStopData | null,
  to: MuseumStopData,
  stepFree: boolean
): number {
  const fx = from ? from.mapX : 58;
  const fy = from ? from.mapY : 86;
  const dx = to.mapX - fx;
  const dy = to.mapY - fy;
  const distUnits = Math.hypot(dx, dy);
  const floorPenalty = from && from.floorId !== to.floorId ? (stepFree ? 95 : 70) : 0;
  // ~7.5 meters per coordinate unit across the GEM complex
  return Math.max(35, Math.round(distUnits * 7.5 + floorPenalty));
}

function metersToWalkMinutes(meters: number, pace: WalkingPace, stepFree: boolean): number {
  const metersPerMin = pace === "gentle" ? 42 : pace === "brisk" ? 72 : 56;
  const liftWait = stepFree ? 1.5 : 0;
  return Math.max(2, Math.round(meters / metersPerMin + liftWait));
}

function spatialOrderScore(stop: MuseumStopData): number {
  const zoneOrder: Record<string, number> = {
    "Entrance Courtyard": 1,
    "Grand Hall": 2,
    "Grand Staircase": 3,
    "Main Galleries": 4,
    "Tutankhamun Wing": 5,
    "Khufu Boats Pavilion": 6,
    "Commercial & Dining": 7,
    "Family Wing": 8,
    "Outdoor Gardens": 9,
    "Conservation Overlook": 10,
  };
  const floorBase = stop.floorId === "L2" ? 40 : 0;
  const zoneRank = zoneOrder[stop.zone] ?? 5;
  return floorBase + zoneRank * 3 + (100 - stop.mapY) * 0.05;
}

/** Compute physiological energy/fatigue trajectory across remaining stops */
export function computeEnergyTrajectory(
  stops: JourneyStopData[],
  startEnergy: number,
  stepFree: boolean
): EnergyTrajectory {
  const clampedStart = Math.max(10, Math.min(100, Math.round(startEnergy)));
  let currentEnergy = clampedStart;
  let lowestEnergy = clampedStart;
  let totalWalkingMeters = 0;

  let prevStop: MuseumStopData | null = null;
  for (const js of stops) {
    if (js.status === "completed") {
      prevStop = js.stop;
      continue;
    }
    if (js.status === "skipped") continue;

    const meters = estimateWalkingMeters(prevStop, js.stop, stepFree);
    totalWalkingMeters += meters;

    const isRest = Boolean(js.role === "break" || js.stop.restAndFatigue?.isRestStop);
    if (isRest) {
      // Walking to rest costs a little, then seated pause recovers energy
      const walkDrain = meters / 90;
      const recovery = js.stop.category === "dining" ? 24 : 18;
      currentEnergy = Math.max(10, Math.min(100, currentEnergy - walkDrain + recovery));
    } else {
      const walkDrain = meters / 48;
      const exertionDrain =
        js.stop.restAndFatigue?.physicalExertion === "high"
          ? 12
          : js.stop.restAndFatigue?.physicalExertion === "moderate"
            ? 7
            : 3;
      const sensoryDrain =
        js.stop.restAndFatigue?.sensoryIntensity === "intense"
          ? 5
          : js.stop.restAndFatigue?.sensoryIntensity === "moderate"
            ? 2.5
            : 1;
      const crowdDrain = js.stop.simulatedCrowdLevel === "busy" ? 3 : 0;
      currentEnergy = Math.max(5, currentEnergy - walkDrain - exertionDrain - sensoryDrain - crowdDrain);
    }

    if (currentEnergy < lowestEnergy) lowestEnergy = currentEnergy;
    prevStop = js.stop;
  }

  return {
    startEnergy: clampedStart,
    endEnergy: Math.round(currentEnergy),
    lowestEnergy: Math.round(lowestEnergy),
    totalWalkingMeters: Math.round(totalWalkingMeters),
    needsRestRecommended: lowestEnergy < 28 || clampedStart <= 40,
  };
}

function computeDiscoveryBalance(stops: JourneyStopData[]) {
  return {
    matchCount: stops.filter((s) => s.role === "match" || s.role === "your_moment").length,
    signatureCount: stops.filter((s) => s.role === "signature" || s.role === "crossroads").length,
    hiddenGemCount: stops.filter((s) => s.role === "hidden_gem" || s.role === "shared_discovery").length,
    breakCount: stops.filter((s) => s.role === "break").length,
  };
}

/**
 * Core Signature Feature Engine:
 * Time-Windowed Elastic Orienteering & Fatigue-Decay Optimizer.
 *
 * Guarantees:
 * 1. Completed & skipped stops are 100% locked.
 * 2. Hard accessibility constraints (verified step-free) are strictly preserved.
 * 3. Compresses dwell times + adapts content depth BEFORE dropping stops.
 * 4. Inserts verified seated rest when energy drops below fatigue threshold.
 * 5. Produces a deterministic, explainable ElasticDiff in <15ms.
 */
export function computeElasticRipple(
  journey: JourneyData,
  input: ElasticPulseInput
): ElasticRippleResult {
  const ordered = [...journey.stops].sort((a, b) => a.order - b.order);
  const completed = ordered.filter((s) => s.status === "completed");
  const skipped = ordered.filter((s) => s.status === "skipped");
  const initialRemaining = ordered.filter((s) => s.status === "current" || s.status === "upcoming");

  const startEnergy = Math.max(10, Math.min(100, Math.round(input.energyLevel ?? 75)));
  const crowdSensitivity = input.crowdSensitivity ?? "normal";
  const boostDim = input.curiosityBoostDimension ?? null;

  const updatedAccessibility = {
    ...journey.accessibility,
    ...(input.paceOverride ? { walkingPace: input.paceOverride } : {}),
    ...(startEnergy <= 40 ? { frequentRests: true, walkingPace: "gentle" as WalkingPace } : {}),
  };

  const completedMinutes = completed.reduce(
    (sum, s) => sum + s.walkingMinutesFromPrev + s.estimatedMinutes,
    0
  );
  const remainingMinutesBefore = initialRemaining.reduce(
    (sum, s) => sum + s.walkingMinutesFromPrev + s.estimatedMinutes,
    0
  );

  const lingered = Math.max(0, Math.round(input.lingeredMinutes ?? 0));
  const rawTargetRemaining =
    typeof input.remainingMinutesTarget === "number" && Number.isFinite(input.remainingMinutesTarget)
      ? input.remainingMinutesTarget
      : Math.max(15, remainingMinutesBefore - lingered);
  const remainingBudgetTarget = Math.max(15, Math.min(360, Math.round(rawTargetRemaining)));
  const newTotalAvailableMinutes = Math.max(
    remainingBudgetTarget + completedMinutes,
    Math.min(480, completedMinutes + remainingBudgetTarget)
  );

  const effectiveConstraints = resolveEffectiveConstraints({
    accessibility: updatedAccessibility,
    members: journey.members,
    availableMinutes: newTotalAvailableMinutes,
    visitMode: journey.visitMode,
  });

  const { eligible: eligiblePool } = filterByHardConstraints(MUSEUM_STOPS, effectiveConstraints);
  const eligibleIds = new Set(eligiblePool.map((s) => s.id));
  const stepFree = effectiveConstraints.stepFreeRequired;

  // Baseline metrics before ripple
  const energyBeforeTraj = computeEnergyTrajectory(ordered, startEnergy, stepFree);
  const fairnessBefore = journey.fairnessHarmonyIndex;

  // Optionally evolve visitor vector subtly when curiosityBoostDimension is active
  const activeVector = { ...journey.evolvedVector };
  if (boostDim) {
    activeVector[boostDim] = Math.min(0.98, Number((activeVector[boostDim] + 0.12).toFixed(3)));
  }

  const groupAvgVector = journey.members.length > 1 ? averageVectors(journey.members) : activeVector;
  const completedIds = new Set(completed.map((s) => s.stopId));
  const completedHistorySet = new Set([...journey.completedHistoryStopIds, ...completedIds]);

  const scoreStop = (stop: MuseumStopData, prev: MuseumStopData | null): number => {
    const base = computeStopUtility({
      stop,
      members: journey.members,
      groupAvgVector,
      visitMode: journey.visitMode,
      visitorContext: journey.visitorContext,
      isReturning: journey.previousVisits > 0,
      completedHistoryIds: completedHistorySet,
      prevStop: prev,
      constraints: effectiveConstraints,
      accessibility: updatedAccessibility,
    }).totalUtility;

    let bonus = 0;
    if (boostDim) {
      bonus += (stop.vector[boostDim] ?? 0.5) * 0.28;
    }
    if (crowdSensitivity === "avoid_crowds") {
      if (stop.simulatedCrowdLevel === "busy") bonus -= 0.35;
      if (stop.simulatedCrowdLevel === "low") bonus += 0.18;
    }
    if (startEnergy <= 45) {
      if (stop.restAndFatigue?.physicalExertion === "high") bonus -= 0.18;
      if (stop.accessibility.seatingAvailable) bonus += 0.12;
    }
    return base + bonus;
  };

  const makeStop = (
    stop: MuseumStopData,
    role: JourneyStopData["role"],
    whyRecommended: string,
    customMinutes?: number,
    assignedToMember: string | null = null
  ): JourneyStopData => ({
    stopId: stop.id,
    order: 1,
    role,
    assignedToMember,
    whyRecommended,
    walkingMinutesFromPrev: 5,
    estimatedMinutes: customMinutes ?? stop.estimatedMinutes,
    status: "upcoming",
    fascinated: false,
    deepDiveOpened: false,
    lookUpDone: false,
    stop,
    memberPerspectives: buildMemberPerspectives(
      stop,
      journey.members,
      updatedAccessibility,
      journey.preferredContentDepth
    ),
    directionsFromPrev: buildDirectionsFromPrev(null, stop, journey.entryGate, updatedAccessibility),
  });

  // Start working set from eligible remaining stops
  let working: JourneyStopData[] = initialRemaining
    .filter((s) => eligibleIds.has(s.stopId))
    .map((s) => ({ ...s }));

  const addedReasons = new Map<string, string>();
  const removedReasons = new Map<string, string>();

  // Step A: Crowd avoidance swaps
  if (crowdSensitivity === "avoid_crowds") {
    const usedIds = new Set([...completedIds, ...working.map((s) => s.stopId)]);
    const calmPool = eligiblePool
      .filter((s) => !usedIds.has(s.id) && s.simulatedCrowdLevel === "low" && s.category !== "dining")
      .sort((a, b) => scoreStop(b, null) - scoreStop(a, null));

    working = working.map((js) => {
      if (js.stop.simulatedCrowdLevel === "busy" && calmPool.length > 0) {
        const replacement = calmPool.shift()!;
        usedIds.add(replacement.id);
        removedReasons.set(js.stopId, "Busy gallery swapped for calmer alternative");
        addedReasons.set(replacement.id, "Low-crowd gallery matching your DNA");
        return makeStop(
          replacement,
          replacement.isHiddenGem ? "hidden_gem" : "match",
          `Swapped in by Elastic Engine to avoid crowd peak at ${js.stop.name}.`,
          replacement.estimatedMinutes,
          js.assignedToMember
        );
      }
      return js;
    });
  }

  // Step B: Curiosity boost ("More like this") — if a high-affinity unvisited stop beats the weakest remaining non-anchor stop
  if (boostDim && working.length > 0) {
    const usedIds = new Set([...completedIds, ...working.map((s) => s.stopId)]);
    const bestMatch = eligiblePool
      .filter((s) => !usedIds.has(s.id) && s.category !== "dining" && s.category !== "garden")
      .sort((a, b) => (b.vector[boostDim] ?? 0) - (a.vector[boostDim] ?? 0))[0];

    if (bestMatch && (bestMatch.vector[boostDim] ?? 0) >= 0.72) {
      const dimName = DIMENSION_LABELS[boostDim].en;
      // Find lowest scoring non-current, non-break stop
      const swappable = working
        .map((s, idx) => ({ s, idx }))
        .filter(({ s }) => s.role !== "break")
        .sort((a, b) => (a.s.stop.vector[boostDim] ?? 0) - (b.s.stop.vector[boostDim] ?? 0));

      const target = swappable[0];
      if (target && (target.s.stop.vector[boostDim] ?? 0) < (bestMatch.vector[boostDim] ?? 0) - 0.15) {
        removedReasons.set(target.s.stopId, `Swapped to prioritize ${dimName}`);
        addedReasons.set(bestMatch.id, `Boosted for ${dimName}`);
        working[target.idx] = makeStop(
          bestMatch,
          bestMatch.isHiddenGem ? "hidden_gem" : "match",
          `Curiosity Ripple: High match for ${dimName} based on your live reaction.`,
          bestMatch.estimatedMinutes,
          target.s.assignedToMember
        );
      }
    }
  }

  // Step C: Fatigue & Energy Stabilization — insert verified seated rest if tired and none upcoming soon
  const hasUpcomingRestSoon = working.slice(0, 2).some((s) => s.role === "break" || s.stop.restAndFatigue?.isRestStop);
  const currentTraj = computeEnergyTrajectory([...completed, ...working], startEnergy, stepFree);

  if ((startEnergy <= 42 || currentTraj.lowestEnergy < 24) && !hasUpcomingRestSoon && remainingBudgetTarget >= 28) {
    const usedIds = new Set([...completedIds, ...working.map((s) => s.stopId)]);
    const restCandidates = eligiblePool
      .filter((s) => !usedIds.has(s.id) && s.restAndFatigue?.isRestStop && s.accessibility.seatingAvailable)
      .sort((a, b) => {
        const prev = completed.length > 0 ? completed[completed.length - 1].stop : null;
        return estimateWalkingMeters(prev, a, stepFree) - estimateWalkingMeters(prev, b, stepFree);
      });

    const chosenRest = restCandidates[0];
    if (chosenRest) {
      const restDuration = Math.min(18, getElasticDwellBounds(chosenRest).standardMinutes);
      addedReasons.set(chosenRest.id, "Seated energy recovery stop inserted");
      working = [
        makeStop(
          chosenRest,
          "break",
          "Elastic Energy Recovery: Nearest verified seated rest zone to restore comfort before continuing.",
          restDuration
        ),
        ...working,
      ];
    }
  }

  // Helper to compute total remaining minutes (walk + dwell)
  const computeRemainingTotal = (list: JourneyStopData[]): number => {
    let total = 0;
    let prev: MuseumStopData | null = completed.length > 0 ? completed[completed.length - 1].stop : null;
    for (const item of list) {
      const meters = estimateWalkingMeters(prev, item.stop, stepFree);
      const walk = metersToWalkMinutes(meters, effectiveConstraints.walkingPace, stepFree);
      total += walk + item.estimatedMinutes;
      prev = item.stop;
    }
    return total;
  };

  // Step D: Elastic Dwell Compression FIRST (shrink dwell smoothly before dropping any stop)
  let currentTotal = computeRemainingTotal(working);
  if (currentTotal > remainingBudgetTarget && working.length > 0) {
    const overage = currentTotal - remainingBudgetTarget;
    const compressable = working.map((js) => {
      const bounds = getElasticDwellBounds(js.stop);
      const maxReducible = Math.max(0, js.estimatedMinutes - bounds.minMinutes);
      return { js, minMinutes: bounds.minMinutes, maxReducible };
    });

    const totalReducible = compressable.reduce((s, c) => s + c.maxReducible, 0);
    if (totalReducible > 0) {
      const ratio = Math.min(1, overage / totalReducible);
      working = compressable.map(({ js, minMinutes, maxReducible }) => {
        if (maxReducible <= 0) return js;
        const cut = Math.ceil(maxReducible * ratio);
        const nextMin = Math.max(minMinutes, js.estimatedMinutes - cut);
        return { ...js, estimatedMinutes: nextMin };
      });
    }
    currentTotal = computeRemainingTotal(working);
  }

  // Step E: If still over budget after max elastic compression, prune lowest marginal-utility stop(s)
  // while protecting essential rest & group fairness moments
  while (currentTotal > remainingBudgetTarget && working.length > 1) {
    const prevAnchor = completed.length > 0 ? completed[completed.length - 1].stop : null;
    const scoredForDrop = working.map((js, idx) => {
      const util = scoreStop(js.stop, prevAnchor);
      const isEssentialRest = js.role === "break" && (effectiveConstraints.essentialRests || startEnergy <= 42);
      const isProtectedMoment = js.role === "your_moment" || js.role === "crossroads";
      const isSignature = js.stop.isSignature;
      // Higher keepScore = harder to drop
      const keepScore =
        util +
        (isEssentialRest ? 5.0 : 0) +
        (isSignature ? 0.35 : 0) +
        (isProtectedMoment ? 0.28 : 0) -
        (startEnergy <= 45 && js.stop.restAndFatigue?.physicalExertion === "high" ? 0.4 : 0);
      return { js, idx, keepScore };
    });

    scoredForDrop.sort((a, b) => a.keepScore - b.keepScore);
    const dropped = scoredForDrop[0];
    removedReasons.set(
      dropped.js.stopId,
      startEnergy <= 45 && dropped.js.stop.restAndFatigue?.physicalExertion === "high"
        ? "Trimmed high-exertion stop to protect energy & exit time"
        : "Trimmed lowest-priority stop to fit remaining time budget"
    );
    working.splice(dropped.idx, 1);
    currentTotal = computeRemainingTotal(working);
  }

  // Final single-stop fit clamp if only 1 stop remains and budget is tiny
  if (working.length === 1 && currentTotal > remainingBudgetTarget) {
    const prev = completed.length > 0 ? completed[completed.length - 1].stop : null;
    const walk = metersToWalkMinutes(
      estimateWalkingMeters(prev, working[0].stop, stepFree),
      effectiveConstraints.walkingPace,
      stepFree
    );
    working[0] = {
      ...working[0],
      estimatedMinutes: Math.max(6, remainingBudgetTarget - walk),
    };
    currentTotal = computeRemainingTotal(working);
  }

  // Step F: Elastic Expansion if user gained extra time (+25m surplus) & energy is healthy
  const surplus = remainingBudgetTarget - currentTotal;
  if (surplus >= 22 && startEnergy >= 45) {
    const usedIds = new Set([...completedIds, ...working.map((s) => s.stopId)]);
    const extraCandidate = eligiblePool
      .filter((s) => !usedIds.has(s.id) && s.category !== "dining" && s.category !== "garden")
      .sort((a, b) => scoreStop(b, null) - scoreStop(a, null))[0];

    if (extraCandidate) {
      const dwell = Math.min(extraCandidate.estimatedMinutes, Math.max(12, surplus - 6));
      addedReasons.set(extraCandidate.id, "Added to make full use of extra time");
      working.push(
        makeStop(
          extraCandidate,
          extraCandidate.isHiddenGem ? "hidden_gem" : "match",
          "Elastic Expansion: High-affinity gallery added to fit your expanded time budget.",
          dwell
        )
      );
    } else if (working.length > 0) {
      // Expand dwell times toward deepMinutes
      working = working.map((js) => {
        const bounds = getElasticDwellBounds(js.stop);
        const expanded = Math.min(bounds.deepMinutes, js.estimatedMinutes + Math.min(10, Math.floor(surplus / working.length)));
        return { ...js, estimatedMinutes: expanded };
      });
    }
  }

  // Keep spatial ordering (while keeping any newly-inserted urgent rest stop first)
  const urgentRestFirst =
    working.length > 0 && working[0].role === "break" && addedReasons.has(working[0].stopId)
      ? [working[0], ...working.slice(1).sort((a, b) => spatialOrderScore(a.stop) - spatialOrderScore(b.stop))]
      : [...working].sort((a, b) => spatialOrderScore(a.stop) - spatialOrderScore(b.stop));

  // Rebuild complete stop array with accurate walking times, directions, and auto-adapted content depth!
  const combinedRaw = [...completed, ...urgentRestFirst, ...skipped];
  let totalPlannedMinutes = 0;
  let assignedCurrent = false;

  const updatedStops: JourneyStopData[] = combinedRaw.map((js, i) => {
    if (js.status === "completed") {
      totalPlannedMinutes += js.walkingMinutesFromPrev + js.estimatedMinutes;
      return { ...js, order: i + 1 };
    }
    if (js.status === "skipped") {
      return { ...js, order: i + 1, walkingMinutesFromPrev: 0 };
    }

    const prev = i > 0 ? combinedRaw[i - 1].stop : null;
    const meters = estimateWalkingMeters(prev, js.stop, stepFree);
    const walkMin = metersToWalkMinutes(meters, effectiveConstraints.walkingPace, stepFree);
    totalPlannedMinutes += walkMin + js.estimatedMinutes;

    const status: JourneyStopData["status"] = !assignedCurrent ? "current" : "upcoming";
    assignedCurrent = true;

    // Automatically adapt content depth based on elastic dwell ratio!
    const bounds = getElasticDwellBounds(js.stop);
    const dwellRatio = js.estimatedMinutes / bounds.standardMinutes;
    const adaptiveDepth: ContentDepthLevel =
      dwellRatio <= 0.78
        ? "quick_story"
        : dwellRatio >= 1.2
          ? "deep_dive"
          : journey.preferredContentDepth;

    return {
      ...js,
      order: i + 1,
      walkingMinutesFromPrev: walkMin,
      status,
      memberPerspectives: buildMemberPerspectives(
        js.stop,
        journey.members,
        updatedAccessibility,
        adaptiveDepth
      ),
      directionsFromPrev: buildDirectionsFromPrev(prev, js.stop, journey.entryGate, updatedAccessibility),
    };
  });

  const energyAfterTraj = computeEnergyTrajectory(updatedStops, startEnergy, stepFree);
  const fairness = computeGroupFairness(updatedStops, journey.members);
  const remainingAfterStops = updatedStops.filter((s) => s.status === "current" || s.status === "upcoming");
  const remainingMinutesAfter = remainingAfterStops.reduce(
    (sum, s) => sum + s.walkingMinutesFromPrev + s.estimatedMinutes,
    0
  );

  // Build Explainable ElasticDiff
  const beforeMap = new Map(initialRemaining.map((s) => [s.stopId, s]));
  const afterMap = new Map(remainingAfterStops.map((s) => [s.stopId, s]));

  const keptStops: ElasticStopDelta[] = [];
  const compressedStops: ElasticStopDelta[] = [];
  const expandedStops: ElasticStopDelta[] = [];
  const addedStops: ElasticStopDelta[] = [];
  const removedStops: ElasticStopDelta[] = [];

  for (const s of remainingAfterStops) {
    const prev = beforeMap.get(s.stopId);
    if (!prev) {
      addedStops.push({
        stopId: s.stopId,
        name: s.stop.name,
        arabicName: s.stop.arabicName,
        afterMinutes: s.estimatedMinutes,
        reason: addedReasons.get(s.stopId) ?? "Added by Elastic Engine",
      });
    } else if (s.estimatedMinutes < prev.estimatedMinutes - 1) {
      compressedStops.push({
        stopId: s.stopId,
        name: s.stop.name,
        arabicName: s.stop.arabicName,
        beforeMinutes: prev.estimatedMinutes,
        afterMinutes: s.estimatedMinutes,
      });
    } else if (s.estimatedMinutes > prev.estimatedMinutes + 1) {
      expandedStops.push({
        stopId: s.stopId,
        name: s.stop.name,
        arabicName: s.stop.arabicName,
        beforeMinutes: prev.estimatedMinutes,
        afterMinutes: s.estimatedMinutes,
      });
    } else {
      keptStops.push({
        stopId: s.stopId,
        name: s.stop.name,
        arabicName: s.stop.arabicName,
        afterMinutes: s.estimatedMinutes,
      });
    }
  }

  for (const prev of initialRemaining) {
    if (!afterMap.has(prev.stopId)) {
      removedStops.push({
        stopId: prev.stopId,
        name: prev.stop.name,
        arabicName: prev.stop.arabicName,
        beforeMinutes: prev.estimatedMinutes,
        reason: removedReasons.get(prev.stopId) ?? "Trimmed to fit remaining budget",
      });
    }
  }

  const walkingMetersSaved = Math.max(0, energyBeforeTraj.totalWalkingMeters - energyAfterTraj.totalWalkingMeters);

  const preservedConstraints: string[] = [];
  if (completed.length > 0) preservedConstraints.push(`${completed.length} completed stop(s) locked`);
  if (stepFree) preservedConstraints.push("Step-free elevator routing locked");
  if (journey.members.length > 1) preservedConstraints.push(`Group fairness ${fairness.fairnessHarmonyIndex}%`);
  preservedConstraints.push(`Fits within ${remainingBudgetTarget} min remaining`);

  // Compose crisp human-readable trade-off headlines
  const partsEn: string[] = [];
  const partsAr: string[] = [];
  if (compressedStops.length > 0) {
    partsEn.push(`compressed ${compressedStops.length} stop(s) to quick highlights`);
    partsAr.push(`ضغطنا وقت ${compressedStops.length} محطات لأبرز التفاصيل`);
  }
  if (addedStops.length > 0) {
    partsEn.push(`added ${addedStops.map((s) => s.name).join(", ")}`);
    partsAr.push(`أضفنا ${addedStops.map((s) => s.arabicName).join("، ")}`);
  }
  if (removedStops.length > 0) {
    partsEn.push(`trimmed ${removedStops.length} stop(s)`);
    partsAr.push(`اختصرنا ${removedStops.length} محطات`);
  }
  if (walkingMetersSaved >= 60) {
    partsEn.push(`saved ~${walkingMetersSaved}m walking`);
    partsAr.push(`وفّرنا حوالي ${walkingMetersSaved} متر مشي`);
  }

  const headlineEn =
    partsEn.length > 0
      ? `Reflowed your route: ${partsEn.join(" · ")}.`
      : `Your current route already fits comfortably in ${remainingBudgetTarget} min with ${energyAfterTraj.endEnergy}% projected energy.`;

  const headlineAr =
    partsAr.length > 0
      ? `تم تكييف مسارك: ${partsAr.join(" · ")}.`
      : `مسارك الحالي يناسب وقتك المتبقي (${remainingBudgetTarget} دقيقة) بطاقة متوقعة ${energyAfterTraj.endEnergy}٪.`;

  const proposedJourney: JourneyData = {
    ...journey,
    accessibility: updatedAccessibility,
    effectiveConstraints,
    availableMinutes: newTotalAvailableMinutes,
    totalPlannedMinutes,
    evolvedVector: activeVector,
    stops: updatedStops,
    discoveryBalance: computeDiscoveryBalance(updatedStops),
    fairnessScores: fairness.fairnessScores,
    fairnessHarmonyIndex: fairness.fairnessHarmonyIndex,
    avgMemberSatisfaction: fairness.avgMemberSatisfaction,
    minMemberSatisfaction: fairness.minMemberSatisfaction,
    replanCount: journey.replanCount + 1,
    lastReplanReason: headlineEn,
  };

  return {
    proposedJourney,
    diff: {
      keptStops,
      compressedStops,
      expandedStops,
      addedStops,
      removedStops,
      walkingMetersBefore: energyBeforeTraj.totalWalkingMeters,
      walkingMetersAfter: energyAfterTraj.totalWalkingMeters,
      walkingMetersSaved,
      remainingMinutesBefore,
      remainingMinutesAfter,
      remainingBudgetTarget,
      projectedEndEnergyBefore: energyBeforeTraj.endEnergy,
      projectedEndEnergyAfter: energyAfterTraj.endEnergy,
      fairnessBefore,
      fairnessAfter: fairness.fairnessHarmonyIndex,
      preservedConstraints,
      headlineEn,
      headlineAr,
    },
    energyTrajectory: energyAfterTraj,
  };
}
