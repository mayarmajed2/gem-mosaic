import type { MuseumStopData, WalkingPace } from "./gemData";

export type AccessGateId =
  | "gate-2"
  | "gate-3-4"
  | "gate-5-6"
  | "gate-7"
  | "gate-7-prime"
  | "gate-9"
  | "zone-10";

export interface AccessGateSpec {
  id: AccessGateId;
  gateNumber: string;
  shortLabelEn: string;
  shortLabelAr: string;
  label: string;
  labelAr: string;
  purpose: string;
  purposeAr: string;
  recommendedFor: string;
  recommendedForAr: string;
  transportMode: "rideshare" | "parking" | "dining" | "conservation" | "vip_events" | "tour_bus";
  /** Coordinates on the 0..100 GEM Prism Campus Map perimeter */
  mapX: number;
  mapY: number;
  /** Baseline walk minutes from this gate to its natural opening stop */
  baseApproachMinutes: number;
  /** Preferred opening stop sequence for natural campus flow from this gate */
  preferredOpeningOrder: string[];
  stepFreeGuidanceEn: string;
  stepFreeGuidanceAr: string;
  exitReturnCueEn: string;
  exitReturnCueAr: string;
  sourceVerified: boolean;
}

export const GEM_ACCESS_GATES: AccessGateSpec[] = [
  {
    id: "gate-2",
    gateNumber: "Gate 2",
    shortLabelEn: "Gate 2 · Uber / Drop-off",
    shortLabelAr: "بوابة ٢ · أوبر / توصيل",
    label: "Uber, Visitors Pickup & Drop-off",
    labelAr: "أوبر وتوصيل واستلام الزوار",
    purpose:
      "Closest direct drop-off to the Ticketing Building and Entrance Courtyard (~2 min to Hanging Obelisk).",
    purposeAr:
      "أقرب نقطة نزول مباشرة إلى مبنى التذاكر وساحة الدخول (~دقيقتان إلى المسلة المعلقة).",
    recommendedFor: "Rideshare (Uber/Careem), taxis, and mobility-assisted guests.",
    recommendedForAr: "سيارات أوبر وكريم والتاكسي والزوار ذوي الاحتياجات الحركية.",
    transportMode: "rideshare",
    mapX: 78,
    mapY: 40,
    baseApproachMinutes: 2,
    preferredOpeningOrder: [
      "hanging-obelisk",
      "grand-hall-ramses",
      "grand-staircase",
      "giza-panoramic-window",
      "tutankhamun-galleries",
    ],
    stepFreeGuidanceEn:
      "Step-free curb-cut drop-off with a flat, shaded 2-minute promenade straight to Ticketing and the Hanging Obelisk.",
    stepFreeGuidanceAr:
      "نقطة نزول مستوية بدون درجات مع ممر مظلّل لمدة دقيقتين مباشرة إلى التذاكر والمسلة المعلقة.",
    exitReturnCueEn:
      "Exit via Entrance Courtyard → Gate 2 Pickup Bay (East Perimeter) for Uber/Careem pickup (~3 min walk).",
    exitReturnCueAr:
      "اتجه عبر ساحة الدخول ← منطقة استلام بوابة ٢ (الطريق الشرقي) لسيارات أوبر وكريم (~٣ دقائق مشي).",
    sourceVerified: true,
  },
  {
    id: "gate-3-4",
    gateNumber: "Gates 3 & 4",
    shortLabelEn: "Gates 3–4 · EGOTH 1 (P1)",
    shortLabelAr: "بوابة ٣–٤ · موقف إيجوث ١",
    label: "EGOTH 1 Visitor Parking (P1)",
    labelAr: "موقف سيارات الزوار إيجوث ١ (P1)",
    purpose:
      "East visitor parking entry (~6 min shaded pedestrian approach to Ticketing & Entrance Courtyard).",
    purposeAr:
      "مدخل موقف الزوار الشرقي (~٦ دقائق مشياً على الممر المظلّل نحو التذاكر وساحة الدخول).",
    recommendedFor: "Private cars parked in P1 / EGOTH 1.",
    recommendedForAr: "السيارات الخاصة في موقف P1 / إيجوث ١.",
    transportMode: "parking",
    mapX: 89,
    mapY: 58,
    baseApproachMinutes: 6,
    preferredOpeningOrder: [
      "hanging-obelisk",
      "grand-hall-ramses",
      "grand-staircase",
      "giza-panoramic-window",
    ],
    stepFreeGuidanceEn:
      "Step-free paved promenade from P1 parking with rest benches every 90m toward Ticketing.",
    stepFreeGuidanceAr:
      "ممر مشاة مستوٍ بدون سلالم من موقف P1 مع مقاعد استراحة كل ٩٠ متراً نحو مبنى التذاكر.",
    exitReturnCueEn:
      "Follow East Parking signs from Entrance Courtyard → Gates 3 & 4 back to EGOTH 1 / P1 (~6 min walk).",
    exitReturnCueAr:
      "اتبع لافتات الموقف الشرقي من ساحة الدخول ← بوابتي ٣ و٤ للعودة إلى سيارتك في إيجوث ١ (~٦ دقائق).",
    sourceVerified: true,
  },
  {
    id: "gate-5-6",
    gateNumber: "Gates 5 & 6",
    shortLabelEn: "Gates 5–6 · EGOTH 2",
    shortLabelAr: "بوابة ٥–٦ · موقف إيجوث ٢",
    label: "EGOTH 2 Visitor Parking",
    labelAr: "موقف سيارات الزوار إيجوث ٢",
    purpose:
      "South-East parking entry (~7 min approach with direct access toward Ticketing or the Fine Dining wing).",
    purposeAr:
      "مدخل الموقف الجنوبي الشرقي (~٧ دقائق مشي مع وصول مباشر نحو التذاكر أو جناح المطاعم).",
    recommendedFor: "Peak-day private vehicle visitors parked in EGOTH 2.",
    recommendedForAr: "زوار السيارات الخاصة في أيام الذروة بموقف إيجوث ٢.",
    transportMode: "parking",
    mapX: 83,
    mapY: 77,
    baseApproachMinutes: 7,
    preferredOpeningOrder: [
      "hanging-obelisk",
      "fine-dining-terrace",
      "grand-hall-ramses",
      "grand-staircase",
    ],
    stepFreeGuidanceEn:
      "Step-free wide ramped walkway from EGOTH 2 connecting cleanly to both the Entrance Courtyard and the Southern Terrace.",
    stepFreeGuidanceAr:
      "ممر منحدر واسع من إيجوث ٢ يصل بسلاسة إلى ساحة الدخول والشرفة الجنوبية.",
    exitReturnCueEn:
      "Follow South-East Parking signs → Gates 5 & 6 back to EGOTH 2 Parking (~7 min walk).",
    exitReturnCueAr:
      "اتبع لافتات الموقف الجنوبي الشرقي ← بوابتي ٥ و٦ للعودة إلى سيارتك في إيجوث ٢ (~٧ دقائق).",
    sourceVerified: true,
  },
  {
    id: "gate-7",
    gateNumber: "Gate 7",
    shortLabelEn: "Gate 7 · Fine Dining",
    shortLabelAr: "بوابة ٧ · المطاعم الفاخرة",
    label: "Fine Dining & South Access",
    labelAr: "مدخل المطاعم الفاخرة والجنوب",
    purpose:
      "South entrance directly adjacent to Fine Dining & Conservation Center (~2 min to Fine Dining / Giza Panorama side).",
    purposeAr:
      "المدخل الجنوبي الملاصق مباشرة للمطاعم الفاخرة ومركز الترميم (~دقيقتان إلى شرفة المطاعم وإطلالة الجيزة).",
    recommendedFor: "Dining-first guests, evening visitors, and Giza Plateau sunset views.",
    recommendedForAr: "ضيوف المطاعم الفاخرة وزيارات المساء وإطلالة غروب الأهرامات.",
    transportMode: "dining",
    mapX: 59,
    mapY: 91,
    baseApproachMinutes: 2,
    preferredOpeningOrder: [
      "fine-dining-terrace",
      "giza-panoramic-window",
      "conservation-center-overlook",
      "land-of-egypt-gardens",
      "tutankhamun-galleries",
      "grand-staircase",
      "grand-hall-ramses",
    ],
    stepFreeGuidanceEn:
      "Level southern terrace approach (~2 min) straight to Fine Dining and step-free lifts up to the Giza Panorama galleries.",
    stepFreeGuidanceAr:
      "مدخل جنوبي مستوٍ (~دقيقتان) مباشرة إلى المطاعم الفاخرة والمصاعد نحو إطلالة الجيزة والقاعات.",
    exitReturnCueEn:
      "Return along the Southern Terrace overlooking the Giza Plateau → Gate 7 (~2 min walk).",
    exitReturnCueAr:
      "عد عبر الشرفة الجنوبية المطلة على هضبة الجيزة ← بوابة ٧ (~دقيقتان مشي).",
    sourceVerified: true,
  },
  {
    id: "gate-7-prime",
    gateNumber: "Gate 7'",
    shortLabelEn: "Gate 7' · Conservation",
    shortLabelAr: "بوابة ٧' · مركز الترميم",
    label: "Conservation Center Access (P3)",
    labelAr: "مدخل مركز الترميم (P3)",
    purpose:
      "Direct southwestern access adjacent to the GEM Conservation Center and Parking P3.",
    purposeAr:
      "مدخل جنوبي غربي مباشر بجوار مركز ترميم المتحف المصري الكبير وموقف P3.",
    recommendedFor: "Conservation lab tours, researchers, and P3 parking.",
    recommendedForAr: "جولات معامل الترميم والباحثين وموقف P3.",
    transportMode: "conservation",
    mapX: 40,
    mapY: 87,
    baseApproachMinutes: 3,
    preferredOpeningOrder: [
      "conservation-center-overlook",
      "land-of-egypt-gardens",
      "fine-dining-terrace",
      "khufu-boats-museum",
      "grand-hall-ramses",
    ],
    stepFreeGuidanceEn:
      "Direct step-free garden walkway from P3 into the Conservation Center overlook and Land of Egypt Gardens.",
    stepFreeGuidanceAr:
      "ممر حدائق مستوٍ بدون سلالم من موقف P3 مباشرة إلى نافذة مركز الترميم وحدائق أرض مصر.",
    exitReturnCueEn:
      "Follow South-West Conservation Promenade → Gate 7' & P3 Parking (~3 min walk).",
    exitReturnCueAr:
      "اتبع ممر الترميم الجنوبي الغربي ← بوابة ٧' وموقف P3 (~٣ دقائق مشي).",
    sourceVerified: true,
  },
  {
    id: "gate-9",
    gateNumber: "Gate 9",
    shortLabelEn: "Gate 9 · VIP & Events",
    shortLabelAr: "بوابة ٩ · كبار الشخصيات والفعاليات",
    label: "VIP, Events & Cultural Programming Access",
    labelAr: "مدخل كبار الشخصيات والفعاليات الثقافية",
    purpose:
      "North-West access for VIPs, Art Cairo, GEM Talks, and RiseUp/Events guests (~4 min toward CCB / Events Park / Grand Hall).",
    purposeAr:
      "مدخل شمالي غربي لكبار الشخصيات وضيوف آرت كايرو وحوارات المتحف ورايز أب (~٤ دقائق نحو الساحة الثقافية والبهو العظيم).",
    recommendedFor: "VIP delegations, Art Cairo, GEM Talks, and RiseUp Summit attendees.",
    recommendedForAr: "كبار الشخصيات وضيوف آرت كايرو وحوارات المتحف وقمة رايز أب.",
    transportMode: "vip_events",
    mapX: 33,
    mapY: 22,
    baseApproachMinutes: 4,
    preferredOpeningOrder: [
      "glass-court-bazaar",
      "hololens-immersion",
      "grand-hall-ramses",
      "khufu-boats-museum",
      "grand-staircase",
    ],
    stepFreeGuidanceEn:
      "Priority step-free courtyard entry from North-West Gate 9 directly into the Cultural Commercial Building [CCB] and Grand Hall.",
    stepFreeGuidanceAr:
      "دخول ميسّر ذو أولوية بدون سلالم من بوابة ٩ الشمالية الغربية مباشرة إلى المبنى الثقافي التجاري والبهو العظيم.",
    exitReturnCueEn:
      "Exit via Cultural Commercial Building [CCB] Courtyard → Gate 9 VIP / Events Drop-off (~4 min walk).",
    exitReturnCueAr:
      "اتجه عبر ساحة المبنى الثقافي التجاري ← بوابة ٩ لكبار الشخصيات والفعاليات (~٤ دقائق مشي).",
    sourceVerified: true,
  },
  {
    id: "zone-10",
    gateNumber: "Zone 10",
    shortLabelEn: "Zone 10 · Bus / Village",
    shortLabelAr: "منطقة ١٠ · حافلات / القرية",
    label: "Bus Pick-up & The Village (North)",
    labelAr: "موقف الحافلات السياحية والقرية (الشمال)",
    purpose:
      "Tour bus drop-off/pick-up area entering via The Village & Glass Court / Cultural Commercial Building (~5 min walk to Grand Hall).",
    purposeAr:
      "منطقة نزول واستلام الحافلات السياحية عبر القرية والساحة الزجاجية والمبنى الثقافي التجاري (~٥ دقائق مشياً إلى البهو العظيم).",
    recommendedFor: "Tour groups, school trips, and coach arrivals.",
    recommendedForAr: "المجموعات السياحية والرحلات المدرسية والقادمين بالحافلات.",
    transportMode: "tour_bus",
    mapX: 55,
    mapY: 13,
    baseApproachMinutes: 5,
    preferredOpeningOrder: [
      "glass-court-bazaar",
      "hololens-immersion",
      "grand-hall-ramses",
      "khufu-boats-museum",
      "grand-staircase",
      "tutankhamun-galleries",
    ],
    stepFreeGuidanceEn:
      "Step-free level coach plaza through The Village and climate-controlled Glass Court straight to the Grand Hall.",
    stepFreeGuidanceAr:
      "ساحة حافلات واسعة ومستوية تمر عبر القرية والساحة الزجاجية المكيفة مباشرة إلى البهو العظيم.",
    exitReturnCueEn:
      "Walk north through the Glass Court & The Village → Zone 10 Tour Bus Pick-up Plaza (~5 min walk).",
    exitReturnCueAr:
      "اتجه شمالاً عبر الساحة الزجاجية والقرية ← منطقة ١٠ لاستلام الحافلات السياحية (~٥ دقائق مشي).",
    sourceVerified: true,
  },
];

export const ACCESS_GATE_BY_ID: Record<AccessGateId, AccessGateSpec> = Object.fromEntries(
  GEM_ACCESS_GATES.map((g) => [g.id, g])
) as Record<AccessGateId, AccessGateSpec>;

/**
 * Resolves any canonical gate ID ("gate-2", "zone-10") OR human-readable legacy string
 * ("Gate 2 (Uber / Drop-off)", "Gates 3 & 4", "Point 10", "Gate 7'") into a canonical AccessGateSpec.
 */
export function resolveAccessGate(input?: string | null): AccessGateSpec {
  if (!input) return ACCESS_GATE_BY_ID["gate-2"];
  const raw = input.trim().toLowerCase();

  if (raw in ACCESS_GATE_BY_ID) {
    return ACCESS_GATE_BY_ID[raw as AccessGateId];
  }
  if (raw.includes("7'") || raw.includes("7 prime") || raw.includes("7-prime") || raw.includes("conservation")) {
    return ACCESS_GATE_BY_ID["gate-7-prime"];
  }
  if (raw.includes("gate 7") || raw.includes("dining") || raw === "7") {
    return ACCESS_GATE_BY_ID["gate-7"];
  }
  if (raw.includes("10") || raw.includes("bus") || raw.includes("village")) {
    return ACCESS_GATE_BY_ID["zone-10"];
  }
  if (raw.includes("9") || raw.includes("vip") || raw.includes("event")) {
    return ACCESS_GATE_BY_ID["gate-9"];
  }
  if (raw.includes("5") || raw.includes("6") || raw.includes("egoth 2")) {
    return ACCESS_GATE_BY_ID["gate-5-6"];
  }
  if (raw.includes("3") || raw.includes("4") || raw.includes("egoth 1") || raw.includes("p1")) {
    return ACCESS_GATE_BY_ID["gate-3-4"];
  }
  return ACCESS_GATE_BY_ID["gate-2"];
}

/**
 * Computes gate-anchored walking minutes from a specific Entry Gate to the first stop.
 */
export function computeGateFirstLegMinutes(
  gate: AccessGateSpec,
  firstStop: MuseumStopData,
  opts: { stepFree: boolean; pace: WalkingPace; timeBudget: number }
): number {
  const preferredIdx = gate.preferredOpeningOrder.indexOf(firstStop.id);
  let minutes = gate.baseApproachMinutes;

  if (preferredIdx === 0) {
    minutes = gate.baseApproachMinutes;
  } else if (preferredIdx > 0) {
    minutes = gate.baseApproachMinutes + Math.min(3, preferredIdx);
  } else {
    const dist = Math.hypot(gate.mapX - firstStop.mapX, gate.mapY - firstStop.mapY);
    minutes = Math.max(gate.baseApproachMinutes, Math.min(11, Math.round(dist * 0.14)));
  }

  if (opts.pace === "gentle") minutes += 1;
  else if (opts.pace === "brisk") minutes = Math.max(2, minutes - 1);

  if (opts.stepFree && firstStop.floorId === "L2") {
    minutes += 2;
  }

  if (opts.timeBudget <= 30) {
    minutes = Math.min(minutes, Math.max(2, gate.baseApproachMinutes));
  }

  return Math.max(2, minutes);
}

/**
 * Spatial ordering score adapted to the visitor's selected Entry Gate so the opening sequence
 * flows naturally from where they actually arrived on GEM's campus.
 */
export function getGateSpatialOrderScore(stop: MuseumStopData, gate: AccessGateSpec): number {
  const baseOrder: Record<string, number> = {
    "hanging-obelisk": 10,
    "grand-hall-ramses": 20,
    "grand-staircase": 30,
    "giza-panoramic-window": 40,
    "tutankhamun-galleries": 50,
    "royal-regalia-treasury": 60,
    "daily-life-ostraca": 70,
    "senet-afterlife-mysteries": 80,
    "khufu-boats-museum": 90,
    "hololens-immersion": 100,
    "children-museum": 110,
    "conservation-center-overlook": 120,
    "land-of-egypt-gardens": 130,
    "fine-dining-terrace": 140,
    "glass-court-bazaar": 150,
  };

  const preferredIdx = gate.preferredOpeningOrder.indexOf(stop.id);
  if (preferredIdx !== -1) {
    return preferredIdx + 1;
  }

  return baseOrder[stop.id] ?? 100;
}

export function buildGateEntryDirections(
  gate: AccessGateSpec,
  firstStop: MuseumStopData,
  stepFree: boolean
): {
  summary: string;
  steps: string[];
  floorChange: string | null;
  accessibleRouteNote: string;
  signageCue: string;
} {
  let gateIntro: string;
  let toFirst: string;
  let signageCue: string;

  switch (gate.id) {
    case "gate-2":
      gateIntro = `Arrive at Gate 2 (Uber / Visitor Drop-off) and walk straight west (~2 min) through Ticketing & Security into the Entrance Courtyard.`;
      toFirst =
        firstStop.id === "hanging-obelisk"
          ? "The suspended red granite Hanging Obelisk rises directly ahead in the Entrance Courtyard."
          : `Cross past the Hanging Obelisk and follow main axis signage toward ${firstStop.zone}.`;
      signageCue = `Gate 2 → Ticketing → Entrance Courtyard → ${firstStop.zone}`;
      break;
    case "gate-3-4":
      gateIntro = `Exit EGOTH 1 / P1 Parking through Gates 3 & 4 and follow the shaded eastern pedestrian promenade (~6 min) to the Ticketing Building.`;
      toFirst = `Pass visitor security into the Entrance Courtyard and continue directly toward ${firstStop.zone}.`;
      signageCue = `Gates 3–4 (EGOTH 1) → Ticketing → ${firstStop.zone}`;
      break;
    case "gate-5-6":
      gateIntro = `Exit EGOTH 2 Parking via Gates 5 & 6 and follow the southeastern landscaped approach (~7 min) toward Ticketing & the Southern Terrace.`;
      toFirst =
        firstStop.id === "fine-dining-terrace"
          ? "Bear left along the Southern Terrace promenade straight toward the Fine Dining & Giza Plateau overlook."
          : `Pass Ticketing into the Entrance Courtyard and follow signage to ${firstStop.zone}.`;
      signageCue = `Gates 5–6 (EGOTH 2) → Entrance Courtyard → ${firstStop.zone}`;
      break;
    case "gate-7":
      gateIntro = `Enter at Gate 7 (Fine Dining & South Access) directly beside the Southern Terrace (~2 min approach).`;
      toFirst =
        firstStop.id === "fine-dining-terrace"
          ? "You are steps from the Fine Dining & Pyramid View Terrace overlooking the Giza Plateau."
          : `Follow the Southern Terrace past Fine Dining toward ${firstStop.zone}.`;
      signageCue = `Gate 7 → Fine Dining Wing → ${firstStop.zone}`;
      break;
    case "gate-7-prime":
      gateIntro = `Enter via Gate 7' (Conservation Center & P3 Access) on the southwestern campus perimeter (~3 min walk).`;
      toFirst = `Follow the landscaped Conservation Promenade toward ${firstStop.zone}.`;
      signageCue = `Gate 7' (P3) → Conservation Center → ${firstStop.zone}`;
      break;
    case "gate-9":
      gateIntro = `Enter via Gate 9 (VIP / Events & Cultural Programming) on the northwestern corner (~4 min approach).`;
      toFirst = `Proceed through the Cultural Commercial Building [CCB] & Events Courtyard straight toward ${firstStop.zone}.`;
      signageCue = `Gate 9 (VIP/Events) → CCB / Events Park → ${firstStop.zone}`;
      break;
    case "zone-10":
      gateIntro = `Disembark at Zone 10 (Tour Bus Pick-up / The Village — North) and walk south (~5 min) through The Village into the sunlit Glass Court.`;
      toFirst =
        firstStop.id === "glass-court-bazaar"
          ? "Step directly into the Glass Court & Cultural Commercial Building [CCB] hub."
          : `Pass through the Glass Court & Cultural Commercial Building [CCB] into the Grand Hall spine toward ${firstStop.zone}.`;
      signageCue = `Zone 10 (Bus) → The Village → Glass Court → ${firstStop.zone}`;
      break;
  }

  return {
    summary: `From ${gate.gateNumber} to ${firstStop.name}`,
    steps: [gateIntro, toFirst, `Landmark check: ${firstStop.wayfindingLandmark}.`],
    floorChange: firstStop.floorId === "L2" ? "Ground Level → Upper Gallery Level" : null,
    accessibleRouteNote: stepFree
      ? gate.stepFreeGuidanceEn
      : "Wide shaded outdoor walkways lead smoothly into GEM's climate-controlled interior.",
    signageCue,
  };
}
