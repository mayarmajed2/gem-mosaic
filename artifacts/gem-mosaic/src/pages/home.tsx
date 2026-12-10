import { useEffect, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  User,
  Users,
  Baby,
  KeyRound,
  Compass,
  ShieldCheck,
  Sparkles,
  RotateCcw,
  Trash2,
  Flame,
  Waves,
  GitBranch,
  Map as MapIcon,
  BarChart3,
  Clock,
  DoorOpen,
  WifiOff,
  Accessibility,
  Globe,
  Calendar,
} from 'lucide-react';
import { setSession } from '@/lib/gem';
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

  // Monumental Opening Museum Doors state (sessionStorage remembered, replayable on cue for judges!)
  const [gateOpen, setGateOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return sessionStorage.getItem('gem-gate-opened') === '1';
  });
  const [beamFlash, setBeamFlash] = useState(false);

  // Customize Your Trip hero starter state
  const [quickGroup, setQuickGroup] = useState<QuickGroup>('solo');
  const [quickMinutes, setQuickMinutes] = useState<number>(120);

  // Animated Live Detour flip preview inside Bento Card #3
  const [detourFlip, setDetourFlip] = useState(false);
  useEffect(() => {
    if (prefersReduced) return;
    const id = setInterval(() => setDetourFlip((v) => !v), 3200);
    return () => clearInterval(id);
  }, [prefersReduced]);

  const openMuseumDoors = () => {
    setBeamFlash(true);
    setTimeout(() => {
      setGateOpen(true);
      try {
        sessionStorage.setItem('gem-gate-opened', '1');
      } catch {
        /* ignore */
      }
    }, prefersReduced ? 0 : 180);
    setTimeout(() => setBeamFlash(false), 950);
  };

  const replayGate = () => {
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
    setSession({ mode: 'solo', members: [], chapterCode: code.trim().toUpperCase(), visitorSegmentId: null });
    nav('/discover');
  };

  return (
    <div className="relative pb-20 bg-[#090B10] text-[#F7F3EA] overflow-x-hidden">
      {/* MONUMENTAL OPENING MUSEUM DOORS OVERLAY */}
      <AnimatePresence>
        {!gateOpen && (
          <motion.div
            key="monumental-gate"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: prefersReduced ? 0.15 : 0.45, delay: prefersReduced ? 0 : 0.75 } }}
            data-testid="overlay-opening-doors"
            className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#07090E]"
          >
            {/* Left Monumental Limestone Door */}
            <motion.div
              initial={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: prefersReduced ? 0.15 : 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-br from-[#121622] via-[#0D1018] to-[#080A10] border-r border-[#D4AF37]/45 overflow-hidden"
            >
              <svg className="absolute inset-0 w-full h-full opacity-[0.09] pointer-events-none" viewBox="0 0 400 800" preserveAspectRatio="none">
                <polygon points="400,120 80,400 400,680" fill="none" stroke="#D4AF37" strokeWidth="1.5" />
                <polygon points="400,220 180,400 400,580" fill="none" stroke="#F2D06B" strokeWidth="1" />
                <line x1="0" y1="400" x2="400" y2="400" stroke="#D4AF37" strokeWidth="0.6" />
              </svg>
            </motion.div>

            {/* Right Monumental Limestone Door */}
            <motion.div
              initial={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: prefersReduced ? 0.15 : 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-bl from-[#121622] via-[#0D1018] to-[#080A10] border-l border-[#D4AF37]/45 overflow-hidden"
            >
              <svg className="absolute inset-0 w-full h-full opacity-[0.09] pointer-events-none" viewBox="0 0 400 800" preserveAspectRatio="none">
                <polygon points="0,120 320,400 0,680" fill="none" stroke="#D4AF37" strokeWidth="1.5" />
                <polygon points="0,220 220,400 0,580" fill="none" stroke="#F2D06B" strokeWidth="1" />
                <line x1="0" y1="400" x2="400" y2="400" stroke="#D4AF37" strokeWidth="0.6" />
              </svg>
            </motion.div>

            {/* Golden Center Seam Light Beam */}
            <motion.div
              animate={{
                opacity: beamFlash ? 1 : 0.45,
                scaleX: beamFlash ? 6 : 1,
              }}
              transition={{ duration: 0.35 }}
              className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px] bg-gradient-to-b from-transparent via-[#F2D06B] to-transparent shadow-[0_0_28px_rgba(242,208,107,0.9)]"
            />

            {/* Engraved Central Golden GEM Seal Trigger */}
            <motion.div
              exit={{ scale: 0.82, opacity: 0, transition: { duration: 0.28 } }}
              className="relative z-10 flex flex-col items-center text-center px-6"
            >
              <div className="eyebrow text-[#F2D06B] tracking-[0.26em] mb-4">
                {isAr ? 'المتحف المصري الكبير · الموزاييك الحي' : 'GRAND EGYPTIAN MUSEUM · THE LIVING MOSAIC'}
              </div>

              <button
                type="button"
                onClick={openMuseumDoors}
                data-testid="button-open-museum-doors"
                className="group relative h-36 w-36 sm:h-44 sm:w-44 rounded-full bg-[#0D111B]/95 border border-[#D4AF37]/60 shadow-[0_0_55px_rgba(212,175,55,0.28)] hover:shadow-[0_0_80px_rgba(242,208,107,0.5)] grid place-items-center transition-all active:scale-95"
              >
                {!prefersReduced && (
                  <span className="pointer-events-none absolute inset-0 -m-3 rounded-full border border-[#D4AF37]/30 animate-ping opacity-40" />
                )}
                <div className="flex flex-col items-center gap-2">
                  <svg width="46" height="46" viewBox="0 0 40 40" className="transition-transform duration-500 group-hover:scale-110">
                    <polygon points="20,3 37,36 3,36" fill="none" stroke="#F2D06B" strokeWidth="1.6" />
                    <polygon points="20,10 31,32 9,32" fill="#D4AF37" fillOpacity="0.22" stroke="#D4AF37" strokeWidth="1" />
                    <circle cx="20" cy="24" r="2.8" fill="#F2D06B" />
                  </svg>
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-[#F2D06B]">
                    {t('lm.openMuseumDoors')}
                  </span>
                </div>
              </button>

              <p className="mt-5 text-xs text-[#F7F3EA]/65 max-w-xs">
                {isAr ? 'اضغط لفتح البوابة وكشف رحلتك الحية في المتحف' : 'Tap the golden seal to unveil your personalized Living Mosaic'}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HERO SECTION BEHIND THE OPENED DOORS */}
      <section className="relative overflow-hidden gold-spotlight">
        <div className="absolute inset-0">
          <motion.img
            initial={{ scale: prefersReduced ? 1 : 1.08 }}
            animate={{ scale: gateOpen ? 1.02 : 1.08 }}
            transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
            src={`${import.meta.env.BASE_URL}images/gem-aerial-hero.png`}
            alt="Aerial view of the Grand Egyptian Museum facing the Pyramids of Giza"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#090B10]/70 via-[#090B10]/55 to-[#090B10]" />
          <div className="absolute inset-0 prism-pattern opacity-25 pointer-events-none" />
        </div>

        {/* Subtle Presenter "Replay Gate" Button */}
        <div className="relative mx-auto max-w-6xl px-5 pt-6 flex justify-end">
          <button
            type="button"
            onClick={replayGate}
            data-testid="button-replay-gate"
            className="inline-flex items-center gap-1.5 rounded-full luxury-glass px-3 py-1.5 text-[11px] font-medium text-[#F2D06B] hover:text-white transition-colors"
          >
            <DoorOpen className="h-3.5 w-3.5" />
            {t('lm.replayGate')}
          </button>
        </div>

        <div className="relative mx-auto max-w-6xl px-5 pt-6 pb-16 md:pt-12 md:pb-24 grid lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Copy */}
          <motion.div initial="hidden" animate="show" className="lg:col-span-7">
            <motion.div
              variants={fadeUp}
              custom={0}
              className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 backdrop-blur-md px-3.5 py-1.5"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#F2D06B]" />
              <span className="eyebrow text-[#F2D06B]">{t('home.eyebrow')}</span>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              custom={1}
              className="mt-4 text-4xl sm:text-5xl md:text-6xl font-display font-light leading-[0.98] text-[#F7F3EA]"
            >
              {t('home.hero1')}
              <br />
              <em className="font-semibold not-italic bg-gradient-to-r from-[#F2D06B] via-[#D4AF37] to-[#F7E3A1] bg-clip-text text-transparent">
                {t('home.hero2')}
              </em>{' '}
              {t('home.hero3')}
            </motion.h1>

            {lang !== 'ar' && (
              <motion.p variants={fadeUp} custom={1.8} className="font-ar text-xl md:text-2xl mt-3 text-[#F2D06B]/90">
                متحف واحد. ملايين الرؤى.
              </motion.p>
            )}

            <motion.p variants={fadeUp} custom={2.3} className="mt-3 text-sm sm:text-base text-[#F7F3EA]/80 max-w-xl leading-relaxed">
              {t('home.lead')}
            </motion.p>

            {/* Quick Resume + Direct Solo/Group fallback actions */}
            <motion.div variants={fadeUp} custom={2.8} className="mt-6 flex flex-wrap items-center gap-2.5">
              {last && (
                <Link
                  href={`/journey/${last}`}
                  data-testid="link-resume-journey"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/12 hover:bg-[#D4AF37]/20 text-[#F2D06B] px-4 py-2 text-xs font-semibold transition-all"
                >
                  <Compass className="h-3.5 w-3.5" /> {t('home.resume')}
                </Link>
              )}
              <Link
                href="/jury"
                className="inline-flex items-center gap-1.5 rounded-full luxury-glass px-4 py-2 text-xs font-semibold text-[#F7F3EA] hover:border-[#D4AF37]/50 transition-all"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#F2D06B]" />
                {t('lm.juryShowcasePill')}
              </Link>
            </motion.div>
          </motion.div>

          {/* Right: Interactive "Customize Your Trip" Neo-Pharaonic Starter Card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            data-testid="card-customize-trip"
            className="lg:col-span-5 rounded-3xl luxury-glass p-5 sm:p-6 shadow-2xl space-y-5 relative overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="eyebrow text-[#F2D06B]">{t('lm.customizeTrip')}</div>
                <h2 className="font-display text-2xl text-[#F7F3EA] mt-0.5">
                  {isAr ? 'ابدأ رحلتك في ٢٠ ثانية' : '20-Second Living Setup'}
                </h2>
              </div>
              <span className="h-10 w-10 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 grid place-items-center text-[#F2D06B]">
                <Sparkles className="h-5 w-5" />
              </span>
            </div>

            {/* 1. Who's Visiting */}
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#F7F3EA]/65">
                {isAr ? '١. من يزور المتحف؟' : "1. Who's Visiting?"}
              </div>
              <div className="grid grid-cols-3 gap-2">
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
                      data-testid={g.id === 'solo' ? 'button-quick-solo' : `button-quick-${g.id}`}
                      className={cn(
                        'rounded-2xl px-3 py-2.5 text-xs font-semibold border flex flex-col items-center gap-1.5 transition-all active:scale-95',
                        active
                          ? 'bg-[#D4AF37] text-[#090B10] border-[#F2D06B] shadow-[0_0_20px_rgba(212,175,55,0.35)]'
                          : 'bg-white/[0.03] border-amber-200/15 text-[#F7F3EA]/85 hover:bg-white/[0.08]'
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{isAr ? g.ar : g.en}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Available Time */}
            <div className="space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#F7F3EA]/65">
                {isAr ? '٢. الوقت المتاح' : '2. Available Time'}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {QUICK_TIMES.map((tm) => {
                  const active = quickMinutes === tm.minutes;
                  return (
                    <button
                      key={tm.minutes}
                      type="button"
                      onClick={() => setQuickMinutes(tm.minutes)}
                      className={cn(
                        'rounded-xl py-2 text-xs font-mono font-semibold border transition-all active:scale-95',
                        active
                          ? 'bg-[#D4AF37]/22 border-[#F2D06B] text-[#F2D06B]'
                          : 'bg-white/[0.03] border-amber-200/15 text-[#F7F3EA]/75 hover:bg-white/[0.08]'
                      )}
                    >
                      {isAr ? tm.ar : tm.en}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Glowing Gold Primary CTA */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => launchCustomizedTrip()}
                data-testid={quickGroup === 'solo' ? 'button-start-solo' : 'button-start-group'}
                className="relative overflow-hidden shimmer-sweep w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#F2D06B] to-[#D4AF37] text-[#090B10] px-6 py-3.5 text-sm font-bold shadow-[0_0_28px_rgba(212,175,55,0.4)] hover:brightness-105 active:scale-[0.98] transition-all"
              >
                <span>{t('lm.startLivingMosaic')}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </button>
              <div className="flex items-center justify-between text-[11px] text-[#F7F3EA]/60 px-1">
                <span>{isAr ? 'بدون تسجيل دخول · يعمل بدون إنترنت' : 'Zero login · Offline PWA ready'}</span>
                <button
                  type="button"
                  onClick={() => launchCustomizedTrip(quickGroup === 'solo' ? 'family' : 'solo')}
                  data-testid={quickGroup === 'solo' ? 'button-start-group' : 'button-start-solo'}
                  className="text-[#F2D06B] hover:underline font-medium"
                >
                  {quickGroup === 'solo'
                    ? (isAr ? 'أو استكشف كمجموعة →' : 'Or explore as a group →')
                    : (isAr ? 'أو ابدأ رحلة فردية →' : 'Or start solo →')}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* INTERACTIVE 8-CARD "LIVING FEATURES" BENTO SHOWCASE (ZERO HIDDEN FEATURES!) */}
      <section className="mx-auto max-w-6xl px-5 pt-4 space-y-6" data-testid="section-bento-showcase">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow text-[#F2D06B]">
              {isAr ? 'كل ما بداخل الموزاييك الحي' : 'EVERY CAPABILITY · ZERO HIDDEN FEATURES'}
            </div>
            <h2 className="font-display text-3xl md:text-4xl text-[#F7F3EA] mt-1">
              {isAr ? 'تقنيات حيّة تتفاعل معك داخل المتحف' : 'Interactive Living Mosaic Showcase'}
            </h2>
          </div>
          <Link
            href="/jury"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2D06B] hover:underline"
          >
            {isAr ? 'جرّب عرض الـ ٦٠ ثانية للجنة التحكيم ←' : 'Launch 60s Jury Showcase →'}
          </Link>
        </div>

        <div className="grid md:grid-cols-12 gap-4">
          {/* 1. Asymmetric Mosaic Tiles (Groups) */}
          <motion.button
            whileHover={prefersReduced ? undefined : { y: -3 }}
            onClick={() => launchCustomizedTrip('family')}
            data-testid="bento-asymmetric-tiles"
            className="group md:col-span-6 text-start rounded-3xl luxury-glass p-5 space-y-4 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 px-2.5 py-1 text-[10px] font-mono text-[#F2D06B]">
                {isAr ? 'للعائلات والمجموعات' : 'GROUPS & FAMILIES'}
              </span>
              <ArrowRight className="h-4 w-4 text-[#F2D06B] transition-transform group-hover:translate-x-1 rtl:rotate-180" />
            </div>
            {/* Interactive Mini-Animation: Two Golden Puzzle Tiles Snapping Together on Hover */}
            <div className="h-20 rounded-2xl bg-[#0D111C] border border-amber-200/10 flex items-center justify-center gap-3 overflow-hidden relative">
              <div className="px-3 py-2 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[11px] font-semibold text-[#F2D06B] transition-transform duration-500 group-hover:translate-x-2 rtl:group-hover:-translate-x-2">
                🧩 {isAr ? 'لغز الحبال' : 'Rope Clue'}
              </div>
              <Sparkles className="h-4 w-4 text-[#F2D06B] opacity-40 group-hover:opacity-100 group-hover:scale-125 transition-all" />
              <div className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-[11px] font-semibold text-emerald-200 transition-transform duration-500 group-hover:-translate-x-2 rtl:group-hover:translate-x-2">
                🧩 {isAr ? 'سر ١٢٢٤ قطعة' : '1,224 Pieces'}
              </div>
            </div>
            <div>
              <h3 className="font-display text-xl text-[#F7F3EA]">
                {isAr ? 'قطع الموزاييك المتكاملة' : 'Asymmetric Mosaic Tiles'}
              </h3>
              <p className="text-xs text-[#F7F3EA]/70 mt-1 leading-relaxed">
                {isAr
                  ? 'لا أحد يملك القصة كاملة على شاشته — ارفعوا أعينكم وادمجوا الألغاز معاً مع غطاء خصوصية للهاتف المشترك.'
                  : 'No single person holds the full story—look up, talk together, and snap your clues into a glowing tile with Pass-and-Play privacy.'}
              </p>
            </div>
          </motion.button>

          {/* 2. Live DNA Mutation */}
          <motion.button
            whileHover={prefersReduced ? undefined : { y: -3 }}
            onClick={() => launchCustomizedTrip('solo')}
            data-testid="bento-live-dna"
            className="group md:col-span-6 text-start rounded-3xl luxury-glass p-5 space-y-4 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-indigo-500/20 border border-indigo-400/40 px-2.5 py-1 text-[10px] font-mono text-indigo-200">
                {isAr ? 'تكيّف سلوكي حي' : 'IMPLICIT ADAPTATION'}
              </span>
              <span className="text-[11px] font-mono text-[#F2D06B]">+14% Engineering</span>
            </div>
            <div className="h-20 rounded-2xl bg-[#0D111C] border border-amber-200/10 flex items-center justify-center gap-6 px-4">
              <svg width="56" height="56" viewBox="0 0 60 60" className="transition-transform duration-700 group-hover:rotate-45">
                <polygon points="30,6 52,18 52,42 30,54 8,42 8,18" fill="none" stroke="#D4AF37" strokeOpacity="0.35" strokeWidth="1" />
                <polygon points="30,10 48,22 44,44 30,48 16,38 14,20" fill="#D4AF37" fillOpacity="0.28" stroke="#F2D06B" strokeWidth="1.6" />
              </svg>
              <div className="text-xs space-y-1">
                <div className="font-semibold text-[#F7F3EA]">{isAr ? 'تعمّقت في سفينة خوفو' : 'Opened Deep Dive'}</div>
                <div className="text-[11px] text-emerald-300">→ {isAr ? 'ترقية المحطة القادمة تلقائياً' : 'Upgraded next stop live'}</div>
              </div>
            </div>
            <div>
              <h3 className="font-display text-xl text-[#F7F3EA]">
                {isAr ? 'تحوّل البصمة البصرية الحي' : 'Live DNA Mutation'}
              </h3>
              <p className="text-xs text-[#F7F3EA]/70 mt-1 leading-relaxed">
                {isAr
                  ? 'يتكيّف مسارك تلقائياً بناءً على ما يبهرك — بدون استبيانات طويلة ومع زر تراجع فوري.'
                  : 'Shifts your 6D curiosity vector live based on what amazes you—upgrading upcoming galleries with 1-tap Undo.'}
              </p>
            </div>
          </motion.button>

          {/* 3. Anti-Queue Smart Detour Deal */}
          <motion.button
            whileHover={prefersReduced ? undefined : { y: -3 }}
            onClick={() => nav('/jury')}
            data-testid="bento-smart-detour"
            className="group md:col-span-4 text-start rounded-3xl luxury-glass p-5 space-y-3.5 transition-all"
          >
            <div className="flex items-center justify-between">
              <Waves className="h-4 w-4 text-emerald-400" />
              <span className="text-[10px] font-mono text-emerald-300">{isAr ? 'ضد الزحام' : 'ANTI-QUEUE'}</span>
            </div>
            <div className="h-14 rounded-xl bg-[#0D111C] border border-amber-200/10 px-3 flex items-center justify-center">
              <AnimatePresence mode="wait">
                {!detourFlip ? (
                  <motion.div
                    key="queue"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="text-xs font-semibold text-red-300 flex items-center gap-2"
                  >
                    <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                    {isAr ? 'توت عنخ آمون · ٢٨ د انتظار' : 'Tutankhamun · 28m Queue'}
                  </motion.div>
                ) : (
                  <motion.div
                    key="detour"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="text-xs font-semibold text-emerald-300 flex items-center gap-2"
                  >
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    {isAr ? 'بديل ١٨ د · تطابق ٩٤٪' : '18m Hidden Gem · 94% Match'}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div>
              <h3 className="font-display text-lg text-[#F7F3EA]">{t('lm.detourTitle')}</h3>
              <p className="text-xs text-[#F7F3EA]/70 mt-1">
                {isAr ? 'تجاوز الطوابير بمسار هادئ وعد عندما يخف الزحام.' : 'Swap peak queues for a high-DNA calm gem and return when it clears.'}
              </p>
            </div>
          </motion.button>

          {/* 4. Solo DNA-Twin Echoes */}
          <motion.button
            whileHover={prefersReduced ? undefined : { y: -3 }}
            onClick={() => launchCustomizedTrip('solo')}
            data-testid="bento-solo-echo"
            className="group md:col-span-4 text-start rounded-3xl luxury-glass p-5 space-y-3.5 transition-all"
          >
            <div className="flex items-center justify-between">
              <Flame className="h-4 w-4 text-[#F2D06B]" />
              <span className="text-[10px] font-mono text-[#F2D06B]">94% DNA TWIN</span>
            </div>
            <div className="h-14 rounded-xl bg-[#0D111C] border border-amber-200/10 px-3 flex items-center gap-2.5">
              <span className="h-7 w-7 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/50 grid place-items-center shrink-0">
                <Flame className="h-3.5 w-3.5 text-[#F2D06B]" />
              </span>
              <span className="text-[11px] text-[#F7F3EA]/85 line-clamp-2">
                {isAr ? 'سر موثّق تركه زائر يشبه بصمتك قبل ٢٨ دقيقة…' : 'Curated secret left by a 94% DNA Twin 28m ago…'}
              </span>
            </div>
            <div>
              <h3 className="font-display text-lg text-[#F7F3EA]">
                {isAr ? 'أصداء توأم البصمة (فردي)' : 'Solo DNA-Twin Echoes'}
              </h3>
              <p className="text-xs text-[#F7F3EA]/70 mt-1">
                {isAr ? 'استكشف وحدك لكن متصلاً عبر الزمن ومرّر الشعلة.' : 'Explore solo, connected across time—Pass the Torch in 1 tap.'}
              </p>
            </div>
          </motion.button>

          {/* 5. Luxury Architectural Blueprint & 3D Scene */}
          <motion.button
            whileHover={prefersReduced ? undefined : { y: -3 }}
            onClick={() => nav(last ? `/journey/${last}?tab=map` : '/explore')}
            data-testid="bento-blueprint-3d"
            className="group md:col-span-4 text-start rounded-3xl luxury-glass p-5 space-y-3.5 transition-all"
          >
            <div className="flex items-center justify-between">
              <MapIcon className="h-4 w-4 text-[#F2D06B]" />
              <span className="text-[10px] font-mono text-[#F2D06B]">2D BLUEPRINT · 3D</span>
            </div>
            <div className="relative h-14 rounded-xl overflow-hidden border border-amber-200/15 bg-[#101726]">
              <img
                src={`${import.meta.env.BASE_URL}images/gem-site-plan.png`}
                alt="GEM Blueprint"
                className="w-full h-full object-cover opacity-55 group-hover:scale-105 transition-transform duration-500"
              />
              <svg viewBox="0 0 100 40" className="absolute inset-0 w-full h-full">
                <path d="M 12 30 Q 45 8 88 18" fill="none" stroke="#F2D06B" strokeWidth="2.2" strokeDasharray="4 3" />
                <circle cx="12" cy="30" r="3" fill="#D4AF37" />
                <circle cx="88" cy="18" r="3.5" fill="#10B981" />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-lg text-[#F7F3EA]">
                {isAr ? 'المخطط المعماري والمشهد ٣D' : 'Luxury Blueprint & 3D Scene'}
              </h3>
              <p className="text-xs text-[#F7F3EA]/70 mt-1">
                {isAr ? 'مسار ذهبي واضح مع إرشاد بدون سلالم.' : 'Glowing golden trail, clean numbered pins, and step-free elevator routing.'}
              </p>
            </div>
          </motion.button>

          {/* 6. Adult-Only Elastic Split & Reunion */}
          <motion.button
            whileHover={prefersReduced ? undefined : { y: -3 }}
            onClick={() => launchCustomizedTrip('adults')}
            data-testid="bento-adult-split"
            className="group md:col-span-6 text-start rounded-3xl luxury-glass p-5 space-y-3 transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2D06B]">
                <GitBranch className="h-4 w-4" />
                {isAr ? 'انفصال مرن للبالغين واللقاء' : 'Adult-Only Elastic Split & Reunion'}
              </div>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-400/40 px-2.5 py-0.5 text-[10px] font-mono text-emerald-300">
                {isAr ? 'آمن للأطفال · للبالغين فقط' : 'Adult Groups Only · Child-Safe'}
              </span>
            </div>
            <svg viewBox="0 0 260 44" className="w-full h-11">
              <path d="M 18 22 Q 130 2 242 22" fill="none" stroke="#F2D06B" strokeWidth="1.8" strokeDasharray="4 3" />
              <path d="M 18 22 Q 130 42 242 22" fill="none" stroke="#10B981" strokeWidth="1.8" strokeDasharray="4 3" />
              <circle cx="18" cy="22" r="4" fill="#F2D06B" />
              <circle cx="242" cy="22" r="5" fill="#10B981" />
            </svg>
            <p className="text-xs text-[#F7F3EA]/70">
              {isAr
                ? 'عند اختلاف ذوق البالغين، مساران متوازيان لـ ١٥ دقيقة يلتقيان أمام إطلالة الأهرامات — ومعطّل تماماً عند وجود أطفال.'
                : 'When adults diverge, take a 15-min parallel loop and reunite over Giza views with a Synchronized Reunion Card—strictly disabled for families with kids.'}
            </p>
          </motion.button>

          {/* 8. GEM Operations & 60s Jury Showcase Card */}
          <motion.button
            whileHover={prefersReduced ? undefined : { y: -3 }}
            onClick={() => nav('/insights')}
            data-testid="bento-ops-showcase"
            className="group md:col-span-6 text-start rounded-3xl luxury-glass p-5 space-y-3 transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2D06B]">
                <BarChart3 className="h-4 w-4" />
                {t('lm.opsTitle')}
              </div>
              <span className="text-[10px] font-mono text-[#F2D06B]">LIVE KPIS →</span>
            </div>
            <div className="flex items-end gap-2 h-11 px-2">
              {[42, 68, 56, 84, 72, 92].map((h, idx) => (
                <div
                  key={idx}
                  style={{ height: `${h}%` }}
                  className={cn(
                    'flex-1 rounded-t-md transition-all duration-500 group-hover:brightness-125',
                    idx % 2 === 0 ? 'bg-[#D4AF37]/75' : 'bg-emerald-400/75'
                  )}
                />
              ))}
            </div>
            <p className="text-xs text-[#F7F3EA]/70">
              {isAr
                ? 'قياس لحظي لتخفيف طوابير الذروة، الدقائق الموفّرة، وتوجيه الزوار للمقاهي وHoloLens.'
                : 'Real-time peak queue deflection, minutes saved per detour, commercial/amenity uplift, and eyes-up engagement metrics.'}
            </p>
          </motion.button>

          {/* 7. Comfort, Accessibility & Offline PWA Strip */}
          <div className="md:col-span-12 rounded-3xl luxury-glass p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] border border-amber-200/15 px-3 py-1.5 text-[#F7F3EA]">
                <Globe className="h-3.5 w-3.5 text-[#F2D06B]" /> EN / العربية RTL
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-amber-200/15 px-3 py-1.5 text-[#F7F3EA] transition-colors"
              >
                <Accessibility className="h-3.5 w-3.5 text-emerald-400" />
                {isAr ? 'إمكانية الوصول والراحة الحسية' : 'Wheelchair & Sensory Comfort'}
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] border border-amber-200/15 px-3 py-1.5 text-[#F7F3EA]">
                <WifiOff className="h-3.5 w-3.5 text-[#F2D06B]" />
                {isAr ? 'تطبيق ويب يعمل بدون إنترنت' : 'Zero-App Offline PWA'}
              </span>
              <Link
                href="/explore"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-amber-200/15 px-3 py-1.5 text-[#F7F3EA] transition-colors"
              >
                <Calendar className="h-3.5 w-3.5 text-[#F2D06B]" />
                {isAr ? 'فعاليات اليوم بالمتحف' : "Today's Live Highlights"}
              </Link>
            </div>
            <div className="flex items-center gap-2">
              <KeyRound className="h-3.5 w-3.5 text-[#F2D06B]" />
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={isAr ? 'رمز الفصل ٢' : 'Chapter 2 code'}
                className="w-36 rounded-full bg-[#0D111C] border border-amber-200/20 px-3 py-1.5 text-xs font-mono text-[#F7F3EA] placeholder:text-[#F7F3EA]/40 focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="button"
                onClick={continueCode}
                className="rounded-full bg-[#D4AF37]/20 hover:bg-[#D4AF37]/30 border border-[#D4AF37]/50 text-[#F2D06B] px-3 py-1.5 text-xs font-semibold"
              >
                {t('home.continue')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Returning Visitor Banner (only shown if previous local visit exists) */}
      {localHistory && localHistory.completedStopIds.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 mt-6">
          <div className="rounded-3xl bg-[#D4AF37]/12 border border-[#D4AF37]/40 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <RotateCcw className="h-4 w-4 text-[#F2D06B] shrink-0" />
              <div className="text-xs">
                <span className="font-semibold text-[#F7F3EA]">
                  {isAr ? 'أهلاً بعودتك إلى المتحف المصري الكبير' : 'Welcome back to GEM'}
                </span>
                <span className="text-[#F7F3EA]/70 ms-2">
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
                className="rounded-full bg-[#D4AF37] text-[#090B10] px-4 py-1.5 text-xs font-semibold"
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
                className="p-1.5 rounded-full text-[#F7F3EA]/60 hover:bg-white/10"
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
