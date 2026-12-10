import type { DnaDimensionKey, DnaVector, FloorId } from "./gemData";

export type DailyEventCategory =
  | "temporary_exhibition"
  | "guided_tour"
  | "workshop"
  | "family_activity"
  | "cultural_event"
  | "immersive_tech";

export type EventAvailability = "available" | "limited" | "full";

export interface GemDailyEvent {
  id: string;
  category: DailyEventCategory;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  startTime: string; // e.g. "11:00 AM"
  startMinutes: number; // minutes from midnight, e.g. 660
  durationMinutes: number;
  locationEn: string;
  locationAr: string;
  zone: string;
  floorId: FloorId;
  linkedStopId: string;
  availability: EventAvailability;
  ageSuitability: "all_ages" | "families_kids" | "teens_adults";
  wheelchairAccessible: boolean;
  additionalCostEn: string;
  additionalCostAr: string;
  dnaDimensions: DnaDimensionKey[];
  alternativeEventId: string | null;
  dataStatus: "demonstration";
}

export type AmenityCategory = "restaurant" | "cafe" | "rest_area" | "restroom" | "retail";

export interface GemAmenity {
  id: string;
  category: AmenityCategory;
  nameEn: string;
  nameAr: string;
  locationEn: string;
  locationAr: string;
  zone: string;
  floorId: FloorId;
  openingHours: string;
  estimatedMinutes: number;
  priceRange: "Free" | "$" | "$$" | "$$$";
  wheelchairAccessible: boolean;
  familyFriendly: boolean;
  linkedStopId: string | null;
  noteEn: string;
  noteAr: string;
  dataStatus: "demonstration";
}

/**
 * Clearly labeled demonstration schedule for "What's Happening Today" at GEM.
 * Grounded in verified GEM campus zones & LEGACY programming pillars.
 */
export const GEM_DAILY_EVENTS: GemDailyEvent[] = [
  {
    id: "evt-hololens-1100",
    category: "immersive_tech",
    titleEn: "HoloLens Mixed-Reality: Rebuilding Tutankhamun's Shrine",
    titleAr: "تجربة هولولينز: إعادة بناء مقصورة توت عنخ آمون",
    summaryEn: "Step inside a 15-minute holographic reconstruction of gilded royal shrines in full ancient color.",
    summaryAr: "تجربة ثلاثية الأبعاد لمدة ١٥ دقيقة تعيد إحياء المقاصير الملكية بألوانها الأصلية.",
    startTime: "11:00 AM",
    startMinutes: 660,
    durationMinutes: 20,
    locationEn: "Cultural & Commercial Building (CCB) · Immersive Hall",
    locationAr: "المبنى الثقافي والتجاري · قاعة التجارب الغامرة",
    zone: "Cultural Commercial Building [CCB]",
    floorId: "L1",
    linkedStopId: "hololens-immersion",
    availability: "available",
    ageSuitability: "all_ages",
    wheelchairAccessible: true,
    additionalCostEn: "Separate experience ticket (demo pricing)",
    additionalCostAr: "تذكرة تجربة إضافية (بيانات تجريبية)",
    dnaDimensions: ["engineeringInnovation", "mystery"],
    alternativeEventId: "evt-conservation-1230",
    dataStatus: "demonstration",
  },
  {
    id: "evt-chariot-workshop-1130",
    category: "family_activity",
    titleEn: "Assemble the Royal Chariot (Family Workshop)",
    titleAr: "ورشة تركيب العجلة الحربية الملكية للعائلات",
    summaryEn: "Hands-on wooden joinery workshop where children and parents build a miniature New Kingdom chariot.",
    summaryAr: "ورشة عملية يشارك فيها الأطفال والأهل في تركيب نموذج مصغّر للعجلة الحربية.",
    startTime: "11:30 AM",
    startMinutes: 690,
    durationMinutes: 25,
    locationEn: "Children's Museum Studio · Ground Level",
    locationAr: "استوديو متحف الطفل · الطابق الأرضي",
    zone: "Children's Museum",
    floorId: "L1",
    linkedStopId: "children-museum",
    availability: "available",
    ageSuitability: "families_kids",
    wheelchairAccessible: true,
    additionalCostEn: "Included with Children's Museum pass (demo)",
    additionalCostAr: "مشمولة بتذكرة متحف الطفل (تجريبي)",
    dnaDimensions: ["humanStories", "engineeringInnovation"],
    alternativeEventId: "evt-scribe-1330",
    dataStatus: "demonstration",
  },
  {
    id: "evt-grand-staircase-tour-1200",
    category: "guided_tour",
    titleEn: "Curator Spotlight: Royal Statues of the Grand Staircase",
    titleAr: "جولة إرشادية: تماثيل الملوك على الدرج العظيم",
    summaryEn: "25-minute guided ascent tracing 3,000 years of pharaonic kingship up to the Giza Panorama.",
    summaryAr: "جولة إرشادية لمدة ٢٥ دقيقة تتتبع ٣٠٠٠ عام من الملوك حتى إطلالة الأهرامات.",
    startTime: "12:00 PM",
    startMinutes: 720,
    durationMinutes: 25,
    locationEn: "Grand Hall North Base · Meet at Ramses II",
    locationAr: "البهو العظيم · التجمع أمام رمسيس الثاني",
    zone: "Grand Staircase",
    floorId: "L2",
    linkedStopId: "grand-staircase",
    availability: "limited",
    ageSuitability: "all_ages",
    wheelchairAccessible: true,
    additionalCostEn: "Included with admission (demo)",
    additionalCostAr: "مشمولة بتذكرة الدخول (تجريبي)",
    dnaDimensions: ["monumentality", "powerRoyalty"],
    alternativeEventId: "evt-art-cairo-1300",
    dataStatus: "demonstration",
  },
  {
    id: "evt-conservation-1230",
    category: "workshop",
    titleEn: "Live Conservation Talk: Saving 4,600-Year Cedar Wood",
    titleAr: "حوار ترميم حي: إنقاذ خشب الأرز منذ ٤٦٠٠ عام",
    summaryEn: "Meet GEM conservators explaining how lasers and humidity control protect Khufu's solar boat.",
    summaryAr: "لقاء مع خبراء الترميم حول استخدام الليزر في حماية مركب خوفو الشمسي.",
    startTime: "12:30 PM",
    startMinutes: 750,
    durationMinutes: 20,
    locationEn: "Conservation Center Overlook · West Wing",
    locationAr: "شرفة مركز الترميم · الجناح الغربي",
    zone: "Conservation Center Overlook",
    floorId: "L1",
    linkedStopId: "conservation-center-overlook",
    availability: "available",
    ageSuitability: "teens_adults",
    wheelchairAccessible: true,
    additionalCostEn: "Free with museum ticket (demo)",
    additionalCostAr: "مجانية مع تذكرة الدخول (تجريبي)",
    dnaDimensions: ["engineeringInnovation", "artisticDetail"],
    alternativeEventId: "evt-hololens-1100",
    dataStatus: "demonstration",
  },
  {
    id: "evt-art-cairo-1300",
    category: "temporary_exhibition",
    titleEn: "Temporary Exhibition: Contemporary Echoes of Gold",
    titleAr: "معرض مؤقت: أصداء الذهب المعاصرة",
    summaryEn: "Contemporary Egyptian sculptors and jewelers responding to New Kingdom craftsmanship.",
    summaryAr: "نحاتون ومصممو حُلي مصريون معاصرون يستلهمون روائع الدولة الحديثة.",
    startTime: "1:00 PM",
    startMinutes: 780,
    durationMinutes: 25,
    locationEn: "Temporary Exhibition Pavilion · Glass Court",
    locationAr: "جناح المعارض المؤقتة · الساحة الزجاجية",
    zone: "Glass Court & Bazaar",
    floorId: "L1",
    linkedStopId: "glass-court-bazaar",
    availability: "available",
    ageSuitability: "all_ages",
    wheelchairAccessible: true,
    additionalCostEn: "Included with admission (demo)",
    additionalCostAr: "مشمولة بتذكرة الدخول (تجريبي)",
    dnaDimensions: ["artisticDetail", "humanStories"],
    alternativeEventId: "evt-oud-sunset-1600",
    dataStatus: "demonstration",
  },
  {
    id: "evt-scribe-1330",
    category: "cultural_event",
    titleEn: "Hieroglyphic Storytelling & Live Harp Recital",
    titleAr: "حكايات الهيروغليفية وعزف الهارب الحي",
    summaryEn: "Relaxed shaded amphitheater performance pairing ancient Egyptian love poetry with live acoustic harp.",
    summaryAr: "عرض موسيقي هادئ في الحدائق المظللة يجمع الشعر المصري القديم بعزف الهارب.",
    startTime: "1:30 PM",
    startMinutes: 810,
    durationMinutes: 20,
    locationEn: "Land of Egypt Shaded Gardens",
    locationAr: "حدائق أرض مصر المظللة",
    zone: "Land of Egypt Gardens",
    floorId: "L1",
    linkedStopId: "land-of-egypt-gardens",
    availability: "available",
    ageSuitability: "all_ages",
    wheelchairAccessible: true,
    additionalCostEn: "Free · Open seating (demo)",
    additionalCostAr: "مجاني · مقاعد مفتوحة (تجريبي)",
    dnaDimensions: ["humanStories", "mystery"],
    alternativeEventId: "evt-art-cairo-1300",
    dataStatus: "demonstration",
  },
  {
    id: "evt-vip-vault-1030",
    category: "guided_tour",
    titleEn: "Morning Royal Jewelry Micro-Tour (Sold Out Demo)",
    titleAr: "جولة المجوهرات الملكية الصباحية (مكتملة العدد)",
    summaryEn: "Small-group curator walkthrough of ceremonial gold pectorals — demonstrates automatic alternative suggestion.",
    summaryAr: "جولة محدودة العدد لمقتنيات الذهب الملكية — تُظهر الاقتراح البديل التلقائي.",
    startTime: "10:30 AM",
    startMinutes: 630,
    durationMinutes: 20,
    locationEn: "Royal Regalia Gallery · Upper Level",
    locationAr: "قاعة الشارات الملكية · الطابق العلوي",
    zone: "Main Galleries · Upper Level",
    floorId: "L2",
    linkedStopId: "royal-regalia-treasury",
    availability: "full",
    ageSuitability: "teens_adults",
    wheelchairAccessible: true,
    additionalCostEn: "Reservation required (demo)",
    additionalCostAr: "يتطلب حجزاً مسبقاً (تجريبي)",
    dnaDimensions: ["powerRoyalty", "artisticDetail"],
    alternativeEventId: "evt-art-cairo-1300",
    dataStatus: "demonstration",
  },
];

/**
 * Clearly labeled demonstration directory of GEM dining, cafés, rest areas,
 * accessible restrooms, and museum retail.
 */
export const GEM_AMENITIES: GemAmenity[] = [
  {
    id: "amn-giza-terrace-dining",
    category: "restaurant",
    nameEn: "Giza View Fine Dining Terrace",
    nameAr: "شرفة المطاعم بإطلالة الأهرامات",
    locationEn: "South Terrace · Near Gate 7",
    locationAr: "الشرفة الجنوبية · قرب بوابة ٧",
    zone: "Fine Dining Terrace",
    floorId: "L1",
    openingHours: "10:00 AM – 10:00 PM (demo)",
    estimatedMinutes: 35,
    priceRange: "$$$",
    wheelchairAccessible: true,
    familyFriendly: true,
    linkedStopId: "fine-dining-terrace",
    noteEn: "Seated Egyptian & Mediterranean dishes with shaded panoramic Giza views.",
    noteAr: "مأكولات مصرية ومتوسطية مع جلسات مظللة وإطلالة مباشرة على الأهرامات.",
    dataStatus: "demonstration",
  },
  {
    id: "amn-atrium-cafe",
    category: "cafe",
    nameEn: "Grand Atrium Coffee & Pastry Bar",
    nameAr: "مقهى البهو العظيم",
    locationEn: "Glass Court · 2 min from Ramses II",
    locationAr: "الساحة الزجاجية · دقيقتان من رمسيس الثاني",
    zone: "Glass Court & Bazaar",
    floorId: "L1",
    openingHours: "9:00 AM – 6:00 PM (demo)",
    estimatedMinutes: 15,
    priceRange: "$$",
    wheelchairAccessible: true,
    familyFriendly: true,
    linkedStopId: "glass-court-bazaar",
    noteEn: "Quick espresso, cold hibiscus, sandwiches, and stroller-friendly seating.",
    noteAr: "قهوة سريعة وكركديه بارد وسندويتشات مع مقاعد مناسبة للعربات.",
    dataStatus: "demonstration",
  },
  {
    id: "amn-oasis-rest",
    category: "rest_area",
    nameEn: "Shaded Oasis Seating & Water Refill",
    nameAr: "جلسات الواحة المظللة ومياه الشرب",
    locationEn: "Land of Egypt Gardens · West Pavilion",
    locationAr: "حدائق أرض مصر · الجناح الغربي",
    zone: "Land of Egypt Gardens",
    floorId: "L1",
    openingHours: "9:00 AM – 6:00 PM (demo)",
    estimatedMinutes: 12,
    priceRange: "Free",
    wheelchairAccessible: true,
    familyFriendly: true,
    linkedStopId: "land-of-egypt-gardens",
    noteEn: "Quiet shaded stone benches, misted breeze, and calm space for kids or elders.",
    noteAr: "مقاعد مظللة هادئة ومساحة مريحة للأطفال وكبار السن.",
    dataStatus: "demonstration",
  },
  {
    id: "amn-restroom-l1",
    category: "restroom",
    nameEn: "Accessible & Family Restrooms (Ground Level)",
    nameAr: "دورات المياه الميسّرة والعائلية (الطابق الأرضي)",
    locationEn: "Grand Hall East Corridor · Next to Glass Elevators",
    locationAr: "الممر الشرقي للبهو العظيم · بجوار المصاعد الزجاجية",
    zone: "Grand Hall",
    floorId: "L1",
    openingHours: "All museum hours (demo)",
    estimatedMinutes: 5,
    priceRange: "Free",
    wheelchairAccessible: true,
    familyFriendly: true,
    linkedStopId: null,
    noteEn: "Step-free wide stalls, baby changing stations, and tactile signage.",
    noteAr: "مجهزة بالكامل للكراسي المتحركة مع غرف تغيير للأطفال.",
    dataStatus: "demonstration",
  },
  {
    id: "amn-restroom-l2",
    category: "restroom",
    nameEn: "Accessible Restrooms (Upper Galleries)",
    nameAr: "دورات المياه الميسّرة (الطابق العلوي)",
    locationEn: "Upper Level North Foyer · Near Giza Window & Tutankhamun",
    locationAr: "البهو الشمالي العلوي · قرب نافذة الأهرامات وتوت عنخ آمون",
    zone: "Main Galleries · Upper Level",
    floorId: "L2",
    openingHours: "All museum hours (demo)",
    estimatedMinutes: 5,
    priceRange: "Free",
    wheelchairAccessible: true,
    familyFriendly: true,
    linkedStopId: null,
    noteEn: "Level access right off the panoramic elevators; quiet nursing room nearby.",
    noteAr: "وصول مستوٍ مباشرة بجوار المصاعد البانورامية.",
    dataStatus: "demonstration",
  },
  {
    id: "amn-museum-shop",
    category: "retail",
    nameEn: "GEM Museum Shop & Artisan Craft Bazaar",
    nameAr: "متجر المتحف وسوق الحرف اليدوية",
    locationEn: "Glass Court Promenade · Ground Level",
    locationAr: "ممشى الساحة الزجاجية · الطابق الأرضي",
    zone: "Glass Court & Bazaar",
    floorId: "L1",
    openingHours: "9:30 AM – 6:30 PM (demo)",
    estimatedMinutes: 15,
    priceRange: "$$",
    wheelchairAccessible: true,
    familyFriendly: true,
    linkedStopId: "glass-court-bazaar",
    noteEn: "Certified Egyptian alabaster replicas, museum books, and children's archaeology kits.",
    noteAr: "مستنسخات معتمدة، كتب المتحف، وألعاب أثرية تعليمية للأطفال.",
    dataStatus: "demonstration",
  },
];

export interface RecommendedEventResult {
  event: GemDailyEvent;
  fitScore: number;
  conflictWarning: string | null;
  alternativeEvent: GemDailyEvent | null;
}

/**
 * Recommends today's events personalized by visitor DNA, remaining minutes,
 * children presence, accessibility, and schedule conflicts.
 */
export function recommendDailyEvents(params: {
  vector: DnaVector;
  remainingMinutes: number;
  withChildren?: boolean;
  wheelchairOnly?: boolean;
  bookedEventIds?: string[];
  currentMinutesFromMidnight?: number;
}): RecommendedEventResult[] {
  const {
    vector,
    remainingMinutes,
    withChildren = false,
    wheelchairOnly = false,
    bookedEventIds = [],
    currentMinutesFromMidnight = 630, // 10:30 AM demo clock
  } = params;

  const booked = GEM_DAILY_EVENTS.filter((e) => bookedEventIds.includes(e.id));

  return GEM_DAILY_EVENTS.filter((evt) => {
    if (wheelchairOnly && !evt.wheelchairAccessible) return false;
    return true;
  })
    .map((evt) => {
      const dnaAvg =
        evt.dnaDimensions.reduce((sum, dim) => sum + (vector[dim] ?? 0.5), 0) /
        Math.max(1, evt.dnaDimensions.length);
      let fitScore = dnaAvg;
      if (withChildren && evt.ageSuitability === "families_kids") fitScore += 0.28;
      if (!withChildren && evt.ageSuitability === "families_kids") fitScore -= 0.15;
      if (evt.durationMinutes + 10 > remainingMinutes) fitScore -= 0.35;

      let conflictWarning: string | null = null;
      if (evt.availability === "full") {
        conflictWarning = "This session is currently full — we matched an open alternative.";
      } else if (evt.startMinutes + 5 < currentMinutesFromMidnight) {
        conflictWarning = "This session has already started — try the next available alternative.";
      } else if (evt.durationMinutes + 8 > remainingMinutes) {
        conflictWarning = "Tight for your remaining visit time.";
      } else {
        const overlaps = booked.find(
          (b) =>
            b.id !== evt.id &&
            evt.startMinutes < b.startMinutes + b.durationMinutes &&
            b.startMinutes < evt.startMinutes + evt.durationMinutes,
        );
        if (overlaps) {
          conflictWarning = `Overlaps with ${overlaps.titleEn} (${overlaps.startTime}).`;
        }
      }

      const alt =
        conflictWarning && evt.alternativeEventId
          ? GEM_DAILY_EVENTS.find((e) => e.id === evt.alternativeEventId && e.availability !== "full") ?? null
          : null;

      return {
        event: evt,
        fitScore: Number(fitScore.toFixed(3)),
        conflictWarning,
        alternativeEvent: alt,
      };
    })
    .sort((a, b) => {
      // Available non-conflicting events first, then by personalized fitScore
      const aOk = a.conflictWarning ? 0 : 1;
      const bOk = b.conflictWarning ? 0 : 1;
      if (aOk !== bOk) return bOk - aOk;
      return b.fitScore - a.fitScore;
    });
}

/**
 * Finds the nearest matching museum facilities (restrooms, cafés, dining, rest seating, retail)
 * respecting current floor and wheelchair accessibility.
 */
export function findNearbyAmenities(params: {
  category?: AmenityCategory | "any";
  currentFloor?: FloorId;
  wheelchairOnly?: boolean;
}): GemAmenity[] {
  const { category = "any", currentFloor = "L1", wheelchairOnly = false } = params;
  return GEM_AMENITIES.filter((a) => {
    if (category !== "any" && a.category !== category) return false;
    if (wheelchairOnly && !a.wheelchairAccessible) return false;
    return true;
  }).sort((a, b) => {
    const aSameFloor = a.floorId === currentFloor ? 1 : 0;
    const bSameFloor = b.floorId === currentFloor ? 1 : 0;
    return bSameFloor - aSameFloor;
  });
}

export type StopPriorityTier = "must_see" | "recommended" | "optional";

export function classifyStopPriority(stop: { isSignature?: boolean; isHiddenGem?: boolean }, index: number): StopPriorityTier {
  if (stop.isSignature || index === 0) return "must_see";
  if (stop.isHiddenGem) return "optional";
  return "recommended";
}
