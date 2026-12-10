import {
  DNA_DIMENSIONS,
  type DnaDimensionKey,
  type DnaVector,
  type MuseumStopData,
  type VisitMode,
  type ContentDepthLevel,
  type WalkingPace,
  type RestPreference,
} from "./gemData";

export interface VisitorContext {
  origin?: "local_egyptian" | "international" | "diaspora" | "unspecified";
  familiarity?: "first_time" | "some_familiarity" | "returning" | "specialist";
  companionType?:
    | "solo"
    | "couple"
    | "family_with_kids"
    | "multigenerational"
    | "friends"
    | "school_or_study_group"
    | "tour_group";
  ageBand?: "child" | "teen" | "adult" | "senior" | "mixed";
  language?: string;
  interestTags?: string[];
  educationFocus?: boolean;
  photographyInterest?: boolean;
  withChildren?: boolean;
  withSeniors?: boolean;
  isReturningVisitor?: boolean;
}

export interface AccessibilityPrefs {
  wheelchairFriendly: boolean;
  avoidStairs: boolean;
  audioFirst: boolean;
  sensoryFriendly: boolean;
  childFriendly: boolean;
  stepFreeRequired?: boolean;
  reducedWalking?: boolean;
  frequentRests?: boolean;
  essentialRests?: boolean;
  walkingPace?: WalkingPace;
  restPreference?: RestPreference;
  largeText?: boolean;
  highContrast?: boolean;
  reducedMotion?: boolean;
  lowStimulation?: boolean;
  visualImpairmentSupport?: boolean;
  hearingImpairmentSupport?: boolean;
}

export interface GroupMember {
  name: string;
  ageGroup: "child" | "teen" | "adult" | "senior";
  profileId?: string | null;
  vector: DnaVector;
  title: string;
  visitorContext?: VisitorContext;
  preferredVisitMode?: VisitMode;
  preferredContentDepth?: ContentDepthLevel;
  walkingPace?: WalkingPace;
  restPreference?: RestPreference;
  accessibility?: AccessibilityPrefs;
}

export interface EffectiveConstraints {
  stepFreeRequired: boolean;
  reducedWalking: boolean;
  essentialRests: boolean;
  walkingPace: WalkingPace;
  restPreference: RestPreference;
  timeBudgetMinutes: number;
}

export interface FeasibilityNotice {
  code: string;
  severity: "info" | "warning" | "constraint_conflict";
  message: string;
  practicalAlternative: string;
}

export interface UtilityBreakdown {
  totalUtility: number;
  dnaAffinity: number;
  visitModeRelevance: number;
  curatorialSignificance: number;
  discoveryValue: number;
  groupFairness: number;
  travelFatigueCost: number;
}

/**
 * Documented multi-objective utility weights.
 * Positive components sum to 1.00; travelFatigueCost is subtracted with weight 0.22
 * and the final totalUtility is clamped cleanly to [0, 1].
 */
export const SCORING_WEIGHTS = {
  dnaAffinity: 0.36,
  visitModeRelevance: 0.24,
  curatorialSignificance: 0.14,
  discoveryValue: 0.14,
  groupFairness: 0.12,
  travelFatiguePenalty: 0.22,
} as const;

const PACE_ORDER: Record<WalkingPace, number> = {
  gentle: 0,
  moderate: 1,
  brisk: 2,
};

const REST_ORDER: Record<RestPreference, number> = {
  minimal: 0,
  regular: 1,
  frequent: 2,
  essential: 3,
};

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, Number(n.toFixed(3))));
}

/** Cosine similarity in [0, 1] between a visitor DNA vector and a stop vector */
/**
 * DNA affinity in [0, 1].
 *
 * Plain cosine similarity on all-positive 0..1 vectors compresses every stop into a narrow
 * ~0.75–0.95 band, which let "signature landmark" bonuses drown out what the visitor actually
 * chose. We therefore blend cosine (overall magnitude agreement) with a mean-centered
 * correlation (does the stop peak on the SAME dimensions the visitor peaks on?).
 * A flat / open-to-discovery profile has no centered signal and gracefully falls back to cosine.
 */
export function computeDnaAffinity(visitor: DnaVector, stop: DnaVector): number {
  let dot = 0;
  let normV = 0;
  let normS = 0;
  const vs: number[] = [];
  const ss: number[] = [];
  for (const d of DNA_DIMENSIONS) {
    const v = typeof visitor[d] === "number" && Number.isFinite(visitor[d]) ? visitor[d] : 0.5;
    const s = typeof stop[d] === "number" && Number.isFinite(stop[d]) ? stop[d] : 0.5;
    vs.push(v);
    ss.push(s);
    dot += v * s;
    normV += v * v;
    normS += s * s;
  }
  if (normV === 0 || normS === 0) return 0.5;
  const cosine = dot / (Math.sqrt(normV) * Math.sqrt(normS));

  const meanV = vs.reduce((a, b) => a + b, 0) / vs.length;
  const meanS = ss.reduce((a, b) => a + b, 0) / ss.length;
  let cDot = 0;
  let cNormV = 0;
  let cNormS = 0;
  for (let i = 0; i < vs.length; i++) {
    const cv = vs[i] - meanV;
    const cs = ss[i] - meanS;
    cDot += cv * cs;
    cNormV += cv * cv;
    cNormS += cs * cs;
  }
  // Flat profile (no stated preference) or flat stop → nothing to contrast; use cosine only.
  if (cNormV < 1e-6 || cNormS < 1e-6) return clamp01(cosine);
  const correlation = cDot / (Math.sqrt(cNormV) * Math.sqrt(cNormS)); // -1..1
  const contrast = (correlation + 1) / 2; // 0..1

  return clamp01(0.4 * cosine + 0.6 * contrast);
}

/**
 * Resolve the strictest practical hard & comfort constraints across the journey
 * and all independent group members so no member's mobility or rest need is ignored.
 */
export function resolveEffectiveConstraints(params: {
  accessibility: AccessibilityPrefs;
  members: GroupMember[];
  availableMinutes: number;
  visitMode: VisitMode;
}): EffectiveConstraints {
  const { accessibility, members, availableMinutes, visitMode } = params;

  const allAcc: AccessibilityPrefs[] = [
    accessibility,
    ...members.map((m) => m.accessibility).filter((a): a is AccessibilityPrefs => Boolean(a)),
  ];

  const stepFreeRequired = allAcc.some(
    (a) => Boolean(a.wheelchairFriendly || a.avoidStairs || a.stepFreeRequired)
  );

  const reducedWalking =
    allAcc.some((a) => Boolean(a.reducedWalking)) ||
    visitMode === "senior_comfort" ||
    stepFreeRequired;

  // Pick slowest walking pace across journey + members
  const paces: WalkingPace[] = [];
  if (accessibility.walkingPace) paces.push(accessibility.walkingPace);
  for (const m of members) {
    if (m.walkingPace) paces.push(m.walkingPace);
    if (m.accessibility?.walkingPace) paces.push(m.accessibility.walkingPace);
  }
  if (paces.length === 0) {
    if (visitMode === "senior_comfort" || stepFreeRequired || accessibility.reducedWalking) {
      paces.push("gentle");
    } else if (visitMode === "quick_express") {
      paces.push("brisk");
    } else {
      paces.push("moderate");
    }
  }
  paces.sort((a, b) => PACE_ORDER[a] - PACE_ORDER[b]);
  const walkingPace: WalkingPace = paces[0];

  // Pick most demanding rest preference across journey + members
  const rests: RestPreference[] = [];
  if (accessibility.restPreference) rests.push(accessibility.restPreference);
  if (accessibility.essentialRests) rests.push("essential");
  else if (accessibility.frequentRests) rests.push("frequent");
  for (const m of members) {
    if (m.restPreference) rests.push(m.restPreference);
    if (m.accessibility?.restPreference) rests.push(m.accessibility.restPreference);
    if (m.accessibility?.essentialRests) rests.push("essential");
    else if (m.accessibility?.frequentRests) rests.push("frequent");
  }
  if (rests.length === 0) {
    if (visitMode === "senior_comfort") rests.push("frequent");
    else if (visitMode === "quick_express") rests.push("minimal");
    else rests.push("regular");
  }
  rests.sort((a, b) => REST_ORDER[b] - REST_ORDER[a]);
  const restPreference: RestPreference = rests[0];

  const essentialRests =
    restPreference === "essential" || allAcc.some((a) => Boolean(a.essentialRests));

  return {
    stepFreeRequired,
    reducedWalking,
    essentialRests,
    walkingPace,
    restPreference,
    timeBudgetMinutes: Math.max(15, Math.min(480, Math.round(availableMinutes))),
  };
}

/**
 * Determine a member's content depth without letting age stereotype or restrict them.
 * Explicit member preference always wins; journey preference comes next; only when neither
 * is specified do we infer a helpful default.
 */
export function resolveMemberContentDepth(
  member: GroupMember,
  journeyPreferredDepth: ContentDepthLevel | undefined,
  journeyAccessibility: AccessibilityPrefs
): ContentDepthLevel {
  if (member.preferredContentDepth) {
    return member.preferredContentDepth;
  }
  const memberAcc = member.accessibility;
  if (
    memberAcc?.audioFirst ||
    memberAcc?.visualImpairmentSupport ||
    journeyAccessibility.audioFirst ||
    journeyAccessibility.visualImpairmentSupport
  ) {
    return "accessible_alternative";
  }
  if (journeyPreferredDepth) {
    return journeyPreferredDepth;
  }
  if (member.ageGroup === "child" || journeyAccessibility.childFriendly) {
    return "young_explorer";
  }
  return "explore";
}

/**
 * Hard-constraint filter for accessibility and verification safety.
 * Never silently ignores unverified accessibility metadata.
 */
export function filterByHardConstraints(
  allStops: MuseumStopData[],
  constraints: EffectiveConstraints
): {
  eligible: MuseumStopData[];
  excludedUnverifiedIds: string[];
  notices: FeasibilityNotice[];
} {
  const notices: FeasibilityNotice[] = [];
  const excludedUnverifiedIds: string[] = [];

  if (!constraints.stepFreeRequired) {
    return { eligible: [...allStops], excludedUnverifiedIds, notices };
  }

  const eligible: MuseumStopData[] = [];
  for (const stop of allStops) {
    const isAccessibleFlag = Boolean(stop.accessibility?.wheelchairFriendly && stop.accessibility?.stepFree);
    const isVerified = Boolean(stop.verification?.accessibilityVerified && stop.verification?.stepFreeVerified);

    if (isAccessibleFlag && isVerified) {
      eligible.push(stop);
    } else {
      excludedUnverifiedIds.push(stop.id);
    }
  }

  if (excludedUnverifiedIds.length > 0) {
    notices.push({
      code: "UNVERIFIED_ACCESSIBILITY_EXCLUDED",
      severity: "info",
      message: `Excluded ${excludedUnverifiedIds.length} stop(s) whose step-free accessibility is not verified in official GEM guidance (${excludedUnverifiedIds.join(", ")}).`,
      practicalAlternative:
        "All remaining stops on your route are in verified step-free zones. Check with GEM Visitor Services on site if you want to confirm live access to demonstration zones.",
    });
  }

  // Honest disclosure: elevator coordinates are not verified in our dataset
  notices.push({
    code: "UNVERIFIED_ELEVATOR_DETAILS",
    severity: "warning",
    message:
      "Step-free routes are prioritized, but exact elevator locations and live lift status are not verified in this dataset.",
    practicalAlternative:
      "Ask GEM staff at the Grand Hall entrance for the closest active panoramic lift before ascending to Upper Gallery stops.",
  });

  if (eligible.length === 0) {
    // Safe fallback if dataset ever had zero verified stops
    notices.push({
      code: "NO_MATCHING_STOPS_FALLBACK",
      severity: "constraint_conflict",
      message: "No stops matched all active hard accessibility constraints with verified metadata.",
      practicalAlternative:
        "Confirm step-free zone access with GEM Visitor Services at the Ticketing Building; showing ground-level arrival highlights as a safe fallback.",
    });
    const safeFallback = allStops.filter((s) => s.floorId === "L1");
    return {
      eligible: safeFallback.length > 0 ? safeFallback : allStops.slice(0, 2),
      excludedUnverifiedIds,
      notices,
    };
  }

  return { eligible, excludedUnverifiedIds, notices };
}

/**
 * Compute visit-mode + composable visitor-context relevance in [0, 1].
 * Supports all 11 visit modes without stereotyping visitors into rigid personas.
 */
export function computeVisitModeRelevance(
  stop: MuseumStopData,
  visitMode: VisitMode,
  visitorContext: VisitorContext | undefined,
  completedHistoryIds: Set<string>
): number {
  let score = 0.45;

  if (stop.recommendedVisitModes?.includes(visitMode)) {
    score += 0.28;
  }

  const tags = new Set(stop.thematicTags ?? []);

  switch (visitMode) {
    case "first_time_highlights":
      // One signature anchor is guaranteed by the planner; keep this bonus modest so the
      // visitor's own Visual DNA (not landmark popularity) decides the remaining stops.
      if (stop.isSignature) score += 0.1;
      if (stop.isHiddenGem) score -= 0.05;
      break;
    case "quick_express":
      if (stop.isSignature) score += 0.22;
      if (stop.estimatedMinutes <= 20) score += 0.18;
      if (stop.estimatedMinutes >= 30) score -= 0.12;
      break;
    case "deep_cultural":
      if (stop.category === "gallery" || stop.category === "monument") score += 0.18;
      if (stop.isHiddenGem) score += 0.12;
      if (stop.category === "dining") score -= 0.18;
      break;
    case "family_kids":
      if (stop.category === "family" || tags.has("kids") || tags.has("family")) score += 0.28;
      if (stop.category === "immersive" || stop.id === "tutankhamun-galleries") score += 0.12;
      if (stop.restAndFatigue?.physicalExertion === "high") score -= 0.1;
      break;
    case "senior_comfort":
      if (stop.restAndFatigue?.physicalExertion === "low") score += 0.22;
      if (stop.restAndFatigue?.physicalExertion === "high") score -= 0.25;
      if (stop.accessibility.seatingAvailable && stop.verification.seatingVerified) score += 0.12;
      if (stop.restAndFatigue?.sensoryIntensity === "calm") score += 0.1;
      break;
    case "academic_study":
      if (tags.has("academic") || tags.has("conservation") || tags.has("chronology") || tags.has("society") || tags.has("beliefs")) {
        score += 0.24;
      }
      if (stop.category === "gallery" || stop.id === "khufu-boats-museum") score += 0.14;
      if (stop.category === "family" || stop.category === "dining") score -= 0.22;
      break;
    case "photography_architecture":
      if (stop.category === "architecture" || tags.has("architecture") || tags.has("photography") || tags.has("giza_plateau")) {
        score += 0.3;
      }
      if (stop.id === "hanging-obelisk" || stop.id === "grand-hall-ramses" || stop.id === "giza-panoramic-window") {
        score += 0.15;
      }
      break;
    case "hidden_gems":
      if (stop.isHiddenGem) score += 0.34;
      if (stop.simulatedCrowdLevel === "low") score += 0.14;
      if (stop.isSignature) score -= 0.14;
      break;
    case "returning_visitor":
      if (stop.isHiddenGem) score += 0.26;
      if (!completedHistoryIds.has(stop.id)) score += 0.16;
      if (completedHistoryIds.has(stop.id)) score -= 0.4;
      break;
    case "quiet_mindful":
      if (stop.accessibility.quietZone || stop.restAndFatigue?.sensoryIntensity === "calm") score += 0.32;
      if (stop.simulatedCrowdLevel === "low") score += 0.16;
      if (stop.simulatedCrowdLevel === "busy" || stop.restAndFatigue?.sensoryIntensity === "intense") score -= 0.26;
      break;
    case "social_group_harmony":
      if (stop.isSignature || stop.category === "immersive" || stop.category === "dining") score += 0.14;
      if (stop.lookUp?.groupQuestion) score += 0.08;
      break;
  }

  // Composable visitor context boosts (orthogonal to visit mode & DNA)
  if (visitorContext) {
    if (visitorContext.photographyInterest && (tags.has("architecture") || tags.has("photography") || tags.has("giza_plateau"))) {
      score += 0.12;
    }
    if (visitorContext.educationFocus && (tags.has("academic") || tags.has("education") || tags.has("stem") || tags.has("chronology"))) {
      score += 0.12;
    }
    if (visitorContext.withChildren && (tags.has("family") || tags.has("kids") || stop.id === "children-museum")) {
      score += 0.14;
    }
    if (visitorContext.withSeniors && stop.restAndFatigue?.physicalExertion === "low") {
      score += 0.08;
    }
    if (visitorContext.familiarity === "specialist" && (stop.isHiddenGem || tags.has("conservation") || tags.has("society"))) {
      score += 0.12;
    }
    if (visitorContext.origin === "local_egyptian" && visitorContext.familiarity === "returning" && stop.isHiddenGem) {
      score += 0.1;
    }
    if (visitorContext.interestTags && visitorContext.interestTags.length > 0) {
      const normalized = visitorContext.interestTags.map((t) => t.toLowerCase().trim());
      const matches = normalized.filter((t) =>
        tags.has(t) ||
        stop.name.toLowerCase().includes(t) ||
        stop.shortDescription.toLowerCase().includes(t)
      ).length;
      if (matches > 0) {
        score += Math.min(0.2, matches * 0.1);
      }
    }
  }

  return clamp01(score);
}

/**
 * Compute travel & fatigue cost in [0, 1] based on walking distance, exertion,
 * sensory load, walking pace, and comfort preferences.
 */
export function computeTravelFatigueCost(params: {
  stop: MuseumStopData;
  prevStop: MuseumStopData | null;
  constraints: EffectiveConstraints;
  accessibility: AccessibilityPrefs;
}): number {
  const { stop, prevStop, constraints, accessibility } = params;

  let cost = 0;

  // Spatial travel distance component
  if (prevStop) {
    const dist = Math.hypot(prevStop.mapX - stop.mapX, prevStop.mapY - stop.mapY);
    cost += Math.min(0.45, dist * 0.014);
  } else {
    cost += 0.05;
  }

  // Physical exertion component
  const exertion = stop.restAndFatigue?.physicalExertion ?? "moderate";
  if (exertion === "high") {
    cost += constraints.reducedWalking || constraints.walkingPace === "gentle" ? 0.42 : 0.22;
  } else if (exertion === "moderate") {
    cost += constraints.reducedWalking ? 0.18 : 0.1;
  } else {
    cost += 0.04;
  }

  // Sensory load penalty when sensoryFriendly or lowStimulation is active
  if (accessibility.sensoryFriendly || accessibility.lowStimulation) {
    if (stop.restAndFatigue?.sensoryIntensity === "intense") cost += 0.35;
    else if (stop.simulatedCrowdLevel === "busy") cost += 0.2;
  }

  // Rest stops reduce fatigue cost
  if (stop.restAndFatigue?.isRestStop) {
    cost = Math.max(0.02, cost - 0.18);
  }

  return clamp01(cost);
}

/**
 * Normalized multi-objective utility function:
 * U(s) = w_dna * dnaAffinity
 *      + w_mode * visitModeRelevance
 *      + w_cur * curatorialSignificance
 *      + w_disc * discoveryValue
 *      + w_fair * groupFairness
 *      - w_cost * travelFatigueCost
 */
export function computeStopUtility(params: {
  stop: MuseumStopData;
  members: GroupMember[];
  groupAvgVector: DnaVector;
  visitMode: VisitMode;
  visitorContext?: VisitorContext;
  isReturning: boolean;
  completedHistoryIds: Set<string>;
  prevStop: MuseumStopData | null;
  constraints: EffectiveConstraints;
  accessibility: AccessibilityPrefs;
}): UtilityBreakdown {
  const {
    stop,
    members,
    groupAvgVector,
    visitMode,
    visitorContext,
    isReturning,
    completedHistoryIds,
    prevStop,
    constraints,
    accessibility,
  } = params;

  const dnaAffinity = computeDnaAffinity(groupAvgVector, stop.vector);

  // Per-member mode relevance + DNA affinity for fairness
  const memberUtilities = members.map((m) => {
    const mAff = computeDnaAffinity(m.vector, stop.vector);
    const mMode = m.preferredVisitMode ?? visitMode;
    const mModeRel = computeVisitModeRelevance(stop, mMode, m.visitorContext ?? visitorContext, completedHistoryIds);
    return clamp01(0.65 * mAff + 0.35 * mModeRel);
  });

  const avgMemberUtility =
    memberUtilities.length > 0
      ? memberUtilities.reduce((a, b) => a + b, 0) / memberUtilities.length
      : dnaAffinity;
  const minMemberUtility =
    memberUtilities.length > 0 ? Math.min(...memberUtilities) : dnaAffinity;

  // Group fairness balances average utility (55%) and minimum individual utility (45%)
  const groupFairness =
    members.length > 1 ? clamp01(0.55 * avgMemberUtility + 0.45 * minMemberUtility) : dnaAffinity;

  const visitModeRelevance = computeVisitModeRelevance(stop, visitMode, visitorContext, completedHistoryIds);

  // Curatorial significance (signature landmarks matter more on first visits)
  let curatorialSignificance = stop.isSignature ? (isReturning ? 0.55 : 0.78) : 0.52;
  if (stop.category === "dining" || stop.category === "garden") {
    curatorialSignificance = 0.32;
  }
  curatorialSignificance = clamp01(curatorialSignificance);

  // Discovery value (novelty, hidden gem value, strongly penalized if already visited in history)
  let discoveryValue = stop.isHiddenGem ? 0.92 : 0.48;
  if (isReturning && !completedHistoryIds.has(stop.id)) {
    discoveryValue += 0.12;
  }
  if (completedHistoryIds.has(stop.id)) {
    discoveryValue = 0.05;
  }
  discoveryValue = clamp01(discoveryValue);

  const travelFatigueCost = computeTravelFatigueCost({
    stop,
    prevStop,
    constraints,
    accessibility,
  });

  const rawUtility =
    SCORING_WEIGHTS.dnaAffinity * dnaAffinity +
    SCORING_WEIGHTS.visitModeRelevance * visitModeRelevance +
    SCORING_WEIGHTS.curatorialSignificance * curatorialSignificance +
    SCORING_WEIGHTS.discoveryValue * discoveryValue +
    SCORING_WEIGHTS.groupFairness * groupFairness -
    SCORING_WEIGHTS.travelFatiguePenalty * travelFatigueCost;

  // Additional direct penalty if stop was already completed in a prior visit
  const historyPenalty = completedHistoryIds.has(stop.id) ? 0.35 : 0;

  return {
    totalUtility: clamp01(rawUtility - historyPenalty),
    dnaAffinity,
    visitModeRelevance,
    curatorialSignificance,
    discoveryValue,
    groupFairness,
    travelFatigueCost,
  };
}
