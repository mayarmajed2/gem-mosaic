import {
  MUSEUM_STOPS,
  DNA_DIMENSIONS,
  DIMENSION_LABELS,
  type DnaDimensionKey,
  type MuseumStopData,
} from "./gemData";
import {
  mutateDnaVector,
  type LiveDnaInteractionType,
  type DnaMutationResult,
} from "./dnaEngine";
import { computeDnaAffinity, filterByHardConstraints } from "./scoringEngine";
import {
  buildDirectionsFromPrev,
  buildMemberPerspectives,
  computeGroupFairness,
  type JourneyData,
  type JourneyStopData,
} from "./journeyEngine";
import { estimateWalkingMeters } from "./elasticEngine";
import { resolveAccessGate, type GemAccessGateProfile } from "./accessGateIntelligence";

export interface ElasticSplitBranch {
  memberName: string;
  stopId: string;
  stopName: string;
  stopArabicName: string;
  durationMinutes: number;
  hookEn: string;
  hookAr: string;
}

export interface ElasticSplitOffer {
  id: string;
  durationMinutes: number;
  divergenceScore: number;
  branches: ElasticSplitBranch[];
  reunionStopId: string;
  reunionStopName: string;
  reunionStopArabicName: string;
  reunionCard: {
    promptEn: string;
    promptAr: string;
    connectionEn: string;
    connectionAr: string;
  };
}

export interface DnaShiftSummary extends DnaMutationResult {
  upgradedStopCandidate: {
    replacedStopId: string;
    replacedStopName: string;
    replacedStopArabicName: string;
    newStopId: string;
    newStopName: string;
    newStopArabicName: string;
    reasonEn: string;
    reasonAr: string;
  } | null;
}

export interface SmartDetourDeal {
  id: string;
  congestedStopId: string;
  congestedStopName: string;
  congestedStopArabicName: string;
  currentWaitMinutes: number;
  projectedClearInMinutes: number;
  detourStop: {
    stopId: string;
    name: string;
    arabicName: string;
    zone: string;
    category: MuseumStopData["category"];
    estimatedMinutes: number;
    walkMinutes: number;
    imageUrl: string;
  };
  dnaMatchPercent: number;
  bonusHookEn: string;
  bonusHookAr: string;
  minutesSaved: number;
  isCommercialOrAmenity: boolean;
}

/**
 * STRICT CHILD-SAFETY GUARDRAIL:
 * Never generate a temporary split-route offer whenever any group member is a child/young explorer
 * or childFriendly / withChildren is active. Families with children always stay physically together.
 */
export function buildElasticSplitOffer(journey: JourneyData): ElasticSplitOffer | null {
  if (journey.mode !== "group" || journey.members.length < 2) {
    return null;
  }

  const hasChild =
    journey.members.some((m) => m.ageGroup === "child" || m.preferredContentDepth === "young_explorer") ||
    Boolean(journey.accessibility?.childFriendly) ||
    Boolean(journey.visitorContext?.withChildren) ||
    journey.visitMode === "family_kids";

  if (hasChild) {
    return null;
  }

  // Measure pairwise DNA divergence between first two adult/teen/senior members
  const mA = journey.members[0];
  const mB = journey.members[1];
  let sumDiff = 0;
  for (const d of DNA_DIMENSIONS) {
    sumDiff += Math.abs((mA.vector[d] ?? 0.5) - (mB.vector[d] ?? 0.5));
  }
  const divergenceScore = Number((sumDiff / DNA_DIMENSIONS.length).toFixed(2));
  if (divergenceScore < 0.14) {
    return null;
  }

  const { eligible } = filterByHardConstraints(MUSEUM_STOPS, journey.effectiveConstraints);
  const completedIds = new Set(journey.stops.filter((s) => s.status === "completed").map((s) => s.stopId));
  const pool = eligible.filter(
    (s) => !completedIds.has(s.id) && s.category !== "dining" && s.category !== "garden"
  );

  const pickBestFor = (vec: typeof mA.vector, excludeId?: string) =>
    [...pool]
      .filter((s) => s.id !== excludeId)
      .sort((a, b) => computeDnaAffinity(vec, b.vector) - computeDnaAffinity(vec, a.vector))[0];

  const stopA = pickBestFor(mA.vector);
  const stopB = pickBestFor(mB.vector, stopA?.id);
  if (!stopA || !stopB) return null;

  const reunionStop =
    eligible.find((s) => s.id === "giza-panoramic-window") ??
    eligible.find((s) => s.id === "fine-dining-terrace") ??
    eligible[0];

  const topDimA = [...DNA_DIMENSIONS].sort((x, y) => mA.vector[y] - mA.vector[x])[0];
  const topDimB = [...DNA_DIMENSIONS].sort((x, y) => mB.vector[y] - mB.vector[x])[0];

  return {
    id: `split_${stopA.id}_${stopB.id}`,
    durationMinutes: 15,
    divergenceScore,
    branches: [
      {
        memberName: mA.name,
        stopId: stopA.id,
        stopName: stopA.name,
        stopArabicName: stopA.arabicName,
        durationMinutes: 15,
        hookEn: `15-min deep focus on ${DIMENSION_LABELS[topDimA].en}`,
        hookAr: `١٥ دقيقة مركّزة على ${DIMENSION_LABELS[topDimA].ar}`,
      },
      {
        memberName: mB.name,
        stopId: stopB.id,
        stopName: stopB.name,
        stopArabicName: stopB.arabicName,
        durationMinutes: 15,
        hookEn: `15-min deep focus on ${DIMENSION_LABELS[topDimB].en}`,
        hookAr: `١٥ دقيقة مركّزة على ${DIMENSION_LABELS[topDimB].ar}`,
      },
    ],
    reunionStopId: reunionStop.id,
    reunionStopName: reunionStop.name,
    reunionStopArabicName: reunionStop.arabicName,
    reunionCard: {
      promptEn: `Meet at ${reunionStop.name} in 15 min: ${mA.name} brings 1 secret from ${stopA.name}, ${mB.name} brings 1 from ${stopB.name}.`,
      promptAr: `التقيا عند ${reunionStop.arabicName} خلال ١٥ دقيقة: ${mA.name} يحكي سراً من ${stopA.arabicName}، و${mB.name} يحكي سراً من ${stopB.arabicName}.`,
      connectionEn: `Both stops reveal two sides of the same civilization—${DIMENSION_LABELS[topDimA].en} and ${DIMENSION_LABELS[topDimB].en} converging at the Giza skyline.`,
      connectionAr: `المحطتان تكشفان وجهين لحضارة واحدة — ${DIMENSION_LABELS[topDimA].ar} و${DIMENSION_LABELS[topDimB].ar} يلتقيان أمام أفق الجيزة.`,
    },
  };
}

/**
 * Live DNA Mutation + automatic upcoming stop upgrade (with clean Undo support).
 */
export function applyLiveDnaMutation(
  journey: JourneyData,
  stopId: string,
  interactionType: LiveDnaInteractionType
): {
  updatedJourney: JourneyData;
  dnaShiftSummary: DnaShiftSummary;
} {
  const targetStop =
    journey.stops.find((s) => s.stopId === stopId)?.stop ??
    MUSEUM_STOPS.find((s) => s.id === stopId) ??
    journey.stops[0]?.stop;

  const mutation = mutateDnaVector(
    journey.evolvedVector,
    targetStop?.vector ?? journey.evolvedVector,
    interactionType
  );

  const ordered = [...journey.stops].sort((a, b) => a.order - b.order);
  const usedIds = new Set(ordered.map((s) => s.stopId));
  const { eligible } = filterByHardConstraints(MUSEUM_STOPS, journey.effectiveConstraints);

  let upgradedStopCandidate: DnaShiftSummary["upgradedStopCandidate"] = null;
  let updatedStops = ordered.map((s) => ({ ...s }));

  // If mutation crossed threshold, propose & apply an upgrade to 1 upcoming unvisited non-break stop
  if (mutation.crossedThreshold) {
    const upcomingIndices = updatedStops
      .map((s, idx) => ({ s, idx }))
      .filter(({ s }) => s.status === "upcoming" && s.role !== "break");

    if (upcomingIndices.length > 0) {
      const dim = mutation.dimensionChanged;
      const bestNewStop = eligible
        .filter((s) => !usedIds.has(s.id) && s.category !== "dining" && s.category !== "garden")
        .sort((a, b) => {
          const scoreA =
            computeDnaAffinity(mutation.updatedVector, a.vector) + (a.vector[dim] ?? 0.5) * 0.35;
          const scoreB =
            computeDnaAffinity(mutation.updatedVector, b.vector) + (b.vector[dim] ?? 0.5) * 0.35;
          return scoreB - scoreA;
        })[0];

      // Pick the weakest upcoming stop along the newly shifted dimension
      const weakestUpcoming = [...upcomingIndices].sort(
        (a, b) => (a.s.stop.vector[dim] ?? 0.5) - (b.s.stop.vector[dim] ?? 0.5)
      )[0];

      if (bestNewStop && weakestUpcoming) {
        const replaced = weakestUpcoming.s;
        const prevStop = weakestUpcoming.idx > 0 ? updatedStops[weakestUpcoming.idx - 1].stop : null;

        updatedStops[weakestUpcoming.idx] = {
          ...replaced,
          stopId: bestNewStop.id,
          stop: bestNewStop,
          role: bestNewStop.isHiddenGem ? "hidden_gem" : "match",
          estimatedMinutes: bestNewStop.estimatedMinutes,
          whyRecommended: `Upgraded via Live DNA Shift (+${Math.abs(mutation.deltaPercent)}% ${mutation.dimensionLabelEn}).`,
          memberPerspectives: buildMemberPerspectives(
            bestNewStop,
            journey.members,
            journey.accessibility,
            journey.preferredContentDepth
          ),
          directionsFromPrev: buildDirectionsFromPrev(
            prevStop,
            bestNewStop,
            journey.entryGate,
            journey.accessibility
          ),
        };

        upgradedStopCandidate = {
          replacedStopId: replaced.stopId,
          replacedStopName: replaced.stop.name,
          replacedStopArabicName: replaced.stop.arabicName,
          newStopId: bestNewStop.id,
          newStopName: bestNewStop.name,
          newStopArabicName: bestNewStop.arabicName,
          reasonEn: `Matches your live +${Math.abs(mutation.deltaPercent)}% shift toward ${mutation.dimensionLabelEn}`,
          reasonAr: `يتطابق مع تحوّل بصمتك بنسبة +${Math.abs(mutation.deltaPercent)}٪ نحو ${mutation.dimensionLabelAr}`,
        };
      }
    }
  }

  const fairness = computeGroupFairness(updatedStops, journey.members);
  const totalPlannedMinutes = updatedStops
    .filter((s) => s.status !== "skipped")
    .reduce((sum, s) => sum + s.walkingMinutesFromPrev + s.estimatedMinutes, 0);

  const updatedJourney: JourneyData = {
    ...journey,
    evolvedVector: mutation.updatedVector,
    stops: updatedStops,
    totalPlannedMinutes,
    fairnessScores: fairness.fairnessScores,
    fairnessHarmonyIndex: fairness.fairnessHarmonyIndex,
    avgMemberSatisfaction: fairness.avgMemberSatisfaction,
    minMemberSatisfaction: fairness.minMemberSatisfaction,
    lastReplanReason: upgradedStopCandidate
      ? `Living DNA shifted ${mutation.deltaPercent > 0 ? "+" : ""}${mutation.deltaPercent}% toward ${mutation.dimensionLabelEn} → Upgraded to ${upgradedStopCandidate.newStopName}`
      : `Living DNA shifted ${mutation.deltaPercent > 0 ? "+" : ""}${mutation.deltaPercent}% toward ${mutation.dimensionLabelEn}`,
  };

  return {
    updatedJourney,
    dnaShiftSummary: {
      ...mutation,
      upgradedStopCandidate,
    },
  };
}

/**
 * Anti-Queue Smart Detour Deal:
 * Detects a congested flagship stop (e.g., Tutankhamun peak surge) and builds a high-DNA-match
 * calm detour offer (hidden gem, café, or HoloLens) with wait-time savings.
 */
export function buildSmartDetourDeal(
  journey: JourneyData,
  congestedStopId?: string | null
): SmartDetourDeal {
  const ordered = [...journey.stops].sort((a, b) => a.order - b.order);
  const remaining = ordered.filter((s) => s.status === "current" || s.status === "upcoming");

  const congested =
    (congestedStopId ? MUSEUM_STOPS.find((s) => s.id === congestedStopId) : null) ??
    remaining.find((s) => s.stopId === "tutankhamun-galleries")?.stop ??
    remaining.find((s) => s.stop.simulatedCrowdLevel === "busy")?.stop ??
    MUSEUM_STOPS.find((s) => s.id === "tutankhamun-galleries") ??
    remaining[0]?.stop ??
    MUSEUM_STOPS[0];

  const { eligible } = filterByHardConstraints(MUSEUM_STOPS, journey.effectiveConstraints);
  const currentIds = new Set(ordered.filter((s) => s.status === "completed").map((s) => s.stopId));

  const calmCandidates = eligible
    .filter((s) => s.id !== congested.id && !currentIds.has(s.id) && s.simulatedCrowdLevel !== "busy")
    .sort((a, b) => {
      const affA = computeDnaAffinity(journey.evolvedVector, a.vector) + (a.isHiddenGem ? 0.15 : 0) + (a.simulatedCrowdLevel === "low" ? 0.12 : 0);
      const affB = computeDnaAffinity(journey.evolvedVector, b.vector) + (b.isHiddenGem ? 0.15 : 0) + (b.simulatedCrowdLevel === "low" ? 0.12 : 0);
      return affB - affA;
    });

  const detour =
    calmCandidates[0] ??
    eligible.find((s) => s.id === "conservation-center-overlook") ??
    eligible.find((s) => s.id === "hololens-immersion") ??
    eligible[0];

  const stepFree = journey.effectiveConstraints.stepFreeRequired;
  const meters = estimateWalkingMeters(congested, detour, stepFree);
  const walkMinutes = Math.max(2, Math.min(6, Math.round(meters / 60)));
  const dnaMatchPercent = Math.max(
    84,
    Math.min(98, Math.round(computeDnaAffinity(journey.evolvedVector, detour.vector) * 100))
  );

  const currentWaitMinutes = congested.id === "tutankhamun-galleries" ? 28 : 24;
  const projectedClearInMinutes = Math.min(20, Math.max(14, detour.estimatedMinutes));
  const minutesSaved = Math.max(10, currentWaitMinutes - walkMinutes * 2);

  const isCommercialOrAmenity =
    detour.category === "dining" || detour.category === "immersive" || detour.id === "glass-court-bazaar";

  return {
    id: `detour_${congested.id}_to_${detour.id}`,
    congestedStopId: congested.id,
    congestedStopName: congested.name,
    congestedStopArabicName: congested.arabicName,
    currentWaitMinutes,
    projectedClearInMinutes,
    detourStop: {
      stopId: detour.id,
      name: detour.name,
      arabicName: detour.arabicName,
      zone: detour.zone,
      category: detour.category,
      estimatedMinutes: projectedClearInMinutes,
      walkMinutes,
      imageUrl: detour.imageUrl,
    },
    dnaMatchPercent,
    bonusHookEn:
      detour.id === "conservation-center-overlook"
        ? "Skip the 28m queue → 15m 'Assemble the Chariot' Workshop + Conservation Window (quiet window right now)."
        : detour.id === "hololens-immersion"
          ? "Zero wait slot open now—step inside 1:1 holographic reconstructions & GEM Discovery Challenge."
          : `Calm gallery right now (${walkMinutes} min away) with a ${dnaMatchPercent}% match to your Mosaic DNA.`,
    bonusHookAr:
      detour.id === "conservation-center-overlook"
        ? "تجاوز طابور ٢٨ دقيقة ← ورشة «تجميع العجلة الحربية» ١٥ دقيقة + نافذة مركز الترميم (هادئة الآن)."
        : detour.id === "hololens-immersion"
          ? "دخول فوري بدون انتظار — اختبر إعادة بناء ثلاثية الأبعاد وتحدي استكشاف المتحف."
          : `قاعة هادئة الآن (على بُعد ${walkMinutes} دقائق) بتطابق ${dnaMatchPercent}٪ مع بصمتك.`,
    minutesSaved,
    isCommercialOrAmenity,
  };
}

/**
 * Applies an accepted Smart Detour Deal:
 * Moves the detour stop right up next as `current` and defers the congested flagship stop to a calmer later slot.
 */
export function applySmartDetourDeal(journey: JourneyData, deal: SmartDetourDeal): JourneyData {
  const ordered = [...journey.stops].sort((a, b) => a.order - b.order);
  const completed = ordered.filter((s) => s.status === "completed");
  const skipped = ordered.filter((s) => s.status === "skipped");
  let remaining = ordered.filter((s) => s.status === "current" || s.status === "upcoming");

  const detourMeta = MUSEUM_STOPS.find((s) => s.id === deal.detourStop.stopId);
  if (!detourMeta) return journey;

  // Remove detour stop if already later in route so we don't duplicate
  remaining = remaining.filter((s) => s.stopId !== detourMeta.id);

  // Move congested stop down 1-2 slots so it clears while visitor enjoys detour
  const congIdx = remaining.findIndex((s) => s.stopId === deal.congestedStopId);
  let congestedEntry: JourneyStopData | null = null;
  if (congIdx !== -1) {
    congestedEntry = remaining.splice(congIdx, 1)[0];
  }

  const prevStop = completed.length > 0 ? completed[completed.length - 1].stop : null;
  const detourEntry: JourneyStopData = {
    stopId: detourMeta.id,
    order: 1,
    role: detourMeta.isHiddenGem ? "hidden_gem" : "match",
    assignedToMember: null,
    whyRecommended: `Smart Detour Deal (${deal.dnaMatchPercent}% DNA match) — skipped ${deal.currentWaitMinutes}m queue at ${deal.congestedStopName}.`,
    walkingMinutesFromPrev: deal.detourStop.walkMinutes,
    estimatedMinutes: deal.detourStop.estimatedMinutes,
    status: "current",
    fascinated: false,
    deepDiveOpened: false,
    lookUpDone: false,
    stop: detourMeta,
    memberPerspectives: buildMemberPerspectives(
      detourMeta,
      journey.members,
      journey.accessibility,
      journey.preferredContentDepth
    ),
    directionsFromPrev: buildDirectionsFromPrev(
      prevStop,
      detourMeta,
      journey.entryGate,
      journey.accessibility
    ),
  };

  const reorderedRemaining: JourneyStopData[] = [detourEntry, ...remaining];
  if (congestedEntry) {
    // Re-insert congested stop after detour + 1 stop (when queue clears)
    const insertAt = Math.min(reorderedRemaining.length, 2);
    reorderedRemaining.splice(insertAt, 0, {
      ...congestedEntry,
      whyRecommended: `Deferred until queue clears (~${deal.projectedClearInMinutes} min) via Smart Detour Deal.`,
    });
  }

  const combined = [...completed, ...reorderedRemaining, ...skipped];
  let assignedCurrent = false;
  let totalPlannedMinutes = 0;

  const updatedStops = combined.map((js, idx) => {
    if (js.status === "completed") {
      totalPlannedMinutes += js.walkingMinutesFromPrev + js.estimatedMinutes;
      return { ...js, order: idx + 1 };
    }
    if (js.status === "skipped") {
      return { ...js, order: idx + 1, walkingMinutesFromPrev: 0 };
    }
    const status: JourneyStopData["status"] = !assignedCurrent ? "current" : "upcoming";
    assignedCurrent = true;
    totalPlannedMinutes += js.walkingMinutesFromPrev + js.estimatedMinutes;
    return { ...js, order: idx + 1, status };
  });

  return {
    ...journey,
    stops: updatedStops,
    totalPlannedMinutes,
    replanCount: journey.replanCount + 1,
    lastReplanReason: `Accepted Smart Detour to ${deal.detourStop.name} (${deal.dnaMatchPercent}% DNA match) — saved ~${deal.minutesSaved} min while ${deal.congestedStopName} clears.`,
  };
}

/**
 * Gate-Aware Dynamic Journey Re-Anchoring:
 * Anchors the journey origin to an official GEM Access Gate (Gates 2-10),
 * recalculates first-leg approach minutes & step-free guidance, and naturally
 * adapts the opening unvisited stop sequence to match the chosen gate.
 */
export function reanchorJourneyToGate(
  journey: JourneyData,
  entryGateId: string
): {
  updatedJourney: JourneyData;
  gateProfile: GemAccessGateProfile;
} {
  const gateProfile = resolveAccessGate(entryGateId);
  const ordered = [...journey.stops].sort((a, b) => a.order - b.order);
  const completed = ordered.filter((s) => s.status === "completed");
  const skipped = ordered.filter((s) => s.status === "skipped");
  const remaining = ordered.filter((s) => s.status === "current" || s.status === "upcoming");

  // Naturally bring a preferred opening stop for this gate to the front if present in remaining
  if (completed.length === 0 && remaining.length > 1) {
    const prefIdx = remaining.findIndex((s) => gateProfile.preferredOpeningStopIds.includes(s.stopId));
    if (prefIdx > 0) {
      const [chosen] = remaining.splice(prefIdx, 1);
      remaining.unshift(chosen);
    }
  }

  const combined = [...completed, ...remaining, ...skipped];
  let assignedCurrent = false;
  let totalPlannedMinutes = 0;

  const updatedStops = combined.map((js, idx) => {
    if (js.status === "completed") {
      totalPlannedMinutes += js.walkingMinutesFromPrev + js.estimatedMinutes;
      return { ...js, order: idx + 1 };
    }
    if (js.status === "skipped") {
      return { ...js, order: idx + 1, walkingMinutesFromPrev: 0 };
    }
    const isFirstActive = !assignedCurrent;
    assignedCurrent = true;
    const prevStop = idx > 0 ? combined[idx - 1].stop : null;

    // Gate-specific first-leg approach time
    const walkMinutes =
      idx === 0
        ? gateProfile.baseApproachMinutes +
          (journey.effectiveConstraints.stepFreeRequired ? 1 : 0)
        : js.walkingMinutesFromPrev;

    totalPlannedMinutes += walkMinutes + js.estimatedMinutes;

    const dirs = buildDirectionsFromPrev(prevStop, js.stop, gateProfile.gateNumber, journey.accessibility);
    const updatedDirs =
      idx === 0
        ? {
            ...dirs,
            summary: `Enter via ${gateProfile.labelEn} (~${walkMinutes} min walk to ${js.stop.name}).`,
            signageCue: `${gateProfile.shortEn} → ${js.stop.zone}`,
            accessibleRouteNote: gateProfile.stepFreeNoteEn,
          }
        : dirs;

    return {
      ...js,
      order: idx + 1,
      status: isFirstActive ? ("current" as const) : ("upcoming" as const),
      walkingMinutesFromPrev: walkMinutes,
      directionsFromPrev: updatedDirs,
    };
  });

  const updatedJourney: JourneyData = {
    ...journey,
    entryGate: gateProfile.id,
    stops: updatedStops,
    totalPlannedMinutes,
    lastReplanReason: `Anchored arrival to ${gateProfile.labelEn} (~${gateProfile.baseApproachMinutes} min approach).`,
  };

  return { updatedJourney, gateProfile };
}
