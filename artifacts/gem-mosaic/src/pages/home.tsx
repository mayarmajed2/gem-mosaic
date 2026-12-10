import { useState } from 'react';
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
  Waves,
  Check,
  BarChart3,
  Globe,
  Accessibility,
  WifiOff,
  Calendar,
} from 'lucide-react';
import { setSession } from '@/lib/gem';
import { GEM_GATES_CLIENT, type OfficialGateId } from '@/lib/gem-gates';
import { CONSTELLATION_COORDS } from '@/components/gem-scene-3d';
import { useI18n } from '@/lib/i18n';
import { fadeUp } from '@/components/gem-ui';
import { clearVisitorHistory, loadVisitorHistory, type LocalVisitorHistory } from '@/lib/returning-visitor';
import { useComfort } from '@/lib/comfort';
import { cn } from '@/lib/utils';

type QuickGroup = 'solo' | 'family' | 'adults';
const QUICK_TIMES = [
  { minutes: 120, en: '2 hrs', ar: 'ساعتان' },
  { minutes: 240, en: '4 hrs', ar: '٤ ساعات' },
  { minutes: 360, en: 'Full Day', ar: 'يوم كامل' },
];

export default function Home() {
  const [, nav] = useLocation();
  const { t, lang } = useI18n();
  const { prefs, updatePrefs, setDrawerOpen } = useComfort();
  const isAr = lang === 'ar';
  const prefersReduced = useReducedMotion() || prefs.reducedMotion;

  const [code, setCode] = useState('');
  const [localHistory, setLocalHistory] = useState<LocalVisitorHistory | null>(() => loadVisitorHistory());
  const last = typeof window !== 'undefined' ? localStorage.getItem('gem-last-journey') : null;

  // 1. Interactive Architectural Prism Portal state
  const [gateOpen, setGateOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return sessionStorage.getItem('gem-gate-opened') === '1';
  });
  const [beamFlash, setBeamFlash] = useState(false);
  const [rayAngle, setRayAngle] = useState(0);

  // Instant Trip Customizer state
  const [selectedGateId, setSelectedGateId] = useState<OfficialGateId>('gate-2');
  const [quickGroup, setQuickGroup] = useState<QuickGroup>('solo');
  const [quickMinutes, setQuickMinutes] = useState<number>(120);

  // Sandbox 1: Playable Asymmetric Mosaic Tile Snap (Khufu's Boat)
  const [leftClueTapped, setLeftClueTapped] = useState(false);
  const [rightClueTapped, setRightClueTapped] = useState(false);
  const tileSnapped = leftClueTapped && rightClueTapped;

  // Sandbox 2: Playable Entry Gate & Live Prism Route Preview
  const [sandboxGateId, setSandboxGateId] = useState<OfficialGateId>('gate-2');
  const sandboxGate = GEM_GATES_CLIENT.find((g) => g.id === sandboxGateId) ?? GEM_GATES_CLIENT[0];

  // Sandbox 3: Playable Queue-to-Workshop Detour Simulator (Tutankhamun)
  const [crowdSurge, setCrowdSurge] = useState(false);

  const openPrismPortal = () => {
    setBeamFlash(true);
    setTimeout(() => {
      setGateOpen(true);
      try {
        sessionStorage.setItem('gem-gate-opened', '1');
      } catch {
        /* ignore */
      }
    }, prefersReduced ? 0 : 180);
    setTimeout(() => setBeamFlash(false), 900);
  };

  const replayPortal = () => {
    try {
      sessionStorage.removeItem('gem-gate-opened');
    } catch {
      /* ignore */
    }
    setBeamFlash(false);
    setGateOpen(false);
  };

  const launchCustomizedTrip = (overrideGroup?: QuickGroup) => {
    const chosen = overrideGroup ?? quickGroup;
    const mode: 'solo' | 'group' = chosen === 'solo' ? 'solo' : 'group';
    if (chosen === 'family') {
      updatePrefs({ childFriendly: true });
    }
    setSession({
      mode,
      members: [],
      chapterCode: null,
      visitorSegmentId: null,
      entryGate: selectedGateId,
      availableMinutes: quickMinutes,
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
      entryGate: selectedGateId,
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
    setSession({ mode: 'solo', members: [], chapterCode: code.trim().toUpperCase(), visitorSegmentId: null, entryGate: selectedGateId });
    nav('/discover');
  };

  const rings = [
    {
      ring: isAr ? 'الحلقة ١ · التراث والآثار' : 'RING 1 · HERITAGE & ARCHAEOLOGY',
      title: isAr ? '١٠٠ ألف أثر في محور الأهرامات' : '5,000 Years Along the Pyramid Axis',
      desc: isAr
        ? 'من المسلة المعلقة ورمسيس الثاني إلى توت عنخ آمون ومراكب خوفو.'
        : 'Hanging Obelisk, Ramses II Colossus, complete Tutankhamun tomb, and Khufu’s Solar Boat.',
      img: 'images/stop-grand-hall-ramses.png',
      accent: 'from-[#D4AF37]/80 to-[#0B0D12]/90',
    },
    {
      ring: isAr ? 'الحلقة ٢ · التعلم والورش الحية' : 'RING 2 · WORKSHOPS & ARTS',
      title: isAr ? 'اصنع، جرّب، وتفاعل بيديك' : 'Hands-On Workshops & Living Culture',
      desc: isAr
        ? 'تجميع العجلة الحربية، الخرطوش الطيني، صناعة الألوان، وHoloLens.'
        : 'Assemble the Chariot, Clay Cartouche, Pigment Making, Make Your Jewellery & HoloLens.',
      img: 'images/stop-children-museum.png',
      accent: 'from-[#E87722]/80 to-[#0B0D12]/90',
    },
    {
      ring: isAr ? 'الحلقة ٣ · الضيافة وإطلالة الجيزة' : 'RING 3 · GASTRONOMY & VIEWS',
      title: isAr ? 'المطبخ المصري والفن المعاصر' : 'Art Cairo, GEM Talks & Giza Dining',
      desc: isAr
        ? 'المبنى الثقافي التجاري [CCB]، الحرف المعاصرة، وشرفة المطاعم أمام الأهرامات.'
        : 'Cultural Commercial Building [CCB], contemporary Egyptian craft & panoramic Giza dining.',
      img: 'images/stop-fine-dining.png',
      accent: 'from-emerald-500/75 to-[#0B0D12]/90',
    },
  ];

  return (
    <div className="relative pb-16 bg-[#0B0D12] text-[#F6F1E7] overflow-x-hidden">
      {/* INTERACTIVE ARCHITECTURAL PRISM PORTAL OVERLAY */}
      <AnimatePresence>
        {!gateOpen && (
          <motion.div
            key="prism-portal"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: prefersReduced ? 0.15 : 0.45, delay: prefersReduced ? 0 : 0.7 } }}
            onPointerMove={(e) => {
              const nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
              setRayAngle(nx * 18);
            }}
            data-testid="overlay-opening-doors"
            className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#07090E]"
          >
            {/* Left Interlocking Triangular Prism Facet */}
            <motion.div
              initial={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: prefersReduced ? 0.15 : 1.05, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-br from-[#141824] via-[#0B0D12] to-[#07090E] border-r border-[#E87722]/55 overflow-hidden"
            >
              <svg className="absolute inset-0 w-full h-full opacity-20 pointer-events-none" viewBox="0 0 400 800" preserveAspectRatio="none">
                <polygon points="400,80 40,400 400,720" fill="#E87722" fillOpacity="0.12" stroke="#E87722" strokeWidth="1.5" />
                <polygon points="400,200 160,400 400,600" fill="none" stroke="#F2D06B" strokeWidth="1" />
              </svg>
            </motion.div>

            {/* Right Interlocking Triangular Prism Facet */}
            <motion.div
              initial={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: prefersReduced ? 0.15 : 1.05, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-bl from-[#141824] via-[#0B0D12] to-[#07090E] border-l border-[#D4AF37]/55 overflow-hidden"
            >
              <svg className="absolute inset-0 w-full h-full opacity-20 pointer-events-none" viewBox="0 0 400 800" preserveAspectRatio="none">
                <polygon points="0,80 360,400 0,720" fill="#D4AF37" fillOpacity="0.1" stroke="#D4AF37" strokeWidth="1.5" />
                <polygon points="0,200 240,400 0,600" fill="none" stroke="#E87722" strokeWidth="1" />
              </svg>
            </motion.div>

            {/* Mouse-Reactive Golden Prism Refraction Beam */}
            <motion.div
              animate={{
                opacity: beamFlash ? 1 : 0.55,
                scaleX: beamFlash ? 7 : 1,
                rotate: rayAngle,
              }}
              transition={{ duration: 0.3 }}
              className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] bg-gradient-to-b from-transparent via-[#E87722] to-[#F2D06B] shadow-[0_0_32px_rgba(232,119,34,0.9)]"
            />

            <motion.div
              exit={{ scale: 0.82, opacity: 0, transition: { duration: 0.25 } }}
              className="relative z-10 flex flex-col items-center text-center px-6"
            >
              <div className="eyebrow text-[#F2D06B] tracking-[0.26em] mb-4">
                {isAr ? 'المتحف المصري الكبير · المنشور الحي' : 'GRAND EGYPTIAN MUSEUM · THE LIVING PRISM'}
              </div>

              <button
                type="button"
                onClick={openPrismPortal}
                data-testid="button-open-museum-doors"
                className="group relative h-40 w-40 sm:h-44 sm:w-44 rounded-full bg-[#0D111B]/95 border border-[#E87722]/70 shadow-[0_0_60px_rgba(232,119,34,0.35)] hover:shadow-[0_0_85px_rgba(242,208,107,0.55)] grid place-items-center transition-all active:scale-95"
              >
                {!prefersReduced && (
                  <span className="pointer-events-none absolute inset-0 -m-3 rounded-full border border-[#E87722]/35 animate-ping opacity-40" />
                )}
                <div className="flex flex-col items-center gap-2">
                  <svg width="48" height="48" viewBox="0 0 40 40" className="transition-transform duration-500 group-hover:scale-110">
                    <polygon points="20,3 37,36 3,36" fill="none" stroke="#E87722" strokeWidth="1.8" />
                    <polygon points="20,10 31,32 9,32" fill="#E87722" fillOpacity="0.25" stroke="#F2D06B" strokeWidth="1.1" />
                    <circle cx="20" cy="24" r="2.8" fill="#F2D06B" />
                  </svg>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#F2D06B]">
                    {t('lm.openMuseumDoors')}
                  </span>
                </div>
              </button>

              <p className="mt-5 text-xs text-[#F6F1E7]/70 max-w-xs">
                {isAr
                  ? 'الشبكة منشور هندسي: خطوط الأهرامات تلتقي بخطوط الزمن'
                  : 'The Grid is a Prism: radial lines from the Pyramids meeting parallel lines of time'}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HERO SECTION BEHIND THE PRISM PORTAL */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <motion.img
            initial={{ scale: prefersReduced ? 1 : 1.07 }}
            animate={{ scale: gateOpen ? 1.02 : 1.07 }}
            transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1] }}
            src={`${import.meta.env.BASE_URL}images/gem-aerial-hero.png`}
            alt="Aerial view of the Grand Egyptian Museum facing the Pyramids of Giza"
            className="h-full w-full object-cover opacity-65"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B0D12]/65 via-[#0B0D12]/45 to-[#0B0D12]" />
          {/* Signature LEGACY Triangular Prism Watermark */}
          <svg className="pointer-events-none absolute inset-0 w-full h-full opacity-25" viewBox="0 0 1200 600" preserveAspectRatio="none">
            <polygon points="880,0 1200,320 640,600" fill="none" stroke="#E87722" strokeWidth="1.2" />
            <line x1="0" y1="540" x2="1200" y2="120" stroke="#D4AF37" strokeOpacity="0.4" strokeWidth="0.9" />
          </svg>
        </div>

        {/* Presenter "Replay Portal" Button */}
        <div className="relative mx-auto max-w-6xl px-5 pt-5 flex justify-end">
          <button
            type="button"
            onClick={replayPortal}
            data-testid="button-replay-gate"
            className="inline-flex items-center gap-1.5 rounded-full luxury-glass px-3 py-1.5 text-[11px] font-medium text-[#F2D06B] hover:text-white transition-colors"
          >
            <DoorOpen className="h-3.5 w-3.5 text-[#E87722]" />
            {t('lm.replayGate')}
          </button>
        </div>

        <div className="relative mx-auto max-w-6xl px-5 pt-4 pb-16 md:pt-10 md:pb-20 grid lg:grid-cols-12 gap-8 items-center">
          {/* Hero Editorial Copy */}
          <motion.div initial="hidden" animate="show" className="lg:col-span-6">
            <motion.div
              variants={fadeUp}
              custom={0}
              className="inline-flex items-center gap-2 rounded-full border border-[#E87722]/50 bg-[#E87722]/15 backdrop-blur-md px-3.5 py-1.5"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#F2D06B]" />
              <span className="eyebrow text-[#F2D06B]">{t('home.eyebrow')}</span>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              custom={1}
              className="mt-4 text-4xl sm:text-5xl md:text-6xl font-display font-light leading-[0.97] text-[#F6F1E7]"
            >
              {t('home.hero1')}
              <br />
              <em className="font-semibold not-italic bg-gradient-to-r from-[#E87722] via-[#F2D06B] to-[#F7E3A1] bg-clip-text text-transparent">
                {t('home.hero2')}
              </em>{' '}
              {t('home.hero3')}
            </motion.h1>

            <motion.p variants={fadeUp} custom={2} className="mt-4 text-sm sm:text-base text-[#F6F1E7]/85 max-w-xl leading-relaxed">
              {t('home.lead')}
            </motion.p>

            <motion.div variants={fadeUp} custom={2.5} className="mt-6 flex flex-wrap items-center gap-2.5">
              {last && (
                <Link
                  href={`/journey/${last}`}
                  data-testid="link-resume-journey"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-[#F2D06B] px-4 py-2 text-xs font-semibold transition-all"
                >
                  <Compass className="h-3.5 w-3.5" /> {t('home.resume')}
                </Link>
              )}
              <Link
                href="/jury"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E87722]/20 hover:bg-[#E87722]/30 border border-[#E87722]/55 px-4 py-2 text-xs font-semibold text-[#F6F1E7] transition-all"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#F2D06B]" />
                {t('lm.juryShowcasePill')}
              </Link>
            </motion.div>
          </motion.div>

          {/* INSTANT TRIP CUSTOMIZER (Official GEM Gates + Group + Time) */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            data-testid="card-customize-trip"
            className="lg:col-span-6 rounded-3xl bg-[#101420]/90 backdrop-blur-2xl border border-[#E87722]/35 p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="eyebrow text-[#E87722]">{t('lm.customizeTrip')}</div>
                <h2 className="font-display text-2xl text-[#F6F1E7] mt-0.5">
                  {isAr ? 'اختر بوابتك وابدأ في ٢٠ ثانية' : 'Pick Your Gate · Launch in 20s'}
                </h2>
              </div>
              <span className="h-10 w-10 rounded-2xl bg-[#E87722]/18 border border-[#E87722]/45 grid place-items-center text-[#F2D06B]">
                <DoorOpen className="h-5 w-5" />
              </span>
            </div>

            {/* Step 1: Official GEM Entry Gate Chips */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#F6F1E7]/65">
                {isAr ? '١. من أي بوابة تدخل المتحف؟' : '1. Where are you entering GEM?'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {GEM_GATES_CLIENT.map((g) => {
                  const active = selectedGateId === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGateId(g.id)}
                      data-testid={`hero-gate-${g.id}`}
                      className={cn(
                        'rounded-full px-3 py-1.5 text-[11px] font-semibold border transition-all active:scale-95',
                        active
                          ? 'bg-[#E87722] text-white border-[#F6F1E7]/65 shadow-[0_0_16px_rgba(232,119,34,0.45)]'
                          : 'bg-white/[0.04] border-amber-200/15 text-[#F6F1E7]/80 hover:bg-white/[0.1]'
                      )}
                    >
                      {isAr ? g.shortAr : g.shortEn}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Who & How Long */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#F6F1E7]/65">
                  {isAr ? '٢. من معك؟' : '2. Who’s With You?'}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'solo', icon: User, en: 'Solo', ar: 'فردي' },
                      { id: 'family', icon: Baby, en: 'Family', ar: 'عائلة' },
                      { id: 'adults', icon: Users, en: 'Adults', ar: 'أصدقاء' },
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
                          'rounded-xl py-2 text-[11px] font-semibold border flex flex-col items-center gap-1 transition-all',
                          active
                            ? 'bg-[#D4AF37] text-[#0B0D12] border-[#F2D06B]'
                            : 'bg-white/[0.04] border-amber-200/15 text-[#F6F1E7]/80 hover:bg-white/[0.09]'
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
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#F6F1E7]/65">
                  {isAr ? 'الوقت المتاح' : 'Available Time'}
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
                          'rounded-xl py-3 text-[11px] font-mono font-semibold border transition-all',
                          active
                            ? 'bg-[#D4AF37]/25 border-[#F2D06B] text-[#F2D06B]'
                            : 'bg-white/[0.04] border-amber-200/15 text-[#F6F1E7]/75 hover:bg-white/[0.09]'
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
              <span>{t('lm.startLivingMosaic')}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </motion.div>
        </div>
      </section>

      {/* 3 REAL PLAYABLE INTERACTIVE MICRO-SANDBOXES (ZERO DEAD DARK BOXES!) */}
      <section className="mx-auto max-w-6xl px-5 pt-4 space-y-8" data-testid="section-bento-showcase">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow text-[#E87722]">
              {isAr ? 'جرّب بنفسك الآن · تفاعل مباشر' : 'PLAY WITH THE ENGINE · LIVE INTERACTIVE SANDBOXES'}
            </div>
            <h2 className="font-display text-3xl md:text-4xl text-[#F6F1E7] mt-1">
              {isAr ? 'لا تقرأ عن المزايا — اختبرها بيدك' : 'Don’t Read Features — Try Them Live'}
            </h2>
          </div>
          <Link href="/jury" className="text-xs font-semibold text-[#F2D06B] hover:underline">
            {isAr ? 'تشغيل عرض الـ ٦٠ ثانية للتحكيم ←' : 'Open 60s Jury Showcase →'}
          </Link>
        </div>

        <div className="grid lg:grid-cols-3 gap-5">
          {/* SANDBOX 1: PLAYABLE ASYMMETRIC MOSAIC TILE SNAP (Khufu's Solar Boat) */}
          <div
            data-testid="sandbox-tile-snap"
            className="rounded-3xl overflow-hidden border border-[#D4AF37]/30 bg-[#111520] flex flex-col shadow-xl"
          >
            <div className="relative h-60 overflow-hidden bg-[#0B0D12]">
              <img
                src={`${import.meta.env.BASE_URL}images/stop-khufu-boat.png`}
                alt="Khufu's 4,600-Year-Old Solar Boat"
                className={cn(
                  'absolute inset-0 w-full h-full object-cover transition-all duration-700',
                  tileSnapped ? 'scale-105 brightness-110 saturate-110' : 'scale-100 brightness-50 blur-[1px]'
                )}
              />
              {/* Two Interactive Triangular Mosaic Halves that Physically Snap Together */}
              {!tileSnapped && (
                <div className="absolute inset-0 grid grid-cols-2 p-3 gap-2 items-center">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    animate={{ x: leftClueTapped ? 8 : 0 }}
                    onClick={() => setLeftClueTapped(true)}
                    data-testid="sandbox-tile-left"
                    className={cn(
                      'h-full rounded-2xl p-3 text-start flex flex-col justify-between border backdrop-blur-md transition-all',
                      leftClueTapped
                        ? 'bg-[#E87722]/35 border-[#F2D06B] text-white'
                        : 'bg-[#0B0D12]/80 border-[#D4AF37]/50 text-[#F6F1E7] hover:bg-[#0B0D12]/65'
                    )}
                  >
                    <span className="text-[9px] font-mono uppercase text-[#F2D06B]">
                      {isAr ? 'لغز الطفل' : 'CHILD’S CLUE'}
                    </span>
                    <p className="text-xs font-semibold leading-snug">
                      {isAr ? 'بدون مسامير حديدية — ابحث عن الحبال!' : 'Zero iron nails—spot the woven ropes!'}
                    </p>
                    <span className="text-[10px] font-bold text-[#F2D06B]">
                      {leftClueTapped ? '✓ Ready' : isAr ? 'اضغط لتجهيز القطعة' : 'Tap piece 1'}
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    animate={{ x: rightClueTapped ? -8 : 0 }}
                    onClick={() => setRightClueTapped(true)}
                    data-testid="sandbox-tile-right"
                    className={cn(
                      'h-full rounded-2xl p-3 text-start flex flex-col justify-between border backdrop-blur-md transition-all',
                      rightClueTapped
                        ? 'bg-emerald-500/35 border-emerald-300 text-white'
                        : 'bg-[#0B0D12]/80 border-[#D4AF37]/50 text-[#F6F1E7] hover:bg-[#0B0D12]/65'
                    )}
                  >
                    <span className="text-[9px] font-mono uppercase text-emerald-300">
                      {isAr ? 'لغز الأب/الأم' : 'PARENT’S CLUE'}
                    </span>
                    <p className="text-xs font-semibold leading-snug">
                      {isAr ? 'خشب الأرز يتمدد بالماء ليغلق الفتحات!' : 'Dry cedar swells watertight in the Nile!'}
                    </p>
                    <span className="text-[10px] font-bold text-emerald-300">
                      {rightClueTapped ? '✓ Ready' : isAr ? 'اضغط لتجهيز القطعة' : 'Tap piece 2'}
                    </span>
                  </motion.button>
                </div>
              )}

              {tileSnapped && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  data-testid="sandbox-tile-unlocked"
                  className="absolute inset-0 bg-gradient-to-t from-[#0B0D12]/90 via-transparent to-transparent p-4 flex flex-col justify-end shimmer-sweep"
                >
                  <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#E87722] text-white px-2.5 py-0.5 text-[10px] font-mono font-bold mb-1">
                    <Check className="h-3 w-3" /> {isAr ? 'تم فتح القطعة ✨' : 'MOSAIC TILE LOCKED ✨'}
                  </span>
                  <div className="font-display text-lg text-white">
                    {isAr ? 'سفينة خوفو ذات ١٢٢٤ قطعة' : 'Khufu’s 1,224-Piece Nail-Free Ship'}
                  </div>
                </motion.div>
              )}
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-[10px] font-mono uppercase text-[#E87722]">
                  {isAr ? 'تجربة ١ · الموزاييك الجماعي' : 'SANDBOX 1 · ASYMMETRIC TILES'}
                </div>
                <h3 className="font-display text-xl text-[#F6F1E7] mt-0.5">
                  {isAr ? 'ادمج القطعتين لفتح القصة' : 'Snap Two Clues Together'}
                </h3>
                <p className="text-xs text-[#F6F1E7]/70 mt-1">
                  {isAr
                    ? 'لا أحد يملك القصة كاملة وحده — ارفعوا أعينكم عن الشاشة.'
                    : 'No single person holds the full story—families talk eyes-up to unlock each tile.'}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (tileSnapped) {
                      setLeftClueTapped(false);
                      setRightClueTapped(false);
                    } else {
                      setLeftClueTapped(true);
                      setRightClueTapped(true);
                    }
                  }}
                  data-testid="button-sandbox-snap-all"
                  className="rounded-full bg-[#E87722]/20 hover:bg-[#E87722]/35 border border-[#E87722]/55 px-3.5 py-1.5 text-xs font-semibold text-[#F2D06B]"
                >
                  {tileSnapped
                    ? (isAr ? 'إعادة التجربة ↺' : 'Reset Toy ↺')
                    : (isAr ? 'دمج القطعتين ✨' : 'Snap Tiles Together ✨')}
                </button>
                <button
                  type="button"
                  onClick={() => launchCustomizedTrip('family')}
                  className="text-xs font-semibold text-[#F6F1E7]/80 hover:text-[#F2D06B]"
                >
                  {isAr ? 'ابدأ كعائلة ←' : 'Try Family →'}
                </button>
              </div>
            </div>
          </div>

          {/* SANDBOX 2: PLAYABLE ENTRY GATE & LIVE PRISM ROUTE PREVIEW */}
          <div
            data-testid="sandbox-gate-preview"
            className="rounded-3xl overflow-hidden border border-[#D4AF37]/30 bg-[#111520] flex flex-col shadow-xl"
          >
            <div className="relative h-60 bg-[#0B0D12] overflow-hidden">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                {/* 3 Pyramids Horizon */}
                <polygon points="8,18 14,7 20,18" fill="rgba(212,175,55,0.14)" stroke="#F2D06B" strokeWidth="0.6" />
                <polygon points="19,18 24,9 29,18" fill="rgba(212,175,55,0.1)" stroke="#D4AF37" strokeWidth="0.5" />
                <polygon points="28,18 31.5,12 35,18" fill="rgba(212,175,55,0.08)" stroke="#D4AF37" strokeWidth="0.4" />
                {/* Prism Radial Lines */}
                <line x1="14" y1="7" x2="88" y2="45" stroke="#D4AF37" strokeOpacity="0.18" strokeWidth="0.4" />
                <line x1="14" y1="7" x2="62" y2="90" stroke="#D4AF37" strokeOpacity="0.18" strokeWidth="0.4" />
                {/* GEM Triangular Wedge */}
                <polygon points="52,16 74,16 88,58 84,76 60,90 22,86 16,52 24,22" fill="rgba(232,119,34,0.06)" stroke="rgba(212,175,55,0.35)" strokeWidth="0.6" />
                {/* Animated Route from Active Gate -> Sample Stops */}
                {(() => {
                  const pts = [
                    { x: sandboxGate.x, y: sandboxGate.y },
                    ...sandboxGate.sampleStopIds.map((sid) => CONSTELLATION_COORDS[sid] ?? { x: 50, y: 50 }),
                  ];
                  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                  return (
                    <>
                      <path d={d} fill="none" stroke="#E87722" strokeWidth="1.6" strokeDasharray="3 2" strokeLinecap="round">
                        <animate attributeName="stroke-dashoffset" from="15" to="0" dur="2.2s" repeatCount="indefinite" />
                      </path>
                      {pts.slice(1).map((p, idx) => (
                        <circle key={idx} cx={p.x} cy={p.y} r="2.8" fill="#F2D06B" stroke="#0B0D12" strokeWidth="0.8" />
                      ))}
                      <circle cx={sandboxGate.x} cy={sandboxGate.y} r="4.8" fill="#E87722" stroke="#F6F1E7" strokeWidth="1" />
                    </>
                  );
                })()}
              </svg>

              {/* Floating Live Gate Readout */}
              <div className="absolute bottom-2.5 inset-x-3 rounded-xl bg-[#0B0D12]/90 backdrop-blur-md border border-[#E87722]/45 px-3 py-2 text-[11px]">
                <div className="flex items-center justify-between font-mono text-[#F2D06B]">
                  <span>{isAr ? sandboxGate.shortAr : sandboxGate.shortEn}</span>
                  <span>~{sandboxGate.approachMin} min</span>
                </div>
                <div className="text-[10px] text-[#F6F1E7]/80 truncate mt-0.5">
                  {isAr ? sandboxGate.openingRouteAr : sandboxGate.openingRouteEn}
                </div>
              </div>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-[10px] font-mono uppercase text-[#E87722]">
                  {isAr ? 'تجربة ٢ · ذكاء البوابات الرسمية' : 'SANDBOX 2 · REAL ACCESS GATES'}
                </div>
                <h3 className="font-display text-xl text-[#F6F1E7] mt-0.5">
                  {isAr ? 'بدّل البوابة وشاهد المسار يتغيّر' : 'Switch Gate · Watch Route Reflow'}
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['gate-2', 'gate-3-4', 'gate-7', 'zone-10'] as OfficialGateId[]).map((gid) => {
                  const g = GEM_GATES_CLIENT.find((x) => x.id === gid)!;
                  const active = sandboxGateId === gid;
                  return (
                    <button
                      key={gid}
                      type="button"
                      onClick={() => setSandboxGateId(gid)}
                      data-testid={`sandbox-gate-${gid}`}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[10px] font-semibold border transition-all',
                        active
                          ? 'bg-[#E87722] text-white border-[#F6F1E7]/60'
                          : 'bg-white/[0.04] border-amber-200/15 text-[#F6F1E7]/75 hover:bg-white/[0.1]'
                      )}
                    >
                      {isAr ? g.shortAr : g.shortEn}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* SANDBOX 3: PLAYABLE QUEUE-TO-WORKSHOP DETOUR SIMULATOR (Tutankhamun) */}
          <div
            data-testid="sandbox-detour-sim"
            className="rounded-3xl overflow-hidden border border-[#D4AF37]/30 bg-[#111520] flex flex-col shadow-xl"
          >
            <div className="relative h-60 overflow-hidden bg-[#0B0D12]" style={{ perspective: 1000 }}>
              <AnimatePresence mode="wait">
                {!crowdSurge ? (
                  <motion.div
                    key="calm"
                    initial={{ opacity: 0, rotateY: -70 }}
                    animate={{ opacity: 1, rotateY: 0 }}
                    exit={{ opacity: 0, rotateY: 70 }}
                    transition={{ duration: 0.4 }}
                    className="absolute inset-0"
                  >
                    <img
                      src={`${import.meta.env.BASE_URL}images/stop-tutankhamun.png`}
                      alt="Tutankhamun Galleries"
                      className="w-full h-full object-cover brightness-85"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/30 to-transparent p-4 flex flex-col justify-between">
                      <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-500/25 border border-emerald-400/50 px-2.5 py-1 text-[10px] font-mono text-emerald-200">
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        {isAr ? 'قاعة توت عنخ آمون · هادئة' : 'Tutankhamun · Calm Now'}
                      </span>
                      <div className="text-xs text-[#F6F1E7]/90">
                        {isAr ? 'اضغط «ذروة زحام ٢٨ د» لاختبار التحويل الذكي!' : 'Toggle “Peak Surge 28m” below to trigger a live Smart Detour Deal!'}
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="surge"
                    initial={{ opacity: 0, rotateY: 70 }}
                    animate={{ opacity: 1, rotateY: 0 }}
                    exit={{ opacity: 0, rotateY: -70 }}
                    transition={{ duration: 0.4 }}
                    data-testid="sandbox-detour-flipped"
                    className="absolute inset-0"
                  >
                    <img
                      src={`${import.meta.env.BASE_URL}images/stop-conservation-window.png`}
                      alt="Conservation Window & Chariot Workshop Detour"
                      className="w-full h-full object-cover brightness-65"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/65 to-emerald-950/50 p-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-red-500/25 border border-red-400/50 px-2 py-0.5 text-[10px] font-mono text-red-200 line-through">
                          28m Queue
                        </span>
                        <span className="rounded-full bg-emerald-500 text-[#0B0D12] px-2.5 py-0.5 text-[10px] font-mono font-bold">
                          94% DNA MATCH
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="text-[10px] font-mono uppercase text-emerald-300">
                          {isAr ? 'صفقة التحويل الذكي · ٢ دقيقة مشي' : 'SMART DETOUR DEAL · 2 MIN AWAY'}
                        </div>
                        <div className="font-display text-base text-white leading-snug">
                          {isAr
                            ? 'ورشة «تجميع العجلة الحربية» + مركز الترميم (١٥ د)'
                            : '15m “Assemble the Chariot” Workshop + Conservation Window'}
                        </div>
                        <div className="flex items-center gap-2 pt-1 text-[10px] font-mono text-emerald-200">
                          <span>Queue Deflection +31%</span>
                          <span>·</span>
                          <span>Workshop Uplift</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-[10px] font-mono uppercase text-[#E87722]">
                  {isAr ? 'تجربة ٣ · تحويل الزحام لورشة حية' : 'SANDBOX 3 · QUEUE-TO-WORKSHOP'}
                </div>
                <h3 className="font-display text-xl text-[#F6F1E7] mt-0.5">
                  {isAr ? 'محاكي ذروة الزحام الفوري' : 'Live Crowd Surge Simulator'}
                </h3>
              </div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setCrowdSurge((v) => !v)}
                  data-testid="button-sandbox-crowd-toggle"
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-all active:scale-95',
                    crowdSurge
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-red-500/20 border-red-400/60 text-red-200'
                  )}
                >
                  <Waves className="h-3.5 w-3.5" />
                  {crowdSurge
                    ? (isAr ? 'العودة للوضع الهادئ' : 'Reset to Calm')
                    : (isAr ? 'تفعيل ذروة ٢٨ د 🔥' : 'Trigger Peak Surge 28m 🔥')}
                </button>
                <Link href="/insights" className="inline-flex items-center gap-1 text-xs font-semibold text-[#F2D06B] hover:underline">
                  <BarChart3 className="h-3.5 w-3.5" />
                  {isAr ? 'الأثر التشغيلي' : 'Ops KPIs'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* EDITORIAL VISUAL GALLERY OF GEM'S 3 CONCENTRIC RINGS (LEGACY MODEL) */}
      <section className="mx-auto max-w-6xl px-5 mt-12 space-y-5">
        <div>
          <div className="eyebrow text-[#E87722]">
            {isAr ? 'نموذج الحلقات الثلاث للمتحف المصري الكبير' : 'LEGACY 3-RING CULTURAL DESTINATION'}
          </div>
          <h2 className="font-display text-2xl md:text-3xl text-[#F6F1E7] mt-1">
            {isAr ? 'أكثر من متحف — آثار، ورش حية، وضيافة عالمية' : 'More Than Statues — Heritage, Workshops & Gastronomy'}
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {rings.map((r) => (
            <div
              key={r.ring}
              className="group relative h-64 rounded-3xl overflow-hidden border border-amber-200/15 shadow-xl"
            >
              <img
                src={`${import.meta.env.BASE_URL}${r.img}`}
                alt={r.title}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              {/* Triangular Prism Diagonal Accent Mask */}
              <div
                className={cn('absolute inset-0 bg-gradient-to-t opacity-90', r.accent)}
                style={{ clipPath: 'polygon(0 32%, 100% 10%, 100% 100%, 0 100%)' }}
              />
              <div className="relative h-full p-5 flex flex-col justify-end">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#F2D06B]">{r.ring}</div>
                <h3 className="font-display text-xl text-white mt-1 leading-snug">{r.title}</h3>
                <p className="text-xs text-[#F6F1E7]/85 mt-1 leading-relaxed">{r.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Compact Accessibility, Offline PWA & Chapter 2 Strip */}
      <section className="mx-auto max-w-6xl px-5 mt-8">
        <div className="rounded-3xl luxury-glass p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] border border-amber-200/15 px-3 py-1.5">
              <Globe className="h-3.5 w-3.5 text-[#F2D06B]" /> EN / العربية RTL
            </span>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-amber-200/15 px-3 py-1.5 transition-colors"
            >
              <Accessibility className="h-3.5 w-3.5 text-emerald-400" />
              {isAr ? 'إمكانية الوصول والراحة' : 'Wheelchair & Sensory Comfort'}
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] border border-amber-200/15 px-3 py-1.5">
              <WifiOff className="h-3.5 w-3.5 text-[#E87722]" />
              {isAr ? 'يعمل بدون إنترنت' : 'Zero-App Offline PWA'}
            </span>
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-amber-200/15 px-3 py-1.5 transition-colors"
            >
              <Calendar className="h-3.5 w-3.5 text-[#F2D06B]" />
              {isAr ? 'فعاليات اليوم' : "Today's Live Highlights"}
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <KeyRound className="h-3.5 w-3.5 text-[#F2D06B]" />
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={isAr ? 'رمز الفصل ٢' : 'Chapter 2 code'}
              className="w-36 rounded-full bg-[#0B0D12] border border-amber-200/20 px-3 py-1.5 text-xs font-mono text-[#F6F1E7] placeholder:text-[#F6F1E7]/40 focus:outline-none focus:border-[#E87722]"
            />
            <button
              type="button"
              onClick={continueCode}
              className="rounded-full bg-[#E87722]/25 hover:bg-[#E87722]/40 border border-[#E87722]/55 text-[#F2D06B] px-3 py-1.5 text-xs font-semibold"
            >
              {t('home.continue')}
            </button>
          </div>
        </div>
      </section>

      {/* Returning Visitor Banner */}
      {localHistory && localHistory.completedStopIds.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 mt-5">
          <div className="rounded-3xl bg-[#E87722]/12 border border-[#E87722]/40 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <RotateCcw className="h-4 w-4 text-[#F2D06B] shrink-0" />
              <div className="text-xs">
                <span className="font-semibold text-[#F6F1E7]">
                  {isAr ? 'أهلاً بعودتك إلى المتحف المصري الكبير' : 'Welcome back to GEM'}
                </span>
                <span className="text-[#F6F1E7]/75 ms-2">
                  {isAr
                    ? `استكشفت ${localHistory.completedStopIds.length} محطات سابقاً — نجهز لك محطات جديدة.`
                    : `${localHistory.completedStopIds.length} stops explored previously — ready for Chapter 2.`}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={restoreReturningVisitor}
                className="rounded-full bg-[#E87722] text-white px-4 py-1.5 text-xs font-semibold"
              >
                {isAr ? 'ابدأ الفصل الثاني' : 'Start Chapter 2'}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearVisitorHistory();
                  setLocalHistory(null);
                }}
                aria-label="Clear local history"
                className="p-1.5 rounded-full text-[#F6F1E7]/60 hover:bg-white/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
