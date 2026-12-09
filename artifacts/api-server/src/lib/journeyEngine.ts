import {
  DNA_DIMENSIONS,
  DIMENSION_LABELS,
  MUSEUM_STOPS,
  type DnaDimensionKey,
  type DnaVector,
  type MuseumStopData,
} from "./gemData";
import { deriveArchetype } from "./dnaEngine";

export interface AccessibilityPrefs {
  wheelchairFriendly: boolean;
  avoidStairs: boolean;
  audioFirst: boolean;
  sensoryFriendly: boolean;
  childFriendly: boolean;
}

export interface GroupMember {
  name: string;
  ageGroup: "child" | "teen" | "adult" | "senior";
  profileId?: string | null;
  vector: DnaVector;
  title: string;
}

export interface MemberPerspectiveData {
  memberName: string;
  dimension: DnaDimensionKey;
  angleTitle: string;
  story: string;
  deepDive: string;
  audioScript: string;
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
}

export interface MemberFairnessData {
  memberName: string;
  satisfactionScore: number;
  dedicatedMoments: number;
  crossroadsMatches: number;
}

export interface JourneyData {
  id: string;
  mode: "solo" | "group";
  entryGate: string;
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
  let dot = 0;
  let normV = 0;
  let normS = 0;
  for (const d of DNA_DIMENSIONS) {
    dot += visitor[d] * stop[d];
    normV += visitor[d] * visitor[d];
    normS += stop[d] * stop[d];
  }
  if (normV === 0 || normS === 0) return 0.5;
  return Number((dot / (Math.sqrt(normV) * Math.sqrt(normS))).toFixed(3));
}

export function topDimensionOf(vector: DnaVector): DnaDimensionKey {
  return [...DNA_DIMENSIONS].sort((a, b) => vector[b] - vector[a])[0];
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
  for (const m of members) {
    for (const d of DNA_DIMENSIONS) {
      avg[d] += m.vector[d] / members.length;
    }
  }
  for (const d of DNA_DIMENSIONS) {
    avg[d] = Number(avg[d].toFixed(3));
  }
  return avg;
}

/** Build tailored perspective lenses for every member standing at a stop */
export function buildMemberPerspectives(
  stop: MuseumStopData,
  members: GroupMember[],
  childFriendly: boolean
): MemberPerspectiveData[] {
  return members.map((m) => {
    const dim = topDimensionOf(m.vector);
    const lens = stop.lenses.find((l) => l.dimension === dim) ?? stop.lenses[0];
    const useChild = childFriendly || m.ageGroup === "child";
    return {
      memberName: m.name,
      dimension: lens.dimension,
      angleTitle: useChild ? `${lens.angleTitle} (Young Explorer)` : lens.angleTitle,
      story: useChild ? stop.childFriendlyStory : lens.story,
      deepDive: lens.deepDive,
      audioScript: useChild ? `${stop.name}. ${stop.childFriendlyStory}` : lens.audioScript,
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

function computeWalkingMinutes(a: MuseumStopData | null, b: MuseumStopData, accessibility: AccessibilityPrefs): number {
  if (!a) return 4; // From entrance gate to first stop
  const dist = Math.hypot(a.mapX - b.mapX, a.mapY - b.mapY);
  const baseMin = Math.max(2, Math.min(10, Math.round(dist * 0.28)));
  return accessibility.wheelchairFriendly || accessibility.avoidStairs ? baseMin + 2 : baseMin;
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
  const stepFree = accessibility.wheelchairFriendly || accessibility.avoidStairs;

  if (!prev) {
    const gateIntro =
      entryGate.includes("7")
        ? `Enter through ${entryGate} on the southern campus side and follow the paved terrace walkway north toward the Entrance Courtyard.`
        : entryGate.includes("3") || entryGate.includes("4") || entryGate.includes("5") || entryGate.includes("6")
          ? `Walk west from ${entryGate} (P1 / EGOTH parking) along the shaded pedestrian promenade to the Ticketing Building.`
          : `From ${entryGate}, walk straight west toward the Ticketing Building and pass through visitor security into the Entrance Courtyard.`;

    const toFirst =
      next.id === "hanging-obelisk"
        ? "Continue straight into the open Entrance Courtyard — the suspended red granite Hanging Obelisk rises directly ahead."
        : next.id === "grand-hall-ramses"
          ? "Cross the Entrance Courtyard past the Hanging Obelisk and enter the soaring triangular Glass Facade into the Grand Hall."
          : `Cross the Entrance Courtyard into the main campus spine and follow signage toward ${next.zone}.`;

    return {
      summary: `From ${entryGate} to ${next.name}`,
      steps: [gateIntro, toFirst, `Landmark check: ${next.wayfindingLandmark}.`],
      floorChange: next.floorLevel.includes("Upper") ? "Ground Level → Upper Gallery Level" : null,
      accessibleRouteNote: stepFree
        ? "Step-free paved promenade and wide security lanes from the gate; panoramic elevators sit on both flanks of the Grand Hall."
        : "Wide shaded outdoor walkways lead straight into the climate-controlled Grand Hall.",
      signageCue: `Follow signs: Ticketing → Entrance Courtyard → ${next.zone}`,
    };
  }

  const sameZone = prev.zone === next.zone;
  const goingUp = !prev.floorLevel.includes("Upper") && next.floorLevel.includes("Upper");
  const goingDown = prev.floorLevel.includes("Upper") && !next.floorLevel.includes("Upper");
  const floorChange = goingUp
    ? `${prev.floorLevel} → ${next.floorLevel}`
    : goingDown
      ? `${prev.floorLevel} → ${next.floorLevel}`
      : null;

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
        ? "Take the step-free panoramic elevators on either flank of the Grand Staircase to view each chronological landing comfortably."
        : "Ascend via the central travelators or stepped terraces through the 4 royal sculpture sections."
    );
  } else if (next.id === "khufu-boats-museum") {
    if (goingDown) {
      steps.push(
        stepFree
          ? "Take the Upper Gallery elevators down to the Grand Hall ground level."
          : "Descend the north escalators or Grand Staircase travelators back to the Grand Hall."
      );
    }
    steps.push("Head north-west from the Grand Hall through the Cultural Commercial Building [CCB] & Glass Court.");
    steps.push("Cross the shaded outdoor Courtyard directly to the dedicated Khufu's Boats Museum pavilion on your west side.");
  } else if (next.id === "fine-dining-terrace") {
    if (goingDown) {
      steps.push("Take the south-wing elevators down from the Upper Galleries toward the Southern Terrace.");
    }
    steps.push("Follow 'Fine Dining / Gate 7' signs along the southern edge of the Museum Building [MU] overlooking the Giza plateau.");
  } else if (next.id === "land-of-egypt-gardens" || next.id === "children-museum") {
    if (goingDown) {
      steps.push("Descend to Ground Level via the west-wing elevators or escalators.");
    }
    steps.push("Exit the west side of the Museum Building [MU] toward the Children's Park and shaded Land of Egypt Gardens.");
  } else if (next.id === "hololens-immersion" || next.id === "glass-court-bazaar") {
    if (goingDown) {
      steps.push("Descend to the Grand Hall atrium level via the panoramic elevators or escalators.");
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
          ? "Take the Grand Staircase panoramic elevators up to the Upper Gallery Level."
          : "Ascend the Grand Staircase travelators to the Upper Gallery Level."
      );
    } else if (goingDown) {
      steps.push("Take the elevators or escalators down to Ground Level.");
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
        ? "Step-free panoramic elevators are available at every level change — zero stairs required."
        : "Fully step-free, wide level corridor with seating benches along the way."
      : "Direct pedestrian route with escalators, elevators, and shaded rest benches available.",
    signageCue: `Follow signs: ${next.zone} → ${next.name}`,
  };
}

/** Order stops smoothly from Entry Courtyard -> Grand Hall -> Museum Building -> West Pavilions -> Gardens/Dining */
function spatialOrderScore(stop: MuseumStopData): number {
  const orderMap: Record<string, number> = {
    "hanging-obelisk": 1,
    "grand-hall-ramses": 2,
    "grand-staircase": 3,
    "giza-panoramic-window": 4,
    "tutankhamun-galleries": 5,
    "royal-regalia-treasury": 6,
    "daily-life-ostraca": 7,
    "senet-afterlife-mysteries": 8,
    "khufu-boats-museum": 9,
    "hololens-immersion": 10,
    "children-museum": 11,
    "conservation-center-overlook": 12,
    "land-of-egypt-gardens": 13,
    "fine-dining-terrace": 14,
    "glass-court-bazaar": 15,
  };
  return orderMap[stop.id] ?? 10;
}

export function computeGroupFairness(
  stops: JourneyStopData[],
  members: GroupMember[]
): { fairnessScores: MemberFairnessData[]; fairnessHarmonyIndex: number } {
  const nonBreakStops = stops.filter((s) => s.status !== "skipped" && s.role !== "break");
  const scores: MemberFairnessData[] = members.map((m) => {
    const affinities = nonBreakStops.map((js) => computeAffinity(m.vector, js.stop.vector));
    const avgAff = affinities.length > 0 ? affinities.reduce((a, b) => a + b, 0) / affinities.length : 0.75;
    const dedicatedMoments = nonBreakStops.filter((js) => js.assignedToMember === m.name).length;
    const crossroadsMatches = nonBreakStops.filter(
      (js) => js.role === "crossroads" || js.role === "shared_discovery"
    ).length;

    const satisfactionScore = Math.min(
      99,
      Math.round(avgAff * 82 + Math.min(2, dedicatedMoments) * 7 + Math.min(2, crossroadsMatches) * 3)
    );

    return {
      memberName: m.name,
      satisfactionScore,
      dedicatedMoments,
      crossroadsMatches,
    };
  });

  if (scores.length <= 1) {
    return {
      fairnessScores: scores,
      fairnessHarmonyIndex: scores[0]?.satisfactionScore ?? 92,
    };
  }

  const mean = scores.reduce((s, x) => s + x.satisfactionScore, 0) / scores.length;
  const maxGap = Math.max(...scores.map((x) => x.satisfactionScore)) - Math.min(...scores.map((x) => x.satisfactionScore));
  const harmony = Math.max(60, Math.min(99, Math.round(mean - maxGap * 0.35)));
  return { fairnessScores: scores, fairnessHarmonyIndex: harmony };
}

export function generateJourneyPlan(params: {
  id: string;
  mode: "solo" | "group";
  members: GroupMember[];
  availableMinutes: number;
  entryGate: string;
  previousVisits: number;
  accessibility: AccessibilityPrefs;
  includeDining: boolean;
  chapterTwoFromCode?: string | null;
}): JourneyData {
  const {
    id,
    mode,
    members,
    availableMinutes,
    entryGate,
    previousVisits,
    accessibility,
    includeDining,
    chapterTwoFromCode,
  } = params;

  const isGroup = mode === "group" && members.length > 1;
  const groupAvgVector = averageVectors(members);
  const topDim = topDimensionOf(groupAvgVector);

  // Filter candidate stops by accessibility if needed
  const candidates = MUSEUM_STOPS.filter((s) => {
    if (accessibility.wheelchairFriendly && !s.accessibility.wheelchairFriendly) return false;
    return true;
  });

  const targetStopCount =
    availableMinutes <= 90 ? 4 : availableMinutes <= 150 ? 6 : availableMinutes <= 240 ? 8 : 10;

  const selected: {
    stop: MuseumStopData;
    role: JourneyStopData["role"];
    assignedToMember: string | null;
    whyRecommended: string;
  }[] = [];

  const pickedIds = new Set<string>();

  const pickStop = (
    stop: MuseumStopData,
    role: JourneyStopData["role"],
    assignedToMember: string | null,
    whyRecommended: string
  ) => {
    if (pickedIds.has(stop.id)) return;
    pickedIds.add(stop.id);
    selected.push({ stop, role, assignedToMember, whyRecommended });
  };

  // 1. Always start with a signature anchor unless returning visitor / Chapter 2
  const isReturning = previousVisits > 0 || Boolean(chapterTwoFromCode);

  if (!isReturning) {
    const grandHall = candidates.find((s) => s.id === "grand-hall-ramses");
    if (grandHall) {
      pickStop(
        grandHall,
        isGroup ? "crossroads" : "signature",
        null,
        isGroup
          ? "Crossroads Welcome: GEM's monumental Grand Hall unites the entire group right after entry."
          : "GEM Signature Anchor: Every first-time journey begins beneath Ramses II in the sunlit Grand Hall."
      );
    }

    const tut = candidates.find((s) => s.id === "tutankhamun-galleries");
    if (tut) {
      pickStop(
        tut,
        isGroup ? "crossroads" : "signature",
        null,
        isGroup
          ? "Crossroads Signature: The complete Tutankhamun collection speaks to every explorer's lens—gold, mystery, and a young king's story."
          : "Essential GEM Signature: The world's first complete presentation of Tutankhamun's tomb."
      );
    }
  } else {
    // Returning visitor / Chapter 2 prioritizes Hidden Gems & deeper stops first
    const obelisk = candidates.find((s) => s.id === "hanging-obelisk");
    if (obelisk) {
      pickStop(
        obelisk,
        "match",
        null,
        chapterTwoFromCode
          ? `Chapter 2 Opening (${chapterTwoFromCode}): Starting fresh with architectural perspectives you haven't explored yet.`
          : "Returning Explorer Opening: Fresh architectural focus in the Entrance Courtyard."
      );
    }
  }

  // 2. Family / Child-friendly anchor if child is present
  const hasChild = accessibility.childFriendly || members.some((m) => m.ageGroup === "child");
  if (hasChild) {
    const kidsStop = candidates.find((s) => s.id === "children-museum");
    if (kidsStop) {
      const childMember = members.find((m) => m.ageGroup === "child");
      pickStop(
        kidsStop,
        isGroup ? "your_moment" : "match",
        childMember ? childMember.name : null,
        "Family & Young Explorer Highlight: Hands-on ancient puzzles and tactile discovery built for kids and families."
      );
    }
  }

  // 3. Sensory-friendly quiet garden anchor if requested
  if (accessibility.sensoryFriendly) {
    const garden = candidates.find((s) => s.id === "land-of-egypt-gardens");
    if (garden) {
      pickStop(
        garden,
        "break",
        null,
        "Sensory-Friendly Pause: Shaded native flora and quiet open walkways to recharge between galleries."
      );
    }
  }

  // 4. Dining / Break stop if requested or visit >= 150 mins
  if (includeDining || availableMinutes >= 150) {
    const diningStop =
      candidates.find((s) => s.id === (availableMinutes >= 180 ? "fine-dining-terrace" : "glass-court-bazaar")) ??
      candidates.find((s) => s.category === "dining");
    if (diningStop) {
      pickStop(
        diningStop,
        "break",
        null,
        "Scheduled Recharge: Timed break for refreshments and conversation before the second half of your visit."
      );
    }
  }

  // 5. Core Personalization: Group Fairness-Aware Harmony vs Solo Discovery Balance
  const contentCandidates = candidates.filter(
    (s) => !pickedIds.has(s.id) && s.category !== "dining" && s.category !== "garden"
  );

  if (isGroup) {
    // Round-robin "Your Moment" stops so EVERY member gets dedicated representation
    for (const member of members) {
      if (selected.length >= targetStopCount - 1) break;
      const memberBest = [...contentCandidates]
        .filter((s) => !pickedIds.has(s.id))
        .sort((a, b) => computeAffinity(member.vector, b.vector) - computeAffinity(member.vector, a.vector))[0];

      if (memberBest) {
        const mDim = DIMENSION_LABELS[topDimensionOf(member.vector)].en;
        pickStop(
          memberBest,
          "your_moment",
          member.name,
          `Your Moment for ${member.name}: Strongest match for ${member.name}'s pull toward ${mDim}, while everyone else gets their own tailored lens here.`
        );
      }
    }

    // Add a "Shared Discovery" (Hidden Gem) for the whole group
    const hiddenGem = contentCandidates
      .filter((s) => !pickedIds.has(s.id) && s.isHiddenGem)
      .sort((a, b) => computeAffinity(groupAvgVector, b.vector) - computeAffinity(groupAvgVector, a.vector))[0];
    if (hiddenGem && selected.length < targetStopCount) {
      pickStop(
        hiddenGem,
        "shared_discovery",
        null,
        "Shared Discovery (Hidden Gem): A quieter surprise chosen to spark a brand-new conversation across the whole group."
      );
    }

    // Fill remaining slots with highest minimum-satisfaction Crossroads stops
    while (selected.length < targetStopCount) {
      const nextCrossroads = contentCandidates
        .filter((s) => !pickedIds.has(s.id))
        .sort((a, b) => {
          const minA = Math.min(...members.map((m) => computeAffinity(m.vector, a.vector)));
          const minB = Math.min(...members.map((m) => computeAffinity(m.vector, b.vector)));
          return minB - minA;
        })[0];
      if (!nextCrossroads) break;
      pickStop(
        nextCrossroads,
        "crossroads",
        null,
        "Crossroads Stop: High shared appeal across every member's Visual DNA so nobody compromises."
      );
    }
  } else {
    // Solo Mode — Discovery Balance:
    // Ensure at least 1–2 Hidden Gems bridging current interests to a fresh dimension
    const hiddenGems = contentCandidates
      .filter((s) => s.isHiddenGem)
      .sort((a, b) => computeAffinity(groupAvgVector, b.vector) - computeAffinity(groupAvgVector, a.vector));

    const hiddenTarget = availableMinutes >= 150 ? 2 : 1;
    for (let i = 0; i < Math.min(hiddenTarget, hiddenGems.length); i++) {
      if (selected.length >= targetStopCount) break;
      const hg = hiddenGems[i];
      const bridgeDim = DIMENSION_LABELS[topDimensionOf(hg.vector)].en;
      pickStop(
        hg,
        "hidden_gem",
        null,
        `Hidden Gem Discovery: Bridges your current Visual DNA toward ${bridgeDim} so personalization opens new doors instead of a filter bubble.`
      );
    }

    // Fill remaining slots with top Visual DNA matches
    const rankedMatches = contentCandidates
      .filter((s) => !pickedIds.has(s.id))
      .sort((a, b) => {
        const affDiff = computeAffinity(groupAvgVector, b.vector) - computeAffinity(groupAvgVector, a.vector);
        // Slightly boost signatures for first-time visitors
        const sigBoost = !isReturning ? (b.isSignature ? 0.08 : 0) - (a.isSignature ? 0.08 : 0) : 0;
        return affDiff + sigBoost;
      });

    for (const candidate of rankedMatches) {
      if (selected.length >= targetStopCount) break;
      const dimLabel = DIMENSION_LABELS[topDim].en;
      pickStop(
        candidate,
        candidate.isSignature && !isReturning ? "signature" : "match",
        null,
        `Tailored Match: Strongly resonates with your ${dimLabel} curiosity.`
      );
    }
  }

  // 6. Spatially order the selected stops along GEM's layout, placing dining/break near the middle
  const nonBreak = selected
    .filter((s) => s.role !== "break")
    .sort((a, b) => spatialOrderScore(a.stop) - spatialOrderScore(b.stop));
  const breaks = selected.filter((s) => s.role === "break");

  const ordered = [...nonBreak];
  if (breaks.length > 0) {
    const midIdx = Math.max(1, Math.floor(ordered.length / 2));
    ordered.splice(midIdx, 0, ...breaks);
  }

  // Enforce time budget cleanly
  let totalPlannedMinutes = 0;
  const finalStops: JourneyStopData[] = [];

  for (let i = 0; i < ordered.length; i++) {
    const item = ordered[i];
    const prevStop = i > 0 ? ordered[i - 1].stop : null;
    const walkMin = computeWalkingMinutes(prevStop, item.stop, accessibility);
    const estMin = item.stop.estimatedMinutes;

    if (finalStops.length >= 3 && totalPlannedMinutes + walkMin + estMin > availableMinutes + 15) {
      continue;
    }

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
      memberPerspectives: buildMemberPerspectives(item.stop, members, accessibility.childFriendly),
      directionsFromPrev: buildDirectionsFromPrev(
        finalStops.length > 0 ? finalStops[finalStops.length - 1].stop : null,
        item.stop,
        entryGate,
        accessibility
      ),
    });
  }

  const discoveryBalance = computeDiscoveryBalance(finalStops);
  const { fairnessScores, fairnessHarmonyIndex } = computeGroupFairness(finalStops, members);

  const narrativeThread = isGroup
    ? {
        title: `Shared Mosaic: ${members.map((m) => m.name).join(" & ")}`,
        centralQuestion: `How can ${members.length} different perspectives walk one unforgettable path through GEM together?`,
        summary: `Balances ${discoveryBalance.signatureCount + discoveryBalance.matchCount} shared crossroads and personal spotlights with ${discoveryBalance.hiddenGemCount} group discovery surprise(s).`,
      }
    : NARRATIVE_THREADS[topDim];

  return {
    id,
    mode,
    entryGate,
    availableMinutes,
    totalPlannedMinutes,
    previousVisits,
    accessibility,
    narrativeThread,
    members,
    initialVector: { ...groupAvgVector },
    evolvedVector: { ...groupAvgVector },
    stops: finalStops,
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
 * Dynamic Replanning Engine:
 * Preserves completed stops, respects accessibility & group fairness,
 * and adapts remaining stops immediately on one-tap visitor triggers.
 */
export function applyDynamicReplan(
  journey: JourneyData,
  input: {
    trigger: "tired" | "hungry" | "less_time" | "more_time" | "surprise_me" | "avoid_crowds" | "swap_stop";
    newAvailableMinutes?: number | null;
    swapStopId?: string | null;
    replacementStopId?: string | null;
  }
): JourneyData {
  const completed = journey.stops.filter((s) => s.status === "completed");
  const skipped = journey.stops.filter((s) => s.status === "skipped");
  let remaining = journey.stops.filter((s) => s.status === "current" || s.status === "upcoming");

  const usedIds = new Set(journey.stops.map((s) => s.stopId));
  let reason = "";
  let newAvail = journey.availableMinutes;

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
    estimatedMinutes: stop.estimatedMinutes,
    status: "upcoming",
    fascinated: false,
    deepDiveOpened: false,
    lookUpDone: false,
    stop,
    memberPerspectives: buildMemberPerspectives(stop, journey.members, journey.accessibility.childFriendly),
    directionsFromPrev: buildDirectionsFromPrev(null, stop, journey.entryGate, journey.accessibility),
  });

  if (input.trigger === "tired") {
    // Insert shaded Gardens or Glass Court next and trim the longest walking stops
    const restStop =
      MUSEUM_STOPS.find((s) => s.id === "land-of-egypt-gardens" && !usedIds.has(s.id)) ??
      MUSEUM_STOPS.find((s) => s.id === "glass-court-bazaar" && !usedIds.has(s.id));

    if (restStop) {
      remaining = [
        makeJourneyStop(restStop, "break", "Added via Dynamic Replan (Tired): Shaded seating & gentle pace right next."),
        ...remaining.slice(0, Math.max(2, remaining.length - 1)),
      ];
    } else if (remaining.length > 2) {
      remaining = remaining.slice(0, remaining.length - 1);
    }
    reason = "Inserted a shaded rest stop and lightened walking pace while keeping your top highlights.";
  } else if (input.trigger === "hungry") {
    const foodStop =
      MUSEUM_STOPS.find((s) => s.id === "fine-dining-terrace" && !usedIds.has(s.id)) ??
      MUSEUM_STOPS.find((s) => s.id === "glass-court-bazaar" && !usedIds.has(s.id)) ??
      MUSEUM_STOPS.find((s) => s.id === "fine-dining-terrace")!;

    remaining = remaining.filter((s) => s.stopId !== foodStop.id);
    remaining = [
      makeJourneyStop(foodStop, "break", "Added via Dynamic Replan (Hungry): Dining & refreshments moved right up next."),
      ...remaining,
    ];
    reason = `Moved ${foodStop.name} to your very next stop so you can recharge immediately.`;
  } else if (input.trigger === "less_time") {
    newAvail = input.newAvailableMinutes ?? Math.max(45, journey.availableMinutes - 45);
    // Keep highest priority remaining stops (signatures & dedicated moments first)
    const keepCount = Math.max(2, remaining.length - 2);
    const prioritized = [...remaining].sort((a, b) => {
      const score = (s: JourneyStopData) =>
        (s.stop.isSignature ? 3 : 0) + (s.role === "your_moment" ? 2 : 0) + computeAffinity(journey.evolvedVector, s.stop.vector);
      return score(b) - score(a);
    });
    remaining = prioritized
      .slice(0, keepCount)
      .sort((a, b) => spatialOrderScore(a.stop) - spatialOrderScore(b.stop));
    reason = `Compressed remaining stops to fit ${newAvail} minutes while protecting your highest-value highlights.`;
  } else if (input.trigger === "more_time") {
    newAvail = input.newAvailableMinutes ?? Math.min(480, journey.availableMinutes + 45);
    const extra = MUSEUM_STOPS.filter((s) => !usedIds.has(s.id) && s.category !== "dining").sort(
      (a, b) => computeAffinity(journey.evolvedVector, b.vector) - computeAffinity(journey.evolvedVector, a.vector)
    )[0];
    if (extra) {
      remaining.push(
        makeJourneyStop(
          extra,
          extra.isHiddenGem ? "hidden_gem" : "match",
          "Added via Dynamic Replan (More Time): Curated bonus stop matching your evolving Visual DNA."
        )
      );
      reason = `Added ${extra.name} to make the most of your extra time (${newAvail} min total).`;
    } else {
      reason = "Extended your dwell pace across remaining galleries so you can explore unhurriedly.";
    }
  } else if (input.trigger === "surprise_me") {
    const surprise = MUSEUM_STOPS.filter((s) => !usedIds.has(s.id) && s.isHiddenGem)[0] ??
      MUSEUM_STOPS.filter((s) => !usedIds.has(s.id))[0];
    if (surprise && remaining.length > 0) {
      const targetIdx = remaining.length - 1;
      remaining[targetIdx] = makeJourneyStop(
        surprise,
        journey.mode === "group" ? "shared_discovery" : "hidden_gem",
        "Added via Surprise Me: An unexpected GEM discovery chosen to spark a fresh perspective."
      );
      reason = `Swapped in a surprise discovery: ${surprise.name}.`;
    } else {
      reason = "Your route already includes our top hidden gems!";
    }
  } else if (input.trigger === "avoid_crowds") {
    const lowCrowdPool = MUSEUM_STOPS.filter((s) => !usedIds.has(s.id) && s.simulatedCrowdLevel === "low");
    let replaced = 0;
    remaining = remaining.map((js) => {
      if (js.stop.simulatedCrowdLevel === "busy" && lowCrowdPool.length > 0) {
        const alt = lowCrowdPool.shift()!;
        replaced++;
        return makeJourneyStop(
          alt,
          alt.isHiddenGem ? "hidden_gem" : "match",
          "Swapped via Avoid Crowds (Simulated Crowd Data): Calmer gallery with strong Visual DNA alignment."
        );
      }
      return js;
    });
    reason =
      replaced > 0
        ? `Rerouted ${replaced} busier stop(s) to calmer galleries (based on simulated crowd indicators).`
        : "Your remaining stops are already among the calmer zones on the route.";
  } else if (input.trigger === "swap_stop" && input.swapStopId) {
    const idx = remaining.findIndex((s) => s.stopId === input.swapStopId);
    if (idx !== -1) {
      const replacement =
        (input.replacementStopId && MUSEUM_STOPS.find((s) => s.id === input.replacementStopId)) ||
        MUSEUM_STOPS.filter((s) => !usedIds.has(s.id)).sort(
          (a, b) => computeAffinity(journey.evolvedVector, b.vector) - computeAffinity(journey.evolvedVector, a.vector)
        )[0];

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
  } else if (input.trigger === "swap_stop" && !input.swapStopId && input.replacementStopId) {
    const toAdd = MUSEUM_STOPS.find((s) => s.id === input.replacementStopId);
    if (toAdd && !usedIds.has(toAdd.id)) {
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
  }

  // Re-index and recalculate walking times & current stop
  const combined = [...completed, ...remaining, ...skipped];
  let totalPlannedMinutes = 0;
  let assignedCurrent = false;

  const updatedStops = combined.map((js, i) => {
    const prev = i > 0 ? combined[i - 1].stop : null;
    const walkMin = js.status === "skipped" ? 0 : computeWalkingMinutes(prev, js.stop, journey.accessibility);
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
      directionsFromPrev: buildDirectionsFromPrev(prev, js.stop, journey.entryGate, journey.accessibility),
    };
  });

  const discoveryBalance = computeDiscoveryBalance(updatedStops);
  const { fairnessScores, fairnessHarmonyIndex } = computeGroupFairness(updatedStops, journey.members);

  return {
    ...journey,
    availableMinutes: newAvail,
    totalPlannedMinutes,
    stops: updatedStops,
    discoveryBalance,
    fairnessScores,
    fairnessHarmonyIndex,
    replanCount: journey.replanCount + 1,
    lastReplanReason: reason || "Updated your route.",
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

      // Suggest an unvisited stop aligned with this emerging interest — without changing route automatically!
      const usedIds = new Set(journey.stops.map((s) => s.stopId));
      const candidate = MUSEUM_STOPS.filter((s) => !usedIds.has(s.id) && s.category !== "dining").sort(
        (a, b) => b.vector[biggestGainDim] - a.vector[biggestGainDim]
      )[0];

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

  // If the current stop was completed or skipped, promote the next upcoming stop to current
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
