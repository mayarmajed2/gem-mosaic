import {
  DNA_DIMENSIONS,
  DIMENSION_LABELS,
  type DnaDimensionKey,
  type DnaVector,
} from "./gemData";

export interface DnaComparisonCardData {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  imageAlt: string;
  textAlternative: string;
  dominantDimensions: DnaDimensionKey[];
  vector: DnaVector;
}

export interface DnaAnswerInput {
  leftId: string;
  rightId: string;
  choice: "left" | "right" | "neutral" | "skip";
}

// 8 archetypal visual comparison stimuli spanning all 6 dimensions cleanly
export const DNA_STIMULI: DnaComparisonCardData[] = [
  {
    id: "stim-colossus",
    title: "Standing Beneath a 11-Meter Granite Pharaoh",
    subtitle: "Colossal scale, royal authority, and sunlit stone",
    imageUrl: "/images/stop-grand-hall-ramses.png",
    imageAlt: "Colossal granite statue of Ramses II towering in the sunlit Grand Hall",
    textAlternative:
      "Feel the awe of towering 11-meter granite monuments and the unmistakable presence of royal power.",
    dominantDimensions: ["monumentality", "powerRoyalty"],
    vector: {
      monumentality: 0.98,
      artisticDetail: 0.35,
      mystery: 0.30,
      humanStories: 0.25,
      powerRoyalty: 0.95,
      engineeringInnovation: 0.45,
    },
  },
  {
    id: "stim-gold-mask",
    title: "Microscopic Gold & Lapis Inlay",
    subtitle: "Intricate craftsmanship and royal funerary artistry",
    imageUrl: "/images/stop-tutankhamun.png",
    imageAlt: "Golden funerary mask inlaid with lapis lazuli and carnelian in dark gallery lighting",
    textAlternative:
      "Get lost in millimeter-fine goldsmithing, precious stone inlays, and royal treasures up close.",
    dominantDimensions: ["artisticDetail", "powerRoyalty"],
    vector: {
      monumentality: 0.30,
      artisticDetail: 0.98,
      mystery: 0.65,
      humanStories: 0.45,
      powerRoyalty: 0.92,
      engineeringInnovation: 0.40,
    },
  },
  {
    id: "stim-solar-boat",
    title: "4,600-Year-Old Cedar Ship Built Without Nails",
    subtitle: "Ancient maritime engineering and structural genius",
    imageUrl: "/images/stop-khufu-boat.png",
    imageAlt: "Ancient 43-meter cedarwood solar boat of King Khufu in its modern pavilion",
    textAlternative:
      "Discover how ancient builders engineered a 43-meter cedarwood vessel held together purely by rope tension and joinery.",
    dominantDimensions: ["engineeringInnovation", "monumentality"],
    vector: {
      monumentality: 0.78,
      artisticDetail: 0.45,
      mystery: 0.60,
      humanStories: 0.40,
      powerRoyalty: 0.45,
      engineeringInnovation: 0.99,
    },
  },
  {
    id: "stim-artisan-ostraca",
    title: "A Scribe's Doodles & Everyday Household Letters",
    subtitle: "Warm human stories from ordinary ancient lives",
    imageUrl: "/images/stop-daily-life.png",
    imageAlt: "Painted limestone sketches, wooden scribe palette, and household pottery",
    textAlternative:
      "Connect with everyday ancient Egyptians through playful stone sketches, personal letters, and worn workshop tools.",
    dominantDimensions: ["humanStories", "artisticDetail"],
    vector: {
      monumentality: 0.12,
      artisticDetail: 0.80,
      mystery: 0.40,
      humanStories: 0.99,
      powerRoyalty: 0.15,
      engineeringInnovation: 0.38,
    },
  },
  {
    id: "stim-senet-amulets",
    title: "Board Games & Spells for the Afterlife",
    subtitle: "Coded symbols, sacred rituals, and ancient mysteries",
    imageUrl: "/images/stop-senet-mystery.png",
    imageAlt: "Carved ivory Senet game board beside glowing turquoise faience amulets",
    textAlternative:
      "Decode ancient mysteries through afterlife board games, protective amulets, and hidden symbolic language.",
    dominantDimensions: ["mystery", "artisticDetail"],
    vector: {
      monumentality: 0.18,
      artisticDetail: 0.75,
      mystery: 0.99,
      humanStories: 0.65,
      powerRoyalty: 0.35,
      engineeringInnovation: 0.30,
    },
  },
  {
    id: "stim-hanging-obelisk",
    title: "A Suspended Obelisk & Prism Sightlines",
    subtitle: "Monumental architecture meeting modern structural design",
    imageUrl: "/images/stop-hanging-obelisk.png",
    imageAlt: "Suspended red granite obelisk floating above a glass floor in the Entrance Courtyard",
    textAlternative:
      "Explore how modern structural engineering reveals ancient architectural secrets and aligns the museum with the Pyramids.",
    dominantDimensions: ["engineeringInnovation", "monumentality"],
    vector: {
      monumentality: 0.90,
      artisticDetail: 0.42,
      mystery: 0.65,
      humanStories: 0.25,
      powerRoyalty: 0.72,
      engineeringInnovation: 0.95,
    },
  },
  {
    id: "stim-conservation-lab",
    title: "Lasers & Microscopes Healing Ancient Wood",
    subtitle: "Behind-the-scenes conservation science and human craft",
    imageUrl: "/images/stop-conservation-window.png",
    imageAlt: "Modern archaeological conservation studio with restored painted wood and microscopes",
    textAlternative:
      "See how modern scientists and conservators uncover hidden brushstrokes and rescue fragile 3,000-year-old treasures.",
    dominantDimensions: ["engineeringInnovation", "humanStories"],
    vector: {
      monumentality: 0.20,
      artisticDetail: 0.78,
      mystery: 0.62,
      humanStories: 0.84,
      powerRoyalty: 0.18,
      engineeringInnovation: 0.94,
    },
  },
  {
    id: "stim-royal-treasury",
    title: "Alabaster Vessels & Royal Diplomatic Gold",
    subtitle: "Exquisite court luxury and sovereign symbolism",
    imageUrl: "/images/stop-royal-regalia.png",
    imageAlt: "Ancient Egyptian gold pectoral collar inlaid with turquoise and translucent alabaster jars",
    textAlternative:
      "Admire royal diplomacy and master jewelry—paper-thin alabaster jars and inlaid ceremonial gold collars.",
    dominantDimensions: ["powerRoyalty", "artisticDetail"],
    vector: {
      monumentality: 0.38,
      artisticDetail: 0.94,
      mystery: 0.50,
      humanStories: 0.42,
      powerRoyalty: 0.95,
      engineeringInnovation: 0.55,
    },
  },
];

function clamp01(n: number): number {
  return Math.max(0.08, Math.min(0.96, Number(n.toFixed(3))));
}

/**
 * Uncertainty-aware Bradley-Terry / Bayesian-inspired preference estimator.
 * Starts from a uniform regularized prior (0.50 on all 6 dimensions, uncertainty 1.0)
 * and updates smoothly after each pairwise comparison without overclaiming precision.
 */
export function estimatePosterior(history: DnaAnswerInput[]): {
  vector: DnaVector;
  uncertainty: DnaVector;
} {
  const vector: DnaVector = {
    monumentality: 0.5,
    artisticDetail: 0.5,
    mystery: 0.5,
    humanStories: 0.5,
    powerRoyalty: 0.5,
    engineeringInnovation: 0.5,
  };

  const uncertainty: DnaVector = {
    monumentality: 1.0,
    artisticDetail: 1.0,
    mystery: 1.0,
    humanStories: 1.0,
    powerRoyalty: 1.0,
    engineeringInnovation: 1.0,
  };

  const byId = new Map(DNA_STIMULI.map((s) => [s.id, s]));

  for (const ans of history) {
    const left = byId.get(ans.leftId);
    const right = byId.get(ans.rightId);
    if (!left || !right) continue;

    if (ans.choice === "skip") {
      continue;
    }

    for (const dim of DNA_DIMENSIONS) {
      const diff = left.vector[dim] - right.vector[dim];
      const absDiff = Math.abs(diff);

      // Information gained along this dimension is proportional to how strongly the pair contrasts on it
      const infoGain = absDiff * 0.42;

      if (ans.choice === "neutral") {
        // Neutral slightly pulls toward balanced middle and reduces uncertainty mildly
        vector[dim] = clamp01(vector[dim] + (0.5 - vector[dim]) * 0.12);
        uncertainty[dim] = Math.max(0.25, Number((uncertainty[dim] * (1 - infoGain * 0.45)).toFixed(3)));
      } else {
        const sign = ans.choice === "left" ? 1 : -1;
        // Learning rate scales with current uncertainty (Bayesian Kalman-like gain)
        const step = sign * diff * (0.28 + 0.18 * uncertainty[dim]);
        vector[dim] = clamp01(vector[dim] + step);
        uncertainty[dim] = Math.max(0.2, Number((uncertainty[dim] * (1 - infoGain)).toFixed(3)));
      }
    }
  }

  return { vector, uncertainty };
}

/**
 * Active Preference Elicitation:
 * Selects the next highest-information-gain pair whose feature contrast
 * aligns most strongly with the visitor's highest unresolved dimension uncertainties,
 * while avoiding repeating stimuli already shown.
 */
export function selectNextPair(history: DnaAnswerInput[], maxRounds = 4): {
  round: number;
  totalRounds: number;
  isComplete: boolean;
  currentVector: DnaVector;
  uncertainty: DnaVector;
  selectionRationale: string;
  pair: { left: DnaComparisonCardData; right: DnaComparisonCardData } | null;
} {
  const totalRounds = Math.max(3, Math.min(4, maxRounds));
  const { vector, uncertainty } = estimatePosterior(history);
  const completedRounds = history.length;

  if (completedRounds >= totalRounds) {
    return {
      round: totalRounds,
      totalRounds,
      isComplete: true,
      currentVector: vector,
      uncertainty,
      selectionRationale: "Initial preference estimate ready across all six dimensions.",
      pair: null,
    };
  }

  const usedIds = new Set<string>();
  const usedPairs = new Set<string>();
  for (const h of history) {
    usedIds.add(h.leftId);
    usedIds.add(h.rightId);
    usedPairs.add([h.leftId, h.rightId].sort().join("|"));
  }

  let bestScore = -Infinity;
  let bestPair: [DnaComparisonCardData, DnaComparisonCardData] = [DNA_STIMULI[0], DNA_STIMULI[3]];
  let topResolvedDims: DnaDimensionKey[] = ["monumentality", "humanStories"];

  for (let i = 0; i < DNA_STIMULI.length; i++) {
    for (let j = i + 1; j < DNA_STIMULI.length; j++) {
      const a = DNA_STIMULI[i];
      const b = DNA_STIMULI[j];
      const pairKey = [a.id, b.id].sort().join("|");
      if (usedPairs.has(pairKey)) continue;

      // Expected information gain weighted by current dimension uncertainty
      let infoScore = 0;
      const dimContribs: { dim: DnaDimensionKey; gain: number }[] = [];

      for (const dim of DNA_DIMENSIONS) {
        const contrast = Math.abs(a.vector[dim] - b.vector[dim]);
        const gain = contrast * uncertainty[dim];
        infoScore += gain;
        dimContribs.push({ dim, gain });
      }

      // Strongly prefer fresh stimuli so every round feels visually new
      const freshnessBonus = (usedIds.has(a.id) ? 0 : 0.65) + (usedIds.has(b.id) ? 0 : 0.65);

      // Avoid pairs that are too similar overall
      const totalScore = infoScore + freshnessBonus;

      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestPair = [a, b];
        dimContribs.sort((x, y) => y.gain - x.gain);
        topResolvedDims = [dimContribs[0].dim, dimContribs[1].dim];
      }
    }
  }

  const d1 = DIMENSION_LABELS[topResolvedDims[0]].en;
  const d2 = DIMENSION_LABELS[topResolvedDims[1]].en;

  return {
    round: completedRounds + 1,
    totalRounds,
    isComplete: false,
    currentVector: vector,
    uncertainty,
    selectionRationale: `Selected to clarify your balance between ${d1} and ${d2}.`,
    pair: {
      left: bestPair[0],
      right: bestPair[1],
    },
  };
}

const ARCHETYPE_TABLE: Record<
  DnaDimensionKey,
  { title: string; arabicTitle: string; description: string }
> = {
  engineeringInnovation: {
    title: "Explorer of Silent Engineering",
    arabicTitle: "مستكشف الهندسة الصامتة",
    description:
      "You are drawn to how ancient builders solved impossible structural, architectural, and scientific challenges—and how modern engineering reveals their genius.",
  },
  mystery: {
    title: "Seeker of Ancient Mysteries",
    arabicTitle: "باحث في ألغاز الحضارة",
    description:
      "Hidden meanings, sealed chambers, symbolic rituals, and unanswered archaeological questions spark your curiosity most.",
  },
  humanStories: {
    title: "Discoverer of Human Stories",
    arabicTitle: "مكتشف الحكايات الإنسانية",
    description:
      "You look past stone and gold to find the real people—artisans, families, scribes, and young rulers—who lived along the Nile.",
  },
  powerRoyalty: {
    title: "Guardian of Royal Legacies",
    arabicTitle: "حارس الإرث الملكي",
    description:
      "You gravitate toward sovereign grandeur, diplomatic treasures, and the visual language of Egypt's most influential pharaohs.",
  },
  artisticDetail: {
    title: "Observer of Timeless Details",
    arabicTitle: "متأمل التفاصيل الخالدة",
    description:
      "Microscopic gold inlay, translucent alabaster, expressive brushstrokes, and masterful stone carving reward your close eye.",
  },
  monumentality: {
    title: "Witness of Monumental Scale",
    arabicTitle: "شاهد العظمة والضخامة",
    description:
      "You feel ancient Egypt most vividly through colossal statues, sweeping temple axes, and architecture framed against the Giza Pyramids.",
  },
};

export function deriveArchetype(vector: DnaVector, skipped = false): {
  title: string;
  arabicTitle: string;
  description: string;
  topDimensions: DnaDimensionKey[];
} {
  if (skipped) {
    return {
      title: "Open-Horizon Explorer",
      arabicTitle: "مستكشف الآفاق المفتوحة",
      description:
        "Starting with a balanced profile across all six dimensions so your GEM journey blends signature masterpieces with open discovery.",
      topDimensions: ["monumentality", "humanStories"],
    };
  }

  const ranked = [...DNA_DIMENSIONS].sort((a, b) => vector[b] - vector[a]);
  const primary = ranked[0];
  const secondary = ranked[1];
  const base = ARCHETYPE_TABLE[primary];

  return {
    title: base.title,
    arabicTitle: base.arabicTitle,
    description: `${base.description} Your initial estimate also shows strong pull toward ${DIMENSION_LABELS[secondary].en}.`,
    topDimensions: [primary, secondary],
  };
}

export type LiveDnaInteractionType =
  | "amazed"
  | "deep_dive_opened"
  | "extended_dwell"
  | "skipped"
  | "too_crowded";

export interface DnaMutationResult {
  updatedVector: DnaVector;
  dimensionChanged: DnaDimensionKey;
  dimensionLabelEn: string;
  dimensionLabelAr: string;
  deltaPercent: number;
  previousArchetype: string;
  newArchetype: string;
  crossedThreshold: boolean;
}

/**
 * Pure, deterministic Live DNA Mutation engine:
 * Smoothly shifts the visitor's 6D Visual DNA vector by ~8%-15% toward (or away from)
 * a stop's dominant dimensions based on real implicit behavioral signals.
 */
export function mutateDnaVector(
  currentVector: DnaVector,
  stopVector: DnaVector,
  interactionType: LiveDnaInteractionType
): DnaMutationResult {
  const prevArchetype = deriveArchetype(currentVector).title;
  const updatedVector: DnaVector = { ...currentVector };

  // Determine direction and base magnitude (8% - 15% smooth shift)
  const magnitudeMap: Record<LiveDnaInteractionType, number> = {
    amazed: 0.14,
    extended_dwell: 0.12,
    deep_dive_opened: 0.11,
    skipped: -0.09,
    too_crowded: -0.08,
  };
  const baseDelta = magnitudeMap[interactionType];

  // Rank stop's top 2 dominant dimensions
  const stopRanked = [...DNA_DIMENSIONS].sort((a, b) => (stopVector[b] ?? 0.5) - (stopVector[a] ?? 0.5));
  const primaryDim = stopRanked[0];
  const secondaryDim = stopRanked[1];

  let biggestDim: DnaDimensionKey = primaryDim;
  let biggestAbsChange = 0;
  let signedDelta = 0;

  for (const dim of DNA_DIMENSIONS) {
    const cur = typeof currentVector[dim] === "number" && Number.isFinite(currentVector[dim]) ? currentVector[dim] : 0.5;
    const stopVal = typeof stopVector[dim] === "number" && Number.isFinite(stopVector[dim]) ? stopVector[dim] : 0.5;

    let shift = 0;
    if (dim === primaryDim) {
      shift = baseDelta * (0.85 + 0.25 * stopVal);
    } else if (dim === secondaryDim) {
      shift = baseDelta * 0.55 * (0.8 + 0.2 * stopVal);
    } else {
      // Gentle counter-normalization so vector stays sharp and balanced
      shift = -baseDelta * 0.18;
    }

    const next = Math.max(0.08, Math.min(0.98, Number((cur + shift).toFixed(3))));
    const actualChange = next - cur;
    updatedVector[dim] = next;

    if (Math.abs(actualChange) > biggestAbsChange) {
      biggestAbsChange = Math.abs(actualChange);
      biggestDim = dim;
      signedDelta = actualChange;
    }
  }

  const newArchetype = deriveArchetype(updatedVector).title;
  const deltaPercent = Math.round(signedDelta * 100);
  const crossedThreshold = Math.abs(deltaPercent) >= 8 || newArchetype !== prevArchetype;

  return {
    updatedVector,
    dimensionChanged: biggestDim,
    dimensionLabelEn: DIMENSION_LABELS[biggestDim].en,
    dimensionLabelAr: DIMENSION_LABELS[biggestDim].ar,
    deltaPercent,
    previousArchetype: prevArchetype,
    newArchetype,
    crossedThreshold,
  };
}
