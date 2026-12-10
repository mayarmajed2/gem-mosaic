import { useMemo, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  User,
  Users,
  Baby,
  KeyRound,
  Compass,
  Sparkles,
  RotateCcw,
  Trash2,
  DoorOpen,
  LogIn,
  Footprints,
  Waves,
  Check,
  BarChart3,
  FlaskConical,
  Layers,
  Car,
  Bus,
  Utensils,
  Crown,
  Copy,
  Accessibility,
  Navigation,
} from 'lucide-react';
import { setSession } from '@/lib/gem';
import {
  GEM_GATES,
  resolveFrontendGate,
  type AccessGateId,
} from '@/lib/accessGates';
import { GemScene3D, type MiniRouteStop } from '@/components/gem-scene-3d';
import { useI18n } from '@/lib/i18n';
import { fadeUp } from '@/components/gem-ui';
import {
  clearVisitorHistory,
  loadVisitorHistory,
  type LocalVisitorHistory,
} from '@/lib/returning-visitor';
import { useComfort } from '@/lib/comfort';
import { cn } from '@/lib/utils';

type QuickGroup = 'solo' | 'family' | 'adults';

const QUICK_TIMES = [
  { minutes: 120, en: '2h', ar: 'ساعتان' },
  { minutes: 240, en: '4h', ar: '٤ ساعات' },
  { minutes: 360, en: 'Full Day', ar: 'يوم كامل' },
];

const HERO_GATES: AccessGateId[] = ['gate-2', 'gate-3-4', 'gate-5-6', 'zone-10', 'gate-7', 'gate-9'];
const SANDBOX_GATES: AccessGateId[] = ['gate-2', 'gate-3-4', 'gate-7', 'zone-10'];

type ArrivalTransportId = 'uber' | 'car' | 'bus' | 'dining' | 'vip';

const ARRIVAL_TRANSPORTS: {
  id: ArrivalTransportId;
  defaultGateId: AccessGateId;
  altGateId?: AccessGateId;
  labelEn: string;
  labelAr: string;
  benefitEn: string;
  benefitAr: string;
  driverInstructionEn: string;
  driverInstructionAr: string;
  stepFreeEn: string;
  stepFreeAr: string;
}[] = [
  {
    id: 'uber',
    defaultGateId: 'gate-2',
    labelEn: 'Uber / Rideshare',
    labelAr: 'أوبر / توصيل',
    benefitEn: 'Closest direct drop-off to Ticketing & Entrance Courtyard — saves ~12 min walking',
    benefitAr: 'أقرب نقطة نزول مباشرة إلى التذاكر وساحة الدخول — توفّر ~١٢ دقيقة مشياً',
    driverInstructionEn: 'Drop-off: Grand Egyptian Museum — Gate 2 (Uber & Visitor Drop-off, North-East Road)',
    driverInstructionAr: 'نقطة النزول: المتحف المصري الكبير — بوابة ٢ (أوبر وتوصيل الزوار، الطريق الشمالي الشرقي)',
    stepFreeEn: 'Step-free curb-cut drop-off · flat 2-min shaded promenade to Ticketing',
    stepFreeAr: 'نزول مستوٍ بدون درجات · ممر مظلّل لمدة دقيقتين إلى التذاكر',
  },
  {
    id: 'car',
    defaultGateId: 'gate-3-4',
    altGateId: 'gate-5-6',
    labelEn: 'Personal Car',
    labelAr: 'سيارة خاصة',
    benefitEn: 'Direct entry into EGOTH 1 (P1) or EGOTH 2 Visitor Parking along the East perimeter',
    benefitAr: 'دخول مباشر إلى مواقف الزوار إيجوث ١ (P1) أو إيجوث ٢ على الطريق الشرقي',
    driverInstructionEn: 'Navigation: Grand Egyptian Museum — Gates 3 & 4 (EGOTH 1 / P1 Visitor Parking)',
    driverInstructionAr: 'الملاحة: المتحف المصري الكبير — بوابتي ٣ و٤ (موقف سيارات الزوار إيجوث ١ / P1)',
    stepFreeEn: 'Step-free paved promenade with rest benches every 90m to Ticketing',
    stepFreeAr: 'ممر مشاة مستوٍ مع مقاعد استراحة كل ٩٠ متراً نحو التذاكر',
  },
  {
    id: 'bus',
    defaultGateId: 'zone-10',
    labelEn: 'Tour Bus',
    labelAr: 'حافلة سياحية',
    benefitEn: 'Northern coach plaza entering through The Village & climate-controlled Glass Court',
    benefitAr: 'ساحة الحافلات الشمالية عبر القرية والساحة الزجاجية المكيفة',
    driverInstructionEn: 'Coach Drop-off: Grand Egyptian Museum — Zone 10 (Tour Bus Pick-up & The Village, North)',
    driverInstructionAr: 'نزول الحافلات: المتحف المصري الكبير — منطقة ١٠ (موقف الحافلات والقرية، المدخل الشمالي)',
    stepFreeEn: 'Wide level coach plaza directly through Glass Court to Grand Hall',
    stepFreeAr: 'ساحة حافلات واسعة ومستوية مباشرة عبر الساحة الزجاجية للبهو العظيم',
  },
  {
    id: 'dining',
    defaultGateId: 'gate-7',
    labelEn: 'Fine Dining / Evening',
    labelAr: 'المطاعم / زيارة مسائية',
    benefitEn: 'Direct South Access beside Fine Dining & Giza Plateau sunset overlook (~2 min)',
    benefitAr: 'مدخل جنوبي مباشر بجوار المطاعم الفاخرة وإطلالة غروب الأهرامات (~دقيقتان)',
    driverInstructionEn: 'Drop-off: Grand Egyptian Museum — Gate 7 (Fine Dining & South Access)',
    driverInstructionAr: 'نقطة النزول: المتحف المصري الكبير — بوابة ٧ (مدخل المطاعم الفاخرة والجنوب)',
    stepFreeEn: 'Level southern terrace directly to Fine Dining & step-free gallery lifts',
    stepFreeAr: 'شرفة جنوبية مستوية مباشرة إلى المطاعم والمصاعد',
  },
  {
    id: 'vip',
    defaultGateId: 'gate-9',
    labelEn: 'VIP / Event Guest',
    labelAr: 'VIP / ضيف فعالية',
    benefitEn: 'North-West priority gate for Art Cairo, GEM Talks, RiseUp & VIP delegations',
    benefitAr: 'بوابة الأولوية الشمالية الغربية لآرت كايرو وحوارات المتحف ورايز أب وكبار الشخصيات',
    driverInstructionEn: 'Drop-off: Grand Egyptian Museum — Gate 9 (VIP, Art Cairo & Events Entrance, NW)',
    driverInstructionAr: 'نقطة النزول: المتحف المصري الكبير — بوابة ٩ (كبار الشخصيات وآرت كايرو والفعاليات)',
    stepFreeEn: 'Priority step-free courtyard access into CCB & Grand Hall',
    stepFreeAr: 'دخول ميسّر ذو أولوية مباشرة إلى المبنى الثقافي والبهو العظيم',
  },
];

const MINI_STOP_CATALOG: Record<string, MiniRouteStop> = {
  'hanging-obelisk': {
    stopId: 'hanging-obelisk',
    name: 'Hanging Obelisk',
    arabicName: 'المسلة المعلقة',
    floorId: 'L1',
    estimatedMinutes: 12,
    simulatedCrowdLevel: 'moderate',
  },
  'grand-hall-ramses': {
    stopId: 'grand-hall-ramses',
    name: 'Grand Hall (Ramses II)',
    arabicName: 'البهو العظيم (رمسيس)',
    floorId: 'L1',
    estimatedMinutes: 20,
    simulatedCrowdLevel: 'busy',
  },
  'grand-staircase': {
    stopId: 'grand-staircase',
    name: 'Grand Staircase',
    arabicName: 'الدرج العظيم',
    floorId: 'L2',
    estimatedMinutes: 25,
    simulatedCrowdLevel: 'moderate',
  },
  'tutankhamun-galleries': {
    stopId: 'tutankhamun-galleries',
    name: 'Tutankhamun Wing',
    arabicName: 'قاعات توت عنخ آمون',
    floorId: 'L2',
    estimatedMinutes: 35,
    simulatedCrowdLevel: 'busy',
  },
  'fine-dining-terrace': {
    stopId: 'fine-dining-terrace',
    name: 'Fine Dining Terrace',
    arabicName: 'شرفة المطاعم الفاخرة',
    floorId: 'L1',
    estimatedMinutes: 30,
    simulatedCrowdLevel: 'low',
  },
  'giza-panoramic-window': {
    stopId: 'giza-panoramic-window',
    name: 'Giza Panorama',
    arabicName: 'إطلالة الأهرامات',
    floorId: 'L2',
    estimatedMinutes: 15,
    simulatedCrowdLevel: 'moderate',
  },
  'glass-court-bazaar': {
    stopId: 'glass-court-bazaar',
    name: 'Glass Court & CCB',
    arabicName: 'الساحة الزجاجية',
    floorId: 'L1',
    estimatedMinutes: 18,
    simulatedCrowdLevel: 'low',
  },
};

export default function Home() {
  const [, nav] = useLocation();
  const { t, lang } = useI18n();
  const { prefs, updatePrefs } = useComfort();
  const isAr = lang === 'ar';
  const prefersReduced = useReducedMotion() || prefs.reducedMotion;

  const [code, setCode] = useState('');
  const [localHistory, setLocalHistory] = useState<LocalVisitorHistory | null>(() => loadVisitorHistory());
  const last = typeof window !== 'undefined' ? localStorage.getItem('gem-last-journey') : null;

  // 1. Interactive Architectural Prism Portal (sessionStorage remembered, replayable for live judging!)
  const [portalOpen, setPortalOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return sessionStorage.getItem('gem-prism-opened') === '1';
  });
  const [prismRayOffset, setPrismRayOffset] = useState<{ x: number; y: number }>({ x: 50, y: 35 });

  // Hero Pre-Arrival Gate Concierge & Instant Trip Customizer state
  const [arrivalTransport, setArrivalTransport] = useState<ArrivalTransportId>('uber');
  const [heroGateId, setHeroGateId] = useState<AccessGateId>('gate-2');
  const [manualGateOverride, setManualGateOverride] = useState(false);
  const [driverCopied, setDriverCopied] = useState(false);
  const [quickGroup, setQuickGroup] = useState<QuickGroup>('solo');
  const [quickMinutes, setQuickMinutes] = useState<number>(120);

  const activeTransport = useMemo(
    () => ARRIVAL_TRANSPORTS.find((t) => t.id === arrivalTransport) ?? ARRIVAL_TRANSPORTS[0],
    [arrivalTransport]
  );
  const activeHeroGate = useMemo(() => resolveFrontendGate(heroGateId), [heroGateId]);

  const handleSelectTransport = (tid: ArrivalTransportId) => {
    setArrivalTransport(tid);
    const spec = ARRIVAL_TRANSPORTS.find((t) => t.id === tid);
    if (spec) setHeroGateId(spec.defaultGateId);
    setManualGateOverride(false);
  };

  const copyDriverInstructions = () => {
    const text = manualGateOverride
      ? isAr
        ? `نقطة النزول: المتحف المصري الكبير — ${activeHeroGate.pillAr} (${activeHeroGate.subtitleAr})`
        : `Drop-off: Grand Egyptian Museum — ${activeHeroGate.pillEn} (${activeHeroGate.subtitleEn})`
      : isAr
        ? activeTransport.driverInstructionAr
        : activeTransport.driverInstructionEn;
    try {
      void navigator.clipboard?.writeText(text);
    } catch {
      /* ignore */
    }
    setDriverCopied(true);
    setTimeout(() => setDriverCopied(false), 2200);
  };

  // Sandbox 1: Playable Asymmetric Mosaic Tile Snapper
  const [childClueClicked, setChildClueClicked] = useState(false);
  const [parentClueClicked, setParentClueClicked] = useState(false);
  const tilesSnapped = childClueClicked && parentClueClicked;

  // Sandbox 2: Playable Entry Gate & Live Route Preview Map
  const [sandboxGateId, setSandboxGateId] = useState<AccessGateId>('gate-2');
  const sandboxGate = useMemo(() => resolveFrontendGate(sandboxGateId), [sandboxGateId]);
  const sandboxMiniStops = useMemo<MiniRouteStop[]>(() => {
    return sandboxGate.openingStopIds
      .map((sid, idx) => {
        const base = MINI_STOP_CATALOG[sid];
        if (!base) return null;
        return {
          ...base,
          status: idx === 0 ? ('current' as const) : ('upcoming' as const),
        };
      })
      .filter(Boolean) as MiniRouteStop[];
  }, [sandboxGate]);

  // Sandbox 3: Playable Queue-to-Workshop Detour Simulator
  const [crowdSurge, setCrowdSurge] = useState(false);

  const openPrismPortal = () => {
    setPortalOpen(true);
    try {
      sessionStorage.setItem('gem-prism-opened', '1');
    } catch {
      /* ignore */
    }
  };

  const replayPortal = () => {
    try {
      sessionStorage.removeItem('gem-prism-opened');
    } catch {
      /* ignore */
    }
    setPortalOpen(false);
  };

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(10, Math.min(90, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
    const y = Math.max(10, Math.min(90, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
    setPrismRayOffset({ x, y });
  };

  const launchCustomizedTrip = (overrideGroup?: QuickGroup) => {
    const chosen = overrideGroup ?? quickGroup;
    const gate = resolveFrontendGate(heroGateId);
    const mode: 'solo' | 'group' = chosen === 'solo' ? 'solo' : 'group';
    if (chosen === 'family') {
      updatePrefs({ childFriendly: true });
    }
    setSession({
      mode,
      members: [],
      chapterCode: null,
      visitorSegmentId: null,
      availableMinutes: quickMinutes,
      entryGate: gate.id,
      groupOption: chosen === 'family' ? 'family' : chosen === 'adults' ? 'friends' : 'solo',
      visitorContext: {
        companionType: chosen === 'family' ? 'family_with_kids' : chosen === 'adults' ? 'friends' : 'solo',
        withChildren: chosen === 'family',
        language: lang,
      },
    });
    nav('/discover');
  };

  const restoreReturningVisitor = () => {
    if (!localHistory) return;
    if (localHistory.lastPreferredDepth) {
      updatePrefs({ defaultContentDepth: localHistory.lastPreferredDepth });
    }
    setSession({
      mode: 'solo',
      groupOption: 'solo',
      entryGate: heroGateId,
      members: localHistory.lastDnaVector
        ? [
            {
              name: isAr ? 'أنت' : 'You',
              ageGroup: 'adult',
              profileId: null,
              vector: localHistory.lastDnaVector,
              title: localHistory.lastDnaTitle ?? 'Returning Explorer',
              preferredContentDepth: localHistory.lastPreferredDepth ?? prefs.defaultContentDepth,
            },
          ]
        : [],
      chapterCode: localHistory.lastChapterTwoCode ?? null,
      visitorSegmentId: null,
      previousVisits: Math.max(1, localHistory.visitCount),
      completedStopIds: localHistory.completedStopIds,
      visitMode: 'returning_visitor',
      availableMinutes: 150,
      includeDining: true,
      visitorContext: {
        familiarity: 'returning',
        isReturningVisitor: true,
        companionType: 'solo',
        language: lang,
      },
    });
    nav('/plan');
  };

  const continueCode = () => {
    if (!code.trim()) return;
    setSession({
      mode: 'solo',
      members: [],
      entryGate: heroGateId,
      chapterCode: code.trim().toUpperCase(),
      visitorSegmentId: null,
    });
    nav('/discover');
  };

  return (
    <div className="relative pb-16 bg-[#0B0D12] text-[#F6F1E7] overflow-x-hidden">
      {/* INTERACTIVE ARCHITECTURAL PRISM PORTAL OVERLAY */}
      <AnimatePresence>
        {!portalOpen && (
          <motion.div
            key="prism-portal"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: prefersReduced ? 0.1 : 0.45, delay: prefersReduced ? 0 : 0.5 } }}
            onPointerMove={handleHeroPointerMove}
            data-testid="overlay-opening-doors"
            className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#0B0D12]"
          >
            {/* Full-bleed aerial GEM photo glowing through the prism facets */}
            <img
              src={`${import.meta.env.BASE_URL}images/gem-aerial-hero.png`}
              alt="Grand Egyptian Museum aerial prism facade"
              className="absolute inset-0 h-full w-full object-cover opacity-35 scale-105"
            />
            {/* Interactive Mouse-Reactive Golden Prism Light Ray */}
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                background: `radial-gradient(520px circle at ${prismRayOffset.x}% ${prismRayOffset.y}%, rgba(232,119,34,0.34), rgba(212,175,55,0.16) 40%, rgba(11,13,18,0.88) 78%)`,
              }}
            />

            {/* Left Interlocking Triangular Prism Facet */}
            <motion.div
              initial={{ x: 0, y: 0 }}
              exit={{ x: '-105%', y: '-8%' }}
              transition={{ duration: prefersReduced ? 0.1 : 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 prism-clip-left-half bg-gradient-to-br from-[#141824]/92 via-[#0B0D12]/88 to-[#17120C]/90 border-r border-[#D4AF37]/50"
            />

            {/* Right Interlocking Triangular Prism Facet */}
            <motion.div
              initial={{ x: 0, y: 0 }}
              exit={{ x: '105%', y: '8%' }}
              transition={{ duration: prefersReduced ? 0.1 : 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 prism-clip-right-half bg-gradient-to-tl from-[#1B140C]/92 via-[#0B0D12]/88 to-[#121724]/90 border-l border-[#E87722]/50"
            />

            {/* Central Prism Trigger */}
            <motion.div
              exit={{ scale: 0.84, opacity: 0, transition: { duration: 0.25 } }}
              className="relative z-10 flex flex-col items-center text-center px-6 max-w-md"
            >
              <div className="eyebrow text-[#F2D06B] tracking-[0.26em] mb-4">
                {isAr ? 'المتحف المصري الكبير · المنشور الحي' : 'GRAND EGYPTIAN MUSEUM · THE LIVING PRISM'}
              </div>

              <button
                type="button"
                onClick={openPrismPortal}
                data-testid="button-open-museum-doors"
                className="group relative h-40 w-40 rounded-full bg-[#0B0D12]/90 border-2 border-[#E87722]/75 shadow-[0_0_60px_rgba(232,119,34,0.4)] hover:shadow-[0_0_85px_rgba(212,175,55,0.6)] grid place-items-center transition-all active:scale-95"
              >
                {!prefersReduced && (
                  <span className="pointer-events-none absolute inset-0 -m-3 rounded-full border border-[#D4AF37]/40 animate-ping opacity-40" />
                )}
                <div className="flex flex-col items-center gap-2 px-3">
                  <svg width="48" height="48" viewBox="0 0 40 40" className="transition-transform duration-500 group-hover:scale-110">
                    <polygon points="20,3 37,36 3,36" fill="none" stroke="#F2D06B" strokeWidth="1.6" />
                    <polygon points="20,10 31,32 9,32" fill="#E87722" fillOpacity="0.3" stroke="#E87722" strokeWidth="1.2" />
                    <line x1="20" y1="3" x2="20" y2="36" stroke="#F6F1E7" strokeOpacity="0.45" strokeWidth="0.8" />
                  </svg>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#F6F1E7]">
                    {t('prism.enterPortal')}
                  </span>
                </div>
              </button>

              <p className="mt-5 text-xs text-[#F6F1E7]/75 leading-relaxed">
                {isAr
                  ? 'الشبكة منشور: خطوط شعاعية من الأهرامات تتقاطع مع خطوط الزمن.'
                  : 'The Grid is a Prism: radial sightlines from the Pyramids intersecting parallel lines of time.'}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HERO SECTION: FULL-BLEED AERIAL GEM + PRISM LIGHT RAY + INSTANT TRIP CUSTOMIZER */}
      <section
        onPointerMove={handleHeroPointerMove}
        className="relative overflow-hidden border-b border-[#D4AF37]/20"
      >
        <div className="absolute inset-0">
          <img
            src={`${import.meta.env.BASE_URL}images/gem-aerial-hero.png`}
            alt="Aerial view of the Grand Egyptian Museum facing the Pyramids of Giza"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B0D12]/65 via-[#0B0D12]/55 to-[#0B0D12]" />
          {/* Live Mouse-Tracking Prism Refraction Ray */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(640px circle at ${prismRayOffset.x}% ${prismRayOffset.y}%, rgba(232,119,34,0.2), rgba(212,175,55,0.08) 42%, transparent 72%)`,
            }}
          />
          {/* Subtle Architectural Prism Seam Overlay */}
          <svg
            className="pointer-events-none absolute inset-0 w-full h-full opacity-20"
            viewBox="0 0 1200 600"
            preserveAspectRatio="none"
          >
            <line x1="0" y1="0" x2="760" y2="600" stroke="#F2D06B" strokeWidth="1" />
            <line x1="220" y1="0" x2="1080" y2="600" stroke="#E87722" strokeWidth="1" />
            <line x1="0" y1="320" x2="1200" y2="320" stroke="#D4AF37" strokeOpacity="0.4" strokeDasharray="6 8" />
          </svg>
        </div>

        {/* Top Replay Portal Utility Row */}
        <div className="relative mx-auto max-w-6xl px-5 pt-5 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E87722]/45 bg-[#0B0D12]/75 backdrop-blur-md px-3.5 py-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#E87722]" />
            <span className="eyebrow text-[#F2D06B]">{t('home.eyebrow')}</span>
          </div>
          <button
            type="button"
            onClick={replayPortal}
            data-testid="button-replay-gate"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0D12]/75 backdrop-blur-md border border-[#D4AF37]/35 px-3 py-1.5 text-[11px] font-medium text-[#F2D06B] hover:border-[#E87722] hover:text-white transition-colors"
          >
            <DoorOpen className="h-3.5 w-3.5 text-[#E87722]" />
            {t('prism.replayPortal')}
          </button>
        </div>

        <div className="relative mx-auto max-w-6xl px-5 pt-7 pb-14 md:pt-10 md:pb-20 grid lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Copy */}
          <motion.div initial="hidden" animate="show" className="lg:col-span-6 space-y-4">
            <motion.h1
              variants={fadeUp}
              custom={0}
              className="text-4xl sm:text-5xl md:text-6xl font-display font-light leading-[0.98] text-[#F6F1E7]"
            >
              {t('home.hero1')}
              <br />
              <em className="font-semibold not-italic bg-gradient-to-r from-[#E87722] via-[#F2D06B] to-[#F6F1E7] bg-clip-text text-transparent">
                {t('home.hero2')}
              </em>{' '}
              {t('home.hero3')}
            </motion.h1>

            {lang !== 'ar' && (
              <motion.p variants={fadeUp} custom={1} className="font-ar text-xl md:text-2xl text-[#F2D06B]">
                متحف واحد. ملايين الرؤى.
              </motion.p>
            )}

            <motion.p variants={fadeUp} custom={1.5} className="text-sm sm:text-base text-[#F6F1E7]/85 max-w-xl leading-relaxed">
              {t('home.lead')}
            </motion.p>

            <motion.div variants={fadeUp} custom={2} className="flex flex-wrap items-center gap-2.5 pt-1">
              {last && (
                <Link
                  href={`/journey/${last}`}
                  data-testid="link-resume-journey"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-[#0B0D12]/80 hover:bg-[#D4AF37]/20 text-[#F2D06B] px-4 py-2 text-xs font-semibold transition-all"
                >
                  <Compass className="h-3.5 w-3.5" /> {t('home.resume')}
                </Link>
              )}
              <Link
                href="/jury"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0D12]/80 border border-[#E87722]/45 px-4 py-2 text-xs font-semibold text-[#F6F1E7] hover:border-[#F2D06B] transition-all"
              >
                <FlaskConical className="h-3.5 w-3.5 text-[#E87722]" />
                {t('lm.juryShowcasePill')}
              </Link>
              <Link
                href="/insights"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0D12]/70 border border-white/15 px-4 py-2 text-xs font-medium text-[#F6F1E7]/85 hover:text-white transition-all"
              >
                <BarChart3 className="h-3.5 w-3.5 text-emerald-400" />
                {t('nav.insights')}
              </Link>
            </motion.div>
          </motion.div>

          {/* Right: INSTANT TRIP CUSTOMIZER (Step 1: Entry Gate + Step 2: Who & How Long) */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            data-testid="card-customize-trip"
            className="lg:col-span-6 rounded-3xl bg-[#0E121B]/92 backdrop-blur-2xl border border-[#D4AF37]/35 p-5 sm:p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="eyebrow text-[#E87722]">{t('prism.conciergeEyebrow')}</div>
                <h2 className="font-display text-2xl text-[#F6F1E7] mt-0.5">
                  {t('prism.conciergeTitle')}
                </h2>
              </div>
              <span className="h-10 w-10 rounded-2xl bg-[#E87722]/18 border border-[#E87722]/50 grid place-items-center text-[#FFB37A]">
                <LogIn className="h-5 w-5" />
              </span>
            </div>

            {/* Step 1 — Pre-Arrival Transport-to-Gate Smart Matcher */}
            <div className="space-y-2.5" data-testid="pre-arrival-gate-concierge">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#F2D06B]">
                  {t('prism.howArriving')}
                </div>
                <button
                  type="button"
                  onClick={() => setManualGateOverride((v) => !v)}
                  data-testid="button-manual-gate-override"
                  className="text-[10px] font-semibold text-[#FFB37A] hover:underline"
                >
                  {manualGateOverride ? t('prism.useTransportMatcher') : t('prism.alreadyAtGate')}
                </button>
              </div>

              {!manualGateOverride ? (
                <div className="flex flex-wrap gap-1.5">
                  {ARRIVAL_TRANSPORTS.map((tr) => {
                    const active = arrivalTransport === tr.id;
                    const Icon =
                      tr.id === 'uber'
                        ? Navigation
                        : tr.id === 'car'
                          ? Car
                          : tr.id === 'bus'
                            ? Bus
                            : tr.id === 'dining'
                              ? Utensils
                              : Crown;
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => handleSelectTransport(tr.id)}
                        data-testid={`transport-chip-${tr.id}`}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-all active:scale-95',
                          active
                            ? 'bg-[#E87722] text-[#0B0D12] border-[#FFB37A] shadow-[0_0_16px_rgba(232,119,34,0.45)]'
                            : 'bg-white/[0.04] text-[#F6F1E7]/85 border-[#D4AF37]/20 hover:border-[#E87722]/60'
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{isAr ? tr.labelAr : tr.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {HERO_GATES.map((gid) => {
                    const g = resolveFrontendGate(gid);
                    const active = heroGateId === gid;
                    return (
                      <button
                        key={gid}
                        type="button"
                        onClick={() => setHeroGateId(gid)}
                        data-testid={`hero-gate-${gid}`}
                        className={cn(
                          'rounded-full px-3 py-1.5 text-xs font-semibold border transition-all active:scale-95',
                          active
                            ? 'bg-[#E87722] text-[#0B0D12] border-[#FFB37A] shadow-[0_0_16px_rgba(232,119,34,0.45)]'
                            : 'bg-white/[0.04] text-[#F6F1E7]/85 border-[#D4AF37]/20 hover:border-[#E87722]/60'
                        )}
                      >
                        {isAr ? g.pillAr : g.pillEn}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* INSTANT PRE-ARRIVAL GATE PASS CARD */}
              <div
                data-testid="card-pre-arrival-gate-pass"
                className="rounded-2xl bg-gradient-to-br from-[#191E2D] via-[#111520] to-[#0B0D12] border border-[#D4AF37]/45 p-3.5 space-y-2.5 shadow-lg"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#E87722] text-[#0B0D12] px-2.5 py-1 text-xs font-mono font-bold">
                      {isAr ? activeHeroGate.gateNumberAr : activeHeroGate.gateNumberEn}
                    </span>
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-wider text-[#F2D06B]">
                        {t('prism.arrivalPassLabel')}
                      </div>
                      <div className="text-xs font-semibold text-[#F6F1E7]">
                        {isAr ? activeHeroGate.subtitleAr : activeHeroGate.subtitleEn}
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-500/18 border border-emerald-400/40 text-emerald-200 px-2.5 py-0.5 text-[10px] font-mono font-semibold">
                    ~{activeHeroGate.walkMinutes}m {isAr ? 'مشي' : 'walk'}
                  </span>
                </div>

                {!manualGateOverride && (
                  <p className="text-[11px] text-[#F6F1E7]/85 leading-snug">
                    {isAr ? activeTransport.benefitAr : activeTransport.benefitEn}
                  </p>
                )}

                {!manualGateOverride && activeTransport.id === 'car' && (
                  <div className="flex items-center gap-1.5">
                    {(['gate-3-4', 'gate-5-6'] as AccessGateId[]).map((gid) => {
                      const g = resolveFrontendGate(gid);
                      return (
                        <button
                          key={gid}
                          type="button"
                          onClick={() => setHeroGateId(gid)}
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[10px] font-mono font-semibold border transition-colors',
                            heroGateId === gid
                              ? 'bg-[#D4AF37] text-[#0B0D12] border-[#F2D06B]'
                              : 'bg-white/5 text-[#F6F1E7]/75 border-white/15'
                          )}
                        >
                          {isAr ? g.pillAr : g.pillEn}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                  <span className="inline-flex items-center gap-1.5 text-[10px] text-emerald-300/90">
                    <Accessibility className="h-3 w-3 shrink-0" />
                    <span className="truncate max-w-[230px]">
                      {isAr ? activeTransport.stepFreeAr : activeTransport.stepFreeEn}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={copyDriverInstructions}
                    data-testid="button-copy-driver-instructions"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37]/20 hover:bg-[#D4AF37]/35 border border-[#D4AF37]/50 px-3 py-1 text-[10px] font-semibold text-[#F2D06B] transition-colors active:scale-95"
                  >
                    {driverCopied ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
                    <span>{driverCopied ? t('prism.copiedDriverPass') : t('prism.copyDriverPass')}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Step 2 — Who & How Long? */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#F2D06B]">
                  {isAr ? '٢. من يزور؟' : '2. Who?'}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'solo', icon: User, en: 'Solo', ar: 'فردي' },
                      { id: 'family', icon: Baby, en: 'Family', ar: 'عائلة' },
                      { id: 'adults', icon: Users, en: 'Group', ar: 'مجموعة' },
                    ] as const
                  ).map((g) => {
                    const Icon = g.icon;
                    const active = quickGroup === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setQuickGroup(g.id)}
                        data-testid={`button-quick-${g.id}`}
                        className={cn(
                          'rounded-xl py-2 px-1.5 text-[11px] font-semibold border flex flex-col items-center gap-1 transition-all active:scale-95',
                          active
                            ? 'bg-[#D4AF37] text-[#0B0D12] border-[#F2D06B]'
                            : 'bg-white/[0.04] border-[#D4AF37]/20 text-[#F6F1E7]/85 hover:bg-white/[0.08]'
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{isAr ? g.ar : g.en}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#F2D06B]">
                  {isAr ? 'المدة المتاحة' : 'How Long?'}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {QUICK_TIMES.map((tm) => {
                    const active = quickMinutes === tm.minutes;
                    return (
                      <button
                        key={tm.minutes}
                        type="button"
                        onClick={() => setQuickMinutes(tm.minutes)}
                        className={cn(
                          'rounded-xl py-3 text-xs font-mono font-semibold border transition-all active:scale-95',
                          active
                            ? 'bg-[#D4AF37]/25 border-[#F2D06B] text-[#F2D06B]'
                            : 'bg-white/[0.04] border-[#D4AF37]/20 text-[#F6F1E7]/75 hover:bg-white/[0.08]'
                        )}
                      >
                        {isAr ? tm.ar : tm.en}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Glowing Amber-Gold Primary CTA */}
            <button
              type="button"
              onClick={() => launchCustomizedTrip()}
              data-testid={quickGroup === 'solo' ? 'button-start-solo' : 'button-start-group'}
              className="relative overflow-hidden shimmer-sweep w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E87722] via-[#D4AF37] to-[#F2D06B] text-[#0B0D12] px-6 py-3.5 text-sm font-bold shadow-[0_0_28px_rgba(232,119,34,0.45)] hover:brightness-105 active:scale-[0.98] transition-all"
            >
              <span>{t('prism.launchMosaic')}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </motion.div>
        </div>
      </section>

      {/* 3 REAL PLAYABLE INTERACTIVE MICRO-SANDBOXES (ZERO DEAD DARK BOXES!) */}
      <section className="mx-auto max-w-6xl px-5 pt-12 space-y-8" data-testid="section-interactive-sandboxes">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow text-[#E87722]">
              {isAr ? 'جرّب الموزاييك الحي بيدك الآن' : 'TRY IT LIVE · HANDS-ON INTERACTIVE SANDBOXES'}
            </div>
            <h2 className="font-display text-3xl md:text-4xl text-[#F6F1E7] mt-1">
              {isAr ? 'العب بالتقنية قبل أن تدخل البوابة' : 'Play With GEM Mosaic Before You Step Inside'}
            </h2>
          </div>
          <Link
            href="/jury"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2D06B] hover:underline"
          >
            {isAr ? 'عرض الـ ٦٠ ثانية للجنة التحكيم ←' : '60s Jury Showcase →'}
          </Link>
        </div>

        {/* SANDBOX 1: PLAYABLE ASYMMETRIC MOSAIC TILE SNAPPER */}
        <div
          data-testid="sandbox-tile-snapper"
          className="relative rounded-3xl overflow-hidden border border-[#D4AF37]/35 shadow-2xl min-h-[340px] flex flex-col justify-between"
        >
          {/* Full-Bleed Khufu's Solar Boat Photography */}
          <img
            src={`${import.meta.env.BASE_URL}images/stop-khufu-boat.png`}
            alt="Khufu's 4,600-year-old Cedar Solar Boat at GEM"
            className={cn(
              'absolute inset-0 h-full w-full object-cover transition-all duration-700',
              tilesSnapped ? 'scale-100 brightness-100' : 'scale-105 brightness-50 blur-[1px]'
            )}
          />
          <div
            className={cn(
              'absolute inset-0 transition-opacity duration-700',
              tilesSnapped
                ? 'bg-gradient-to-t from-[#0B0D12]/90 via-[#0B0D12]/25 to-[#0B0D12]/40'
                : 'bg-[#0B0D12]/65'
            )}
          />

          {/* Top Bar */}
          <div className="relative z-10 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E87722] text-[#0B0D12] px-3 py-1 text-[10px] font-mono font-bold uppercase">
                {isAr ? 'تجربة تفاعلية ١ · العائلات والمجموعات' : 'SANDBOX 1 · ASYMMETRIC MOSAIC TILES'}
              </span>
              <h3 className="font-display text-2xl sm:text-3xl text-[#F6F1E7] mt-2">
                {t('prism.sandbox1Title')}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                if (tilesSnapped) {
                  setChildClueClicked(false);
                  setParentClueClicked(false);
                } else {
                  setChildClueClicked(true);
                  setParentClueClicked(true);
                }
              }}
              data-testid="button-snap-tiles-together"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] text-[#0B0D12] px-4 py-2 text-xs font-bold shadow-lg hover:brightness-105 active:scale-95 transition-all"
            >
              {tilesSnapped ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5" />
                  {isAr ? 'إعادة التجربة' : 'Reset Tiles'}
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  {t('prism.snapTilesBtn')}
                </>
              )}
            </button>
          </div>

          {/* Interactive Two Separated Glowing Triangular Halves OR Unveiled Story */}
          <div className="relative z-10 p-5 sm:p-6 pt-0">
            {!tilesSnapped ? (
              <div className="grid md:grid-cols-2 gap-4 items-stretch">
                <motion.button
                  type="button"
                  animate={{ x: childClueClicked ? 10 : 0 }}
                  onClick={() => setChildClueClicked(true)}
                  data-testid="button-tile-child"
                  className={cn(
                    'text-start rounded-2xl p-4 sm:p-5 border-2 backdrop-blur-xl transition-all prism-clip-diagonal',
                    childClueClicked
                      ? 'bg-[#E87722]/30 border-[#FFB37A] shadow-[0_0_24px_rgba(232,119,34,0.5)]'
                      : 'bg-[#0B0D12]/75 border-[#E87722]/60 hover:border-[#F2D06B]'
                  )}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase text-[#FFB37A]">
                    <span>{isAr ? 'قطعة الطفل' : "CHILD'S CLUE"}</span>
                    <span>{childClueClicked ? '✓ READY' : isAr ? 'اضغط للتفعيل' : 'TAP TO LOCK'}</span>
                  </div>
                  <p className="font-display text-lg text-[#F6F1E7] mt-1.5">
                    {isAr
                      ? '«صفر مسامير حديدية — ابحث عن الحبال التي تربط ألواح الأرز!»'
                      : '"Zero iron nails—spot the ropes lashing the cedar planks!"'}
                  </p>
                </motion.button>

                <motion.button
                  type="button"
                  animate={{ x: parentClueClicked ? -10 : 0 }}
                  onClick={() => setParentClueClicked(true)}
                  data-testid="button-tile-parent"
                  className={cn(
                    'text-start rounded-2xl p-4 sm:p-5 border-2 backdrop-blur-xl transition-all prism-clip-diagonal',
                    parentClueClicked
                      ? 'bg-emerald-500/28 border-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.5)]'
                      : 'bg-[#0B0D12]/75 border-[#D4AF37]/60 hover:border-[#F2D06B]'
                  )}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase text-[#F2D06B]">
                    <span>{isAr ? 'قطعة الوالد' : "PARENT'S CLUE"}</span>
                    <span>{parentClueClicked ? '✓ READY' : isAr ? 'اضغط للتفعيل' : 'TAP TO LOCK'}</span>
                  </div>
                  <p className="font-display text-lg text-[#F6F1E7] mt-1.5">
                    {isAr
                      ? '«خشب الأرز اللبناني يتمدد بالماء ليغلق الهيكل بإحكام تام!»'
                      : '"Cedar swells watertight in the Nile—1,224 numbered pieces!"'}
                  </p>
                </motion.button>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                data-testid="sandbox-tile-unlocked"
                className="rounded-2xl bg-[#0B0D12]/82 backdrop-blur-xl border-2 border-[#F2D06B] p-4 sm:p-5 shadow-[0_0_40px_rgba(212,175,55,0.45)]"
              >
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase text-emerald-300">
                  <Check className="h-4 w-4" />
                  {isAr ? 'تم دمج القطعتين — انكشفت قصة مركب خوفو!' : 'TILES SNAPPED · SOLAR SHIPWRIGHTS UNLOCKED!'}
                </div>
                <p className="text-sm text-[#F6F1E7] mt-1.5 leading-relaxed">
                  {isAr
                    ? 'بُنيت سفينة خوفو منذ ٤٦٠٠ عام من خشب الأرز اللبناني بتقنية شد الحبال وتمدد الخشب بدون مسمار حديدي واحد، ثم فُككت إلى ١٢٢٤ قطعة مرقّمة لترافق الملك في رحلته الأبدية.'
                    : "Built 4,600 years ago from Lebanese cedar, Khufu's 43-meter solar boat relied on rope tension and water-swelling joinery rather than metal nails—disassembled into 1,224 numbered pieces beside the Great Pyramid."}
                </p>
              </motion.div>
            )}
          </div>
        </div>

        {/* SANDBOX 2 & SANDBOX 3 SIDE BY SIDE ON DESKTOP */}
        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          {/* SANDBOX 2: INTERACTIVE ENTRY GATE & LIVE ROUTE PREVIEW MAP */}
          <div
            data-testid="sandbox-gate-map"
            className="lg:col-span-7 rounded-3xl bg-[#111520] border border-[#D4AF37]/30 p-5 flex flex-col justify-between gap-4 shadow-2xl"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/45 text-[#F2D06B] px-3 py-1 text-[10px] font-mono font-bold uppercase">
                  {isAr ? 'تجربة تفاعلية ٢ · خريطة المنشور' : 'SANDBOX 2 · LIVE GATE & PRISM MAP'}
                </span>
                <span className="font-mono text-xs text-[#FFB37A]">
                  {isAr ? `~${sandboxGate.walkMinutes} د إلى المحطة ١` : `~${sandboxGate.walkMinutes}m walk to Stop 1`}
                </span>
              </div>
              <h3 className="font-display text-2xl text-[#F6F1E7]">{t('prism.sandbox2Title')}</h3>

              {/* Gate Switcher Pills ABOVE the mini map */}
              <div className="flex flex-wrap gap-1.5">
                {SANDBOX_GATES.map((gid) => {
                  const g = resolveFrontendGate(gid);
                  const active = sandboxGateId === gid;
                  return (
                    <button
                      key={gid}
                      type="button"
                      onClick={() => setSandboxGateId(gid)}
                      data-testid={`sandbox-gate-${gid}`}
                      className={cn(
                        'rounded-full px-3 py-1.5 text-[11px] font-semibold border transition-all active:scale-95',
                        active
                          ? 'bg-[#E87722] text-[#0B0D12] border-[#FFB37A] shadow-[0_0_14px_rgba(232,119,34,0.45)]'
                          : 'bg-[#0B0D12] text-[#F6F1E7]/80 border-[#D4AF37]/25 hover:border-[#E87722]'
                      )}
                    >
                      {isAr ? g.pillAr : g.pillEn}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Compact GEM Prism Campus Map */}
            <div className="h-[260px] sm:h-[290px] w-full rounded-2xl overflow-hidden border border-[#D4AF37]/25">
              <GemScene3D
                floorFilter="all"
                cameraMode="3d"
                selectedStopId={sandboxMiniStops[0]?.stopId ?? null}
                journeyStopIds={sandboxMiniStops.map((s) => s.stopId)}
                miniStops={sandboxMiniStops}
                entryGateId={sandboxGateId}
                onSelectGate={(gid) => setSandboxGateId(gid)}
                compact
                onSelectArtifact={() => {}}
              />
            </div>

            <div className="rounded-xl bg-[#0B0D12] border border-[#D4AF37]/20 px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#F2D06B] font-medium">
                {isAr ? sandboxGate.openingRouteAr : sandboxGate.openingRouteEn}
              </span>
              <span className="text-[11px] text-emerald-300 font-mono">
                {isAr ? `العودة: ${sandboxGate.gateNumberAr}` : `Exit Cue: ${sandboxGate.gateNumberEn}`}
              </span>
            </div>
          </div>

          {/* SANDBOX 3: INTERACTIVE QUEUE-TO-WORKSHOP DETOUR SIMULATOR (3D FLIP) */}
          <div
            data-testid="sandbox-crowd-simulator"
            className="lg:col-span-5 rounded-3xl bg-[#111520] border border-[#D4AF37]/30 p-5 flex flex-col justify-between gap-4 shadow-2xl"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/18 border border-emerald-400/45 text-emerald-200 px-3 py-1 text-[10px] font-mono font-bold uppercase">
                  {isAr ? 'تجربة تفاعلية ٣ · ضد الزحام' : 'SANDBOX 3 · QUEUE-TO-WORKSHOP'}
                </span>
                <Waves className="h-4 w-4 text-emerald-400" />
              </div>
              <h3 className="font-display text-2xl text-[#F6F1E7]">{t('prism.sandbox3Title')}</h3>

              {/* Interactive Live Crowd Toggle (Calm <-> Peak Surge 28m) */}
              <div className="grid grid-cols-2 rounded-full bg-[#0B0D12] border border-[#D4AF37]/25 p-1">
                <button
                  type="button"
                  onClick={() => setCrowdSurge(false)}
                  data-testid="button-crowd-calm"
                  className={cn(
                    'rounded-full py-1.5 text-xs font-semibold transition-all',
                    !crowdSurge ? 'bg-[#D4AF37] text-[#0B0D12]' : 'text-[#F6F1E7]/70 hover:text-white'
                  )}
                >
                  {isAr ? 'هادئ (٤ د)' : 'Calm (4m wait)'}
                </button>
                <button
                  type="button"
                  onClick={() => setCrowdSurge(true)}
                  data-testid="button-crowd-surge"
                  className={cn(
                    'rounded-full py-1.5 text-xs font-semibold transition-all',
                    crowdSurge ? 'bg-[#E87722] text-[#0B0D12]' : 'text-[#F6F1E7]/70 hover:text-white'
                  )}
                >
                  {isAr ? 'ذروة زحام (٢٨ د)' : 'Peak Surge (28m)'}
                </button>
              </div>
            </div>

            {/* 3D Flipping Photo Card */}
            <div className="relative h-[220px] w-full" style={{ perspective: 1000 }}>
              <motion.div
                animate={{ rotateY: crowdSurge ? 180 : 0 }}
                transition={{ duration: prefersReduced ? 0.1 : 0.65, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformStyle: 'preserve-3d' }}
                className="relative h-full w-full"
              >
                {/* Front Face: Tutankhamun Calm */}
                <div
                  style={{ backfaceVisibility: 'hidden' }}
                  className="absolute inset-0 rounded-2xl overflow-hidden border border-[#D4AF37]/40"
                >
                  <img
                    src={`${import.meta.env.BASE_URL}images/stop-tutankhamun.png`}
                    alt="Tutankhamun Galleries"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/35 to-transparent" />
                  <div className="absolute bottom-3 inset-x-3.5 space-y-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/90 text-[#0B0D12] px-2.5 py-0.5 text-[10px] font-mono font-bold">
                      {isAr ? 'دخول مباشر · ٤ د' : 'DIRECT ENTRY · 4m WAIT'}
                    </span>
                    <div className="font-display text-lg text-[#F6F1E7]">
                      {isAr ? 'قاعات توت عنخ آمون الكاملة' : 'Complete Tutankhamun Galleries'}
                    </div>
                  </div>
                </div>

                {/* Back Face: Smart Detour Deal -> Assemble the Chariot Workshop */}
                <div
                  style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                  data-testid="sandbox-detour-flipped"
                  className="absolute inset-0 rounded-2xl overflow-hidden border-2 border-emerald-400/70 bg-[#0B1613]"
                >
                  <img
                    src={`${import.meta.env.BASE_URL}images/stop-conservation-window.png`}
                    alt="Assemble the Chariot & Conservation Window"
                    className="h-full w-full object-cover opacity-35"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07110E] via-[#07110E]/75 to-transparent p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#E87722] text-[#0B0D12] px-2.5 py-0.5 text-[10px] font-mono font-bold">
                        {isAr ? 'تجاوز طابور ٢٨ د' : 'SKIP 28m QUEUE'}
                      </span>
                      <span className="rounded-full bg-emerald-400 text-[#0B0D12] px-2.5 py-0.5 text-[10px] font-mono font-bold">
                        94% DNA
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="font-display text-base sm:text-lg text-[#F6F1E7] leading-snug">
                        {isAr
                          ? 'ورشة «ركّب العربة الحربية» (١٥ د) + نافذة الترميم'
                          : "15m 'Assemble the Chariot' Workshop + Conservation Window"}
                      </div>
                      <p className="text-[11px] text-emerald-200">
                        {isAr
                          ? 'على بُعد دقيقتين فقط · تعود لتوت عنخ آمون فور هدوء الطابور.'
                          : '2 min away · return to Tutankhamun right as the surge clears.'}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Live GEM Queue Deflection & Dining/Workshop Uplift Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-[#F6F1E7]/75">
                  {isAr ? 'تخفيف الزحام وتحويل الورش' : 'Queue Deflection & Workshop Uplift'}
                </span>
                <span className="text-emerald-300 font-bold">
                  {crowdSurge ? '+34% Uplift' : 'Baseline 12%'}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#0B0D12] overflow-hidden border border-white/10">
                <motion.div
                  animate={{ width: crowdSurge ? '84%' : '32%' }}
                  transition={{ type: 'spring', stiffness: 160, damping: 20 }}
                  className="h-full bg-gradient-to-r from-[#E87722] via-[#D4AF37] to-emerald-400"
                />
              </div>
              <div className="flex items-center justify-between text-[11px] pt-1">
                <Link href="/insights" className="text-[#F2D06B] hover:underline font-semibold">
                  {isAr ? 'تحليلات المتحف ←' : 'GEM Insights →'}
                </Link>
                <Link href="/jury" className="text-[#FFB37A] hover:underline font-semibold">
                  {isAr ? 'عرض التحكيم ←' : '60s Jury Demo →'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* EDITORIAL VISUAL GALLERY OF GEM'S 3 CONCENTRIC RINGS (LEGACY VISION) */}
      <section className="mx-auto max-w-6xl px-5 pt-14 space-y-6" data-testid="section-legacy-rings">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow text-[#F2D06B] inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-[#E87722]" />
              {t('prism.threeRingsEyebrow')}
            </div>
            <h2 className="font-display text-3xl md:text-4xl text-[#F6F1E7] mt-1">
              {t('prism.threeRingsTitle')}
            </h2>
          </div>
          <Link href="/explore" className="text-xs font-semibold text-[#F2D06B] hover:underline">
            {isAr ? 'استكشف الدليل الكامل (١٥ محطة) ←' : 'Explore All 15 Stops & Programs →'}
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {[
            {
              ring: isAr ? 'الحلقة ١ · التراث والآثار' : 'RING 1 · ARCHAEOLOGY & HERITAGE',
              title: isAr ? 'المجموعة الكاملة والبهو العظيم' : 'Monuments, Galleries & Solar Boats',
              desc: isAr
                ? 'رمسيس الثاني، الدرج العظيم، توت عنخ آمون الكامل، ومراكب خوفو بعدستك البصرية.'
                : "Ramses II, Grand Staircase, complete Tutankhamun wing & Khufu's cedar ship through your 6D lens.",
              img: 'images/stop-grand-hall-ramses.png',
              accent: 'border-[#D4AF37]/50',
              pill: 'bg-[#D4AF37] text-[#0B0D12]',
            },
            {
              ring: isAr ? 'الحلقة ٢ · الورش والفنون' : 'RING 2 · WORKSHOPS & ARTS',
              title: isAr ? 'تعلّم تفاعلي مع ليجاسي' : 'Hands-On Learning & Live Culture',
              desc: isAr
                ? 'ركّب العربة الحربية، اكتب كمصري قديم (خرطوش الطين)، صناعة الألوان، آرت كايرو، وحوارات المتحف.'
                : 'Assemble the Chariot, Write Like an Ancient Egyptian (Clay Cartouche), Pigment Making, Art Cairo & GEM Talks.',
              img: 'images/stop-children-museum.png',
              accent: 'border-[#E87722]/55',
              pill: 'bg-[#E87722] text-[#0B0D12]',
            },
            {
              ring: isAr ? 'الحلقة ٣ · المطاعم والإطلالة' : 'RING 3 · GASTRONOMY & VIEWS',
              title: isAr ? 'المطاعم الفاخرة وإطلالة الجيزة' : 'Fine Dining, Gardens & Craft',
              desc: isAr
                ? 'شرفة المطاعم الفاخرة المطلة على الأهرامات، حدائق أرض مصر، والحرف المصرية المعاصرة في الساحة الزجاجية.'
                : 'Pyramid-view Fine Dining near Gate 7, Land of Egypt Gardens & contemporary Egyptian design at CCB.',
              img: 'images/stop-fine-dining.png',
              accent: 'border-emerald-400/50',
              pill: 'bg-emerald-400 text-[#0B0D12]',
            },
          ].map((card) => (
            <div
              key={card.ring}
              className={cn(
                'group relative h-[320px] rounded-3xl overflow-hidden border shadow-xl flex flex-col justify-end',
                card.accent
              )}
            >
              <img
                src={`${import.meta.env.BASE_URL}${card.img}`}
                alt={card.title}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 prism-clip-diagonal"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/55 to-transparent" />
              <div className="relative p-5 space-y-2">
                <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-[9px] font-mono font-bold uppercase', card.pill)}>
                  {card.ring}
                </span>
                <h3 className="font-display text-xl text-[#F6F1E7] leading-snug">{card.title}</h3>
                <p className="text-xs text-[#F6F1E7]/80 leading-relaxed">{card.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* RETURNING VISITOR & CHAPTER 2 CONTINUATION BAR */}
      <section className="mx-auto max-w-6xl px-5 pt-12">
        <div className="rounded-3xl bg-[#111520] border border-[#D4AF37]/25 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="eyebrow text-[#F2D06B] inline-flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-[#E87722]" />
              {t('lm.visitedBefore')}
            </div>
            <p className="text-xs text-[#F6F1E7]/75 max-w-xl">
              {localHistory && localHistory.completedStopIds.length > 0
                ? t('ret.desc', { n: localHistory.completedStopIds.length })
                : isAr
                  ? 'أدخل رمز الفصل الثاني من زيارتك السابقة لفتح مسار الكنوز الخفية بدون تكرار.'
                  : 'Enter your privacy-preserving Chapter 2 code from a previous visit to unlock hidden gems without repeats.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {localHistory && localHistory.completedStopIds.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={restoreReturningVisitor}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] text-[#0B0D12] px-4 py-2 text-xs font-bold hover:brightness-105"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> {t('ret.restoreBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearVisitorHistory();
                    setLocalHistory(null);
                  }}
                  aria-label={t('ret.clearBtn')}
                  className="p-2 rounded-full border border-white/15 text-[#F6F1E7]/65 hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <div className="flex items-center gap-1.5">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && continueCode()}
                placeholder="GEM-CH2-..."
                aria-label="Chapter 2 code"
                className="w-36 rounded-full bg-[#0B0D12] border border-[#D4AF37]/30 px-3.5 py-2 text-xs font-mono text-[#F6F1E7] placeholder:text-[#F6F1E7]/35 focus:outline-none focus:border-[#E87722]"
              />
              <button
                type="button"
                onClick={continueCode}
                className="rounded-full bg-white/10 hover:bg-[#E87722] hover:text-[#0B0D12] text-[#F6F1E7] px-4 py-2 text-xs font-semibold transition-colors"
              >
                {t('onb.next')}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
