export type OfficialGateId =
  | "gate-2"
  | "gate-3-4"
  | "gate-5-6"
  | "gate-7"
  | "gate-7-prime"
  | "gate-9"
  | "zone-10";

export type LegacyExperienceRing = "heritage" | "learning" | "dining_culture";

export interface GemAccessGateProfile {
  id: OfficialGateId;
  gateNumber: string;
  shortEn: string;
  shortAr: string;
  labelEn: string;
  labelAr: string;
  transportEn: string;
  transportAr: string;
  /** Perimeter coordinates (0..100) on the GEM Prism Campus Map */
  mapX: number;
  mapY: number;
  baseApproachMinutes: number;
  preferredOpeningStopIds: string[];
  stepFreeNoteEn: string;
  stepFreeNoteAr: string;
  exitReturnCueEn: string;
  exitReturnCueAr: string;
}

export const GEM_ACCESS_GATES: GemAccessGateProfile[] = [
  {
    id: "gate-2",
    gateNumber: "2",
    shortEn: "Gate 2 · Uber",
    shortAr: "بوابة ٢ · أوبر",
    labelEn: "Gate 2 — Uber & Visitor Drop-off",
    labelAr: "بوابة ٢ — أوبر وتوصيل الزوار",
    transportEn: "Rideshare & Mobility Drop-off",
    transportAr: "سيارات الأجرة وتوصيل الزوار",
    mapX: 84,
    mapY: 42,
    baseApproachMinutes: 2,
    preferredOpeningStopIds: ["hanging-obelisk", "grand-hall-ramses"],
    stepFreeNoteEn: "Level paved plaza directly to Ticketing & Hanging Obelisk (best step-free arrival).",
    stepFreeNoteAr: "ممر مستوٍ مباشرة إلى شباك التذاكر والمسلة المعلقة (أفضل وصول بدون سلالم).",
    exitReturnCueEn: "Exit via the Entrance Courtyard east walkway back to Gate 2 Uber Pick-up (~2 min).",
    exitReturnCueAr: "اخرج عبر الساحة الشرقية مباشرة إلى نقطة أوبر عند بوابة ٢ (~دقيقتان).",
  },
  {
    id: "gate-3-4",
    gateNumber: "3",
    shortEn: "Gates 3–4 · EGOTH 1",
    shortAr: "بوابة ٣-٤ · جراج ١",
    labelEn: "Gates 3 & 4 — EGOTH 1 Parking (P1)",
    labelAr: "بوابات ٣ و٤ — جراج إيجوث ١",
    transportEn: "East Visitor Parking P1",
    transportAr: "موقف سيارات الزوار الشرقي P1",
    mapX: 88,
    mapY: 58,
    baseApproachMinutes: 6,
    preferredOpeningStopIds: ["hanging-obelisk", "grand-hall-ramses"],
    stepFreeNoteEn: "Step-free pedestrian bridge/walkway from EGOTH 1 P1 into Ticketing Building.",
    stepFreeNoteAr: "ممشى مستوٍ من جراج إيجوث ١ إلى مبنى التذاكر والساحة الرئيسية.",
    exitReturnCueEn: "Follow East Parking signs past Ticketing Building back to EGOTH 1 / Gates 3–4 (~6 min).",
    exitReturnCueAr: "اتبع لافتات الجراج الشرقي بعد مبنى التذاكر للعودة إلى جراج إيجوث ١ (~٦ دقائق).",
  },
  {
    id: "gate-5-6",
    gateNumber: "5",
    shortEn: "Gates 5–6 · EGOTH 2",
    shortAr: "بوابة ٥-٦ · جراج ٢",
    labelEn: "Gates 5 & 6 — EGOTH 2 Parking",
    labelAr: "بوابات ٥ و٦ — جراج إيجوث ٢",
    transportEn: "South-East Parking",
    transportAr: "موقف السيارات الجنوبي الشرقي",
    mapX: 84,
    mapY: 74,
    baseApproachMinutes: 7,
    preferredOpeningStopIds: ["hanging-obelisk", "fine-dining-terrace", "grand-hall-ramses"],
    stepFreeNoteEn: "Accessible shaded promenade from EGOTH 2 toward Ticketing or South Dining Terrace.",
    stepFreeNoteAr: "ممشى مظلل ومهيأ من جراج إيجوث ٢ نحو التذاكر أو شرفة المطاعم.",
    exitReturnCueEn: "Head south-east from Entrance Courtyard to return to EGOTH 2 Parking (~7 min).",
    exitReturnCueAr: "اتجه جنوب شرق من ساحة الدخول للعودة إلى جراج إيجوث ٢ (~٧ دقائق).",
  },
  {
    id: "gate-7",
    gateNumber: "7",
    shortEn: "Gate 7 · Fine Dining",
    shortAr: "بوابة ٧ · المطاعم",
    labelEn: "Gate 7 — Fine Dining & South Access",
    labelAr: "بوابة ٧ — المطاعم الفاخرة والمدخل الجنوبي",
    transportEn: "Dining & Evening South Entry",
    transportAr: "مدخل المطاعم والزيارات المسائية",
    mapX: 60,
    mapY: 90,
    baseApproachMinutes: 2,
    preferredOpeningStopIds: ["fine-dining-terrace", "giza-panoramic-window", "land-of-egypt-gardens"],
    stepFreeNoteEn: "Direct level south entry adjacent to Fine Dining Terrace & Giza views.",
    stepFreeNoteAr: "مدخل جنوبي مستوٍ مباشرة بجوار شرفة المطاعم وإطلالة الجيزة.",
    exitReturnCueEn: "Descend via the South Terrace lift directly back to Gate 7 Fine Dining exit (~2 min).",
    exitReturnCueAr: "انزل عبر مصعد الشرفة الجنوبية مباشرة إلى مخرج بوابة ٧ (~دقيقتان).",
  },
  {
    id: "gate-7-prime",
    gateNumber: "7'",
    shortEn: "Gate 7' · Conservation",
    shortAr: "بوابة ٧' · الترميم",
    labelEn: "Gate 7' — Conservation Center & P3",
    labelAr: "بوابة ٧' — مركز الترميم وموقف P3",
    transportEn: "Conservation & Academic Entry",
    transportAr: "مدخل مركز الترميم والباحثين",
    mapX: 34,
    mapY: 88,
    baseApproachMinutes: 3,
    preferredOpeningStopIds: ["conservation-center-overlook", "khufu-boats-museum"],
    stepFreeNoteEn: "Level access beside Conservation Center and P3 drop-off.",
    stepFreeNoteAr: "وصول مستوٍ بجوار مركز الترميم وموقف P3.",
    exitReturnCueEn: "Follow Conservation Overlook south walkway back to Gate 7' / P3 (~3 min).",
    exitReturnCueAr: "اتبع ممر مركز الترميم الجنوبي للعودة إلى بوابة ٧' (~٣ دقائق).",
  },
  {
    id: "gate-9",
    gateNumber: "9",
    shortEn: "Gate 9 · VIP / Events",
    shortAr: "بوابة ٩ · VIP وفعاليات",
    labelEn: "Gate 9 — VIP, Art Cairo & GEM Talks",
    labelAr: "بوابة ٩ — كبار الزوار والفعاليات",
    transportEn: "VIP & Events Access",
    transportAr: "مدخل كبار الزوار والفعاليات",
    mapX: 54,
    mapY: 16,
    baseApproachMinutes: 4,
    preferredOpeningStopIds: ["grand-hall-ramses", "glass-court-bazaar", "hololens-immersion"],
    stepFreeNoteEn: "Priority step-free corridor linking Gate 9 directly to Cultural Commercial Building & Grand Hall.",
    stepFreeNoteAr: "ممر خاص بدون سلالم يربط بوابة ٩ بالمبنى التجاري الثقافي والبهو العظيم.",
    exitReturnCueEn: "Return via Cultural Commercial Building [CCB] north-west exit to Gate 9 VIP (~4 min).",
    exitReturnCueAr: "عُد عبر مخرج المبنى الثقافي التجاري إلى بوابة ٩ (~٤ دقائق).",
  },
  {
    id: "zone-10",
    gateNumber: "10",
    shortEn: "Zone 10 · Bus Pick-up",
    shortAr: "منطقة ١٠ · الأتوبيسات",
    labelEn: "Zone 10 — Tour Bus Pick-up & The Village",
    labelAr: "منطقة ١٠ — أتوبيسات السياحة والقرية",
    transportEn: "Tour Bus Drop-off / Pick-up",
    transportAr: "نقطة نزول وصعود الأتوبيسات",
    mapX: 72,
    mapY: 16,
    baseApproachMinutes: 5,
    preferredOpeningStopIds: ["glass-court-bazaar", "grand-hall-ramses", "hololens-immersion"],
    stepFreeNoteEn: "Wide group-friendly promenade through The Village & Glass Court directly into the Grand Hall.",
    stepFreeNoteAr: "ممشى واسع مهيأ للمجموعات عبر القرية والساحة الزجاجية نحو البهو العظيم.",
    exitReturnCueEn: "Walk north through Glass Court & The Village back to Zone 10 Bus Pick-up (~5 min).",
    exitReturnCueAr: "اتجه شمالاً عبر الساحة الزجاجية والقرية للعودة إلى منطقة ١٠ للأتوبيسات (~٥ دقائق).",
  },
];

export function resolveAccessGate(rawGate?: string | null): GemAccessGateProfile {
  if (!rawGate) return GEM_ACCESS_GATES[0];
  const norm = rawGate.trim().toLowerCase();
  const byExact = GEM_ACCESS_GATES.find(
    (g) => g.id === norm || g.gateNumber.toLowerCase() === norm
  );
  if (byExact) return byExact;
  if (norm.includes("10") || norm.includes("bus")) return GEM_ACCESS_GATES.find((g) => g.id === "zone-10")!;
  if (norm.includes("9") || norm.includes("vip")) return GEM_ACCESS_GATES.find((g) => g.id === "gate-9")!;
  if (norm.includes("7'") || norm.includes("prime") || norm.includes("cons")) return GEM_ACCESS_GATES.find((g) => g.id === "gate-7-prime")!;
  if (norm.includes("7") || norm.includes("din")) return GEM_ACCESS_GATES.find((g) => g.id === "gate-7")!;
  if (norm.includes("5") || norm.includes("6") || norm.includes("egoth 2")) return GEM_ACCESS_GATES.find((g) => g.id === "gate-5-6")!;
  if (norm.includes("3") || norm.includes("4") || norm.includes("egoth 1")) return GEM_ACCESS_GATES.find((g) => g.id === "gate-3-4")!;
  return GEM_ACCESS_GATES[0]; // default Gate 2 (Uber / Visitor Drop-off)
}

/** Map every GEM stop to LEGACY's 3 Concentric Experience Rings */
export function getLegacyRingForStop(stopId: string, category: string): {
  ring: LegacyExperienceRing;
  labelEn: string;
  labelAr: string;
  workshopHighlightEn?: string;
  workshopHighlightAr?: string;
} {
  if (
    stopId === "children-museum" ||
    stopId === "hololens-immersion" ||
    stopId === "conservation-center-overlook" ||
    category === "family" ||
    category === "immersive"
  ) {
    return {
      ring: "learning",
      labelEn: "Programming & Hands-On Learning",
      labelAr: "التعلم التفاعلي وورش العمل",
      workshopHighlightEn:
        stopId === "children-museum"
          ? "Live Workshops: Write Like an Ancient Egyptian (Clay Cartouche) · Pigment Making · Make Your Jewellery"
          : stopId === "conservation-center-overlook"
            ? "Linked Workshop: Assemble the Chariot & Laser Conservation Science"
            : "Mixed-Reality Curatorial Lab · GEM Discovery Challenge",
      workshopHighlightAr:
        stopId === "children-museum"
          ? "ورش حية: اكتب كالمصري القديم (خرطوش طيني) · صناعة الألوان · اصنع حُليّك"
          : stopId === "conservation-center-overlook"
            ? "ورشة مرتبطة: تجميع العجلة الحربية وعلوم الترميم بالليزر"
            : "مختبر الواقع المختلط · تحدي استكشاف المتحف",
    };
  }
  if (
    stopId === "fine-dining-terrace" ||
    stopId === "glass-court-bazaar" ||
    stopId === "land-of-egypt-gardens" ||
    category === "dining" ||
    category === "garden"
  ) {
    return {
      ring: "dining_culture",
      labelEn: "Dining & Contemporary Culture",
      labelAr: "الضيافة والثقافة المعاصرة",
      workshopHighlightEn: "Art Cairo · GEM Talks · Contemporary Egyptian Crafts & Giza Gastronomy",
      workshopHighlightAr: "آرت كايرو · حوارات المتحف · الحرف المصرية المعاصرة وإطلالة الجيزة",
    };
  }
  return {
    ring: "heritage",
    labelEn: "Heritage & Archaeology",
    labelAr: "التراث والآثار",
  };
}
