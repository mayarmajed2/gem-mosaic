import {
  DNA_DIMENSIONS,
  DIMENSION_LABELS,
  MUSEUM_STOPS,
  type DnaDimensionKey,
  type DnaVector,
  type MuseumStopData,
  type VisitMode,
  type ContentDepthLevel,
  type WalkingPace,
  type RestPreference,
} from "./gemData";
import { deriveArchetype } from "./dnaEngine";
import {
  resolveAccessGate,
  computeGateFirstLegMinutes,
  getGateSpatialOrderScore,
  buildGateEntryDirections,
  type AccessGateId,
} from "./accessGate";
import {
  computeDnaAffinity,
  resolveEffectiveConstraints,
  resolveMemberContentDepth,
  filterByHardConstraints,
  computeStopUtility,
  type VisitorContext,
  type AccessibilityPrefs,
  type GroupMember,
  type EffectiveConstraints,
  type FeasibilityNotice,
  type UtilityBreakdown,
} from "./scoringEngine";
import {
  evaluateEventScheduleFit,
  GEM_DAILY_EVENTS,
  toScheduledJourneyEvent,
  type ScheduledJourneyEvent,
} from "./gemExperiences";

export type {
  VisitorContext,
  AccessibilityPrefs,
  GroupMember,
  EffectiveConstraints,
  FeasibilityNotice,
  UtilityBreakdown,
  ScheduledJourneyEvent,
};

export interface MemberPerspectiveData {
  memberName: string;
  dimension: DnaDimensionKey;
  angleTitle: string;
  story: string;
  deepDive: string;
  audioScript: string;
  contentDepth?: ContentDepthLevel;
  observationActivity?: string | null;
  accessibleNote?: string | null;
}

export interface RouteDirectionsData {
  summary: string;
  steps: string[];
  floorChange: string | null;
  accessibleRouteNote: string;
  signageCue: string;
}

export interface JourneyStopData {
  stopId: string;
  order: number;
  role: "signature" | "match" | "hidden_gem" | "crossroads" | "your_moment" | "shared_discovery" | "break";
  assignedToMember: string | null;
  whyRecommended: string;
  walkingMinutesFromPrev: number;
  estimatedMinutes: number;
  status: "upcoming" | "current" | "completed" | "skipped";
  fascinated: boolean;
  deepDiveOpened: boolean;
  lookUpDone: boolean;
  stop: MuseumStopData;
  memberPerspectives: MemberPerspectiveData[];
  directionsFromPrev: RouteDirectionsData;
  utilityBreakdown?: UtilityBreakdown;
  scheduledEvent?: ScheduledJourneyEvent | null;
}

export interface MemberFairnessData {
  memberName: string;
  satisfactionScore: number;
  dedicatedMoments: number;
  crossroadsMatches: number;
}

export interface ReplanPreviewSummary {
  trigger: string;
  summary: string;
  addedStopIds: string[];
  removedStopIds: string[];
  preservedCompletedStopIds: string[];
  activeHardConstraints: string[];
  feasibilityNotices: FeasibilityNotice[];
}

export type ReplanTrigger =
  | "tired"
  | "hungry"
  | "less_time"
  | "more_time"
  | "surprise_me"
  | "avoid_crowds"
  | "swap_stop"
  | "need_break"
  | "getting_tired"
  | "child_tired"
  | "learn_more"
  | "want_to_eat"
  | "something_different"
  | "change_walking_pace"
  | "accessible_route"
  | "change_visit_mode"
  | "add_event"
  | "event_unavailable"
  | "spent_longer";

export interface DynamicReplanInput {
  trigger: ReplanTrigger;
  newAvailableMinutes?: number | null;
  swapStopId?: string | null;
  replacementStopId?: string | null;
  newWalkingPace?: WalkingPace | null;
  newVisitMode?: VisitMode | null;
  newContentDepth?: ContentDepthLevel | null;
  eventId?: string | null;
  currentMinutesFromMidnight?: number | null;
  extraMinutes?: number | null;
  preview?: boolean;
}

export interface JourneyData {
  id: string;
  mode: "solo" | "group";
  visitMode: VisitMode;
  visitorContext: VisitorContext;
  preferredContentDepth: ContentDepthLevel;
  effectiveConstraints: EffectiveConstraints;
  completedHistoryStopIds: string[];
  feasibilityNotices: FeasibilityNotice[];
  avgMemberSatisfaction: number;
  minMemberSatisfaction: number;
  replanPreview?: ReplanPreviewSummary;
  entryGate: string;
  entryGateId?: AccessGateId;
  exitGateId?: AccessGateId;
  exitGateCue?: string;
  availableMinutes: number;
  totalPlannedMinutes: number;
  previousVisits: number;
  accessibility: AccessibilityPrefs;
  narrativeThread: {
    title: string;
    centralQuestion: string;
    summary: string;
  };
  members: GroupMember[];
  initialVector: DnaVector;
  evolvedVector: DnaVector;
  stops: JourneyStopData[];
  scheduledEvents?: ScheduledJourneyEvent[];
  discoveryBalance: {
    matchCount: number;
    signatureCount: number;
    hiddenGemCount: number;
    breakCount: number;
  };
  fairnessScores: MemberFairnessData[];
  fairnessHarmonyIndex: number;
  replanCount: number;
  lastReplanReason: string | null;
  createdAt: string;
}

/** Cosine-like dot affinity in [0, 1] between a visitor DNA vector and a stop vector */
export function computeAffinity(visitor: DnaVector, stop: DnaVector): number {
  return computeDnaAffinity(visitor, stop);
}

export function topDimensionOf(vector: DnaVector): DnaDimensionKey {
  return [...DNA_DIMENSIONS].sort((a, b) => vector[b] - vector[a])[0];
}

export function rankedDimensionsOf(vector: DnaVector): DnaDimensionKey[] {
  return [...DNA_DIMENSIONS].sort((a, b) => vector[b] - vector[a]);
}

export function averageVectors(members: GroupMember[]): DnaVector {
  const avg: DnaVector = {
    monumentality: 0,
    artisticDetail: 0,
    mystery: 0,
    humanStories: 0,
    powerRoyalty: 0,
    engineeringInnovation: 0,
  };
  if (members.length === 0) {
    for (const d of DNA_DIMENSIONS) avg[d] = 0.5;
    return avg;
  }
  for (const m of members) {
    for (const d of DNA_DIMENSIONS) {
      avg[d] += (m.vector?.[d] ?? 0.5) / members.length;
    }
  }
  for (const d of DNA_DIMENSIONS) {
    avg[d] = Number(avg[d].toFixed(3));
  }
  return avg;
}

/**
 * Build tailored perspective lenses for every member standing at a stop,
 * honoring each member's independent Visual DNA AND independent content depth
 * (never letting age restrict content depth).
 */
export function buildMemberPerspectives(
  stop: MuseumStopData,
  members: GroupMember[],
  journeyAccessibility: AccessibilityPrefs,
  journeyPreferredDepth?: ContentDepthLevel
): MemberPerspectiveData[] {
  return members.map((m) => {
    const dim = topDimensionOf(m.vector);
    const lens = stop.lenses.find((l) => l.dimension === dim) ?? stop.lenses[0];
    const depth = resolveMemberContentDepth(m, journeyPreferredDepth, journeyAccessibility);
    const cl = stop.contentLevels;

    if (depth === "quick_story" && cl?.quick_story) {
      return {
        memberName: m.name,
        dimension: lens.dimension,
        angleTitle: `${cl.quick_story.title} · Quick Story`,
        story: cl.quick_story.body,
        deepDive: lens.deepDive,
        audioScript: `${stop.name}. ${cl.quick_story.body}`,
        contentDepth: "quick_story",
        observationActivity: null,
        accessibleNote: null,
      };
    }

    if (depth === "deep_dive" && cl?.deep_dive) {
      return {
        memberName: m.name,
        dimension: lens.dimension,
        angleTitle: `${lens.angleTitle} · Deep Dive`,
        story: `${lens.story} ${cl.deep_dive.body}`,
        deepDive: `${lens.deepDive} (${cl.deep_dive.scholarlyContext})`,
        audioScript: `${stop.name} — ${lens.angleTitle}. ${cl.deep_dive.body} ${cl.deep_dive.scholarlyContext}`,
        contentDepth: "deep_dive",
        observationActivity: null,
        accessibleNote: null,
      };
    }

    if (depth === "young_explorer" && cl?.young_explorer) {
      return {
        memberName: m.name,
        dimension: lens.dimension,
        angleTitle: `${cl.young_explorer.title} (Young Explorer)`,
        story: cl.young_explorer.story,
        deepDive: `${cl.young_explorer.observationActivity} ${cl.young_explorer.safetyNote}`,
        audioScript: `${stop.name}. ${cl.young_explorer.story} Try this: ${cl.young_explorer.observationActivity}`,
        contentDepth: "young_explorer",
        observationActivity: cl.young_explorer.observationActivity,
        accessibleNote: cl.young_explorer.safetyNote,
      };
    }

    if (depth === "accessible_alternative" && cl?.accessible_alternative) {
      return {
        memberName: m.name,
        dimension: lens.dimension,
        angleTitle: `${cl.accessible_alternative.title} · Accessible Guide`,
        story: `${cl.accessible_alternative.plainLanguageSummary} ${cl.accessible_alternative.audioDescription}`,
        deepDive: `${cl.accessible_alternative.sensoryNotes} ${cl.accessible_alternative.seatedViewingTip}`,
        audioScript: `${stop.name}. ${cl.accessible_alternative.audioDescription} ${cl.accessible_alternative.seatedViewingTip}`,
        contentDepth: "accessible_alternative",
        observationActivity: null,
        accessibleNote: `${cl.accessible_alternative.sensoryNotes} ${cl.accessible_alternative.seatedViewingTip}`,
      };
    }

    // Default: "explore"
    return {
      memberName: m.name,
      dimension: lens.dimension,
      angleTitle: lens.angleTitle,
      story: lens.story,
      deepDive: cl?.explore ? `${lens.deepDive} Key takeaway: ${cl.explore.keyTakeaway}` : lens.deepDive,
      audioScript: lens.audioScript,
      contentDepth: "explore",
      observationActivity: null,
      accessibleNote: null,
    };
  });
}

const NARRATIVE_THREADS: Record<
  DnaDimensionKey,
  { title: string; centralQuestion: string; summary: string }
> = {
  engineeringInnovation: {
    title: "Built to Outlast Millennia",
    centralQuestion: "How did ancient Egyptian builders engineer monuments and vessels to endure for 4,500 years?",
    summary:
      "Follow a structural thread from suspended granite and pyramid sightlines to Khufu's nail-free cedar ship and modern conservation science.",
  },
  mystery: {
    title: "Codes of the Eternal Journey",
    centralQuestion: "What hidden messages, rituals, and symbols did ancient Egyptians weave into stone and gold?",
    summary:
      "Uncover sealed cartouches, afterlife board games, and the untouched sanctuary of Tutankhamun.",
  },
  humanStories: {
    title: "Living Voices of the Nile",
    centralQuestion: "Who were the real people—families, artisans, and young rulers—behind Egypt's grandest monuments?",
    summary:
      "Move between towering royal halls and intimate workshop sketches to meet the humanity inside ancient Egypt.",
  },
  powerRoyalty: {
    title: "Architecture of Sovereignty",
    centralQuestion: "How did Egypt's pharaohs turn stone, gold, and desert horizons into an enduring language of rule?",
    summary:
      "Trace royal authority from Ramses II's colossus and the Grand Staircase to Tutankhamun's complete treasury.",
  },
  artisticDetail: {
    title: "The Master's Hand",
    centralQuestion: "How did ancient workshops achieve microscopic perfection in granite, alabaster, faience, and gold?",
    summary:
      "Slow down for close-up artistry—from royal cloisonné collars and ostraca brushwork to papyrus-curved cedar.",
  },
  monumentality: {
    title: "Between Stone and Sky",
    centralQuestion: "How does monumental scale transform the way we feel time standing before the Pyramids?",
    summary:
      "Experience GEM's grandest spatial sequence—from the Hanging Obelisk and Grand Hall up to the Pyramids Overlook.",
  },
};

const RETURNING_NARRATIVE_THREADS: Record<
  DnaDimensionKey,
  { title: string; centralQuestion: string; summary: string }
> = {
  engineeringInnovation: {
    title: "Chapter 2: Hidden Mechanics & Conservation",
    centralQuestion: "What quiet craft and modern conservation science sustain GEM's treasures beyond the headline monuments?",
    summary: "An alternative thread uncovering workshop joinery, ancient pigments, and lesser-seen engineering stories.",
  },
  mystery: {
    title: "Chapter 2: Quiet Symbols & Private Rituals",
    centralQuestion: "How did everyday Egyptians encode protection, play, and eternity into intimate objects?",
    summary: "Step off the main tourist axis into quieter Beliefs galleries, Senet boards, and personal amulets.",
  },
  humanStories: {
    title: "Chapter 2: Unheard Voices of the Workshops",
    centralQuestion: "What do limestone doodles, letters, and shaded gardens reveal about life beyond the royal court?",
    summary: "A returning-visitor path spotlighting artisan ostraca, botanical continuity, and human scale.",
  },
  powerRoyalty: {
    title: "Chapter 2: Diplomacy & Court Craft",
    centralQuestion: "How did royal diplomacy, trade, and court workshops project Egypt's reach across the Mediterranean?",
    summary: "Go deeper into ceremonial regalia, translucent alabaster, and fresh architectural angles.",
  },
  artisticDetail: {
    title: "Chapter 2: Unhurried Close-Ups",
    centralQuestion: "What microscopic details appear only when you return without rushing the main highlights?",
    summary: "Dedicated to cloisonné inlays, faience luminescence, and draftsman sketches.",
  },
  monumentality: {
    title: "Chapter 2: Sightlines & Quiet Horizons",
    centralQuestion: "How do GEM's outdoor plazas, gardens, and pavilions reframe the Giza Plateau on a second visit?",
    summary: "A fresh spatial dialogue between the Hanging Obelisk, Khufu's pavilion, and the Land of Egypt Gardens.",
  },
};

export function computeWalkingMinutes(
  a: MuseumStopData | null,
  b: MuseumStopData,
  constraintsOrAccessibility: EffectiveConstraints | AccessibilityPrefs,
  entryGate?: string
): number {
  const isEffective = "timeBudgetMinutes" in constraintsOrAccessibility;
  const stepFree = isEffective
    ? constraintsOrAccessibility.stepFreeRequired
    : Boolean(
        constraintsOrAccessibility.wheelchairFriendly ||
          constraintsOrAccessibility.avoidStairs ||
          constraintsOrAccessibility.stepFreeRequired
      );
  const pace: WalkingPace = isEffective
    ? constraintsOrAccessibility.walkingPace
    : constraintsOrAccessibility.walkingPace ?? "moderate";
  const timeBudget = isEffective ? constraintsOrAccessibility.timeBudgetMinutes : 120;

  if (!a) {
    // From selected GEM Access Gate to first stop
    const gate = resolveAccessGate(entryGate);
    return computeGateFirstLegMinutes(gate, b, { stepFree, pace, timeBudget });
  }

  const dist = Math.hypot(a.mapX - b.mapX, a.mapY - b.mapY);
  let baseMin = Math.max(2, Math.min(10, Math.round(dist * 0.28)));
  if (pace === "gentle") baseMin += 2;
  else if (pace === "brisk") baseMin = Math.max(1, baseMin - 1);

  const floorChanged = a.floorId !== b.floorId;
  if (stepFree && floorChanged) baseMin += 2;
  else if (stepFree) baseMin += 1;

  return Math.max(1, baseMin);
}

function computeAdaptedDwellMinutes(
  stop: MuseumStopData,
  availableMinutes: number,
  visitMode: VisitMode,
  walkingPace: WalkingPace
): number {
  if (availableMinutes <= 30) {
    // Express 15-30 min visit: compact viewing window so hard time budget is strictly honored
    return Math.max(6, Math.min(stop.estimatedMinutes, Math.round(stop.estimatedMinutes * 0.5)));
  }
  if (visitMode === "quick_express" && availableMinutes <= 60) {
    return Math.max(8, Math.round(stop.estimatedMinutes * 0.65));
  }
  if (walkingPace === "gentle" && availableMinutes >= 90 && !stop.restAndFatigue?.isRestStop) {
    return Math.round(stop.estimatedMinutes * 1.1);
  }
  return stop.estimatedMinutes;
}

/**
 * Generates spatially grounded, step-by-step GEM walking directions
 * using verified campus zones and gates from GEM_Layout_+_Access_1796851156237.pdf.
 */
export function buildDirectionsFromPrev(
  prev: MuseumStopData | null,
  next: MuseumStopData,
  entryGate: string,
  accessibility: AccessibilityPrefs
): RouteDirectionsData {
  const stepFree = Boolean(
    accessibility.wheelchairFriendly || accessibility.avoidStairs || accessibility.stepFreeRequired
  );

  if (!prev) {
    const gate = resolveAccessGate(entryGate);
    return buildGateEntryDirections(gate, next, stepFree);
  }

  const sameZone = prev.zone === next.zone;
  const goingUp = prev.floorId === "L1" && next.floorId === "L2";
  const goingDown = prev.floorId === "L2" && next.floorId === "L1";
  const floorChange =
    goingUp || goingDown ? `${prev.floorLevel} → ${next.floorLevel}` : null;

  const steps: string[] = [];

  if (sameZone && prev.id === "grand-staircase" && next.id === "giza-panoramic-window") {
    steps.push("Continue to the uppermost landing of the Grand Staircase past the Journey to Eternity sarcophagi.");
    steps.push("Walk straight forward toward the sunlit triangular glass wall framing Khufu and Menkaure's Pyramids.");
  } else if (prev.id === "hanging-obelisk" && next.id === "grand-hall-ramses") {
    steps.push("Walk west across the Entrance Courtyard directly toward GEM's translucent triangular stone facade.");
    steps.push("Pass through the main atrium doors — the 11-meter Colossus of Ramses II stands straight ahead in the sunlit Grand Hall.");
  } else if (prev.id === "grand-hall-ramses" && next.id === "grand-staircase") {
    steps.push("With Ramses II behind you, face south toward the wide limestone spine rising toward the upper galleries.");
    steps.push(
      stepFree
        ? "Use step-free lift access paralleling the Grand Staircase (confirm nearest active elevator with GEM staff) to view each landing comfortably."
        : "Ascend via the central travelators or stepped terraces through the 4 royal sculpture sections."
    );
  } else if (next.id === "khufu-boats-museum") {
    if (goingDown) {
      steps.push(
        stepFree
          ? "Take step-free lifts down from the Upper Gallery Level to the Grand Hall ground level."
          : "Descend the north escalators or Grand Staircase travelators back to the Grand Hall."
      );
    }
    steps.push("Head north-west from the Grand Hall through the Cultural Commercial Building [CCB] & Glass Court.");
    steps.push("Cross the shaded outdoor Courtyard directly to the dedicated Khufu's Boats Museum pavilion on your west side.");
  } else if (next.id === "fine-dining-terrace") {
    if (goingDown) {
      steps.push("Take step-free lifts down from the Upper Galleries toward the Southern Terrace.");
    }
    steps.push("Follow 'Fine Dining / Gate 7' signs along the southern edge of the Museum Building [MU] overlooking the Giza plateau.");
  } else if (next.id === "land-of-egypt-gardens" || next.id === "children-museum") {
    if (goingDown) {
      steps.push(
        stepFree
          ? "Descend to Ground Level via step-free lifts (confirm active lift with staff)."
          : "Descend to Ground Level via the west-wing elevators or escalators."
      );
    }
    steps.push("Exit the west side of the Museum Building [MU] toward the Children's Park and shaded Land of Egypt Gardens.");
  } else if (next.id === "hololens-immersion" || next.id === "glass-court-bazaar") {
    if (goingDown) {
      steps.push("Descend to the Grand Hall atrium level via lifts or escalators.");
    }
    steps.push("Walk north from the Grand Hall straight into the sunlit Glass Court & Cultural Commercial Building [CCB].");
  } else if (next.id === "conservation-center-overlook") {
    if (goingDown) {
      steps.push("Descend to Ground Level and exit toward the southern outdoor terrace.");
    }
    steps.push("Follow the south-west campus promenade past the Land of Egypt Gardens toward the Conservation Center wing (Gate 7' side).");
  } else if (sameZone) {
    steps.push(`Stay on the ${next.floorLevel} inside ${next.zone} and follow gallery numbering toward ${next.name}.`);
    steps.push(`Look for the landmark cue: ${next.wayfindingLandmark}.`);
  } else {
    if (goingUp) {
      steps.push(
        stepFree
          ? "Use step-free lifts up to the Upper Gallery Level (confirm active lift location with GEM staff)."
          : "Ascend the Grand Staircase travelators to the Upper Gallery Level."
      );
    } else if (goingDown) {
      steps.push(
        stepFree
          ? "Use step-free lifts down to Ground Level."
          : "Take the elevators or escalators down to Ground Level."
      );
    }
    steps.push(`Move from ${prev.zone} following overhead wayfinding signs toward ${next.zone}.`);
    steps.push(`Arrive near: ${next.wayfindingLandmark}.`);
  }

  return {
    summary: `From ${prev.name} to ${next.name}`,
    steps,
    floorChange,
    accessibleRouteNote: stepFree
      ? goingUp || goingDown
        ? "Step-free lift access is prioritized for level changes; exact elevator locations are unverified in this dataset, so confirm with GEM staff on site."
        : "Step-free level corridor with seating benches along the route."
      : "Direct pedestrian route with escalators, lifts, and shaded rest benches available.",
    signageCue: `Follow signs: ${next.zone} → ${next.name}`,
  };
}

function spatialOrderScore(stop: MuseumStopData, entryGate?: string): number {
  return getGateSpatialOrderScore(stop, resolveAccessGate(entryGate));
}

export function computeGroupFairness(
  stops: JourneyStopData[],
  members: GroupMember[]
): {
  fairnessScores: MemberFairnessData[];
  fairnessHarmonyIndex: number;
  avgMemberSatisfaction: number;
  minMemberSatisfaction: number;
} {
  const nonBreakStops = stops.filter((s) => s.status !== "skipped" && s.role !== "break");
  const evalStops = nonBreakStops.length > 0 ? nonBreakStops : stops.filter((s) => s.status !== "skipped");

  const scores: MemberFairnessData[] = members.map((m) => {
    const affinities = evalStops.map((js) => computeAffinity(m.vector, js.stop.vector));
    const avgAff = affinities.length > 0 ? affinities.reduce((a, b) => a + b, 0) / affinities.length : 0.75;
    const dedicatedMoments = evalStops.filter((js) => js.assignedToMember === m.name).length;
    const crossroadsMatches = evalStops.filter(
      (js) => js.role === "crossroads" || js.role === "shared_discovery"
    ).length;

    const satisfactionScore = Math.min(
      99,
      Math.max(45, Math.round(avgAff * 82 + Math.min(2, dedicatedMoments) * 7 + Math.min(2, crossroadsMatches) * 3))
    );

    return {
      memberName: m.name,
      satisfactionScore,
      dedicatedMoments,
      crossroadsMatches,
    };
  });

  if (scores.length === 0) {
    return {
      fairnessScores: [],
      fairnessHarmonyIndex: 90,
      avgMemberSatisfaction: 90,
      minMemberSatisfaction: 90,
    };
  }

  const avgMemberSatisfaction = Number(
    (scores.reduce((s, x) => s + x.satisfactionScore, 0) / scores.length).toFixed(1)
  );
  const minMemberSatisfaction = Math.min(...scores.map((x) => x.satisfactionScore));

  if (scores.length <= 1) {
    return {
      fairnessScores: scores,
      fairnessHarmonyIndex: scores[0].satisfactionScore,
      avgMemberSatisfaction,
      minMemberSatisfaction,
    };
  }

  const maxGap = Math.max(...scores.map((x) => x.satisfactionScore)) - minMemberSatisfaction;
  // Blend average + minimum satisfaction with gap penalty
  const harmony = Math.max(
    55,
    Math.min(99, Math.round(0.6 * avgMemberSatisfaction + 0.4 * minMemberSatisfaction - maxGap * 0.15))
  );
  return {
    fairnessScores: scores,
    fairnessHarmonyIndex: harmony,
    avgMemberSatisfaction,
    minMemberSatisfaction,
  };
}

function inferDefaultVisitMode(params: {
  explicit?: VisitMode;
  mode: "solo" | "group";
  members: GroupMember[];
  availableMinutes: number;
  previousVisits: number;
  accessibility: AccessibilityPrefs;
  chapterTwoFromCode?: string | null;
  visitorContext?: VisitorContext;
  completedStopIds?: string[];
}): VisitMode {
  if (params.explicit) return params.explicit;
  if (
    params.previousVisits > 0 ||
    Boolean(params.chapterTwoFromCode) ||
    params.visitorContext?.isReturningVisitor ||
    params.visitorContext?.familiarity === "returning" ||
    (params.completedStopIds && params.completedStopIds.length > 0)
  ) {
    return "returning_visitor";
  }
  if (params.availableMinutes <= 45) return "quick_express";
  if (params.accessibility.sensoryFriendly || params.accessibility.lowStimulation) return "quiet_mindful";
  if (params.accessibility.childFriendly || params.visitorContext?.withChildren || params.members.some((m) => m.ageGroup === "child")) {
    return "family_kids";
  }
  if (params.visitorContext?.photographyInterest) return "photography_architecture";
  if (params.visitorContext?.educationFocus) return "academic_study";
  if (params.mode === "group" && params.members.length > 1) return "social_group_harmony";
  return "first_time_highlights";
}

function getActiveHardConstraintLabels(constraints: EffectiveConstraints): string[] {
  const labels: string[] = [`Time budget <= ${constraints.timeBudgetMinutes} min`];
  if (constraints.stepFreeRequired) labels.push("Verified step-free access required");
  if (constraints.essentialRests) labels.push("Essential rest break required");
  if (constraints.reducedWalking) labels.push("Reduced walking distance prioritized");
  return labels;
}

export function generateJourneyPlan(params: {
  id: string;
  mode: "solo" | "group";
  members: GroupMember[];
  availableMinutes: number;
  entryGate: string;
  entryGateId?: string | null;
  exitGateId?: string | null;
  previousVisits: number;
  accessibility: AccessibilityPrefs;
  includeDining: boolean;
  chapterTwoFromCode?: string | null;
  visitMode?: VisitMode;
  visitorContext?: VisitorContext;
  preferredContentDepth?: ContentDepthLevel;
  completedStopIds?: string[];
}): JourneyData {
  const {
    id,
    mode,
    members,
    previousVisits,
    accessibility,
    includeDining,
    chapterTwoFromCode,
    visitorContext = {},
    preferredContentDepth,
    completedStopIds = [],
  } = params;

  const resolvedEntryGate = resolveAccessGate(params.entryGateId ?? params.entryGate);
  const resolvedExitGate = resolveAccessGate(params.exitGateId ?? resolvedEntryGate.id);
  const entryGate = params.entryGate?.trim() || resolvedEntryGate.shortLabelEn;

  const availableMinutes = Math.max(15, Math.min(480, Math.round(params.availableMinutes)));
  const visitMode = inferDefaultVisitMode({
    explicit: params.visitMode,
    mode,
    members,
    availableMinutes,
    previousVisits,
    accessibility,
    chapterTwoFromCode,
    visitorContext,
    completedStopIds,
  });

  const resolvedPreferredDepth: ContentDepthLevel =
    preferredContentDepth ??
    (accessibility.audioFirst || accessibility.visualImpairmentSupport
      ? "accessible_alternative"
      : visitMode === "quick_express" || availableMinutes <= 30
        ? "quick_story"
        : visitMode === "academic_study" || visitMode === "deep_cultural"
          ? "deep_dive"
          : visitMode === "family_kids"
            ? "young_explorer"
            : "explore");

  const isGroup = mode === "group" && members.length > 1;
  const groupAvgVector = averageVectors(members);
  const rankedDims = rankedDimensionsOf(groupAvgVector);
  const topDim = rankedDims[0];
  const secondaryDim = rankedDims[1] ?? topDim;

  const completedHistorySet = new Set(completedStopIds);
  const isReturning =
    previousVisits > 0 ||
    Boolean(chapterTwoFromCode) ||
    visitMode === "returning_visitor" ||
    Boolean(visitorContext.isReturningVisitor) ||
    visitorContext.familiarity === "returning" ||
    completedHistorySet.size > 0;

  // 1. Resolve strictest practical constraints across journey & all group members
  const effectiveConstraints = resolveEffectiveConstraints({
    accessibility,
    members,
    availableMinutes,
    visitMode,
  });

  // 2. Hard-constraint filtering (verified step-free / accessibility safety)
  const { eligible: candidates, notices } = filterByHardConstraints(MUSEUM_STOPS, effectiveConstraints);
  const feasibilityNotices: FeasibilityNotice[] = [...notices];

  if (availableMinutes <= 30) {
    feasibilityNotices.push({
      code: "EXPRESS_MODE_APPLIED",
      severity: "info",
      message: `Express time budget (${availableMinutes} minutes) active — route is strictly capped to fit within ${availableMinutes} minutes with focused highlights.`,
      practicalAlternative:
        "If you gain extra time on site, use Dynamic Replanning ('More Time') to seamlessly add nearby galleries.",
    });
  }

  // Score every eligible candidate with the normalized multi-objective utility function
  const utilityByStopId = new Map<string, UtilityBreakdown>();
  for (const stop of candidates) {
    utilityByStopId.set(
      stop.id,
      computeStopUtility({
        stop,
        members,
        groupAvgVector,
        visitMode,
        visitorContext,
        isReturning,
        completedHistoryIds: completedHistorySet,
        prevStop: null,
        constraints: effectiveConstraints,
        accessibility,
      })
    );
  }

  const targetStopCount =
    availableMinutes <= 20
      ? 1
      : availableMinutes <= 35
        ? 2
        : availableMinutes <= 60
          ? 3
          : availableMinutes <= 95
            ? 4
            : availableMinutes <= 150
              ? 6
              : availableMinutes <= 240
                ? 8
                : 10;

  const selected: {
    stop: MuseumStopData;
    role: JourneyStopData["role"];
    assignedToMember: string | null;
    whyRecommended: string;
    isEssentialRest?: boolean;
  }[] = [];

  const pickedIds = new Set<string>();

  const pickStop = (
    stop: MuseumStopData,
    role: JourneyStopData["role"],
    assignedToMember: string | null,
    whyRecommended: string,
    isEssentialRest = false
  ) => {
    if (pickedIds.has(stop.id)) return;
    pickedIds.add(stop.id);
    selected.push({ stop, role, assignedToMember, whyRecommended, isEssentialRest });
  };

  // 3. Hard-constraint: Essential rest break (or soft frequent/dining rest)
  const needsRestStop =
    effectiveConstraints.essentialRests ||
    effectiveConstraints.restPreference === "frequent" ||
    accessibility.sensoryFriendly ||
    includeDining ||
    availableMinutes >= 150;

  if (effectiveConstraints.essentialRests && availableMinutes < 25) {
    feasibilityNotices.push({
      code: "CONFLICTING_CONSTRAINTS",
      severity: "constraint_conflict",
      message: `Essential rest breaks conflict with a ${availableMinutes}-minute express time budget (insufficient time for both a dedicated rest stop and a gallery).`,
      practicalAlternative:
        "Extend your visit to 35+ minutes for a dedicated garden/café rest stop, or use the verified seating benches directly inside your selected ground-level highlight.",
    });
  } else if (needsRestStop && availableMinutes >= 30) {
    const verifiedRestStops = candidates
      .filter((s) => s.restAndFatigue?.isRestStop && s.accessibility.seatingAvailable && s.verification?.seatingVerified)
      .sort((a, b) => {
        // Prefer calm garden for sensory/quiet/essential rest; dining for includeDining
        const scoreRest = (s: MuseumStopData) => {
          let sc = utilityByStopId.get(s.id)?.totalUtility ?? 0.5;
          if (includeDining && s.category === "dining") sc += 0.3;
          if ((accessibility.sensoryFriendly || visitMode === "quiet_mindful") && s.id === "land-of-egypt-gardens") sc += 0.35;
          if (availableMinutes <= 60 && s.estimatedMinutes <= 20) sc += 0.25;
          return sc;
        };
        return scoreRest(b) - scoreRest(a);
      });

    const chosenRest = verifiedRestStops[0];
    if (chosenRest) {
      const isHard = effectiveConstraints.essentialRests;
      pickStop(
        chosenRest,
        "break",
        null,
        isHard
          ? "Essential Rest Anchor: Verified seated rest zone included as a hard comfort requirement."
          : accessibility.sensoryFriendly
            ? "Sensory-Friendly Pause: Shaded native flora and calm seating to recharge between galleries."
            : "Scheduled Recharge: Timed break for refreshments and seated recovery.",
        isHard
      );
      if (isHard) {
        feasibilityNotices.push({
          code: "ESSENTIAL_REST_INSERTED",
          severity: "info",
          message: `Included ${chosenRest.name} as a mandatory verified seated rest stop.`,
          practicalAlternative: "You can tap 'Need a Break' at any point during the visit to insert an additional rest pause.",
        });
      }
    }
  }

  // 4. Content pool (non-dining, non-garden unless quiet_mindful/hidden_gems specifically wants garden)
  const contentCandidates = candidates.filter(
    (s) => !pickedIds.has(s.id) && s.category !== "dining" && s.category !== "garden"
  );

  // Rank candidates by multi-objective utility
  const rankedContent = [...contentCandidates].sort((a, b) => {
    const uA = utilityByStopId.get(a.id)?.totalUtility ?? 0;
    const uB = utilityByStopId.get(b.id)?.totalUtility ?? 0;
    return uB - uA;
  });

  // For first_time_highlights with >= 60 min and not returning, anchor 1 signature highlight
  // (leaving remaining slots driven by Visual DNA + Visit Mode so different DNA produces distinct journeys!)
  if (visitMode === "first_time_highlights" && !isReturning && availableMinutes >= 60) {
    const topSignature = rankedContent.find((s) => s.isSignature && !pickedIds.has(s.id));
    if (topSignature) {
      pickStop(
        topSignature,
        isGroup ? "crossroads" : "signature",
        null,
        isGroup
          ? `Crossroads Signature: ${topSignature.name} unites the group while matching your highest shared curiosity.`
          : `GEM Signature Anchor: Top-ranked landmark matching your Visual DNA and first-time highlights goal.`
      );
    }
  }

  // 5. Core Personalization: Universal Group Harmony vs Solo Multi-Objective Selection
  if (isGroup) {
    // Round-robin "Your Moment" stops so EVERY member gets dedicated representation
    for (const member of members) {
      if (selected.length >= targetStopCount) break;
      const memberBest = [...contentCandidates]
        .filter((s) => !pickedIds.has(s.id))
        .sort((a, b) => {
          const mA = computeStopUtility({
            stop: a,
            members: [member],
            groupAvgVector: member.vector,
            visitMode: member.preferredVisitMode ?? visitMode,
            visitorContext: member.visitorContext ?? visitorContext,
            isReturning,
            completedHistoryIds: completedHistorySet,
            prevStop: null,
            constraints: effectiveConstraints,
            accessibility: member.accessibility ?? accessibility,
          }).totalUtility;
          const mB = computeStopUtility({
            stop: b,
            members: [member],
            groupAvgVector: member.vector,
            visitMode: member.preferredVisitMode ?? visitMode,
            visitorContext: member.visitorContext ?? visitorContext,
            isReturning,
            completedHistoryIds: completedHistorySet,
            prevStop: null,
            constraints: effectiveConstraints,
            accessibility: member.accessibility ?? accessibility,
          }).totalUtility;
          return mB - mA;
        })[0];

      if (memberBest) {
        const mDim = DIMENSION_LABELS[topDimensionOf(member.vector)].en;
        pickStop(
          memberBest,
          "your_moment",
          member.name,
          `Your Moment for ${member.name}: Strongest match for ${member.name}'s pull toward ${mDim}, while every member gets their own tailored perspective.`
        );
      }
    }

    // Add a "Shared Discovery" (Hidden Gem) maximizing combined avg + min group utility
    if (selected.length < targetStopCount) {
      const hiddenGem = contentCandidates
        .filter((s) => !pickedIds.has(s.id) && s.isHiddenGem)
        .sort((a, b) => (utilityByStopId.get(b.id)?.totalUtility ?? 0) - (utilityByStopId.get(a.id)?.totalUtility ?? 0))[0];
      if (hiddenGem) {
        pickStop(
          hiddenGem,
          "shared_discovery",
          null,
          "Shared Discovery (Hidden Gem): A quieter surprise balancing every member's curiosity to spark shared conversation."
        );
      }
    }

    // Fill remaining slots with highest group-fairness Crossroads stops
    while (selected.length < targetStopCount) {
      const nextCrossroads = contentCandidates
        .filter((s) => !pickedIds.has(s.id))
        .sort((a, b) => {
          const uA = utilityByStopId.get(a.id);
          const uB = utilityByStopId.get(b.id);
          const scoreA = (uA?.groupFairness ?? 0) * 0.6 + (uA?.totalUtility ?? 0) * 0.4;
          const scoreB = (uB?.groupFairness ?? 0) * 0.6 + (uB?.totalUtility ?? 0) * 0.4;
          return scoreB - scoreA;
        })[0];
      if (!nextCrossroads) break;
      pickStop(
        nextCrossroads,
        "crossroads",
        null,
        "Crossroads Stop: Balances average and minimum group satisfaction across every member's independent Visual DNA."
      );
    }
  } else {
    // Solo Mode — Multi-Objective Selection with Discovery Balance
    const hiddenTarget =
      visitMode === "hidden_gems" || isReturning
        ? Math.min(3, Math.max(1, targetStopCount - 1))
        : availableMinutes <= 35
          ? 0
          : availableMinutes >= 150
            ? 2
            : 1;

    const rankedHidden = rankedContent.filter((s) => !pickedIds.has(s.id) && s.isHiddenGem);
    for (let i = 0; i < Math.min(hiddenTarget, rankedHidden.length); i++) {
      if (selected.length >= targetStopCount) break;
      const hg = rankedHidden[i];
      const bridgeDim = DIMENSION_LABELS[topDimensionOf(hg.vector)].en;
      pickStop(
        hg,
        "hidden_gem",
        null,
        isReturning
          ? `Returning Explorer Hidden Gem: Fresh discovery connecting your Visual DNA with ${bridgeDim}.`
          : `Hidden Gem Discovery: Bridges your Visual DNA toward ${bridgeDim} so personalization opens new doors.`
      );
    }

    for (const candidate of rankedContent) {
      if (selected.length >= targetStopCount) break;
      if (pickedIds.has(candidate.id)) continue;
      const dimLabel = DIMENSION_LABELS[topDim].en;
      pickStop(
        candidate,
        candidate.isSignature && !isReturning ? "signature" : "match",
        null,
        `Tailored Match (${visitMode.replace(/_/g, " ")}): High utility for your ${dimLabel} curiosity and visit goal.`
      );
    }
  }

  // 6. Spatially order selected stops anchored to the visitor's Entry Gate, placing breaks near the middle
  // (or at the start for Gate 7 Fine Dining arrivals!)
  const nonBreak = selected
    .filter((s) => s.role !== "break")
    .sort((a, b) => getGateSpatialOrderScore(a.stop, resolvedEntryGate) - getGateSpatialOrderScore(b.stop, resolvedEntryGate));
  const breaks = selected.filter((s) => s.role === "break");

  const ordered = [...nonBreak];
  if (breaks.length > 0) {
    if (resolvedEntryGate.id === "gate-7" && breaks.some((b) => b.stop.id === "fine-dining-terrace")) {
      const diningBreak = breaks.find((b) => b.stop.id === "fine-dining-terrace")!;
      const otherBreaks = breaks.filter((b) => b.stop.id !== "fine-dining-terrace");
      ordered.unshift(diningBreak);
      if (otherBreaks.length > 0) {
        const midIdx = Math.max(1, Math.floor(ordered.length / 2));
        ordered.splice(midIdx, 0, ...otherBreaks);
      }
    } else {
      const midIdx = Math.max(1, Math.floor(ordered.length / 2));
      ordered.splice(midIdx, 0, ...breaks);
    }
  }

  // 7. Strictly enforce time budget (hard constraint!) while protecting essential rests
  let totalPlannedMinutes = 0;
  const finalStops: JourneyStopData[] = [];

  // If essential rest is required and we have room, reserve its time budget first
  const essentialBreakItem = ordered.find((o) => o.isEssentialRest);
  const essentialBreakReserve = essentialBreakItem
    ? Math.min(essentialBreakItem.stop.estimatedMinutes, Math.max(10, Math.round(availableMinutes * 0.3))) + 3
    : 0;

  for (const item of ordered) {
    const prevStop = finalStops.length > 0 ? finalStops[finalStops.length - 1].stop : null;
    const walkMin = computeWalkingMinutes(prevStop, item.stop, effectiveConstraints, resolvedEntryGate.id);
    let estMin = computeAdaptedDwellMinutes(
      item.stop,
      availableMinutes,
      visitMode,
      effectiveConstraints.walkingPace
    );

    if (item.isEssentialRest && availableMinutes <= 45) {
      estMin = Math.min(estMin, Math.max(10, Math.round(availableMinutes * 0.3)));
    }

    const remainingNeededForEssential =
      essentialBreakItem && !item.isEssentialRest && !finalStops.some((f) => f.stopId === essentialBreakItem.stop.id)
        ? essentialBreakReserve
        : 0;

    const exitBufferMinutes = availableMinutes >= 45 ? (effectiveConstraints.stepFreeRequired ? 6 : 4) : 0;
    const effectiveBudget = Math.max(15, availableMinutes - exitBufferMinutes);

    if (finalStops.length === 0) {
      // Always fit at least 1 stop strictly within effectiveBudget
      if (walkMin + estMin > effectiveBudget) {
        estMin = Math.max(5, effectiveBudget - walkMin);
      }
    } else if (totalPlannedMinutes + walkMin + estMin + remainingNeededForEssential > effectiveBudget) {
      // If this is an essential rest and we can still fit it in a compact window, compress its dwell slightly
      if (item.isEssentialRest && totalPlannedMinutes + walkMin + 8 <= effectiveBudget) {
        estMin = Math.max(8, effectiveBudget - totalPlannedMinutes - walkMin);
      } else {
        continue;
      }
    }

    const breakdown = computeStopUtility({
      stop: item.stop,
      members,
      groupAvgVector,
      visitMode,
      visitorContext,
      isReturning,
      completedHistoryIds: completedHistorySet,
      prevStop,
      constraints: effectiveConstraints,
      accessibility,
    });

    totalPlannedMinutes += walkMin + estMin;
    finalStops.push({
      stopId: item.stop.id,
      order: finalStops.length + 1,
      role: item.role,
      assignedToMember: item.assignedToMember,
      whyRecommended: item.whyRecommended,
      walkingMinutesFromPrev: walkMin,
      estimatedMinutes: estMin,
      status: finalStops.length === 0 ? "current" : "upcoming",
      fascinated: false,
      deepDiveOpened: false,
      lookUpDone: false,
      stop: item.stop,
      memberPerspectives: buildMemberPerspectives(
        item.stop,
        members,
        accessibility,
        resolvedPreferredDepth
      ),
      directionsFromPrev: buildDirectionsFromPrev(prevStop, item.stop, entryGate, accessibility),
      utilityBreakdown: breakdown,
    });
  }

  // 7b. Gap-fill: if long-dwell picks left unused time (e.g. a 60-min family whose personal
  // favourites are far apart), add the best-matching SHORT stops that still fit the budget,
  // so a visitor never receives a near-empty route while time remains.
  {
    const exitBufferMinutes = availableMinutes >= 45 ? (effectiveConstraints.stepFreeRequired ? 6 : 4) : 0;
    const effectiveBudget = Math.max(15, availableMinutes - exitBufferMinutes);
    const minStopsWanted = targetStopCount;
    const finalIds = new Set(finalStops.map((f) => f.stopId));
    const fillPool = candidates
      .filter((s) => !finalIds.has(s.id) && s.category !== "dining" && s.category !== "garden")
      .sort((a, b) => (utilityByStopId.get(b.id)?.totalUtility ?? 0) - (utilityByStopId.get(a.id)?.totalUtility ?? 0));

    for (const stop of fillPool) {
      if (finalStops.length >= minStopsWanted) break;
      const prevStop = finalStops.length > 0 ? finalStops[finalStops.length - 1].stop : null;
      const walkMin = computeWalkingMinutes(prevStop, stop, effectiveConstraints, resolvedEntryGate.id);
      const remaining = effectiveBudget - totalPlannedMinutes - walkMin;
      if (remaining < 8) continue;
      const estMin = Math.min(
        computeAdaptedDwellMinutes(stop, availableMinutes, visitMode, effectiveConstraints.walkingPace),
        remaining,
      );
      totalPlannedMinutes += walkMin + estMin;
      finalStops.push({
        stopId: stop.id,
        order: finalStops.length + 1,
        role: isGroup ? "crossroads" : "match",
        assignedToMember: null,
        whyRecommended: isGroup
          ? "Crossroads Stop: A compact shared stop that fits your remaining time."
          : "Tailored Match: A compact stop matching your Visual DNA that fits your remaining time.",
        walkingMinutesFromPrev: walkMin,
        estimatedMinutes: estMin,
        status: finalStops.length === 0 ? "current" : "upcoming",
        fascinated: false,
        deepDiveOpened: false,
        lookUpDone: false,
        stop,
        memberPerspectives: buildMemberPerspectives(stop, members, accessibility, resolvedPreferredDepth),
        directionsFromPrev: buildDirectionsFromPrev(prevStop, stop, entryGate, accessibility),
        utilityBreakdown: computeStopUtility({
          stop,
          members,
          groupAvgVector,
          visitMode,
          visitorContext,
          isReturning,
          completedHistoryIds: completedHistorySet,
          prevStop,
          constraints: effectiveConstraints,
          accessibility,
        }),
      });
      finalIds.add(stop.id);
    }
  }

  const discoveryBalance = computeDiscoveryBalance(finalStops);
  const {
    fairnessScores,
    fairnessHarmonyIndex,
    avgMemberSatisfaction,
    minMemberSatisfaction,
  } = computeGroupFairness(finalStops, members);

  const narrativeThread = isGroup
    ? {
        title: isReturning
          ? `Chapter 2 Shared Mosaic: ${members.map((m) => m.name).join(" & ")}`
          : `Shared Mosaic: ${members.map((m) => m.name).join(" & ")}`,
        centralQuestion: `How can ${members.length} different perspectives walk one unforgettable path through GEM together?`,
        summary: `Balances ${discoveryBalance.signatureCount + discoveryBalance.matchCount} shared crossroads and personal spotlights with ${discoveryBalance.hiddenGemCount} group discovery surprise(s).`,
      }
    : isReturning
      ? RETURNING_NARRATIVE_THREADS[secondaryDim]
      : NARRATIVE_THREADS[topDim];

  return {
    id,
    mode,
    visitMode,
    visitorContext,
    preferredContentDepth: resolvedPreferredDepth,
    effectiveConstraints,
    completedHistoryStopIds: [...completedHistorySet],
    feasibilityNotices,
    avgMemberSatisfaction,
    minMemberSatisfaction,
    entryGate,
    entryGateId: resolvedEntryGate.id,
    exitGateId: resolvedExitGate.id,
    exitGateCue: resolvedExitGate.exitReturnCueEn,
    availableMinutes,
    totalPlannedMinutes,
    previousVisits,
    accessibility,
    narrativeThread,
    members,
    initialVector: { ...groupAvgVector },
    evolvedVector: { ...groupAvgVector },
    stops: finalStops,
    scheduledEvents: [],
    discoveryBalance,
    fairnessScores,
    fairnessHarmonyIndex,
    replanCount: 0,
    lastReplanReason: null,
    createdAt: new Date().toISOString(),
  };
}

export function computeDiscoveryBalance(stops: JourneyStopData[]) {
  const active = stops.filter((s) => s.status !== "skipped");
  return {
    matchCount: active.filter((s) => s.role === "match" || s.role === "your_moment" || s.role === "crossroads").length,
    signatureCount: active.filter((s) => s.role === "signature").length,
    hiddenGemCount: active.filter((s) => s.role === "hidden_gem" || s.role === "shared_discovery").length,
    breakCount: active.filter((s) => s.role === "break").length,
  };
}

/**
 * Dynamic Replanning Engine (Living Context):
 * Preserves ALL completed stops verbatim, enforces ALL active hard constraints,
 * supports all 16 living-context triggers, and provides a preview diff before committing.
 */
export function previewDynamicReplan(
  journey: JourneyData,
  input: DynamicReplanInput
): { proposedJourney: JourneyData; preview: ReplanPreviewSummary } {
  const completed = journey.stops.filter((s) => s.status === "completed");
  const skipped = journey.stops.filter((s) => s.status === "skipped");
  let remaining = journey.stops.filter((s) => s.status === "current" || s.status === "upcoming");

  const prevRemainingIds = new Set(remaining.map((s) => s.stopId));
  const usedIds = new Set([
    ...journey.stops.map((s) => s.stopId),
    ...(journey.completedHistoryStopIds ?? []),
  ]);

  let reason = "";
  let newAvail = journey.availableMinutes;
  let newVisitMode: VisitMode = journey.visitMode ?? "first_time_highlights";
  let newPreferredDepth: ContentDepthLevel = journey.preferredContentDepth ?? "explore";
  let newAccessibility: AccessibilityPrefs = { ...journey.accessibility };
  const replanNotices: FeasibilityNotice[] = [...(journey.feasibilityNotices ?? [])];
  let scheduledEvents: ScheduledJourneyEvent[] = [...(journey.scheduledEvents ?? [])];

  // Update mutable preferences/constraints from trigger BEFORE filtering pool
  if (input.trigger === "accessible_route") {
    newAccessibility = {
      ...newAccessibility,
      wheelchairFriendly: true,
      avoidStairs: true,
      stepFreeRequired: true,
      reducedWalking: true,
    };
  } else if (input.trigger === "change_walking_pace" && input.newWalkingPace) {
    newAccessibility = {
      ...newAccessibility,
      walkingPace: input.newWalkingPace,
      reducedWalking: input.newWalkingPace === "gentle" ? true : newAccessibility.reducedWalking,
    };
  } else if (input.trigger === "tired" || input.trigger === "getting_tired" || input.trigger === "child_tired") {
    newAccessibility = {
      ...newAccessibility,
      walkingPace: "gentle",
      reducedWalking: true,
    };
  } else if (input.trigger === "change_visit_mode" && input.newVisitMode) {
    newVisitMode = input.newVisitMode;
  } else if (input.trigger === "learn_more") {
    newPreferredDepth = input.newContentDepth ?? "deep_dive";
  } else if (input.trigger === "less_time") {
    newAvail = Math.max(15, Math.min(480, input.newAvailableMinutes ?? Math.max(15, journey.availableMinutes - 45)));
  } else if (input.trigger === "more_time") {
    newAvail = Math.max(15, Math.min(480, input.newAvailableMinutes ?? Math.min(480, journey.availableMinutes + 45)));
  }

  const effectiveConstraints = resolveEffectiveConstraints({
    accessibility: newAccessibility,
    members: journey.members,
    availableMinutes: newAvail,
    visitMode: newVisitMode,
  });

  const { eligible: eligiblePool, notices: filterNotices } = filterByHardConstraints(
    MUSEUM_STOPS,
    effectiveConstraints
  );
  const eligibleIdSet = new Set(eligiblePool.map((s) => s.id));

  for (const n of filterNotices) {
    if (!replanNotices.some((existing) => existing.code === n.code)) {
      replanNotices.push(n);
    }
  }

  const completedHistorySet = new Set(journey.completedHistoryStopIds ?? []);

  const scoreCandidate = (stop: MuseumStopData) =>
    computeStopUtility({
      stop,
      members: journey.members,
      groupAvgVector: journey.evolvedVector,
      visitMode: newVisitMode,
      visitorContext: journey.visitorContext,
      isReturning: journey.previousVisits > 0 || completedHistorySet.size > 0 || newVisitMode === "returning_visitor",
      completedHistoryIds: completedHistorySet,
      prevStop: completed.length > 0 ? completed[completed.length - 1].stop : null,
      constraints: effectiveConstraints,
      accessibility: newAccessibility,
    });

  const makeJourneyStop = (
    stop: MuseumStopData,
    role: JourneyStopData["role"],
    why: string,
    assignedToMember: string | null = null
  ): JourneyStopData => ({
    stopId: stop.id,
    order: 0,
    role,
    assignedToMember,
    whyRecommended: why,
    walkingMinutesFromPrev: 4,
    estimatedMinutes: computeAdaptedDwellMinutes(stop, newAvail, newVisitMode, effectiveConstraints.walkingPace),
    status: "upcoming",
    fascinated: false,
    deepDiveOpened: false,
    lookUpDone: false,
    stop,
    memberPerspectives: buildMemberPerspectives(stop, journey.members, newAccessibility, newPreferredDepth),
    directionsFromPrev: buildDirectionsFromPrev(null, stop, journey.entryGate, newAccessibility),
    utilityBreakdown: scoreCandidate(stop),
  });

  // Always enforce active hard accessibility constraints on remaining stops
  if (effectiveConstraints.stepFreeRequired) {
    remaining = remaining.filter((js) => eligibleIdSet.has(js.stopId));
  }

  if (input.trigger === "tired" || input.trigger === "getting_tired" || input.trigger === "need_break") {
    const restStop =
      eligiblePool.find((s) => s.id === "land-of-egypt-gardens" && !usedIds.has(s.id)) ??
      eligiblePool.find((s) => s.id === "glass-court-bazaar" && !usedIds.has(s.id)) ??
      eligiblePool.find((s) => s.restAndFatigue?.isRestStop && s.verification?.seatingVerified);

    if (restStop) {
      remaining = remaining.filter((s) => s.stopId !== restStop.id);
      const trimmed =
        input.trigger === "need_break"
          ? remaining
          : remaining
              .filter((s) => s.stop.restAndFatigue?.physicalExertion !== "high" || remaining.length <= 2)
              .slice(0, Math.max(1, remaining.length - 1));
      remaining = [
        makeJourneyStop(
          restStop,
          "break",
          `Added via Dynamic Replan (${input.trigger.replace(/_/g, " ")}): Verified shaded seating & gentle pace right next.`
        ),
        ...trimmed,
      ];
    } else if (remaining.length > 1) {
      remaining = remaining.slice(0, remaining.length - 1);
    }
    reason =
      input.trigger === "need_break"
        ? "Inserted the nearest verified rest stop right next while preserving your remaining highlights."
        : "Inserted a shaded rest stop, switched to a gentle walking pace, and lightened remaining exertion.";
  } else if (input.trigger === "child_tired") {
    const restStop =
      eligiblePool.find((s) => s.id === "land-of-egypt-gardens") ??
      eligiblePool.find((s) => s.id === "glass-court-bazaar");

    remaining = remaining.filter(
      (s) => s.stop.restAndFatigue?.physicalExertion !== "high" && s.stopId !== restStop?.id
    );
    if (remaining.length > 2) {
      remaining = remaining.slice(0, 2);
    }
    if (restStop) {
      remaining = [
        makeJourneyStop(
          restStop,
          "break",
          "Added via Dynamic Replan (Child Tired): Calm outdoor shade and seating so young explorers can recharge."
        ),
        ...remaining,
      ];
    }
    reason = "Inserted a family-friendly rest pause and trimmed longer high-exertion stops to keep energy comfortable.";
  } else if (input.trigger === "hungry" || input.trigger === "want_to_eat") {
    const foodStop =
      eligiblePool.find((s) => s.id === "fine-dining-terrace" && !usedIds.has(s.id)) ??
      eligiblePool.find((s) => s.id === "glass-court-bazaar" && !usedIds.has(s.id)) ??
      eligiblePool.find((s) => s.category === "dining")!;

    if (foodStop) {
      remaining = remaining.filter((s) => s.stopId !== foodStop.id);
      remaining = [
        makeJourneyStop(foodStop, "break", "Added via Dynamic Replan (Dining): Refreshments and seating moved right up next."),
        ...remaining,
      ];
      reason = `Moved ${foodStop.name} to your very next stop so you can eat and recharge immediately.`;
    }
  } else if (input.trigger === "less_time") {
    const completedMinutes = completed.reduce((sum, s) => sum + s.walkingMinutesFromPrev + s.estimatedMinutes, 0);
    const remainingBudget = Math.max(15, newAvail - completedMinutes);

    const prioritized = [...remaining].sort((a, b) => {
      const score = (s: JourneyStopData) =>
        (s.role === "break" && effectiveConstraints.essentialRests ? 10 : 0) +
        (s.stop.isSignature ? 1.5 : 0) +
        (s.role === "your_moment" ? 1.2 : 0) +
        scoreCandidate(s.stop).totalUtility;
      return score(b) - score(a);
    });

    const kept: JourneyStopData[] = [];
    let usedRem = 0;
    for (const item of prioritized) {
      const dwell = computeAdaptedDwellMinutes(item.stop, remainingBudget, newVisitMode, effectiveConstraints.walkingPace);
      const walk = computeWalkingMinutes(kept.length > 0 ? kept[kept.length - 1].stop : null, item.stop, effectiveConstraints);
      if (kept.length === 0 || usedRem + walk + dwell <= remainingBudget) {
        kept.push({ ...item, estimatedMinutes: Math.min(dwell, Math.max(6, remainingBudget - walk)) });
        usedRem += walk + dwell;
      }
    }

    remaining = kept.sort((a, b) => spatialOrderScore(a.stop) - spatialOrderScore(b.stop));
    reason = `Compressed remaining stops to fit ${newAvail} minutes total while preserving completed stops and top highlights.`;
  } else if (input.trigger === "more_time") {
    const extra = eligiblePool
      .filter((s) => !usedIds.has(s.id) && s.category !== "dining")
      .sort((a, b) => scoreCandidate(b).totalUtility - scoreCandidate(a).totalUtility)[0];
    if (extra) {
      remaining.push(
        makeJourneyStop(
          extra,
          extra.isHiddenGem ? "hidden_gem" : "match",
          "Added via Dynamic Replan (More Time): High-utility unvisited stop matching your evolving Visual DNA."
        )
      );
      reason = `Added ${extra.name} to make the most of your extra time (${newAvail} min total).`;
    } else {
      reason = "Extended your dwell pace across remaining galleries so you can explore unhurriedly.";
    }
  } else if (input.trigger === "surprise_me" || input.trigger === "something_different") {
    const surprise =
      eligiblePool
        .filter((s) => !usedIds.has(s.id) && s.isHiddenGem)
        .sort((a, b) => scoreCandidate(b).totalUtility - scoreCandidate(a).totalUtility)[0] ??
      eligiblePool.filter((s) => !usedIds.has(s.id) && s.category !== "dining")[0];
    if (surprise && remaining.length > 0) {
      const targetIdx = remaining.length - 1;
      remaining[targetIdx] = makeJourneyStop(
        surprise,
        journey.mode === "group" ? "shared_discovery" : "hidden_gem",
        "Added via Dynamic Replan (Something Different): Fresh GEM discovery chosen to spark a new perspective."
      );
      reason = `Swapped in a fresh discovery: ${surprise.name}.`;
    } else {
      reason = "Your route already includes our top available hidden gems!";
    }
  } else if (input.trigger === "avoid_crowds") {
    const lowCrowdPool = eligiblePool.filter((s) => !usedIds.has(s.id) && s.simulatedCrowdLevel === "low");
    let replaced = 0;
    remaining = remaining.map((js) => {
      if (js.stop.simulatedCrowdLevel === "busy" && lowCrowdPool.length > 0) {
        const alt = lowCrowdPool.shift()!;
        replaced++;
        return makeJourneyStop(
          alt,
          alt.isHiddenGem ? "hidden_gem" : "match",
          "Swapped via Avoid Crowds (Simulated Crowd Data): Calmer gallery honoring all active constraints."
        );
      }
      return js;
    });
    reason =
      replaced > 0
        ? `Rerouted ${replaced} busier stop(s) to calmer galleries (based on simulated crowd indicators).`
        : "Your remaining stops are already among the calmer zones on the route.";
  } else if (input.trigger === "learn_more") {
    remaining = remaining.map((js) => ({
      ...js,
      memberPerspectives: buildMemberPerspectives(js.stop, journey.members, newAccessibility, newPreferredDepth),
    }));
    const scholarlyExtra = eligiblePool
      .filter((s) => !usedIds.has(s.id) && (s.thematicTags?.includes("academic") || s.isHiddenGem))
      .sort((a, b) => scoreCandidate(b).totalUtility - scoreCandidate(a).totalUtility)[0];
    if (scholarlyExtra && remaining.length < 5) {
      remaining.push(
        makeJourneyStop(
          scholarlyExtra,
          "hidden_gem",
          "Added via Learn More: Deeper cultural stop paired with scholarly Deep Dive perspectives."
        )
      );
    }
    reason = `Upgraded remaining stops to ${newPreferredDepth.replace(/_/g, " ")} depth for richer historical context.`;
  } else if (input.trigger === "change_walking_pace") {
    const paceLabel = effectiveConstraints.walkingPace;
    if (paceLabel === "gentle" && remaining.length > 3) {
      remaining = remaining.filter((s, idx) => idx < 3 || s.role === "break");
    }
    reason = `Adjusted walking pace to ${paceLabel} and recalculated transfer times across remaining stops.`;
  } else if (input.trigger === "accessible_route") {
    const droppedCount = journey.stops.filter(
      (s) => (s.status === "current" || s.status === "upcoming") && !eligibleIdSet.has(s.stopId)
    ).length;
    if (remaining.length === 0) {
      const safeNext = eligiblePool.find((s) => !usedIds.has(s.id) && s.category !== "dining") ?? eligiblePool[0];
      if (safeNext) {
        remaining.push(
          makeJourneyStop(
            safeNext,
            "match",
            "Added via Accessible Route: Verified step-free highlight with level access."
          )
        );
      }
    }
    reason =
      droppedCount > 0
        ? `Activated verified step-free routing and removed ${droppedCount} unverified remaining stop(s).`
        : "Activated verified step-free routing and updated all remaining directions for lift-assisted level access.";
  } else if (input.trigger === "change_visit_mode") {
    const keepSlots = Math.max(1, remaining.length);
    const completedIds = new Set(completed.map((c) => c.stopId));
    const reRanked = eligiblePool
      .filter((s) => !completedIds.has(s.id) && s.category !== "dining" && s.category !== "garden")
      .sort((a, b) => scoreCandidate(b).totalUtility - scoreCandidate(a).totalUtility)
      .slice(0, keepSlots);

    remaining = reRanked
      .sort((a, b) => spatialOrderScore(a) - spatialOrderScore(b))
      .map((s) =>
        makeJourneyStop(
          s,
          s.isHiddenGem ? "hidden_gem" : s.isSignature ? "signature" : "match",
          `Re-selected for ${newVisitMode.replace(/_/g, " ")} visit mode while preserving completed stops.`
        )
      );
    reason = `Switched visit mode to ${newVisitMode.replace(/_/g, " ")} and refreshed remaining stops while preserving completed visits.`;
  } else if (input.trigger === "swap_stop" && input.swapStopId) {
    const idx = remaining.findIndex((s) => s.stopId === input.swapStopId);
    if (idx !== -1) {
      const requested = input.replacementStopId
        ? MUSEUM_STOPS.find((s) => s.id === input.replacementStopId)
        : undefined;

      if (requested && !eligibleIdSet.has(requested.id)) {
        replanNotices.push({
          code: "CONFLICTING_CONSTRAINTS",
          severity: "constraint_conflict",
          message: `Cannot swap in ${requested.name} because it does not satisfy active verified step-free constraints.`,
          practicalAlternative: "Choose a verified step-free stop or confirm on-site access with GEM Visitor Services.",
        });
        reason = `Kept current stop because ${requested.name} violates active verified accessibility constraints.`;
      } else {
        const replacement =
          requested ??
          eligiblePool
            .filter((s) => !usedIds.has(s.id))
            .sort((a, b) => scoreCandidate(b).totalUtility - scoreCandidate(a).totalUtility)[0];

        if (replacement) {
          const oldName = remaining[idx].stop.name;
          remaining[idx] = makeJourneyStop(
            replacement,
            replacement.isHiddenGem ? "hidden_gem" : "match",
            `Swapped in place of ${oldName} at your request.`
          );
          reason = `Replaced ${oldName} with ${replacement.name}.`;
        }
      }
    }
  } else if (input.trigger === "swap_stop" && !input.swapStopId && input.replacementStopId) {
    const toAdd = MUSEUM_STOPS.find((s) => s.id === input.replacementStopId);
    if (toAdd && !eligibleIdSet.has(toAdd.id)) {
      replanNotices.push({
        code: "CONFLICTING_CONSTRAINTS",
        severity: "constraint_conflict",
        message: `Cannot add ${toAdd.name} because it does not meet active verified step-free constraints.`,
        practicalAlternative: "Select a verified step-free stop from the catalog.",
      });
      reason = `Did not add ${toAdd.name} due to active verified step-free constraints.`;
    } else if (toAdd && !usedIds.has(toAdd.id)) {
      remaining.push(
        makeJourneyStop(
          toAdd,
          toAdd.isHiddenGem ? "hidden_gem" : "match",
          "Added to your journey from the interactive 3D museum map."
        )
      );
      reason = `Added ${toAdd.name} to your journey.`;
    } else if (toAdd) {
      reason = `${toAdd.name} is already on your route.`;
    }
  } else if (input.trigger === "add_event" && input.eventId) {
    const evt = GEM_DAILY_EVENTS.find((e) => e.id === input.eventId);
    const linkedStop = evt ? MUSEUM_STOPS.find((s) => s.id === evt.linkedStopId) : undefined;
    const anchorStop = remaining[0]?.stop ?? completed[completed.length - 1]?.stop ?? null;
    const walkToEvent = linkedStop
      ? computeWalkingMinutes(anchorStop, linkedStop, effectiveConstraints, journey.entryGateId ?? journey.entryGate)
      : 6;
    const completedMins = completed.reduce((acc, s) => acc + s.walkingMinutesFromPrev + s.estimatedMinutes, 0);
    const exitBuf = newAvail >= 45 ? 4 : 0;
    const remainingBudget = Math.max(10, newAvail - completedMins - exitBuf);

    const evalRes = evaluateEventScheduleFit({
      eventId: input.eventId,
      currentMinutesFromMidnight: input.currentMinutesFromMidnight ?? 630,
      walkingMinutesToEvent: walkToEvent,
      remainingVisitMinutes: remainingBudget,
      alreadyScheduled: scheduledEvents,
      wheelchairOnly: effectiveConstraints.stepFreeRequired || Boolean(newAccessibility.wheelchairFriendly),
    });

    if (!evalRes.canSchedule || !evalRes.scheduledEvent || !linkedStop) {
      const altHint = evalRes.alternativeEvent
        ? ` Try ${evalRes.alternativeEvent.titleEn} at ${evalRes.alternativeEvent.startTime} instead.`
        : "";
      replanNotices.push({
        code: "CONFLICTING_CONSTRAINTS",
        severity: "constraint_conflict",
        message: `${evalRes.conflictReason ?? "Could not schedule this event."}${altHint}`,
        practicalAlternative: altHint || "Adjust your available time or choose a later session.",
      });
      reason = `${evalRes.conflictReason ?? "Could not schedule this event."}${altHint}`;
    } else {
      const sched = evalRes.scheduledEvent;
      if (!scheduledEvents.some((e) => e.eventId === sched.eventId)) {
        scheduledEvents = [...scheduledEvents, sched].sort((a, b) => a.startMinutes - b.startMinutes);
      }

      const existingIdx = remaining.findIndex((s) => s.stopId === linkedStop.id);
      if (existingIdx !== -1) {
        remaining[existingIdx] = {
          ...remaining[existingIdx],
          estimatedMinutes: sched.durationMinutes,
          scheduledEvent: sched,
          whyRecommended: `Scheduled Experience (${sched.startTime}–${sched.endTime}): ${sched.titleEn} — added to your itinerary (not a live booking).`,
        };
      } else {
        const eventStop: JourneyStopData = {
          ...makeJourneyStop(
            linkedStop,
            "match",
            `Scheduled Experience (${sched.startTime}–${sched.endTime}): ${sched.titleEn} — added to your itinerary (not a live booking).`
          ),
          estimatedMinutes: sched.durationMinutes,
          scheduledEvent: sched,
        };
        // Insert after current stop (or at start if empty) to keep walking order natural
        const insertAt = remaining.length > 0 ? 1 : 0;
        remaining.splice(insertAt, 0, eventStop);
      }
      reason = `Added ${sched.titleEn} (${sched.startTime}–${sched.endTime}) to your itinerary (not a live reservation) and reserved ${sched.durationMinutes} min.`;
    }
  } else if (input.trigger === "event_unavailable" && input.eventId) {
    const removedEvt = scheduledEvents.find((e) => e.eventId === input.eventId);
    const catalogEvt = GEM_DAILY_EVENTS.find((e) => e.id === input.eventId);
    scheduledEvents = scheduledEvents.filter((e) => e.eventId !== input.eventId);
    remaining = remaining.filter((s) => s.scheduledEvent?.eventId !== input.eventId);

    const altCatalog = catalogEvt?.alternativeEventId
      ? GEM_DAILY_EVENTS.find((e) => e.id === catalogEvt.alternativeEventId && e.availability !== "full")
      : GEM_DAILY_EVENTS.find((e) => e.id !== input.eventId && e.availability !== "full");
    const altStop = altCatalog ? MUSEUM_STOPS.find((s) => s.id === altCatalog.linkedStopId) : undefined;

    if (altCatalog && altStop && eligibleIdSet.has(altStop.id)) {
      const altSched = toScheduledJourneyEvent(altCatalog);
      scheduledEvents = [...scheduledEvents, altSched].sort((a, b) => a.startMinutes - b.startMinutes);
      remaining.splice(0, 0, {
        ...makeJourneyStop(
          altStop,
          "match",
          `Alternative Scheduled Experience (${altSched.startTime}–${altSched.endTime}): replaced unavailable ${removedEvt?.titleEn ?? "session"}.`
        ),
        estimatedMinutes: altSched.durationMinutes,
        scheduledEvent: altSched,
      });
      reason = `${removedEvt?.titleEn ?? "Your scheduled event"} became unavailable — switched to ${altSched.titleEn} (${altSched.startTime}–${altSched.endTime}).`;
    } else {
      reason = `${removedEvt?.titleEn ?? "Your scheduled event"} became unavailable and was removed while preserving your remaining route.`;
    }
  } else if (input.trigger === "spent_longer") {
    const extra = Math.max(5, Math.min(60, input.extraMinutes ?? 15));
    // Add extra time to current stop (if present) or tighten remaining budget cleanly
    if (remaining.length > 0) {
      remaining[0] = {
        ...remaining[0],
        estimatedMinutes: remaining[0].estimatedMinutes + extra,
      };
    }
    reason = `Accounted for +${extra} extra minutes here and adjusted remaining stops to protect your visit time and scheduled events.`;
  }

  // Strictly enforce visit time budget + exit walk buffer while protecting completed & scheduled event stops
  {
    const completedMins = completed.reduce((acc, s) => acc + s.walkingMinutesFromPrev + s.estimatedMinutes, 0);
    const resolvedExitGate = resolveAccessGate(journey.exitGateId ?? journey.entryGateId ?? journey.entryGate);
    const exitBuf = newAvail >= 45 ? (effectiveConstraints.stepFreeRequired ? 6 : 4) : 0;
    const effectiveBudget = Math.max(15, newAvail - exitBuf);

    const calcRemainingTotal = (list: JourneyStopData[]) => {
      let sum = completedMins;
      let prevStop = completed.length > 0 ? completed[completed.length - 1].stop : null;
      for (const item of list) {
        sum += computeWalkingMinutes(prevStop, item.stop, effectiveConstraints, journey.entryGateId ?? journey.entryGate) + item.estimatedMinutes;
        prevStop = item.stop;
      }
      return sum;
    };

    // Trim lowest-priority unscheduled optional/upcoming stops first if over budget
    while (remaining.length > 1 && calcRemainingTotal(remaining) > effectiveBudget) {
      // Find lowest-utility removable stop (never drop a scheduled event or break just inserted unless last resort)
      let dropIdx = -1;
      let lowestScore = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const s = remaining[i];
        if (s.scheduledEvent) continue;
        if (input.trigger === "swap_stop" && input.replacementStopId && s.stopId === input.replacementStopId) continue;
        if ((input.trigger === "hungry" || input.trigger === "want_to_eat" || input.trigger === "tired" || input.trigger === "child_tired" || input.trigger === "need_break") && s.role === "break") {
          continue;
        }
        const priorityPenalty = s.stop.isHiddenGem ? -0.25 : s.stop.isSignature ? 0.25 : 0;
        const util = (s.utilityBreakdown?.totalUtility ?? 0.5) + priorityPenalty;
        if (util < lowestScore) {
          lowestScore = util;
          dropIdx = i;
        }
      }
      if (dropIdx === -1) break;
      remaining.splice(dropIdx, 1);
    }

    // If still slightly over budget with remaining stops, compress non-event dwell times modestly (min 8m)
    if (calcRemainingTotal(remaining) > effectiveBudget) {
      for (let i = remaining.length - 1; i >= 0 && calcRemainingTotal(remaining) > effectiveBudget; i--) {
        if (remaining[i].scheduledEvent) continue;
        const excess = calcRemainingTotal(remaining) - effectiveBudget;
        const reducible = Math.max(0, remaining[i].estimatedMinutes - 8);
        const cut = Math.min(excess, reducible);
        if (cut > 0) {
          remaining[i] = { ...remaining[i], estimatedMinutes: remaining[i].estimatedMinutes - cut };
        }
      }
    }
  }

  // Re-index and recalculate walking times & current stop (completed stops stay untouched!)
  const combined = [...completed, ...remaining, ...skipped];
  let totalPlannedMinutes = 0;
  let assignedCurrent = false;

  const updatedStops = combined.map((js, i) => {
    if (js.status === "completed") {
      totalPlannedMinutes += js.walkingMinutesFromPrev + js.estimatedMinutes;
      return {
        ...js,
        order: i + 1,
      };
    }

    const prev = i > 0 ? combined[i - 1].stop : null;
    const walkMin = js.status === "skipped" ? 0 : computeWalkingMinutes(prev, js.stop, effectiveConstraints, journey.entryGateId ?? journey.entryGate);
    if (js.status !== "skipped") {
      totalPlannedMinutes += walkMin + js.estimatedMinutes;
    }

    let status = js.status;
    if (status === "current" || status === "upcoming") {
      if (!assignedCurrent) {
        status = "current";
        assignedCurrent = true;
      } else {
        status = "upcoming";
      }
    }

    return {
      ...js,
      order: i + 1,
      walkingMinutesFromPrev: walkMin,
      status,
      memberPerspectives: buildMemberPerspectives(js.stop, journey.members, newAccessibility, newPreferredDepth),
      directionsFromPrev: buildDirectionsFromPrev(prev, js.stop, journey.entryGate, newAccessibility),
      utilityBreakdown: scoreCandidate(js.stop),
    };
  });

  const discoveryBalance = computeDiscoveryBalance(updatedStops);
  const {
    fairnessScores,
    fairnessHarmonyIndex,
    avgMemberSatisfaction,
    minMemberSatisfaction,
  } = computeGroupFairness(updatedStops, journey.members);

  const newRemainingIds = new Set(
    updatedStops.filter((s) => s.status === "current" || s.status === "upcoming").map((s) => s.stopId)
  );
  const addedStopIds = [...newRemainingIds].filter((id) => !prevRemainingIds.has(id));
  const removedStopIds = [...prevRemainingIds].filter((id) => !newRemainingIds.has(id));
  const preservedCompletedStopIds = completed.map((s) => s.stopId);

  const preview: ReplanPreviewSummary = {
    trigger: input.trigger,
    summary: reason || "Updated your route.",
    addedStopIds,
    removedStopIds,
    preservedCompletedStopIds,
    activeHardConstraints: getActiveHardConstraintLabels(effectiveConstraints),
    feasibilityNotices: replanNotices,
  };

  const proposedJourney: JourneyData = {
    ...journey,
    visitMode: newVisitMode,
    preferredContentDepth: newPreferredDepth,
    accessibility: newAccessibility,
    effectiveConstraints,
    feasibilityNotices: replanNotices,
    avgMemberSatisfaction,
    minMemberSatisfaction,
    availableMinutes: newAvail,
    totalPlannedMinutes,
    stops: updatedStops,
    scheduledEvents,
    discoveryBalance,
    fairnessScores,
    fairnessHarmonyIndex,
    replanCount: journey.replanCount + 1,
    lastReplanReason: reason || "Updated your route.",
  };

  return { proposedJourney, preview };
}

export function applyDynamicReplan(journey: JourneyData, input: DynamicReplanInput): JourneyData {
  return previewDynamicReplan(journey, input).proposedJourney;
}

/**
 * Live Entry Gate Switcher:
 * Re-anchors the journey origin node to a newly chosen GEM Access Gate (pre-arrival or mid-visit),
 * reorders remaining unvisited stops naturally from that gate, and recalculates first-leg walk time,
 * step-free guidance, and Exit Gate return cue.
 */
export function switchJourneyEntryGate(
  journey: JourneyData,
  newGateInput: string,
  exitGateInput?: string | null
): JourneyData {
  const gate = resolveAccessGate(newGateInput);
  const exitGate = resolveAccessGate(exitGateInput ?? gate.id);

  const completed = journey.stops.filter((s) => s.status === "completed");
  const skipped = journey.stops.filter((s) => s.status === "skipped");
  const remaining = journey.stops.filter((s) => s.status === "current" || s.status === "upcoming");

  const reorderedRemaining = [...remaining].sort((a, b) => {
    if (gate.id === "gate-7" && a.stopId === "fine-dining-terrace") return -1;
    if (gate.id === "gate-7" && b.stopId === "fine-dining-terrace") return 1;
    return getGateSpatialOrderScore(a.stop, gate) - getGateSpatialOrderScore(b.stop, gate);
  });

  const combined = [...completed, ...reorderedRemaining, ...skipped];
  let totalPlannedMinutes = 0;
  let assignedCurrent = false;

  const updatedStops = combined.map((js, i) => {
    if (js.status === "completed") {
      totalPlannedMinutes += js.walkingMinutesFromPrev + js.estimatedMinutes;
      return { ...js, order: i + 1 };
    }
    if (js.status === "skipped") {
      return { ...js, order: i + 1, walkingMinutesFromPrev: 0 };
    }

    const prev = i > 0 ? combined[i - 1].stop : null;
    const walkMin = computeWalkingMinutes(prev, js.stop, journey.effectiveConstraints, gate.id);
    totalPlannedMinutes += walkMin + js.estimatedMinutes;
    const status: JourneyStopData["status"] = !assignedCurrent ? "current" : "upcoming";
    assignedCurrent = true;

    return {
      ...js,
      order: i + 1,
      walkingMinutesFromPrev: walkMin,
      status,
      directionsFromPrev: buildDirectionsFromPrev(prev, js.stop, gate.id, journey.accessibility),
    };
  });

  return {
    ...journey,
    entryGate: gate.shortLabelEn,
    entryGateId: gate.id,
    exitGateId: exitGate.id,
    exitGateCue: exitGate.exitReturnCueEn,
    stops: updatedStops,
    totalPlannedMinutes,
    replanCount: journey.replanCount + 1,
    lastReplanReason: `Re-anchored arrival to ${gate.shortLabelEn} — recalculated first-leg walk and campus order.`,
  };
}

/**
 * Evolve Visual DNA gently based on voluntary stop interactions,
 * returning an honest explanation and an optional (consent-required) suggestion.
 */
export function applyStopInteraction(
  journey: JourneyData,
  stopId: string,
  action: "complete" | "skip" | "fascinated" | "deep_dive" | "lookup_done"
): {
  journey: JourneyData;
  dnaShiftNote: string | null;
  optionalSuggestion: { suggestedStopId: string; suggestedStopName: string; reason: string } | null;
} {
  const target = journey.stops.find((s) => s.stopId === stopId);
  if (!target) {
    return { journey, dnaShiftNote: null, optionalSuggestion: null };
  }

  const evolvedVector: DnaVector = { ...journey.evolvedVector };
  let dnaShiftNote: string | null = null;
  let optionalSuggestion: { suggestedStopId: string; suggestedStopName: string; reason: string } | null = null;

  if (action === "fascinated" || action === "deep_dive") {
    const lr = action === "fascinated" ? 0.16 : 0.08;
    let biggestGainDim: DnaDimensionKey = "mystery";
    let biggestGain = 0;

    for (const dim of DNA_DIMENSIONS) {
      const delta = (target.stop.vector[dim] - evolvedVector[dim]) * lr;
      evolvedVector[dim] = Math.max(0.08, Math.min(0.98, Number((evolvedVector[dim] + delta).toFixed(3))));
      if (delta > biggestGain) {
        biggestGain = delta;
        biggestGainDim = dim;
      }
    }

    if (biggestGain > 0.015) {
      const dimName = DIMENSION_LABELS[biggestGainDim].en;
      dnaShiftNote = `Your Visual DNA gently evolved toward ${dimName} after exploring ${target.stop.name}.`;

      const usedIds = new Set(journey.stops.map((s) => s.stopId));
      const { eligible } = filterByHardConstraints(MUSEUM_STOPS, journey.effectiveConstraints);
      const candidate = eligible
        .filter((s) => !usedIds.has(s.id) && s.category !== "dining")
        .sort((a, b) => b.vector[biggestGainDim] - a.vector[biggestGainDim])[0];

      if (candidate && candidate.vector[biggestGainDim] >= 0.72) {
        optionalSuggestion = {
          suggestedStopId: candidate.id,
          suggestedStopName: candidate.name,
          reason: `Since ${dimName} caught your eye, you might love ${candidate.name} — tap to add or keep your current route.`,
        };
      }
    }
  }

  let advancedCurrent = false;
  const updatedStops = journey.stops.map((js) => {
    if (js.stopId === stopId) {
      if (action === "complete") return { ...js, status: "completed" as const };
      if (action === "skip") return { ...js, status: "skipped" as const };
      if (action === "fascinated") return { ...js, fascinated: !js.fascinated };
      if (action === "deep_dive") return { ...js, deepDiveOpened: true };
      if (action === "lookup_done") return { ...js, lookUpDone: true };
    }
    return js;
  });

  const finalStops = updatedStops.map((js) => {
    if ((action === "complete" || action === "skip") && !advancedCurrent && js.status === "upcoming") {
      advancedCurrent = true;
      return { ...js, status: "current" as const };
    }
    return js;
  });

  const updatedJourney: JourneyData = {
    ...journey,
    evolvedVector,
    stops: finalStops,
    discoveryBalance: computeDiscoveryBalance(finalStops),
  };

  return { journey: updatedJourney, dnaShiftNote, optionalSuggestion };
}

export function buildMosaicKeepsake(journey: JourneyData, chapterTwoCode: string) {
  const discoveredStops = journey.stops
    .filter((s) => s.status === "completed" || s.fascinated || s.lookUpDone || s.status === "current")
    .map((s) => ({
      stopId: s.stopId,
      name: s.stop.name,
      zone: s.stop.zone,
      role: s.role,
      imageUrl: s.stop.imageUrl,
      fascinated: s.fascinated,
    }));

  const sparkedInterests: string[] = [];
  for (const dim of DNA_DIMENSIONS) {
    const delta = journey.evolvedVector[dim] - journey.initialVector[dim];
    if (delta >= 0.025) {
      sparkedInterests.push(`${DIMENSION_LABELS[dim].en} (+${Math.round(delta * 100)}%)`);
    }
  }
  if (sparkedInterests.length === 0) {
    const top2 = [...DNA_DIMENSIONS].sort((a, b) => journey.evolvedVector[b] - journey.evolvedVector[a]).slice(0, 2);
    sparkedInterests.push(...top2.map((d) => `${DIMENSION_LABELS[d].en} (Core Affinity)`));
  }

  const archetype = deriveArchetype(journey.evolvedVector, false);
  const visitedIds = new Set(journey.stops.filter((s) => s.status === "completed").map((s) => s.stopId));
  const nextChapterStop = MUSEUM_STOPS.find((s) => !visitedIds.has(s.id) && s.category !== "dining");

  return {
    journeyId: journey.id,
    visitorTitle: journey.members[0]?.title || archetype.title,
    narrativeTitle: journey.narrativeThread.title,
    discoveredStops,
    initialVector: journey.initialVector,
    evolvedVector: journey.evolvedVector,
    sparkedInterests,
    chapterTwoCode,
    chapterTwoTeaser: nextChapterStop
      ? `Your story at GEM isn't finished — scan or enter ${chapterTwoCode} on your next visit to begin Chapter 2 at ${nextChapterStop.name}.`
      : `Scan or enter ${chapterTwoCode} on your next visit to unlock a fresh Chapter 2 perspective across GEM.`,
    completionCount: journey.stops.filter((s) => s.status === "completed").length,
    totalStops: journey.stops.filter((s) => s.status !== "skipped").length,
    generatedAt: new Date().toISOString(),
  };
}
