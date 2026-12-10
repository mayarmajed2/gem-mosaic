export type AccessGateId =
  | 'gate-2'
  | 'gate-3-4'
  | 'gate-5-6'
  | 'gate-7'
  | 'gate-7-prime'
  | 'gate-9'
  | 'zone-10';

export type LegacyRingId =
  | 'heritage_archaeology'
  | 'programming_learning'
  | 'dining_contemporary';

export interface GemAccessGate {
  id: AccessGateId;
  badge: string;
  gateNumberEn: string;
  gateNumberAr: string;
  pillEn: string;
  pillAr: string;
  subtitleEn: string;
  subtitleAr: string;
  /** Exact perimeter coordinates on the 0..100 GEM Prism Campus Map */
  x: number;
  y: number;
  walkMinutes: number;
  openingRouteEn: string;
  openingRouteAr: string;
  openingStopIds: string[];
  exitCueEn: string;
  exitCueAr: string;
  featuredInToolbar: boolean;
}

export const GEM_GATES: GemAccessGate[] = [
  {
    id: 'gate-2',
    badge: '2',
    gateNumberEn: 'Gate 2',
    gateNumberAr: 'بوابة ٢',
    pillEn: 'Gate 2: Uber',
    pillAr: 'بوابة ٢: أوبر',
    subtitleEn: 'Uber / Visitor Drop-off · Closest to Ticketing',
    subtitleAr: 'أوبر وتوصيل الزوار · الأقرب للتذاكر',
    x: 80,
    y: 44,
    walkMinutes: 2,
    openingRouteEn: 'Gate 2 → Ticketing → Hanging Obelisk → Grand Hall',
    openingRouteAr: 'بوابة ٢ ← التذاكر ← المسلة المعلقة ← البهو العظيم',
    openingStopIds: ['hanging-obelisk', 'grand-hall-ramses', 'grand-staircase', 'tutankhamun-galleries'],
    exitCueEn: 'Return via Entrance Courtyard → Gate 2 Pickup Bay for Uber/Careem (~3 min).',
    exitCueAr: 'العودة عبر ساحة الدخول ← منطقة استلام بوابة ٢ لأوبر وكريم (~٣ دقائق).',
    featuredInToolbar: true,
  },
  {
    id: 'gate-3-4',
    badge: '3–4',
    gateNumberEn: 'Gates 3 & 4',
    gateNumberAr: 'بوابتي ٣ و٤',
    pillEn: 'Gates 3–4: EGOTH 1',
    pillAr: 'بوابة ٣–٤: إيجوث ١',
    subtitleEn: 'East Visitor Parking P1 · Shaded Promenade',
    subtitleAr: 'موقف السيارات الشرقي P1 · ممر مظلّل',
    x: 91,
    y: 60,
    walkMinutes: 6,
    openingRouteEn: 'Gates 3–4 (P1) → Ticketing → Hanging Obelisk → Grand Hall',
    openingRouteAr: 'بوابة ٣–٤ (P1) ← التذاكر ← المسلة المعلقة ← البهو العظيم',
    openingStopIds: ['hanging-obelisk', 'grand-hall-ramses', 'grand-staircase', 'giza-panoramic-window'],
    exitCueEn: 'Follow East Parking signs → Gates 3 & 4 back to EGOTH 1 / P1 (~6 min).',
    exitCueAr: 'اتبع لافتات الموقف الشرقي ← بوابتي ٣ و٤ للعودة إلى إيجوث ١ (~٦ دقائق).',
    featuredInToolbar: true,
  },
  {
    id: 'gate-5-6',
    badge: '5–6',
    gateNumberEn: 'Gates 5 & 6',
    gateNumberAr: 'بوابتي ٥ و٦',
    pillEn: 'Gates 5–6: EGOTH 2',
    pillAr: 'بوابة ٥–٦: إيجوث ٢',
    subtitleEn: 'South-East Parking · Ticketing or Dining Wing',
    subtitleAr: 'موقف الجنوب الشرقي · التذاكر أو المطاعم',
    x: 84,
    y: 80,
    walkMinutes: 7,
    openingRouteEn: 'Gates 5–6 (EGOTH 2) → Entrance Courtyard → Grand Hall',
    openingRouteAr: 'بوابة ٥–٦ (إيجوث ٢) ← ساحة الدخول ← البهو العظيم',
    openingStopIds: ['hanging-obelisk', 'fine-dining-terrace', 'grand-hall-ramses', 'tutankhamun-galleries'],
    exitCueEn: 'Follow South-East Parking signs → Gates 5 & 6 back to EGOTH 2 (~7 min).',
    exitCueAr: 'اتبع لافتات الموقف الجنوبي الشرقي ← بوابتي ٥ و٦ للعودة إلى إيجوث ٢ (~٧ دقائق).',
    featuredInToolbar: true,
  },
  {
    id: 'gate-7',
    badge: '7',
    gateNumberEn: 'Gate 7',
    gateNumberAr: 'بوابة ٧',
    pillEn: 'Gate 7: Dining',
    pillAr: 'بوابة ٧: المطاعم',
    subtitleEn: 'Fine Dining & South Access · Giza Panorama Side',
    subtitleAr: 'المطاعم الفاخرة والجنوب · جهة الأهرامات',
    x: 59,
    y: 91,
    walkMinutes: 2,
    openingRouteEn: 'Gate 7 → Fine Dining Terrace → Giza Panorama → Main Galleries',
    openingRouteAr: 'بوابة ٧ ← شرفة المطاعم ← إطلالة الجيزة ← القاعات الرئيسية',
    openingStopIds: ['fine-dining-terrace', 'giza-panoramic-window', 'tutankhamun-galleries', 'grand-staircase'],
    exitCueEn: 'Return via Southern Terrace overlooking Giza → Gate 7 (~2 min).',
    exitCueAr: 'العودة عبر الشرفة الجنوبية المطلة على الجيزة ← بوابة ٧ (~دقيقتان).',
    featuredInToolbar: true,
  },
  {
    id: 'gate-7-prime',
    badge: "7'",
    gateNumberEn: "Gate 7'",
    gateNumberAr: "بوابة ٧'",
    pillEn: "Gate 7': Labs",
    pillAr: "بوابة ٧': الترميم",
    subtitleEn: 'Conservation Center & P3 Access',
    subtitleAr: 'مدخل مركز الترميم وموقف P3',
    x: 38,
    y: 88,
    walkMinutes: 3,
    openingRouteEn: "Gate 7' → Conservation Center → Gardens → Khufu's Boats",
    openingRouteAr: "بوابة ٧' ← مركز الترميم ← الحدائق ← مراكب خوفو",
    openingStopIds: ['conservation-center-overlook', 'land-of-egypt-gardens', 'khufu-boats-museum', 'grand-hall-ramses'],
    exitCueEn: "Follow Conservation Promenade → Gate 7' & P3 Parking (~3 min).",
    exitCueAr: "اتبع ممر الترميم ← بوابة ٧' وموقف P3 (~٣ دقائق).",
    featuredInToolbar: false,
  },
  {
    id: 'gate-9',
    badge: '9',
    gateNumberEn: 'Gate 9',
    gateNumberAr: 'بوابة ٩',
    pillEn: 'Gate 9: VIP/Events',
    pillAr: 'بوابة ٩: VIP وفعاليات',
    subtitleEn: 'North-West VIP, Art Cairo, GEM Talks & RiseUp',
    subtitleAr: 'كبار الشخصيات وآرت كايرو وحوارات المتحف',
    x: 33,
    y: 23,
    walkMinutes: 4,
    openingRouteEn: 'Gate 9 → Cultural Commercial [CCB] → Events Park → Grand Hall',
    openingRouteAr: 'بوابة ٩ ← المبنى الثقافي التجاري ← ساحة الفعاليات ← البهو العظيم',
    openingStopIds: ['glass-court-bazaar', 'hololens-immersion', 'grand-hall-ramses', 'khufu-boats-museum'],
    exitCueEn: 'Exit via CCB Courtyard → Gate 9 VIP / Events Drop-off (~4 min).',
    exitCueAr: 'الخروج عبر ساحة المبنى الثقافي ← بوابة ٩ للفعاليات (~٤ دقائق).',
    featuredInToolbar: true,
  },
  {
    id: 'zone-10',
    badge: '10',
    gateNumberEn: 'Zone 10',
    gateNumberAr: 'منطقة ١٠',
    pillEn: 'Zone 10: Bus',
    pillAr: 'منطقة ١٠: حافلات',
    subtitleEn: 'Bus Pick-up / The Village (North Entry)',
    subtitleAr: 'الحافلات السياحية والقرية (المدخل الشمالي)',
    x: 55,
    y: 14,
    walkMinutes: 5,
    openingRouteEn: 'Zone 10 Bus → The Village → Glass Court / CCB → Grand Hall',
    openingRouteAr: 'منطقة ١٠ ← القرية ← الساحة الزجاجية ← البهو العظيم',
    openingStopIds: ['glass-court-bazaar', 'grand-hall-ramses', 'grand-staircase', 'tutankhamun-galleries'],
    exitCueEn: 'Walk north via Glass Court & The Village → Zone 10 Bus Pick-up (~5 min).',
    exitCueAr: 'اتجه شمالاً عبر الساحة الزجاجية والقرية ← منطقة ١٠ للحافلات (~٥ دقائق).',
    featuredInToolbar: true,
  },
];

export function resolveFrontendGate(input?: string | null): GemAccessGate {
  if (!input) return GEM_GATES[0];
  const raw = input.trim().toLowerCase();
  const direct = GEM_GATES.find((g) => g.id === raw);
  if (direct) return direct;
  if (raw.includes("7'") || raw.includes('7-prime') || raw.includes('conservation')) {
    return GEM_GATES.find((g) => g.id === 'gate-7-prime')!;
  }
  if (raw.includes('7') || raw.includes('dining')) {
    return GEM_GATES.find((g) => g.id === 'gate-7')!;
  }
  if (raw.includes('10') || raw.includes('bus') || raw.includes('village')) {
    return GEM_GATES.find((g) => g.id === 'zone-10')!;
  }
  if (raw.includes('9') || raw.includes('vip') || raw.includes('event')) {
    return GEM_GATES.find((g) => g.id === 'gate-9')!;
  }
  if (raw.includes('5') || raw.includes('6') || raw.includes('egoth 2')) {
    return GEM_GATES.find((g) => g.id === 'gate-5-6')!;
  }
  if (raw.includes('3') || raw.includes('4') || raw.includes('egoth 1') || raw.includes('p1')) {
    return GEM_GATES.find((g) => g.id === 'gate-3-4')!;
  }
  return GEM_GATES[0];
}

export const LEGACY_RING_META: Record<
  LegacyRingId,
  {
    en: string;
    ar: string;
    shortEn: string;
    shortAr: string;
    badgeClass: string;
  }
> = {
  heritage_archaeology: {
    en: 'Heritage & Archaeology',
    ar: 'التراث والآثار',
    shortEn: 'Ring 1 · Heritage',
    shortAr: 'الحلقة ١ · التراث',
    badgeClass: 'bg-[#D4AF37]/18 text-[#F2D06B] border border-[#D4AF37]/45',
  },
  programming_learning: {
    en: 'Programming & Hands-On Learning',
    ar: 'البرامج والتعلّم التفاعلي',
    shortEn: 'Ring 2 · Workshops & Arts',
    shortAr: 'الحلقة ٢ · الورش والفنون',
    badgeClass: 'bg-[#E87722]/20 text-[#FFB37A] border border-[#E87722]/50',
  },
  dining_contemporary: {
    en: 'Dining & Contemporary Culture',
    ar: 'المطاعم والثقافة المعاصرة',
    shortEn: 'Ring 3 · Dining & Views',
    shortAr: 'الحلقة ٣ · المطاعم والإطلالة',
    badgeClass: 'bg-emerald-500/18 text-emerald-200 border border-emerald-400/45',
  },
};

export function getLegacyRingForStop(stopId: string): LegacyRingId {
  if (['hololens-immersion', 'children-museum', 'conservation-center-overlook'].includes(stopId)) {
    return 'programming_learning';
  }
  if (['land-of-egypt-gardens', 'fine-dining-terrace', 'glass-court-bazaar'].includes(stopId)) {
    return 'dining_contemporary';
  }
  return 'heritage_archaeology';
}
