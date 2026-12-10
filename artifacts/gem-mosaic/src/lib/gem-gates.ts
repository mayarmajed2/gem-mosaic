export type OfficialGateId =
  | 'gate-2'
  | 'gate-3-4'
  | 'gate-5-6'
  | 'gate-7'
  | 'gate-7-prime'
  | 'gate-9'
  | 'zone-10';

export interface GemGateClientMeta {
  id: OfficialGateId;
  code: string;
  shortEn: string;
  shortAr: string;
  labelEn: string;
  labelAr: string;
  approachMin: number;
  x: number;
  y: number;
  openingRouteEn: string;
  openingRouteAr: string;
  exitCueEn: string;
  exitCueAr: string;
  sampleStopIds: string[];
}

export const GEM_GATES_CLIENT: GemGateClientMeta[] = [
  {
    id: 'gate-2',
    code: 'G2',
    shortEn: 'Gate 2 · Uber',
    shortAr: 'بوابة ٢ · أوبر',
    labelEn: 'Gate 2 (Uber / Visitor Drop-off)',
    labelAr: 'بوابة ٢ (أوبر وتوصيل الزوار)',
    approachMin: 2,
    x: 84,
    y: 42,
    openingRouteEn: 'Gate 2 → Ticketing → Hanging Obelisk → Grand Hall',
    openingRouteAr: 'بوابة ٢ ← التذاكر ← المسلة المعلقة ← البهو العظيم',
    exitCueEn: 'Return via East Courtyard to Gate 2 Uber Pick-up (~2 min)',
    exitCueAr: 'عُد عبر الساحة الشرقية إلى نقطة أوبر ببوابة ٢ (~دقيقتان)',
    sampleStopIds: ['hanging-obelisk', 'grand-hall-ramses', 'tutankhamun-galleries'],
  },
  {
    id: 'gate-3-4',
    code: 'G3-4',
    shortEn: 'Gates 3–4 · EGOTH 1',
    shortAr: 'بوابة ٣-٤ · جراج ١',
    labelEn: 'Gates 3 & 4 (EGOTH 1 / Parking P1)',
    labelAr: 'بوابات ٣ و٤ (جراج إيجوث ١)',
    approachMin: 6,
    x: 88,
    y: 58,
    openingRouteEn: 'EGOTH 1 P1 → Ticketing → Hanging Obelisk → Grand Hall',
    openingRouteAr: 'جراج ١ ← التذاكر ← المسلة المعلقة ← البهو العظيم',
    exitCueEn: 'Follow East Parking walkway back to EGOTH 1 / Gates 3–4 (~6 min)',
    exitCueAr: 'اتبع ممر الجراج الشرقي للعودة إلى جراج إيجوث ١ (~٦ دقائق)',
    sampleStopIds: ['hanging-obelisk', 'grand-hall-ramses', 'grand-staircase'],
  },
  {
    id: 'gate-5-6',
    code: 'G5-6',
    shortEn: 'Gates 5–6 · EGOTH 2',
    shortAr: 'بوابة ٥-٦ · جراج ٢',
    labelEn: 'Gates 5 & 6 (EGOTH 2 Parking)',
    labelAr: 'بوابات ٥ و٦ (جراج إيجوث ٢)',
    approachMin: 7,
    x: 84,
    y: 74,
    openingRouteEn: 'EGOTH 2 → South Promenade → Hanging Obelisk → Grand Hall',
    openingRouteAr: 'جراج ٢ ← الممشى الجنوبي ← المسلة ← البهو العظيم',
    exitCueEn: 'Exit south-east from Entrance Courtyard to EGOTH 2 (~7 min)',
    exitCueAr: 'اخرج جنوب شرق من الساحة نحو جراج إيجوث ٢ (~٧ دقائق)',
    sampleStopIds: ['hanging-obelisk', 'fine-dining-terrace', 'khufu-boats-museum'],
  },
  {
    id: 'gate-7',
    code: 'G7',
    shortEn: 'Gate 7 · Dining',
    shortAr: 'بوابة ٧ · المطاعم',
    labelEn: 'Gate 7 (Fine Dining & South Access)',
    labelAr: 'بوابة ٧ (المطاعم والمدخل الجنوبي)',
    approachMin: 2,
    x: 60,
    y: 90,
    openingRouteEn: 'Gate 7 → Fine Dining Terrace → Giza Panorama → Galleries',
    openingRouteAr: 'بوابة ٧ ← شرفة المطاعم ← إطلالة الجيزة ← القاعات',
    exitCueEn: 'Take South Terrace lift back to Gate 7 Fine Dining (~2 min)',
    exitCueAr: 'انزل بمصعد الشرفة الجنوبية إلى بوابة ٧ (~دقيقتان)',
    sampleStopIds: ['fine-dining-terrace', 'giza-panoramic-window', 'tutankhamun-galleries'],
  },
  {
    id: 'gate-9',
    code: 'G9',
    shortEn: 'Gate 9 · VIP / Events',
    shortAr: 'بوابة ٩ · VIP',
    labelEn: 'Gate 9 (VIP, Art Cairo & GEM Talks)',
    labelAr: 'بوابة ٩ (كبار الزوار والفعاليات)',
    approachMin: 4,
    x: 54,
    y: 16,
    openingRouteEn: 'Gate 9 → Cultural Commercial [CCB] → Grand Hall → Galleries',
    openingRouteAr: 'بوابة ٩ ← المبنى الثقافي التجاري ← البهو العظيم ← القاعات',
    exitCueEn: 'Return via CCB North-West corridor to Gate 9 VIP (~4 min)',
    exitCueAr: 'عُد عبر الممر الشمالي الغربي للمبنى الثقافي إلى بوابة ٩ (~٤ دقائق)',
    sampleStopIds: ['glass-court-bazaar', 'grand-hall-ramses', 'hololens-immersion'],
  },
  {
    id: 'zone-10',
    code: 'Z10',
    shortEn: 'Zone 10 · Bus',
    shortAr: 'منطقة ١٠ · أتوبيس',
    labelEn: 'Zone 10 (Tour Bus Pick-up / The Village)',
    labelAr: 'منطقة ١٠ (أتوبيسات السياحة والقرية)',
    approachMin: 5,
    x: 72,
    y: 16,
    openingRouteEn: 'Zone 10 Bus → The Village & Glass Court → Grand Hall → Tutankhamun',
    openingRouteAr: 'منطقة ١٠ ← القرية والساحة الزجاجية ← البهو العظيم ← توت عنخ آمون',
    exitCueEn: 'Walk north via Glass Court & The Village to Zone 10 Bus Pick-up (~5 min)',
    exitCueAr: 'اتجه شمالاً عبر الساحة الزجاجية والقرية إلى منطقة ١٠ للأتوبيسات (~٥ دقائق)',
    sampleStopIds: ['glass-court-bazaar', 'grand-hall-ramses', 'tutankhamun-galleries'],
  },
];

export function resolveClientGate(raw?: string | null): GemGateClientMeta {
  if (!raw) return GEM_GATES_CLIENT[0];
  const n = raw.trim().toLowerCase();
  const exact = GEM_GATES_CLIENT.find((g) => g.id === n || g.code.toLowerCase() === n);
  if (exact) return exact;
  if (n.includes('10') || n.includes('bus')) return GEM_GATES_CLIENT.find((g) => g.id === 'zone-10')!;
  if (n.includes('9') || n.includes('vip')) return GEM_GATES_CLIENT.find((g) => g.id === 'gate-9')!;
  if (n.includes('7')) return GEM_GATES_CLIENT.find((g) => g.id === 'gate-7')!;
  if (n.includes('5') || n.includes('6')) return GEM_GATES_CLIENT.find((g) => g.id === 'gate-5-6')!;
  if (n.includes('3') || n.includes('4')) return GEM_GATES_CLIENT.find((g) => g.id === 'gate-3-4')!;
  return GEM_GATES_CLIENT[0];
}
