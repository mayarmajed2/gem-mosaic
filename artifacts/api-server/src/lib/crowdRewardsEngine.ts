import {
  MUSEUM_STOPS,
  type DnaDimensionKey,
  type MuseumStopData,
} from "./gemData";
import {
  buildDirectionsFromPrev,
  buildMemberPerspectives,
  computeAffinity,
  computeGroupFairness,
  topDimensionOf,
  type JourneyData,
  type JourneyStopData,
} from "./journeyEngine";

// ---------------------------------------------------------------------------
// 1. Intelligent Crowd-Awareness Layer (Provider-Agnostic Architecture)
// ---------------------------------------------------------------------------

export type OccupancyLevel = "low" | "moderate" | "high" | "overcrowded";
export type CrowdTrend = "rising" | "steady" | "falling";
export type CrowdDemoScenarioId =
  | "normal"
  | "tutankhamun_surge"
  | "tutankhamun_cleared"
  | "cafe_full_displacement_test"
  | "stale_data";

export interface CrowdReading {
  stopId: string;
  occupancyLevel: OccupancyLevel;
  occupancyPercent: number; // 0..100
  estimatedWaitMinutes: number;
  capacity: number;
  currentCount: number;
  availableCapacity: number;
  activeIncentiveRedirects: number;
  maxIncentiveRedirects: number;
  trend: CrowdTrend;
  estimatedClearInMinutes: number | null;
  nearbyAlternativeStopIds: string[];
  updatedAt: string; // ISO timestamp
  staleAfterSeconds: number;
  source: "simulated_demo" | "gem_live_api";
  isSimulated: boolean;
  sourceLabelEn: string;
  sourceLabelAr: string;
}

export interface CrowdDataProvider {
  readonly isSimulated: boolean;
  getSnapshot(stopId: string): CrowdReading | null;
  getAllSnapshots(): Record<string, CrowdReading>;
  isStale(reading: CrowdReading | null, nowMs?: number): boolean;
  reserveRedirectSlot(stopId: string): boolean;
  releaseRedirectSlot(stopId: string): void;
  setScenario(scenario: CrowdDemoScenarioId): void;
  getScenario(): CrowdDemoScenarioId;
  overrideStopCrowd(
    stopId: string,
    patch: Partial<
      Pick<
        CrowdReading,
        | "occupancyLevel"
        | "occupancyPercent"
        | "estimatedWaitMinutes"
        | "currentCount"
        | "capacity"
        | "activeIncentiveRedirects"
        | "maxIncentiveRedirects"
        | "trend"
        | "estimatedClearInMinutes"
        | "updatedAt"
      >
    >
  ): CrowdReading | null;
}

const DEFAULT_STALE_SECONDS = 300; // 5 minutes

const STOP_CAPACITY_BASELINE: Record<
  string,
  {
    capacity: number;
    basePercent: number;
    waitMinutes: number;
    maxRedirects: number;
    nearby: string[];
  }
> = {
  "tutankhamun-galleries": {
    capacity: 180,
    basePercent: 52,
    waitMinutes: 8,
    maxRedirects: 12,
    nearby: [
      "glass-court-bazaar",
      "fine-dining-terrace",
      "daily-life-ostraca",
      "senet-afterlife-mysteries",
      "royal-regalia-treasury",
      "land-of-egypt-gardens",
    ],
  },
  "khufu-boats-museum": {
    capacity: 120,
    basePercent: 48,
    waitMinutes: 6,
    maxRedirects: 10,
    nearby: [
      "conservation-center-overlook",
      "land-of-egypt-gardens",
      "fine-dining-terrace",
      "daily-life-ostraca",
    ],
  },
  "grand-staircase": {
    capacity: 220,
    basePercent: 44,
    waitMinutes: 4,
    maxRedirects: 16,
    nearby: [
      "giza-panoramic-window",
      "glass-court-bazaar",
      "daily-life-ostraca",
      "senet-afterlife-mysteries",
    ],
  },
  "grand-hall-ramses": {
    capacity: 260,
    basePercent: 42,
    waitMinutes: 3,
    maxRedirects: 18,
    nearby: ["glass-court-bazaar", "hanging-obelisk", "land-of-egypt-gardens"],
  },
  "giza-panoramic-window": {
    capacity: 90,
    basePercent: 46,
    waitMinutes: 5,
    maxRedirects: 10,
    nearby: ["grand-staircase", "daily-life-ostraca", "royal-regalia-treasury"],
  },
  "daily-life-ostraca": {
    capacity: 85,
    basePercent: 24,
    waitMinutes: 0,
    maxRedirects: 12,
    nearby: ["senet-afterlife-mysteries", "royal-regalia-treasury", "glass-court-bazaar"],
  },
  "senet-afterlife-mysteries": {
    capacity: 80,
    basePercent: 26,
    waitMinutes: 0,
    maxRedirects: 12,
    nearby: ["daily-life-ostraca", "royal-regalia-treasury", "glass-court-bazaar"],
  },
  "royal-regalia-treasury": {
    capacity: 95,
    basePercent: 34,
    waitMinutes: 2,
    maxRedirects: 10,
    nearby: ["daily-life-ostraca", "senet-afterlife-mysteries", "giza-panoramic-window"],
  },
  "conservation-center-overlook": {
    capacity: 75,
    basePercent: 22,
    waitMinutes: 0,
    maxRedirects: 10,
    nearby: ["khufu-boats-museum", "land-of-egypt-gardens", "daily-life-ostraca"],
  },
  "hololens-immersion": {
    capacity: 40,
    basePercent: 58,
    waitMinutes: 10,
    maxRedirects: 6,
    nearby: ["glass-court-bazaar", "children-museum", "land-of-egypt-gardens"],
  },
  "children-museum": {
    capacity: 90,
    basePercent: 38,
    waitMinutes: 2,
    maxRedirects: 10,
    nearby: ["glass-court-bazaar", "land-of-egypt-gardens", "fine-dining-terrace"],
  },
  "land-of-egypt-gardens": {
    capacity: 200,
    basePercent: 20,
    waitMinutes: 0,
    maxRedirects: 18,
    nearby: ["fine-dining-terrace", "glass-court-bazaar", "conservation-center-overlook"],
  },
  "fine-dining-terrace": {
    capacity: 110,
    basePercent: 32,
    waitMinutes: 2,
    maxRedirects: 12,
    nearby: ["land-of-egypt-gardens", "glass-court-bazaar", "khufu-boats-museum"],
  },
  "glass-court-bazaar": {
    capacity: 140,
    basePercent: 30,
    waitMinutes: 2,
    maxRedirects: 14,
    nearby: ["grand-hall-ramses", "fine-dining-terrace", "daily-life-ostraca"],
  },
  "hanging-obelisk": {
    capacity: 180,
    basePercent: 28,
    waitMinutes: 0,
    maxRedirects: 16,
    nearby: ["grand-hall-ramses", "land-of-egypt-gardens", "glass-court-bazaar"],
  },
};

export function occupancyLevelFromPercent(pct: number): OccupancyLevel {
  if (pct >= 85) return "overcrowded";
  if (pct >= 70) return "high";
  if (pct >= 42) return "moderate";
  return "low";
}

export class SimulatedCrowdProvider implements CrowdDataProvider {
  readonly isSimulated = true;
  private readings = new Map<string, CrowdReading>();
  private scenario: CrowdDemoScenarioId = "normal";

  constructor(initialScenario: CrowdDemoScenarioId = "normal") {
    this.setScenario(initialScenario);
  }

  private buildBaseline(nowIso: string): void {
    this.readings.clear();
    for (const stop of MUSEUM_STOPS) {
      const cfg = STOP_CAPACITY_BASELINE[stop.id] ?? {
        capacity: 100,
        basePercent: 35,
        waitMinutes: 2,
        maxRedirects: 10,
        nearby: ["glass-court-bazaar", "daily-life-ostraca"],
      };
      const currentCount = Math.round((cfg.capacity * cfg.basePercent) / 100);
      this.readings.set(stop.id, {
        stopId: stop.id,
        occupancyLevel: occupancyLevelFromPercent(cfg.basePercent),
        occupancyPercent: cfg.basePercent,
        estimatedWaitMinutes: cfg.waitMinutes,
        capacity: cfg.capacity,
        currentCount,
        availableCapacity: Math.max(0, cfg.capacity - currentCount),
        activeIncentiveRedirects: 0,
        maxIncentiveRedirects: cfg.maxRedirects,
        trend: "steady",
        estimatedClearInMinutes: null,
        nearbyAlternativeStopIds: cfg.nearby,
        updatedAt: nowIso,
        staleAfterSeconds: DEFAULT_STALE_SECONDS,
        source: "simulated_demo",
        isSimulated: true,
        sourceLabelEn: "Simulated GEM Crowd Feed (MVP Demo)",
        sourceLabelAr: "بيانات ازدحام تجريبية (نسخة العرض MVP)",
      });
    }
  }

  getScenario(): CrowdDemoScenarioId {
    return this.scenario;
  }

  setScenario(scenario: CrowdDemoScenarioId): void {
    this.scenario = scenario;
    const nowIso = new Date().toISOString();
    this.buildBaseline(nowIso);

    if (scenario === "tutankhamun_surge") {
      this.overrideStopCrowd("tutankhamun-galleries", {
        occupancyLevel: "overcrowded",
        occupancyPercent: 93,
        estimatedWaitMinutes: 26,
        currentCount: 168,
        trend: "rising",
        estimatedClearInMinutes: 22,
      });
      this.overrideStopCrowd("glass-court-bazaar", {
        occupancyLevel: "low",
        occupancyPercent: 28,
        estimatedWaitMinutes: 1,
        currentCount: 39,
        trend: "steady",
      });
      this.overrideStopCrowd("fine-dining-terrace", {
        occupancyLevel: "low",
        occupancyPercent: 31,
        estimatedWaitMinutes: 2,
        currentCount: 34,
        trend: "steady",
      });
      this.overrideStopCrowd("daily-life-ostraca", {
        occupancyLevel: "low",
        occupancyPercent: 21,
        estimatedWaitMinutes: 0,
        currentCount: 18,
        trend: "steady",
      });
      this.overrideStopCrowd("senet-afterlife-mysteries", {
        occupancyLevel: "low",
        occupancyPercent: 24,
        estimatedWaitMinutes: 0,
        currentCount: 19,
        trend: "steady",
      });
    } else if (scenario === "tutankhamun_cleared") {
      this.overrideStopCrowd("tutankhamun-galleries", {
        occupancyLevel: "moderate",
        occupancyPercent: 46,
        estimatedWaitMinutes: 5,
        currentCount: 83,
        trend: "falling",
        estimatedClearInMinutes: 0,
      });
    } else if (scenario === "cafe_full_displacement_test") {
      this.overrideStopCrowd("tutankhamun-galleries", {
        occupancyLevel: "overcrowded",
        occupancyPercent: 94,
        estimatedWaitMinutes: 28,
        currentCount: 170,
        trend: "rising",
        estimatedClearInMinutes: 25,
      });
      // Primary café is already full / at redirect cap -> engine must avoid crowd displacement
      this.overrideStopCrowd("glass-court-bazaar", {
        occupancyLevel: "overcrowded",
        occupancyPercent: 89,
        estimatedWaitMinutes: 18,
        currentCount: 125,
        activeIncentiveRedirects: 14,
        maxIncentiveRedirects: 14,
        trend: "rising",
      });
      // Secondary terrace café has comfortable capacity -> engine redirects there instead
      this.overrideStopCrowd("fine-dining-terrace", {
        occupancyLevel: "low",
        occupancyPercent: 29,
        estimatedWaitMinutes: 2,
        currentCount: 32,
        activeIncentiveRedirects: 1,
        maxIncentiveRedirects: 12,
        trend: "steady",
      });
    } else if (scenario === "stale_data") {
      const staleIso = new Date(Date.now() - 15 * 60 * 1000).toISOString();
      for (const id of this.readings.keys()) {
        this.overrideStopCrowd(id, { updatedAt: staleIso });
      }
    }
  }

  getSnapshot(stopId: string): CrowdReading | null {
    const r = this.readings.get(stopId);
    return r ? { ...r } : null;
  }

  getAllSnapshots(): Record<string, CrowdReading> {
    const out: Record<string, CrowdReading> = {};
    for (const [k, v] of this.readings.entries()) {
      out[k] = { ...v };
    }
    return out;
  }

  isStale(reading: CrowdReading | null, nowMs: number = Date.now()): boolean {
    if (!reading) return true;
    const parsed = Date.parse(reading.updatedAt);
    if (!Number.isFinite(parsed)) return true;
    return nowMs - parsed > reading.staleAfterSeconds * 1000;
  }

  reserveRedirectSlot(stopId: string): boolean {
    const current = this.readings.get(stopId);
    if (!current) return false;
    if (current.activeIncentiveRedirects >= current.maxIncentiveRedirects) return false;
    if (current.occupancyLevel === "overcrowded" || current.availableCapacity <= 3) return false;

    const nextRedirects = current.activeIncentiveRedirects + 1;
    const nextCount = Math.min(current.capacity, current.currentCount + 1);
    const nextPct = Math.round((nextCount / Math.max(1, current.capacity)) * 100);
    this.readings.set(stopId, {
      ...current,
      activeIncentiveRedirects: nextRedirects,
      currentCount: nextCount,
      availableCapacity: Math.max(0, current.capacity - nextCount),
      occupancyPercent: nextPct,
      occupancyLevel: occupancyLevelFromPercent(nextPct),
      updatedAt: new Date().toISOString(),
    });
    return true;
  }

  releaseRedirectSlot(stopId: string): void {
    const current = this.readings.get(stopId);
    if (!current || current.activeIncentiveRedirects <= 0) return;
    const nextRedirects = Math.max(0, current.activeIncentiveRedirects - 1);
    const nextCount = Math.max(0, current.currentCount - 1);
    const nextPct = Math.round((nextCount / Math.max(1, current.capacity)) * 100);
    this.readings.set(stopId, {
      ...current,
      activeIncentiveRedirects: nextRedirects,
      currentCount: nextCount,
      availableCapacity: Math.max(0, current.capacity - nextCount),
      occupancyPercent: nextPct,
      occupancyLevel: occupancyLevelFromPercent(nextPct),
      updatedAt: new Date().toISOString(),
    });
  }

  overrideStopCrowd(
    stopId: string,
    patch: Partial<
      Pick<
        CrowdReading,
        | "occupancyLevel"
        | "occupancyPercent"
        | "estimatedWaitMinutes"
        | "currentCount"
        | "capacity"
        | "activeIncentiveRedirects"
        | "maxIncentiveRedirects"
        | "trend"
        | "estimatedClearInMinutes"
        | "updatedAt"
      >
    >
  ): CrowdReading | null {
    const current = this.readings.get(stopId);
    if (!current) return null;
    const capacity = patch.capacity ?? current.capacity;
    const currentCount =
      patch.currentCount ??
      (patch.occupancyPercent !== undefined
        ? Math.round((capacity * patch.occupancyPercent) / 100)
        : current.currentCount);
    const occupancyPercent =
      patch.occupancyPercent ?? Math.round((currentCount / Math.max(1, capacity)) * 100);
    const occupancyLevel = patch.occupancyLevel ?? occupancyLevelFromPercent(occupancyPercent);
    const updated: CrowdReading = {
      ...current,
      ...patch,
      capacity,
      currentCount,
      availableCapacity: Math.max(0, capacity - currentCount),
      occupancyPercent,
      occupancyLevel,
      updatedAt: patch.updatedAt ?? new Date().toISOString(),
    };
    this.readings.set(stopId, updated);
    return { ...updated };
  }
}

// ---------------------------------------------------------------------------
// 2. GEM Points & Proposed Demonstration Rewards System
// ---------------------------------------------------------------------------

export type RewardActivityType = "cafe_break" | "less_crowded_gallery" | "hidden_artifact";

export const REWARD_POINTS_BY_TYPE: Record<RewardActivityType, number> = {
  cafe_break: 50,
  less_crowded_gallery: 30,
  hidden_artifact: 20,
};

export const MAX_REWARDS_PER_VISIT = 3;
export const CHECKIN_COOLDOWN_MS = 10_000; // anti-farming guard

export interface GemDemoRewardOffer {
  id: string;
  pointsCost: number;
  category: "beverage" | "restaurant" | "gift_shop" | "experience";
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  partnerVenueEn: string;
  partnerVenueAr: string;
  isDemonstration: true;
  disclaimerEn: string;
  disclaimerAr: string;
}

export const GEM_DEMO_REWARDS: GemDemoRewardOffer[] = [
  {
    id: "rew-beverage-50",
    pointsCost: 50,
    category: "beverage",
    titleEn: "15% Beverage Discount",
    titleAr: "خصم ١٥٪ على المشروبات",
    descriptionEn: "Proposed discount on specialty coffee, hibiscus tea, or fresh juice.",
    descriptionAr: "خصم مقترح على القهوة المختصة أو الكركديه أو العصائر الطازجة.",
    partnerVenueEn: "Grand Atrium Coffee & Pastry Bar",
    partnerVenueAr: "مقهى البهو العظيم",
    isDemonstration: true,
    disclaimerEn: "Demonstration reward — proposed commercial partnership with GEM cafés.",
    disclaimerAr: "مكافأة تجريبية — شراكة مقترحة مع مقاهي المتحف المصري الكبير.",
  },
  {
    id: "rew-restaurant-100",
    pointsCost: 100,
    category: "restaurant",
    titleEn: "10% Restaurant Discount",
    titleAr: "خصم ١٠٪ في المطعم",
    descriptionEn: "Proposed dining credit for solo or family meals overlooking the pyramids.",
    descriptionAr: "خصم مقترح للوجبات الفردية أو العائلية بإطلالة على الأهرامات.",
    partnerVenueEn: "Giza View Fine Dining Terrace",
    partnerVenueAr: "شرفة المطعم بإطلالة الأهرامات",
    isDemonstration: true,
    disclaimerEn: "Demonstration reward — requires formal agreement with GEM dining partners.",
    disclaimerAr: "مكافأة تجريبية — تتطلب اتفاقية رسمية مع مطاعم المتحف.",
  },
  {
    id: "rew-giftshop-150",
    pointsCost: 150,
    category: "gift_shop",
    titleEn: "15% Gift Shop Discount",
    titleAr: "خصم ١٥٪ في متجر الهدايا",
    descriptionEn: "Proposed savings on museum-curated replicas, books, and artisan crafts.",
    descriptionAr: "خصم مقترح على المستنسخات الأثرية والكتب والحرف اليدوية.",
    partnerVenueEn: "GEM Museum Shop & Artisan Bazaar",
    partnerVenueAr: "متجر المتحف المصري الكبير",
    isDemonstration: true,
    disclaimerEn: "Demonstration reward — illustrative concept, not a live merchant coupon.",
    disclaimerAr: "مكافأة تجريبية — عرض توضيحي وليست قسيمة شراء فعلية.",
  },
  {
    id: "rew-experience-200",
    pointsCost: 200,
    category: "experience",
    titleEn: "20% Off Extra Experience",
    titleAr: "خصم ٢٠٪ على تجربة إضافية",
    descriptionEn: "Proposed discount toward HoloLens Mixed-Reality or a curator workshop.",
    descriptionAr: "خصم مقترح على تجربة الهولولينز أو ورشة عمل بالمتحف.",
    partnerVenueEn: "GEM Immersive & Cultural Programs",
    partnerVenueAr: "البرامج الثقافية والتجارب الغامرة",
    isDemonstration: true,
    disclaimerEn: "Demonstration reward — proposed GEM visitor incentive program.",
    disclaimerAr: "مكافأة تجريبية — مقترح لبرنامج تحفيز زوار المتحف.",
  },
];

export interface PendingRewardCommitment {
  id: string;
  journeyId: string;
  stopId: string;
  stopName: string;
  stopArabicName: string;
  originalStopId: string;
  originalStopName: string;
  originalStopArabicName: string;
  rewardType: RewardActivityType;
  points: number;
  status: "pending_checkin" | "awarded" | "cancelled";
  acceptedAt: string;
  verifiedAt?: string;
  dedupeKey: string;
  canRevisitOriginal: boolean;
}

export interface RewardTransaction {
  id: string;
  type: "earn" | "redeem";
  pointsDelta: number;
  stopId?: string;
  rewardOfferId?: string;
  voucherCode?: string;
  reasonEn: string;
  reasonAr: string;
  timestamp: string;
  dedupeKey?: string;
  isDemonstration: boolean;
}

export interface JourneyRewardsWallet {
  journeyId: string;
  isSharedFamilyBalance: boolean;
  balance: number;
  totalEarned: number;
  totalRedeemed: number;
  rewardsEarnedCount: number;
  lastAwardedAtMs: number;
  pendingCommitments: PendingRewardCommitment[];
  transactions: RewardTransaction[];
  dismissedCongestionStopIds: string[];
  awardedDedupeKeys: string[];
}

export function createEmptyRewardsWallet(
  journeyId: string,
  mode: "solo" | "group"
): JourneyRewardsWallet {
  return {
    journeyId,
    isSharedFamilyBalance: mode === "group",
    balance: 0,
    totalEarned: 0,
    totalRedeemed: 0,
    rewardsEarnedCount: 0,
    lastAwardedAtMs: 0,
    pendingCommitments: [],
    transactions: [],
    dismissedCongestionStopIds: [],
    awardedDedupeKeys: [],
  };
}

// ---------------------------------------------------------------------------
// 3. Smart Capacity-Aware Alternative Recommendation Engine
// ---------------------------------------------------------------------------

export interface CrowdAlternativeOption {
  optionCode: "A" | "B" | "C";
  kind: "cafe_break" | "hidden_gem" | "keep_plan";
  rewardType: RewardActivityType | null;
  pointsReward: number;
  stopId: string | null;
  titleEn: string;
  titleAr: string;
  subtitleEn: string;
  subtitleAr: string;
  whyMatchEn: string;
  whyMatchAr: string;
  walkMinutes: number;
  suggestedMinutes: number;
  occupancyLevel: OccupancyLevel | null;
  occupancyPercent: number | null;
  availableCapacity: number | null;
  wheelchairAccessible: boolean;
  stepFree: boolean;
  harmonyCompatibilityPercent: number | null;
  canRevisitOriginal: boolean;
  revisitWarningEn: string | null;
  revisitWarningAr: string | null;
  redistributionScore: number;
  imageUrl: string | null;
}

export interface CrowdRedistributionAdvisory {
  status: "congested" | "clear" | "unavailable" | "stale";
  targetStopId: string;
  targetStopName: string;
  targetStopArabicName: string;
  crowd: CrowdReading | null;
  headlineEn: string;
  headlineAr: string;
  subheadEn: string;
  subheadAr: string;
  timeBudgetNoteEn: string | null;
  timeBudgetNoteAr: string | null;
  options: CrowdAlternativeOption[];
}

export interface ReturnToGalleryPrompt {
  originalStopId: string;
  originalStopName: string;
  originalStopArabicName: string;
  currentWaitMinutes: number;
  occupancyLevel: OccupancyLevel;
  canReturnWithinBudget: boolean;
  accessibilityVerified: boolean;
  messageEn: string;
  messageAr: string;
}

const CAFE_BREAK_STOP_IDS = new Set([
  "glass-court-bazaar",
  "fine-dining-terrace",
  "land-of-egypt-gardens",
]);

function estimateWalkMinutesBetween(a: MuseumStopData | undefined, b: MuseumStopData, slowPace: boolean): number {
  if (!a) return slowPace ? 5 : 3;
  const dx = a.mapX - b.mapX;
  const dy = a.mapY - b.mapY;
  const dist = Math.hypot(dx, dy);
  const floorPenalty = a.floorId !== b.floorId ? (slowPace ? 4 : 2) : 0;
  const base = Math.max(2, Math.round(dist / 14) + floorPenalty);
  return slowPace ? Math.ceil(base * 1.35) : base;
}

function estimateRemainingMinutes(journey: JourneyData): number {
  const completedMinutes = journey.stops
    .filter((s) => s.status === "completed")
    .reduce((acc, s) => acc + s.estimatedMinutes + s.walkingMinutesFromPrev, 0);
  return Math.max(15, journey.availableMinutes - completedMinutes);
}

function computeMemberHarmonyMatch(stop: MuseumStopData, journey: JourneyData): number {
  if (journey.members.length === 0) {
    return Math.round(computeAffinity(journey.evolvedVector, stop.vector) * 100);
  }
  const scores = journey.members.map((m) => computeAffinity(m.vector, stop.vector));
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  const min = Math.min(...scores);
  // Fairness-aware compatibility: rewards stops that lift everyone, not just the majority
  const blended = 0.65 * avg + 0.35 * min;
  return Math.max(52, Math.min(98, Math.round(blended * 100)));
}

function meetsAccessibility(stop: MuseumStopData, journey: JourneyData): boolean {
  const acc = journey.accessibility;
  if (acc.wheelchairFriendly && !stop.accessibility.wheelchairFriendly) return false;
  if ((acc.avoidStairs || acc.stepFreeRequired) && !stop.accessibility.stepFree) return false;
  return true;
}

function isEligibleAlternativeCrowd(reading: CrowdReading | null, provider: CrowdDataProvider, nowMs: number): boolean {
  if (!reading || provider.isStale(reading, nowMs)) return false;
  if (reading.occupancyLevel === "overcrowded" || reading.occupancyLevel === "high") return false;
  if (reading.occupancyPercent >= 78) return false;
  if (reading.availableCapacity <= 3) return false;
  if (reading.activeIncentiveRedirects >= reading.maxIncentiveRedirects) return false;
  return true;
}

const DIM_LABEL_EN: Record<DnaDimensionKey, string> = {
  monumentality: "monumental scale",
  artisticDetail: "craftsmanship & fine art",
  mystery: "ancient mysteries",
  humanStories: "everyday human stories",
  powerRoyalty: "royal heritage",
  engineeringInnovation: "ancient engineering",
};

const DIM_LABEL_AR: Record<DnaDimensionKey, string> = {
  monumentality: "العظمة المعمارية",
  artisticDetail: "الدقة الفنية والحرفية",
  mystery: "الأسرار والغموض القديم",
  humanStories: "القصص الإنسانية",
  powerRoyalty: "تاريخ الملوك",
  engineeringInnovation: "الهندسة والابتكار القديم",
};

export function evaluateCrowdRedistribution(
  journey: JourneyData,
  targetStopId: string,
  provider: CrowdDataProvider,
  options?: { nowMs?: number }
): CrowdRedistributionAdvisory {
  const nowMs = options?.nowMs ?? Date.now();
  const targetStop = MUSEUM_STOPS.find((s) => s.id === targetStopId);
  const targetName = targetStop?.name ?? targetStopId;
  const targetAr = targetStop?.arabicName ?? targetStopId;

  const reading = provider.getSnapshot(targetStopId);
  if (!reading) {
    return {
      status: "unavailable",
      targetStopId,
      targetStopName: targetName,
      targetStopArabicName: targetAr,
      crowd: null,
      headlineEn: "Live crowd data is currently unavailable.",
      headlineAr: "بيانات الازدحام غير متاحة حالياً.",
      subheadEn: "Your journey continues normally with no changes required.",
      subheadAr: "رحلتك مستمرة بشكل طبيعي دون أي تغيير.",
      timeBudgetNoteEn: null,
      timeBudgetNoteAr: null,
      options: [],
    };
  }

  if (provider.isStale(reading, nowMs)) {
    return {
      status: "stale",
      targetStopId,
      targetStopName: targetName,
      targetStopArabicName: targetAr,
      crowd: reading,
      headlineEn: "Crowd readings are outdated.",
      headlineAr: "بيانات الازدحام تحتاج تحديث.",
      subheadEn: "Skipping automatic crowd suggestions until fresh data arrives.",
      subheadAr: "تخطّي اقتراحات الازدحام التلقائية حتى وصول بيانات محدّثة.",
      timeBudgetNoteEn: null,
      timeBudgetNoteAr: null,
      options: [],
    };
  }

  const isCongested =
    reading.occupancyLevel === "overcrowded" ||
    (reading.occupancyLevel === "high" && reading.estimatedWaitMinutes >= 18);

  if (!isCongested) {
    return {
      status: "clear",
      targetStopId,
      targetStopName: targetName,
      targetStopArabicName: targetAr,
      crowd: reading,
      headlineEn: `${targetName} has comfortable crowd flow.`,
      headlineAr: `الحركة داخل ${targetAr} مريحة حالياً.`,
      subheadEn: `Estimated wait: ~${reading.estimatedWaitMinutes} min.`,
      subheadAr: `وقت الانتظار المتوقع: ~${reading.estimatedWaitMinutes} دقيقة.`,
      timeBudgetNoteEn: null,
      timeBudgetNoteAr: null,
      options: [],
    };
  }

  const remainingMinutes = estimateRemainingMinutes(journey);
  const slowPace =
    journey.accessibility.wheelchairFriendly ||
    journey.accessibility.avoidStairs ||
    journey.members.some((m) => m.ageGroup === "senior" || m.ageGroup === "child");

  const completedOrCurrentIds = new Set(
    journey.stops.filter((s) => s.status === "completed").map((s) => s.stop.id)
  );
  completedOrCurrentIds.add(targetStopId);

  // Protect scheduled events buffer
  const scheduledReservedMinutes = journey.stops
    .filter((s) => s.scheduledEvent && s.status !== "completed" && s.status !== "skipped")
    .reduce((sum, s) => sum + (s.scheduledEvent?.durationMinutes ?? 0), 0);
  const usableMinutes = Math.max(15, remainingMinutes - Math.min(20, scheduledReservedMinutes));
  const targetVisitMinutes = targetStop?.estimatedMinutes ?? 20;

  const recommendedOptions: CrowdAlternativeOption[] = [];
  let timeBudgetNoteEn: string | null = null;
  let timeBudgetNoteAr: string | null = null;

  // -------------------------------------------------------------------------
  // Option A — Take a break (Nearby Café / Restaurant / Shaded Rest) +50 pts
  // -------------------------------------------------------------------------
  // Do NOT push a 20-25 min café break on a tight solo express visitor (<= 90 min total or < 55 min usable)
  // when a café break would squeeze out priority artifacts.
  const isTightSoloBudget =
    journey.mode === "solo" && (journey.availableMinutes <= 90 || usableMinutes < 55);

  const cafeCandidates = MUSEUM_STOPS.filter(
    (s) =>
      CAFE_BREAK_STOP_IDS.has(s.id) &&
      !completedOrCurrentIds.has(s.id) &&
      meetsAccessibility(s, journey)
  )
    .map((stop) => {
      const c = provider.getSnapshot(stop.id);
      if (!isEligibleAlternativeCrowd(c, provider, nowMs) || !c) return null;
      const walkMinutes = estimateWalkMinutesBetween(targetStop, stop, slowPace);
      const breakDuration = stop.id === "glass-court-bazaar" ? 15 : 22;
      const totalNeeded = walkMinutes + breakDuration;
      const crowdRelief = (reading.occupancyPercent - c.occupancyPercent) / 100;
      const capRatio = c.availableCapacity / Math.max(1, c.capacity);
      const nearbyBonus = reading.nearbyAlternativeStopIds.includes(stop.id) ? 0.18 : 0;
      const familyBonus = journey.mode === "group" ? 0.15 : 0;
      const score =
        0.4 * crowdRelief +
        0.25 * capRatio +
        0.15 * Math.max(0, 1 - walkMinutes / 12) +
        nearbyBonus +
        familyBonus;
      return { stop, crowd: c, walkMinutes, breakDuration, totalNeeded, score };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.score - a.score);

  if (isTightSoloBudget) {
    timeBudgetNoteEn =
      "Skipped a long café break to protect your 90-minute schedule — highlighting a quick nearby discovery instead.";
    timeBudgetNoteAr =
      "تم استبعاد استراحة المقهى الطويلة حفاظاً على وقتك المحدود (٩٠ دقيقة) — واقتراح اكتشاف قريب سريع بدلاً منها.";
  } else if (cafeCandidates.length > 0) {
    const bestCafe = cafeCandidates[0];
    const canRevisit =
      usableMinutes >= bestCafe.totalNeeded + targetVisitMinutes + 4;
    recommendedOptions.push({
      optionCode: "A",
      kind: "cafe_break",
      rewardType: "cafe_break",
      pointsReward: REWARD_POINTS_BY_TYPE.cafe_break,
      stopId: bestCafe.stop.id,
      titleEn: `Take a break at ${bestCafe.stop.name}`,
      titleAr: `استراحة قصيرة في ${bestCafe.stop.arabicName}`,
      subtitleEn: `${bestCafe.walkMinutes} min walk · ${bestCafe.breakDuration} min break · ${bestCafe.crowd.occupancyPercent}% full`,
      subtitleAr: `${bestCafe.walkMinutes} د مشي · ${bestCafe.breakDuration} د استراحة · إشغال ${bestCafe.crowd.occupancyPercent}٪`,
      whyMatchEn:
        journey.mode === "group"
          ? `Comfortable seating for all ${journey.members.length} members with ${bestCafe.crowd.availableCapacity} open spots while ${targetName} clears.`
          : `Low-crowd café (${bestCafe.crowd.availableCapacity} open seats) so you skip the ${reading.estimatedWaitMinutes}-minute queue.`,
      whyMatchAr:
        journey.mode === "group"
          ? `جلسة مريحة لكل أفراد العيلة (${bestCafe.crowd.availableCapacity} مكان متاح) لحين هدوء الزحام في ${targetAr}.`
          : `مقهى هادئ (${bestCafe.crowd.availableCapacity} مقعد متاح) بدل الانتظار ${reading.estimatedWaitMinutes} دقيقة.`,
      walkMinutes: bestCafe.walkMinutes,
      suggestedMinutes: bestCafe.breakDuration,
      occupancyLevel: bestCafe.crowd.occupancyLevel,
      occupancyPercent: bestCafe.crowd.occupancyPercent,
      availableCapacity: bestCafe.crowd.availableCapacity,
      wheelchairAccessible: bestCafe.stop.accessibility.wheelchairFriendly,
      stepFree: bestCafe.stop.accessibility.stepFree,
      harmonyCompatibilityPercent: computeMemberHarmonyMatch(bestCafe.stop, journey),
      canRevisitOriginal: canRevisit,
      revisitWarningEn: canRevisit
        ? null
        : `With ${remainingMinutes} min left, choosing this break means ${targetName} may not fit afterward.`,
      revisitWarningAr: canRevisit
        ? null
        : `مع تبقّي ${remainingMinutes} دقيقة، اختيار الاستراحة قد لا يترك وقتاً كافياً للعودة إلى ${targetAr}.`,
      redistributionScore: Number(bestCafe.score.toFixed(3)),
      imageUrl: bestCafe.stop.imageUrl,
    });
  }

  // -------------------------------------------------------------------------
  // Option B — Discover a Hidden Gem (Nearby, Less Crowded Gallery) +30 pts
  // -------------------------------------------------------------------------
  const gemCandidates = MUSEUM_STOPS.filter(
    (s) =>
      !CAFE_BREAK_STOP_IDS.has(s.id) &&
      !completedOrCurrentIds.has(s.id) &&
      meetsAccessibility(s, journey)
  )
    .map((stop) => {
      const c = provider.getSnapshot(stop.id);
      if (!isEligibleAlternativeCrowd(c, provider, nowMs) || !c) return null;
      const walkMinutes = estimateWalkMinutesBetween(targetStop, stop, slowPace);
      const visitDuration = isTightSoloBudget
        ? Math.min(12, stop.estimatedMinutes)
        : Math.min(18, stop.estimatedMinutes);
      const harmonyPct = computeMemberHarmonyMatch(stop, journey);
      const crowdRelief = (reading.occupancyPercent - c.occupancyPercent) / 100;
      const capRatio = c.availableCapacity / Math.max(1, c.capacity);
      const nearbyBonus = reading.nearbyAlternativeStopIds.includes(stop.id) ? 0.2 : 0;
      const score =
        0.35 * (harmonyPct / 100) +
        0.3 * crowdRelief +
        0.2 * capRatio +
        0.15 * Math.max(0, 1 - walkMinutes / 12) +
        nearbyBonus;
      return { stop, crowd: c, walkMinutes, visitDuration, harmonyPct, score };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.score - a.score);

  if (gemCandidates.length > 0) {
    const bestGem = gemCandidates[0];
    const topDim = topDimensionOf(bestGem.stop.vector);
    const canRevisit =
      usableMinutes >= bestGem.walkMinutes + bestGem.visitDuration + Math.min(18, targetVisitMinutes);
    const isHiddenArtifact =
      bestGem.stop.id === "daily-life-ostraca" || bestGem.stop.id === "senet-afterlife-mysteries";
    const rewardType: RewardActivityType = isHiddenArtifact
      ? "less_crowded_gallery"
      : "less_crowded_gallery";
    recommendedOptions.push({
      optionCode: recommendedOptions.length === 0 ? "A" : "B",
      kind: "hidden_gem",
      rewardType,
      pointsReward: REWARD_POINTS_BY_TYPE[rewardType],
      stopId: bestGem.stop.id,
      titleEn: `Discover ${bestGem.stop.name}`,
      titleAr: `اكتشف ${bestGem.stop.arabicName}`,
      subtitleEn: `${bestGem.walkMinutes} min walk · ${bestGem.visitDuration} min visit · ${bestGem.crowd.occupancyPercent}% full`,
      subtitleAr: `${bestGem.walkMinutes} د مشي · ${bestGem.visitDuration} د زيارة · إشغال ${bestGem.crowd.occupancyPercent}٪`,
      whyMatchEn:
        journey.mode === "group"
          ? `Matches your family's interest in ${DIM_LABEL_EN[topDim]} (${bestGem.harmonyPct}% Group Harmony) with zero queue.`
          : `Matches your interest in ${DIM_LABEL_EN[topDim]} (${bestGem.harmonyPct}% DNA match) and fits your remaining ${remainingMinutes} min.`,
      whyMatchAr:
        journey.mode === "group"
          ? `يناسب اهتمام عائلتك بـ ${DIM_LABEL_AR[topDim]} (توافق عائلي ${bestGem.harmonyPct}٪) بدون أي انتظار.`
          : `يناسب شغفك بـ ${DIM_LABEL_AR[topDim]} (تطابق ${bestGem.harmonyPct}٪) ويناسب وقتك المتبقي (${remainingMinutes} د).`,
      walkMinutes: bestGem.walkMinutes,
      suggestedMinutes: bestGem.visitDuration,
      occupancyLevel: bestGem.crowd.occupancyLevel,
      occupancyPercent: bestGem.crowd.occupancyPercent,
      availableCapacity: bestGem.crowd.availableCapacity,
      wheelchairAccessible: bestGem.stop.accessibility.wheelchairFriendly,
      stepFree: bestGem.stop.accessibility.stepFree,
      harmonyCompatibilityPercent: bestGem.harmonyPct,
      canRevisitOriginal: canRevisit,
      revisitWarningEn: canRevisit
        ? null
        : `With ${remainingMinutes} min remaining, visiting ${bestGem.stop.name} first may replace ${targetName}.`,
      revisitWarningAr: canRevisit
        ? null
        : `مع تبقّي ${remainingMinutes} دقيقة، زيارة ${bestGem.stop.arabicName} أولاً قد تستبدل ${targetAr}.`,
      redistributionScore: Number(bestGem.score.toFixed(3)),
      imageUrl: bestGem.stop.imageUrl,
    });
  }

  // -------------------------------------------------------------------------
  // Option C — Continue as Planned (Zero penalty, never forced)
  // -------------------------------------------------------------------------
  recommendedOptions.push({
    optionCode: "C",
    kind: "keep_plan",
    rewardType: null,
    pointsReward: 0,
    stopId: targetStopId,
    titleEn: "Continue as planned",
    titleAr: "الاستمرار في المسار كما هو",
    subtitleEn: `Keep ${targetName} next (~${reading.estimatedWaitMinutes} min estimated wait · No penalty)`,
    subtitleAr: `إبقاء ${targetAr} كمحطة تالية (انتظار متوقع ~${reading.estimatedWaitMinutes} د · بدون أي خصم)`,
    whyMatchEn: "Your choice always comes first — keep your original route anytime.",
    whyMatchAr: "اختيارك دائماً أولاً — يمكنك متابعة مسارك الأصلي بدون أي تغيير.",
    walkMinutes: 0,
    suggestedMinutes: targetVisitMinutes,
    occupancyLevel: reading.occupancyLevel,
    occupancyPercent: reading.occupancyPercent,
    availableCapacity: reading.availableCapacity,
    wheelchairAccessible: targetStop?.accessibility.wheelchairFriendly ?? true,
    stepFree: targetStop?.accessibility.stepFree ?? true,
    harmonyCompatibilityPercent: null,
    canRevisitOriginal: true,
    revisitWarningEn: null,
    revisitWarningAr: null,
    redistributionScore: 0,
    imageUrl: targetStop?.imageUrl ?? null,
  });

  return {
    status: "congested",
    targetStopId,
    targetStopName: targetName,
    targetStopArabicName: targetAr,
    crowd: reading,
    headlineEn: `${targetName} is currently busy.`,
    headlineAr: `${targetAr} مزدحمة حالياً.`,
    subheadEn: `~${reading.estimatedWaitMinutes} min wait (${reading.occupancyPercent}% full). Turn waiting time into discovery time and earn GEM Points.`,
    subheadAr: `انتظار متوقع ~${reading.estimatedWaitMinutes} دقيقة (إشغال ${reading.occupancyPercent}٪). حوّل وقت الانتظار لاكتشاف واكسب نقاط GEM.`,
    timeBudgetNoteEn,
    timeBudgetNoteAr,
    options: recommendedOptions.slice(0, 3),
  };
}

// ---------------------------------------------------------------------------
// 4. Living Journey Integration (Insert Alternative + Reschedule Congested Stop)
// ---------------------------------------------------------------------------

export interface ApplyCrowdAlternativeResult {
  ok: boolean;
  error?: string;
  updatedJourney: JourneyData;
  commitment: PendingRewardCommitment | null;
  explanationEn: string;
  explanationAr: string;
  revisitRescheduled: boolean;
}

export function applyCrowdAlternativeToJourney(
  journey: JourneyData,
  chosenStopId: string,
  advisory: CrowdRedistributionAdvisory,
  provider: CrowdDataProvider
): ApplyCrowdAlternativeResult {
  const chosenOption = advisory.options.find((o) => o.stopId === chosenStopId && o.kind !== "keep_plan");
  if (!chosenOption || !chosenOption.stopId || !chosenOption.rewardType) {
    return {
      ok: false,
      error: "Selected alternative is not available.",
      updatedJourney: journey,
      commitment: null,
      explanationEn: "No changes were applied.",
      explanationAr: "لم يتم تطبيق أي تغييرات.",
      revisitRescheduled: false,
    };
  }

  const altStop = MUSEUM_STOPS.find((s) => s.id === chosenOption.stopId);
  if (!altStop) {
    return {
      ok: false,
      error: "Alternative stop not found in museum catalog.",
      updatedJourney: journey,
      commitment: null,
      explanationEn: "Alternative destination not found.",
      explanationAr: "المحطة البديلة غير موجودة.",
      revisitRescheduled: false,
    };
  }

  // Re-validate accessibility strictly
  if (!meetsAccessibility(altStop, journey)) {
    return {
      ok: false,
      error: "Alternative does not satisfy active accessibility constraints.",
      updatedJourney: journey,
      commitment: null,
      explanationEn: "Accessibility constraints prevented this detour.",
      explanationAr: "شروط إتاحة الوصول منعت هذا البديل.",
      revisitRescheduled: false,
    };
  }

  // Capacity & anti-displacement reservation
  const reserved = provider.reserveRedirectSlot(altStop.id);
  if (!reserved) {
    return {
      ok: false,
      error: "Alternative destination just reached its crowd-redistribution capacity limit.",
      updatedJourney: journey,
      commitment: null,
      explanationEn: "That spot filled up — please pick another low-crowd option.",
      explanationAr: "وصل هذا المكان للحد الأقصى للتحويل — يرجى اختيار بديل آخر أقل ازدحاماً.",
      revisitRescheduled: false,
    };
  }

  // Preserve completed stops; insert chosen alternative right before the congested target stop
  const targetIdx = journey.stops.findIndex(
    (s) => s.stop.id === advisory.targetStopId && s.status !== "completed"
  );
  const insertAt =
    targetIdx >= 0
      ? targetIdx
      : Math.max(
          0,
          journey.stops.findIndex((s) => s.status !== "completed" && s.status !== "skipped")
        );

  // Remove any duplicate upcoming occurrence of altStop so it never appears twice
  const cleanedStops = journey.stops.filter(
    (s) => !(s.stop.id === altStop.id && s.status !== "completed")
  );

  const prevStop = insertAt > 0 ? cleanedStops[insertAt - 1]?.stop ?? null : null;
  const newJourneyStop: JourneyStopData = {
    stopId: altStop.id,
    order: insertAt + 1,
    role: chosenOption.kind === "cafe_break" ? "break" : "hidden_gem",
    assignedToMember: null,
    whyRecommended:
      chosenOption.kind === "cafe_break"
        ? `Smart Crowd Break (+${chosenOption.pointsReward} GEM Points on check-in): ${chosenOption.whyMatchEn}`
        : `Low-Crowd Discovery (+${chosenOption.pointsReward} GEM Points on check-in): ${chosenOption.whyMatchEn}`,
    walkingMinutesFromPrev: chosenOption.walkMinutes,
    estimatedMinutes: chosenOption.suggestedMinutes,
    status: "current",
    fascinated: false,
    deepDiveOpened: false,
    lookUpDone: false,
    stop: altStop,
    memberPerspectives: buildMemberPerspectives(
      altStop,
      journey.members,
      journey.accessibility,
      journey.preferredContentDepth
    ),
    directionsFromPrev: buildDirectionsFromPrev(
      prevStop,
      altStop,
      journey.entryGate,
      journey.accessibility
    ),
  };

  // Mark previous "current" stops as "upcoming" while keeping "completed" untouched
  const nextStops: JourneyStopData[] = cleanedStops.map((s) =>
    s.status === "current" ? { ...s, status: "upcoming" as const } : { ...s }
  );

  // Insert alternative at insertAt
  const clampedInsert = Math.min(insertAt, nextStops.length);
  nextStops.splice(clampedInsert, 0, newJourneyStop);

  // If revisit cannot fit within remaining time, mark the original congested stop as optional/deferred
  let revisitRescheduled = chosenOption.canRevisitOriginal;
  if (!revisitRescheduled) {
    const idxOrig = nextStops.findIndex(
      (s) => s.stop.id === advisory.targetStopId && s.status !== "completed"
    );
    if (idxOrig >= 0) {
      nextStops[idxOrig] = {
        ...nextStops[idxOrig],
        status: "skipped",
        whyRecommended: `Deferred due to ${advisory.crowd?.estimatedWaitMinutes ?? 25}-min queue and remaining time budget.`,
      };
    }
  }

  // Re-index orders, directions, and total planned minutes
  const reindexed: JourneyStopData[] = nextStops.map((s, idx) => ({
    ...s,
    order: idx + 1,
    directionsFromPrev:
      idx === 0
        ? buildDirectionsFromPrev(null, s.stop, journey.entryGate, journey.accessibility)
        : buildDirectionsFromPrev(
            nextStops[idx - 1].stop,
            s.stop,
            journey.entryGate,
            journey.accessibility
          ),
  }));

  const totalPlannedMinutes = reindexed
    .filter((s) => s.status !== "skipped")
    .reduce((sum, s) => sum + s.estimatedMinutes + s.walkingMinutesFromPrev, 0);

  const fairness = computeGroupFairness(reindexed, journey.members);

  const explanationEn = revisitRescheduled
    ? `Added ${altStop.name} now while ${advisory.targetStopName} clears (~${advisory.crowd?.estimatedWaitMinutes ?? 20} min queue avoided). ${advisory.targetStopName} stays rescheduled next. Complete your check-in to earn +${chosenOption.pointsReward} GEM Points.`
    : `Swapped to ${altStop.name} to avoid the ${advisory.crowd?.estimatedWaitMinutes ?? 20}-min queue within your remaining time. Complete your check-in to earn +${chosenOption.pointsReward} GEM Points.`;

  const explanationAr = revisitRescheduled
    ? `تمت إضافة ${altStop.arabicName} الآن لحين هدوء الزحام في ${advisory.targetStopArabicName}، وتمت إعادة جدولة العودة إليها بعدها. أكمل الزيارة لتحصل على +${chosenOption.pointsReward} نقطة GEM.`
    : `تم التحويل إلى ${altStop.arabicName} لتفادي الزحام ضمن وقتك المتبقي. أكمل الزيارة لتحصل على +${chosenOption.pointsReward} نقطة GEM.`;

  const updatedJourney: JourneyData = {
    ...journey,
    stops: reindexed,
    totalPlannedMinutes,
    fairnessScores: fairness.fairnessScores,
    fairnessHarmonyIndex: fairness.fairnessHarmonyIndex,
    replanCount: journey.replanCount + 1,
    lastReplanReason: explanationEn,
  };

  const dedupeKey = `${journey.id}:${altStop.id}:${chosenOption.rewardType}`;
  const commitment: PendingRewardCommitment = {
    id: `rew_commit_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    journeyId: journey.id,
    stopId: altStop.id,
    stopName: altStop.name,
    stopArabicName: altStop.arabicName,
    originalStopId: advisory.targetStopId,
    originalStopName: advisory.targetStopName,
    originalStopArabicName: advisory.targetStopArabicName,
    rewardType: chosenOption.rewardType,
    points: chosenOption.pointsReward,
    status: "pending_checkin",
    acceptedAt: new Date().toISOString(),
    dedupeKey,
    canRevisitOriginal: revisitRescheduled,
  };

  return {
    ok: true,
    updatedJourney,
    commitment,
    explanationEn,
    explanationAr,
    revisitRescheduled,
  };
}

// ---------------------------------------------------------------------------
// 5. Verified Check-In Awarding, Anti-Abuse & Demo Redemption
// ---------------------------------------------------------------------------

export function registerPendingReward(
  wallet: JourneyRewardsWallet,
  commitment: PendingRewardCommitment
): JourneyRewardsWallet {
  // Prevent duplicate pending commitment for the same dedupeKey
  if (
    wallet.awardedDedupeKeys.includes(commitment.dedupeKey) ||
    wallet.pendingCommitments.some(
      (c) => c.dedupeKey === commitment.dedupeKey && c.status === "pending_checkin"
    )
  ) {
    return wallet;
  }
  return {
    ...wallet,
    pendingCommitments: [...wallet.pendingCommitments, commitment],
  };
}

export interface VerifyCheckinResult {
  ok: boolean;
  awarded: boolean;
  pointsAwarded: number;
  wallet: JourneyRewardsWallet;
  messageEn: string;
  messageAr: string;
}

export function verifyAndAwardReward(
  wallet: JourneyRewardsWallet,
  stopId: string,
  options?: { nowMs?: number; bypassCooldownForDemo?: boolean }
): VerifyCheckinResult {
  const nowMs = options?.nowMs ?? Date.now();
  const pending = wallet.pendingCommitments.find(
    (c) => c.stopId === stopId && c.status === "pending_checkin"
  );

  if (!pending) {
    return {
      ok: false,
      awarded: false,
      pointsAwarded: 0,
      wallet,
      messageEn: "No pending GEM Rewards check-in found for this stop.",
      messageAr: "لا توجد مكافأة معلّقة لهذه المحطة.",
    };
  }

  // Anti-duplicate check
  if (wallet.awardedDedupeKeys.includes(pending.dedupeKey)) {
    return {
      ok: false,
      awarded: false,
      pointsAwarded: 0,
      wallet,
      messageEn: "Reward already claimed for this activity (duplicate prevented).",
      messageAr: "تم استلام مكافأة هذا النشاط مسبقاً (تم منع التكرار).",
    };
  }

  // Anti-farming cap per visit
  if (wallet.rewardsEarnedCount >= MAX_REWARDS_PER_VISIT) {
    return {
      ok: false,
      awarded: false,
      pointsAwarded: 0,
      wallet,
      messageEn: `Visit limit reached (${MAX_REWARDS_PER_VISIT} crowd rewards per visit).`,
      messageAr: `تم الوصول للحد الأقصى لمكافآت الزيارة (${MAX_REWARDS_PER_VISIT} مكافآت).`,
    };
  }

  // Anti-rapid-click cooldown
  if (
    !options?.bypassCooldownForDemo &&
    wallet.lastAwardedAtMs > 0 &&
    nowMs - wallet.lastAwardedAtMs < CHECKIN_COOLDOWN_MS
  ) {
    return {
      ok: false,
      awarded: false,
      pointsAwarded: 0,
      wallet,
      messageEn: "Please complete your current experience before claiming another reward.",
      messageAr: "يرجى إتمام التجربة الحالية قبل استلام مكافأة أخرى.",
    };
  }

  const verifiedAt = new Date(nowMs).toISOString();
  const tx: RewardTransaction = {
    id: `tx_earn_${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    type: "earn",
    pointsDelta: pending.points,
    stopId: pending.stopId,
    reasonEn: `Verified check-in at ${pending.stopName} (helped ease crowding at ${pending.originalStopName})`,
    reasonAr: `تأكيد زيارة ${pending.stopArabicName} (ساهمت في تخفيف الازدحام في ${pending.originalStopArabicName})`,
    timestamp: verifiedAt,
    dedupeKey: pending.dedupeKey,
    isDemonstration: true,
  };

  const nextWallet: JourneyRewardsWallet = {
    ...wallet,
    balance: wallet.balance + pending.points,
    totalEarned: wallet.totalEarned + pending.points,
    rewardsEarnedCount: wallet.rewardsEarnedCount + 1,
    lastAwardedAtMs: nowMs,
    pendingCommitments: wallet.pendingCommitments.map((c) =>
      c.id === pending.id ? { ...c, status: "awarded", verifiedAt } : c
    ),
    transactions: [tx, ...wallet.transactions],
    awardedDedupeKeys: [...wallet.awardedDedupeKeys, pending.dedupeKey],
  };

  return {
    ok: true,
    awarded: true,
    pointsAwarded: pending.points,
    wallet: nextWallet,
    messageEn: `+${pending.points} GEM Points awarded for completing ${pending.stopName}!`,
    messageAr: `تمت إضافة +${pending.points} نقطة GEM لإتمامك ${pending.stopArabicName}!`,
  };
}

export interface RedeemRewardResult {
  ok: boolean;
  wallet: JourneyRewardsWallet;
  voucherCode: string | null;
  offer: GemDemoRewardOffer | null;
  messageEn: string;
  messageAr: string;
}

export function redeemDemoReward(
  wallet: JourneyRewardsWallet,
  rewardOfferId: string,
  catalog: GemDemoRewardOffer[] = GEM_DEMO_REWARDS
): RedeemRewardResult {
  const offer = catalog.find((o) => o.id === rewardOfferId);
  if (!offer) {
    return {
      ok: false,
      wallet,
      voucherCode: null,
      offer: null,
      messageEn: "Reward offer not found.",
      messageAr: "العرض غير موجود.",
    };
  }
  if (wallet.balance < offer.pointsCost) {
    return {
      ok: false,
      wallet,
      voucherCode: null,
      offer,
      messageEn: `You need ${offer.pointsCost - wallet.balance} more GEM Points for this reward.`,
      messageAr: `تحتاج إلى ${offer.pointsCost - wallet.balance} نقطة إضافية لهذا العرض.`,
    };
  }

  const voucherCode = `GEM-DEMO-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const tx: RewardTransaction = {
    id: `tx_redeem_${Date.now().toString(36)}`,
    type: "redeem",
    pointsDelta: -offer.pointsCost,
    rewardOfferId: offer.id,
    voucherCode,
    reasonEn: `Demo voucher redeemed: ${offer.titleEn} (${voucherCode})`,
    reasonAr: `قسيمة تجريبية: ${offer.titleAr} (${voucherCode})`,
    timestamp: new Date().toISOString(),
    isDemonstration: true,
  };

  const nextWallet: JourneyRewardsWallet = {
    ...wallet,
    balance: wallet.balance - offer.pointsCost,
    totalRedeemed: wallet.totalRedeemed + offer.pointsCost,
    transactions: [tx, ...wallet.transactions],
  };

  return {
    ok: true,
    wallet: nextWallet,
    voucherCode,
    offer,
    messageEn: `Demo voucher ${voucherCode} generated (proposed GEM partner reward — no real payment).`,
    messageAr: `تم إصدار القسيمة التجريبية ${voucherCode} (مكافأة مقترحة للشركاء — بدون دفع فعلي).`,
  };
}

export function evaluateReturnToGalleryPrompt(
  journey: JourneyData,
  wallet: JourneyRewardsWallet,
  provider: CrowdDataProvider
): ReturnToGalleryPrompt | null {
  const latestAwarded = [...wallet.pendingCommitments]
    .reverse()
    .find((c) => c.status === "awarded");
  if (!latestAwarded) return null;

  const origJourneyStop = journey.stops.find(
    (s) => s.stop.id === latestAwarded.originalStopId && s.status !== "completed"
  );
  if (!origJourneyStop) return null;

  const reading = provider.getSnapshot(latestAwarded.originalStopId);
  if (!reading || provider.isStale(reading)) return null;
  if (reading.occupancyLevel !== "low" && reading.occupancyLevel !== "moderate") return null;

  const remainingMinutes = estimateRemainingMinutes(journey);
  const canReturn = remainingMinutes >= origJourneyStop.estimatedMinutes;
  const accessible = meetsAccessibility(origJourneyStop.stop, journey);

  if (!accessible) return null;

  return {
    originalStopId: origJourneyStop.stop.id,
    originalStopName: origJourneyStop.stop.name,
    originalStopArabicName: origJourneyStop.stop.arabicName,
    currentWaitMinutes: reading.estimatedWaitMinutes,
    occupancyLevel: reading.occupancyLevel,
    canReturnWithinBudget: canReturn,
    accessibilityVerified: accessible,
    messageEn: canReturn
      ? `${origJourneyStop.stop.name} is calmer now (~${reading.estimatedWaitMinutes} min wait). Ready to return and continue your journey?`
      : `${origJourneyStop.stop.name} is calmer now (~${reading.estimatedWaitMinutes} min wait), though your remaining time (${remainingMinutes} min) is tight.`,
    messageAr: canReturn
      ? `الازدحام خفّ الآن في ${origJourneyStop.stop.arabicName} (انتظار ~${reading.estimatedWaitMinutes} د). جاهز للعودة واستكمال رحلتك؟`
      : `الازدحام خفّ في ${origJourneyStop.stop.arabicName}، لكن الوقت المتبقي (${remainingMinutes} د) ضيق قليلاً.`,
  };
}
