import { useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  ArrowLeft,
  User,
  Users,
  Compass,
  Sparkles,
  Ticket,
  Plus,
  X,
  Clock,
} from 'lucide-react';
import { useGenerateJourney } from '@workspace/api-client-react';
import type { DnaVector, Journey } from '@workspace/api-client-react';
import { cacheJourney, DIMS, setSession } from '@/lib/gem';
import { resolveFrontendGate } from '@/lib/accessGates';
import { useI18n } from '@/lib/i18n';
import { useComfort } from '@/lib/comfort';
import { cn } from '@/lib/utils';
import {
  VOTING_AVATARS,
  buildGroupMemberInputs,
  getAvatarSpec,
  loadPersistedVoting,
  removeMemberFromVotes,
  type VotingMember,
  type VisualVoteMap,
} from '@/lib/visual-voting';
import { parseTicketEntryParams } from '@/lib/journey-state';
import { ArrivalMapStage, ARRIVAL_OPTIONS, type ArrivalTransportId } from '@/components/arrival-map-stage';
import { MosaicTogetherVoting } from '@/components/mosaic-together-voting';
import { MosaicAssemblyReveal } from '@/components/mosaic-assembly-reveal';

type QuickGroup = 'solo' | 'family' | 'adults';

function defaultDraftsFor(group: QuickGroup, isAr: boolean): VotingMember[] {
  if (group === 'family') {
    return [
      { id: 'm1', name: isAr ? 'جون' : 'John', ageGroup: 'adult', avatarId: VOTING_AVATARS[0].id },
      { id: 'm2', name: isAr ? 'سارة' : 'Sarah', ageGroup: 'adult', avatarId: VOTING_AVATARS[1].id },
      { id: 'm3', name: isAr ? 'آدم' : 'Adam', ageGroup: 'child', avatarId: VOTING_AVATARS[2].id },
      { id: 'm4', name: isAr ? 'إيما' : 'Emma', ageGroup: 'child', avatarId: VOTING_AVATARS[3].id },
    ];
  }
  return [
    { id: 'm1', name: isAr ? 'أنت' : 'You', ageGroup: 'adult', avatarId: VOTING_AVATARS[0].id },
    { id: 'm2', name: isAr ? 'صديقك' : 'Friend', ageGroup: 'adult', avatarId: VOTING_AVATARS[1].id },
  ];
}

const DURATION_OPTIONS = [
  { minutes: 60, en: '60 Min', ar: '٦٠ دقيقة' },
  { minutes: 120, en: '2 Hours', ar: 'ساعتان' },
  { minutes: 240, en: 'Half Day', ar: 'نصف يوم' },
  { minutes: 360, en: 'Full Day', ar: 'يوم كامل' },
];

interface VisualPair {
  id: string;
  promptEn: string;
  promptAr: string;
  left: { titleEn: string; titleAr: string; img: string; boost: Partial<DnaVector> };
  right: { titleEn: string; titleAr: string; img: string; boost: Partial<DnaVector> };
}

const QUICK_VISUAL_PAIRS: VisualPair[] = [
  {
    id: 'scale-vs-detail',
    promptEn: 'What pulls your gaze first?',
    promptAr: 'ما الذي يخطف عينيك أولاً؟',
    left: {
      titleEn: 'Towering Granite Colossi',
      titleAr: 'تماثيل جرانيتية شاهقة',
      img: 'images/stop-grand-hall-ramses.png',
      boost: { monumentality: 0.24, powerRoyalty: 0.14 },
    },
    right: {
      titleEn: 'Millimeter-Fine Gold & Lapis',
      titleAr: 'نقوش الذهب واللازورد الدقيقة',
      img: 'images/stop-tutankhamun.png',
      boost: { artisticDetail: 0.24, powerRoyalty: 0.14 },
    },
  },
  {
    id: 'engineering-vs-human',
    promptEn: 'Which story would you rather uncover?',
    promptAr: 'أي حكاية تفضل اكتشافها؟',
    left: {
      titleEn: '43m Ship Built Without Nails',
      titleAr: 'سفينة عملاقة بدون مسامير',
      img: 'images/stop-khufu-boat.png',
      boost: { engineeringInnovation: 0.26, monumentality: 0.1 },
    },
    right: {
      titleEn: 'Everyday Letters & Sketches',
      titleAr: 'رسائل ورسومات الحياة اليومية',
      img: 'images/stop-daily-life.png',
      boost: { humanStories: 0.26, artisticDetail: 0.1 },
    },
  },
  {
    id: 'mystery-vs-views',
    promptEn: 'Where do you want to linger?',
    promptAr: 'أين تحب أن تطيل الوقوف؟',
    left: {
      titleEn: 'Afterlife Games & Hidden Spells',
      titleAr: 'أسرار المقابر ولعبة السنت',
      img: 'images/stop-senet-mystery.png',
      boost: { mystery: 0.26, artisticDetail: 0.1 },
    },
    right: {
      titleEn: 'Open Horizon Facing the Pyramids',
      titleAr: 'إطلالة بانورامية على الأهرامات',
      img: 'images/stop-giza-window.png',
      boost: { monumentality: 0.22, humanStories: 0.12 },
    },
  },
  {
    id: 'hands-on-vs-science',
    promptEn: 'How do you like to connect with the past?',
    promptAr: 'كيف تحب أن تتواصل مع الماضي؟',
    left: {
      titleEn: 'Hands-On Craft & Living Stories',
      titleAr: 'ورش وتجارب تفاعلية حية',
      img: 'images/stop-children-museum.png',
      boost: { humanStories: 0.22, artisticDetail: 0.14 },
    },
    right: {
      titleEn: 'Lasers & Conservation Science',
      titleAr: 'معامل الترميم والعلوم الحديثة',
      img: 'images/stop-conservation-window.png',
      boost: { engineeringInnovation: 0.24, mystery: 0.12 },
    },
  },
];

export default function Home() {
  const [, nav] = useLocation();
  const { t, lang } = useI18n();
  const { updatePrefs, accessibilityPayload } = useComfort();
  const isAr = lang === 'ar';
  const gen = useGenerateJourney();

  const last = typeof window !== 'undefined' ? localStorage.getItem('gem-last-journey') : null;
  const ticketEntry = useMemo(
    () => (typeof window !== 'undefined' ? parseTicketEntryParams(window.location.search) : parseTicketEntryParams('')),
    [],
  );
  const prefersReducedMotion = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroImageY = useTransform(scrollYProgress, [0, 1], ['0%', prefersReducedMotion ? '0%' : '18%']);
  const heroImageScale = useTransform(scrollYProgress, [0, 1], [1.03, prefersReducedMotion ? 1.03 : 1.12]);

  // 0 = Hero, 1 = Interactive Arrival Map, 2 = Solo vs Together Portals, 3 = Visual DNA / Mosaic Together, 4 = Tangible Mosaic Assembly
  const [wizardStep, setWizardStep] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [transportId, setTransportId] = useState<ArrivalTransportId>('uber');
  const [driverCopied, setDriverCopied] = useState(false);
  const [quickGroup, setQuickGroup] = useState<QuickGroup>(() =>
    ticketEntry.suggestedMode === 'group' ? 'family' : 'solo',
  );
  const persistedVoting = useMemo(() => loadPersistedVoting(), []);
  const [groupDrafts, setGroupDrafts] = useState<VotingMember[]>(
    () => persistedVoting?.members ?? defaultDraftsFor('family', false),
  );
  const [groupVotes, setGroupVotes] = useState<VisualVoteMap>(() => persistedVoting?.votes ?? {});
  const [skippedCards, setSkippedCards] = useState<string[]>(() => persistedVoting?.skippedCardIds ?? []);
  const [quickMinutes, setQuickMinutes] = useState<number>(120);
  const [pairIdx, setPairIdx] = useState<number>(0);
  const [assembledJourney, setAssembledJourney] = useState<Journey | null>(null);
  const [vector, setVector] = useState<DnaVector>({
    monumentality: 0.5,
    artisticDetail: 0.5,
    mystery: 0.5,
    humanStories: 0.5,
    powerRoyalty: 0.5,
    engineeringInnovation: 0.5,
  });

  const selectedTransport = useMemo(
    () => ARRIVAL_OPTIONS.find((o) => o.id === transportId) ?? ARRIVAL_OPTIONS[0],
    [transportId],
  );
  const selectedGate = useMemo(() => resolveFrontendGate(selectedTransport.gateId), [selectedTransport]);

  // Dynamic ambient backdrop responds to the active stage & visitor selection
  const ambientBackdrop = useMemo(() => {
    if (wizardStep === 1) return selectedTransport.ambientImage;
    if (wizardStep === 2) {
      return quickGroup === 'solo' ? 'images/stop-hanging-obelisk.png' : 'images/stop-khufu-boat.png';
    }
    if (wizardStep === 3) {
      return quickGroup === 'solo'
        ? QUICK_VISUAL_PAIRS[pairIdx % QUICK_VISUAL_PAIRS.length].left.img
        : 'images/stop-grand-hall-ramses.png';
    }
    if (wizardStep === 4) return 'images/stop-giza-window.png';
    return 'images/gem-aerial-hero.png';
  }, [wizardStep, selectedTransport, quickGroup, pairIdx]);

  const copyDriverNote = () => {
    try {
      void navigator.clipboard?.writeText(isAr ? selectedTransport.driverAr : selectedTransport.driverEn);
    } catch {
      /* ignore */
    }
    setDriverCopied(true);
    setTimeout(() => setDriverCopied(false), 2000);
  };

  const launchJourney = (
    finalVec: DnaVector,
    votedMap?: VisualVoteMap,
    votedSkipped: string[] = [],
  ) => {
    const mode: 'solo' | 'group' = quickGroup === 'solo' ? 'solo' : 'group';
    const hasChildMember = mode === 'group' && groupDrafts.some((m) => m.ageGroup === 'child');
    if (quickGroup === 'family' || hasChildMember) {
      updatePrefs({ childFriendly: true });
    }

    const members =
      mode === 'group'
        ? buildGroupMemberInputs(groupDrafts, votedMap ?? groupVotes, isAr, votedSkipped)
        : [
            {
              name: isAr ? 'أنت' : 'You',
              ageGroup: 'adult' as const,
              profileId: null,
              vector: finalVec,
              title: isAr ? 'مستكشف' : 'Explorer',
            },
          ];

    setSession({
      mode,
      members,
      chapterCode: null,
      visitorSegmentId: null,
      availableMinutes: quickMinutes,
      entryGate: selectedGate.id,
      groupOption: quickGroup === 'family' ? 'family' : quickGroup === 'adults' ? 'friends' : 'solo',
      visitorContext: {
        companionType: quickGroup === 'family' ? 'family_with_kids' : quickGroup === 'adults' ? 'friends' : 'solo',
        withChildren: quickGroup === 'family' || hasChildMember,
        language: lang,
      },
    });

    setAssembledJourney(null);
    setWizardStep(4);

    gen.mutate(
      {
        data: {
          mode,
          members,
          availableMinutes: quickMinutes,
          entryGate: selectedGate.pillEn,
          entryGateId: selectedGate.id,
          previousVisits: 0,
          accessibility: {
            ...accessibilityPayload,
            childFriendly: quickGroup === 'family' || hasChildMember ? true : accessibilityPayload.childFriendly,
          },
          includeDining: true,
          visitMode: quickGroup === 'family' || hasChildMember ? 'family_kids' : 'first_time_highlights',
          visitorContext: {
            companionType: quickGroup === 'family' ? 'family_with_kids' : quickGroup === 'adults' ? 'friends' : 'solo',
            withChildren: quickGroup === 'family' || hasChildMember,
            language: lang,
          },
        },
      },
      {
        onSuccess: (journey) => {
          cacheJourney(journey);
          setAssembledJourney(journey);
        },
        onError: () => {
          nav('/discover');
        },
      },
    );
  };

  const isGroupWizard = quickGroup !== 'solo';
  const currentPair = QUICK_VISUAL_PAIRS[pairIdx % QUICK_VISUAL_PAIRS.length];

  const handleVisualPick = (boost: Partial<DnaVector>) => {
    const nextVec: DnaVector = {
      monumentality: Math.min(0.95, vector.monumentality + (boost.monumentality ?? 0)),
      artisticDetail: Math.min(0.95, vector.artisticDetail + (boost.artisticDetail ?? 0)),
      mystery: Math.min(0.95, vector.mystery + (boost.mystery ?? 0)),
      humanStories: Math.min(0.95, vector.humanStories + (boost.humanStories ?? 0)),
      powerRoyalty: Math.min(0.95, vector.powerRoyalty + (boost.powerRoyalty ?? 0)),
      engineeringInnovation: Math.min(0.95, vector.engineeringInnovation + (boost.engineeringInnovation ?? 0)),
    };
    setVector(nextVec);

    if (pairIdx + 1 < QUICK_VISUAL_PAIRS.length) {
      setPairIdx(pairIdx + 1);
    } else {
      launchJourney(nextVec);
    }
  };

  // Physical ticket scans inside the museum skip pre-arrival transport questions!
  const skipArrivalForPhysicalTicket = ticketEntry.fromTicket && ticketEntry.ticketType === 'physical';

  return (
    <div className="min-h-[calc(100dvh-64px)] bg-[#141719] text-[#E8DDC8] flex flex-col">
      <section
        ref={heroRef}
        className="relative min-h-[calc(100dvh-64px)] flex flex-col justify-center px-4 sm:px-6 lg:px-10 py-10 md:py-14 overflow-hidden"
      >
        {/* Dynamic Reactive Ambient Museum Backdrop */}
        <motion.div
          style={wizardStep === 0 ? { y: heroImageY, scale: heroImageScale } : undefined}
          className="absolute inset-0 pointer-events-none"
        >
          <AnimatePresence mode="sync">
            <motion.img
              key={ambientBackdrop}
              src={`${import.meta.env.BASE_URL}${ambientBackdrop}`}
              alt="Grand Egyptian Museum"
              initial={{ opacity: 0 }}
              animate={{ opacity: wizardStep === 0 ? 0.44 : 0.22 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7 }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-b from-[#141719]/75 via-[#141719]/72 to-[#141719]" />
        </motion.div>

        {/* Subtle Architectural Stage Progress Bar (Steps 1-3) */}
        {wizardStep >= 1 && wizardStep <= 3 && (
          <div className="relative z-10 w-full max-w-5xl mx-auto mb-6 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => {
                if (wizardStep === 3 && !isGroupWizard && pairIdx > 0) {
                  setPairIdx(pairIdx - 1);
                } else if (wizardStep === 2 && skipArrivalForPhysicalTicket) {
                  setWizardStep(0);
                } else {
                  setWizardStep((wizardStep - 1) as 0 | 1 | 2);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#141719]/80 px-3.5 py-1.5 text-xs text-[#B49A76] hover:text-[#E8DDC8] hover:border-[#C9A45C]/45 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
              <span>{isAr ? 'رجوع' : 'Back'}</span>
            </button>

            <div className="flex items-center gap-2" aria-label={`Step ${wizardStep} of 3`}>
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  className={cn(
                    'h-1.5 rounded-full transition-all duration-300',
                    n === wizardStep ? 'w-10 bg-[#C9A45C]' : n < wizardStep ? 'w-4 bg-[#C9A45C]/55' : 'w-3 bg-white/15',
                  )}
                />
              ))}
            </div>

            <span className="font-mono text-xs text-[#C9A45C]" dir="ltr">
              0{wizardStep} / 03
            </span>
          </div>
        )}

        <div className="relative z-10 w-full">
          <AnimatePresence mode="wait">
            {/* ============================================================
                STAGE 0: CINEMATIC MUSEUM ENTRANCE
                ============================================================ */}
            {wizardStep === 0 && (
              <motion.div
                key="stage-hero"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="max-w-3xl mx-auto text-center space-y-7"
              >
                {ticketEntry.fromTicket ? (
                  <div
                    data-testid="banner-ticket-recognized"
                    className="inline-flex items-center gap-2 rounded-full bg-[#C9A45C]/15 border border-[#C9A45C]/55 px-4 py-1.5 text-xs text-[#E8DDC8]"
                  >
                    <Ticket className="h-3.5 w-3.5 text-[#C9A45C]" />
                    <span>
                      {isAr
                        ? ticketEntry.ticketType === 'digital'
                          ? 'تم التعرف على تذكرتك الرقمية · خطط رحلتك قبل الوصول'
                          : 'تم مسح تذكرة المتحف · أنت بالفعل داخل المتحف'
                        : ticketEntry.ticketType === 'digital'
                          ? 'GEM Digital Ticket Recognized · Plan Before Arrival'
                          : 'GEM Ticket Scanned · Welcome Inside the Museum'}
                    </span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#141719]/75 border border-[#C9A45C]/30 px-4 py-1.5 text-xs tracking-wider uppercase font-mono text-[#B49A76]">
                    <Sparkles className="h-3.5 w-3.5 text-[#C9A45C]" />
                    <span>{isAr ? 'المتحف المصري الكبير · الجيزة' : 'Grand Egyptian Museum · Giza'}</span>
                  </div>
                )}

                <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-light leading-[1.04] text-[#E8DDC8] tracking-tight">
                  {isAr ? (
                    <>
                      رحلة{' '}
                      <span className="font-semibold text-[#C9A45C]">تتطوّر معك.</span>
                    </>
                  ) : (
                    <>
                      A Journey That{' '}
                      <span className="font-semibold text-[#C9A45C]">Evolves With You.</span>
                    </>
                  )}
                </h1>

                <p className="text-base sm:text-lg text-[#B49A76] max-w-xl mx-auto leading-relaxed">
                  {isAr
                    ? 'من تذكرتك مباشرة إلى قلب القاعات — تجربة حية تتشكل حول فضولك، تجمع العائلة، وتتكيف مع خطواتك.'
                    : 'From your ticket straight into the galleries — a living museum companion shaped around your curiosity.'}
                </p>

                <div className="pt-2 flex flex-col items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => setWizardStep(skipArrivalForPhysicalTicket ? 2 : 1)}
                    data-testid="button-plan-my-visit"
                    className="w-full sm:w-auto min-w-[260px] inline-flex items-center justify-center gap-2.5 rounded-full bg-[#C9A45C] text-[#141719] px-9 py-4 text-base font-bold shadow-[0_14px_40px_rgba(201,164,92,0.3)] hover:bg-[#D8B46C] active:scale-[0.98] transition-all"
                  >
                    <span>{isAr ? 'ابدأ رحلتك' : 'Start Your Journey'}</span>
                    <ArrowRight className="h-5 w-5 rtl:rotate-180" />
                  </button>

                  {last && (
                    <Link
                      href={`/journey/${last}`}
                      data-testid="link-resume-journey"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A45C]/35 bg-[#141719]/70 px-4 py-2 text-xs text-[#E8DDC8] hover:border-[#C9A45C] font-medium transition-colors"
                    >
                      <Compass className="h-3.5 w-3.5 text-[#C9A45C]" /> {t('home.resume')}
                    </Link>
                  )}
                </div>
              </motion.div>
            )}

            {/* ============================================================
                STAGE 1: INTERACTIVE ARRIVAL MAP EXPERIENCE
                ============================================================ */}
            {wizardStep === 1 && (
              <motion.div
                key="stage-arrival"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35 }}
                data-testid="wizard-step-1"
              >
                <ArrivalMapStage
                  transportId={transportId}
                  driverCopied={driverCopied}
                  onSelectTransport={setTransportId}
                  onCopyDriver={copyDriverNote}
                  onContinue={() => setWizardStep(2)}
                />
              </motion.div>
            )}

            {/* ============================================================
                STAGE 2: SOLO JOURNEY vs TOGETHER JOURNEY PORTALS
                ============================================================ */}
            {wizardStep === 2 && (
              <motion.div
                key="stage-mode"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35 }}
                className="w-full max-w-5xl mx-auto space-y-6"
                data-testid="wizard-step-2"
              >
                <div className="space-y-1.5 text-center sm:text-start">
                  <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C9A45C]">
                    {isAr ? '٠٢ · اختر مغامرتك' : '02 · Choose Your Adventure'}
                  </div>
                  <h2 className="font-display text-3xl sm:text-4xl text-[#E8DDC8]">
                    {isAr ? 'كيف تستكشف المتحف اليوم؟' : 'How are you exploring today?'}
                  </h2>
                </div>

                {/* Two Expressive Photographic Adventure Portals */}
                <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
                  <button
                    type="button"
                    onClick={() => setQuickGroup('solo')}
                    data-testid="button-quick-solo"
                    className={cn(
                      'group relative h-52 sm:h-60 rounded-3xl overflow-hidden border text-start transition-all',
                      quickGroup === 'solo'
                        ? 'border-[#C9A45C] ring-2 ring-[#C9A45C]/40'
                        : 'border-white/12 hover:border-[#C9A45C]/50',
                    )}
                  >
                    <img
                      src={`${import.meta.env.BASE_URL}images/stop-hanging-obelisk.png`}
                      alt="Solo museum exploration"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141719] via-[#141719]/50 to-transparent" />
                    <div className="relative h-full p-6 flex flex-col justify-between">
                      <span
                        className={cn(
                          'w-fit inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border',
                          quickGroup === 'solo'
                            ? 'bg-[#C9A45C] text-[#141719] border-[#C9A45C]'
                            : 'bg-[#141719]/75 text-[#E8DDC8] border-white/20',
                        )}
                      >
                        <User className="h-3.5 w-3.5" />
                        <span>{isAr ? 'رحلة فردية' : 'Solo Journey'}</span>
                      </span>
                      <div className="space-y-1">
                        <div className="font-display text-2xl sm:text-3xl text-[#E8DDC8]">
                          {isAr ? 'استكشف على إيقاعك' : 'Follow your own curiosity'}
                        </div>
                        <p className="text-xs sm:text-sm text-[#B49A76]">
                          {isAr
                            ? 'مسار شخصي مرن يناسب وقتك وشغفك وحدك.'
                            : 'A tailored path shaped purely around what moves you.'}
                        </p>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (quickGroup === 'solo') {
                        setQuickGroup('family');
                        setGroupDrafts(defaultDraftsFor('family', isAr));
                        setGroupVotes({});
                        setSkippedCards([]);
                      }
                    }}
                    data-testid="button-quick-family"
                    className={cn(
                      'group relative h-52 sm:h-60 rounded-3xl overflow-hidden border text-start transition-all',
                      quickGroup !== 'solo'
                        ? 'border-[#C9A45C] ring-2 ring-[#C9A45C]/40'
                        : 'border-white/12 hover:border-[#C9A45C]/50',
                    )}
                  >
                    <img
                      src={`${import.meta.env.BASE_URL}images/stop-khufu-boat.png`}
                      alt="Family and group museum exploration"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141719] via-[#141719]/50 to-transparent" />
                    <div className="relative h-full p-6 flex flex-col justify-between">
                      <span
                        className={cn(
                          'w-fit inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border',
                          quickGroup !== 'solo'
                            ? 'bg-[#C9A45C] text-[#141719] border-[#C9A45C]'
                            : 'bg-[#141719]/75 text-[#E8DDC8] border-white/20',
                        )}
                      >
                        <Users className="h-3.5 w-3.5" />
                        <span>{isAr ? 'رحلة معاً · عائلة أو أصحاب' : 'Together Journey'}</span>
                      </span>
                      <div className="space-y-1">
                        <div className="font-display text-2xl sm:text-3xl text-[#E8DDC8]">
                          {isAr ? 'شاشة واحدة.. لكل صوت مكان' : 'Shared & individual moments'}
                        </div>
                        <p className="text-xs sm:text-sm text-[#B49A76]">
                          {isAr
                            ? 'تصويت بصري ممتع معاً يجمع الكبار والأطفال في مغامرة واحدة.'
                            : 'Collaborative visual voting that balances adults and children in one trail.'}
                        </p>
                      </div>
                    </div>
                  </button>
                </div>

                {/* Contextual Group Members Strip (only when Together is selected) */}
                <AnimatePresence initial={false}>
                  {quickGroup !== 'solo' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                      data-testid="card-group-builder"
                    >
                      <div className="rounded-3xl bg-[#141719]/92 border border-[#C9A45C]/30 p-5 space-y-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-[#C9A45C] flex items-center gap-1.5">
                              <Users className="h-3.5 w-3.5" />
                              {t('ux.whosComing')}
                            </span>
                            <div className="inline-flex rounded-full bg-white/[0.04] p-0.5 border border-white/10">
                              {(
                                [
                                  { id: 'family', en: 'Family', ar: 'عائلة' },
                                  { id: 'adults', en: 'Friends', ar: 'أصحاب' },
                                ] as const
                              ).map((preset) => (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() => {
                                    setQuickGroup(preset.id);
                                    setGroupDrafts(defaultDraftsFor(preset.id, isAr));
                                    setGroupVotes({});
                                    setSkippedCards([]);
                                  }}
                                  className={cn(
                                    'rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors',
                                    quickGroup === preset.id
                                      ? 'bg-[#C9A45C] text-[#141719]'
                                      : 'text-[#B49A76] hover:text-[#E8DDC8]',
                                  )}
                                >
                                  {isAr ? preset.ar : preset.en}
                                </button>
                              ))}
                            </div>
                          </div>

                          {groupDrafts.length < 6 && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextIdx = groupDrafts.length + 1;
                                const nextAvatar = VOTING_AVATARS[(nextIdx - 1) % VOTING_AVATARS.length].id;
                                setGroupDrafts((prev) => [
                                  ...prev,
                                  {
                                    id: `m-${Date.now()}`,
                                    name: isAr ? `زائر ${nextIdx}` : `Guest ${nextIdx}`,
                                    ageGroup: 'adult',
                                    avatarId: nextAvatar,
                                  },
                                ]);
                              }}
                              data-testid="button-add-group-person"
                              className="inline-flex items-center gap-1 rounded-full bg-[#C9A45C]/15 hover:bg-[#C9A45C]/25 border border-[#C9A45C]/35 px-3 py-1 text-xs font-medium text-[#E8DDC8] transition-colors"
                            >
                              <Plus className="h-3 w-3 text-[#C9A45C]" />
                              <span>{t('ux.addPerson').replace(/^\+\s*/, '')}</span>
                            </button>
                          )}
                        </div>

                        <div className="grid sm:grid-cols-2 gap-2.5">
                          {groupDrafts.map((member, idx) => {
                            const av = getAvatarSpec(member.avatarId, idx);
                            const initial = (member.name.trim() || `G${idx + 1}`).slice(0, 1).toUpperCase();
                            return (
                              <div
                                key={member.id}
                                data-testid={`group-member-row-${idx}`}
                                className="flex items-center gap-2 rounded-2xl bg-white/[0.04] border border-white/10 p-2.5"
                              >
                                <button
                                  type="button"
                                  title={isAr ? 'تبديل لون الرمز' : 'Switch avatar color'}
                                  onClick={() => {
                                    const curAvIdx = VOTING_AVATARS.findIndex((a) => a.id === member.avatarId);
                                    const nextAv = VOTING_AVATARS[(curAvIdx + 1) % VOTING_AVATARS.length].id;
                                    setGroupDrafts((prev) =>
                                      prev.map((m) => (m.id === member.id ? { ...m, avatarId: nextAv } : m)),
                                    );
                                  }}
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold border border-white/20"
                                  style={{ backgroundColor: av.bg, color: av.text }}
                                >
                                  {initial}
                                </button>
                                <input
                                  type="text"
                                  value={member.name}
                                  onChange={(e) =>
                                    setGroupDrafts((prev) =>
                                      prev.map((m) => (m.id === member.id ? { ...m, name: e.target.value } : m)),
                                    )
                                  }
                                  placeholder={isAr ? `الاسم ${idx + 1}` : `Name ${idx + 1}`}
                                  aria-label={isAr ? 'الاسم' : 'Member name'}
                                  className="flex-1 min-w-0 rounded-lg bg-[#0F1214] border border-white/12 px-2.5 py-1.5 text-xs text-[#E8DDC8] focus:outline-none focus:border-[#C9A45C]"
                                />
                                <div className="flex items-center gap-1 shrink-0">
                                  {(['adult', 'child'] as const).map((ag) => (
                                    <button
                                      key={ag}
                                      type="button"
                                      onClick={() =>
                                        setGroupDrafts((prev) =>
                                          prev.map((m) => (m.id === member.id ? { ...m, ageGroup: ag } : m)),
                                        )
                                      }
                                      className={cn(
                                        'rounded-full px-2 py-0.5 text-[10px] font-medium border transition-colors',
                                        member.ageGroup === ag
                                          ? 'bg-[#C9A45C] text-[#141719] border-[#C9A45C]'
                                          : 'bg-transparent text-[#B49A76] border-white/15',
                                      )}
                                    >
                                      {ag === 'adult' ? t('ux.ageAdult') : t('ux.ageChild')}
                                    </button>
                                  ))}
                                </div>
                                {groupDrafts.length > 2 && (
                                  <button
                                    type="button"
                                    aria-label="Remove person"
                                    onClick={() => {
                                      setGroupDrafts((prev) => prev.filter((m) => m.id !== member.id));
                                      setGroupVotes((prev) => removeMemberFromVotes(prev, member.id));
                                    }}
                                    className="p-1 rounded-full text-white/45 hover:text-white"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Duration Bar + Continue CTA */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#B49A76] shrink-0">
                      <Clock className="h-3.5 w-3.5 text-[#C9A45C]" />
                      <span>{isAr ? 'مدة الزيارة:' : 'Time:'}</span>
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {DURATION_OPTIONS.map((d) => {
                        const active = quickMinutes === d.minutes;
                        return (
                          <button
                            key={d.minutes}
                            type="button"
                            onClick={() => setQuickMinutes(d.minutes)}
                            className={cn(
                              'rounded-full px-4 py-2 text-xs font-semibold border transition-all',
                              active
                                ? 'bg-[#174A48] text-[#E8DDC8] border-[#C9A45C]'
                                : 'bg-[#141719]/80 border-white/12 text-[#B49A76] hover:border-[#C9A45C]/45',
                            )}
                          >
                            {isAr ? d.ar : d.en}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPairIdx(0);
                      setWizardStep(3);
                    }}
                    data-testid="button-wizard-next-2"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C9A45C] text-[#141719] px-8 py-3.5 text-sm font-bold hover:bg-[#D8B46C] active:scale-[0.98] transition-all shrink-0"
                  >
                    <span>
                      {isGroupWizard
                        ? isAr
                          ? 'ابدأ التصويت البصري معاً'
                          : 'Start Visual Voting Together'
                        : isAr
                          ? 'اكتشف بصمتك البصرية'
                          : 'Shape Your Visual DNA'}
                    </span>
                    <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* ============================================================
                STAGE 3: SOLO VISUAL DNA OR MOSAIC TOGETHER VOTING
                ============================================================ */}
            {wizardStep === 3 && (
              <motion.div
                key="stage-dna"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35 }}
                className="w-full max-w-3xl mx-auto rounded-3xl bg-[#141719]/92 border border-[#C9A45C]/30 p-5 sm:p-7"
                data-testid="wizard-step-3"
              >
                {isGroupWizard ? (
                  <MosaicTogetherVoting
                    members={groupDrafts}
                    initialVotes={groupVotes}
                    initialSkipped={skippedCards}
                    isSubmitting={gen.isPending}
                    onBackToSetup={() => setWizardStep(2)}
                    onComplete={(finalVotes, finalSkipped) => {
                      setGroupVotes(finalVotes);
                      setSkippedCards(finalSkipped);
                      launchJourney(vector, finalVotes, finalSkipped);
                    }}
                  />
                ) : (
                  <div className="space-y-5">
                    <div className="flex items-baseline justify-between gap-3">
                      <div>
                        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#C9A45C]">
                          {isAr ? 'البصمة البصرية الفردية' : 'Your Visual DNA'}
                        </div>
                        <h2 className="font-display text-2xl sm:text-3xl text-[#E8DDC8] mt-0.5">
                          {isAr ? currentPair.promptAr : currentPair.promptEn}
                        </h2>
                      </div>
                      <span className="font-mono text-xs text-[#C9A45C] shrink-0" dir="ltr">
                        {pairIdx + 1} / {QUICK_VISUAL_PAIRS.length}
                      </span>
                    </div>

                    {/* Emerging Visual DNA strip */}
                    <div className="grid grid-cols-6 gap-2" aria-label="Emerging Visual DNA">
                      {DIMS.map((d) => {
                        const val = Math.round(vector[d.key] * 100);
                        return (
                          <div key={d.key} className="space-y-1">
                            <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                              <motion.div
                                className="h-full rounded-full bg-[#C9A45C]"
                                animate={{ width: `${val}%` }}
                                transition={{ duration: 0.35 }}
                              />
                            </div>
                            <div className="text-[9px] text-center text-[#B49A76] truncate">
                              {isAr ? d.ar : d.short}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      {[currentPair.left, currentPair.right].map((choice, idx) => (
                        <motion.button
                          key={`${pairIdx}-${choice.titleEn}`}
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleVisualPick(choice.boost)}
                          data-testid={`visual-choice-${pairIdx}-${idx}`}
                          className="group relative h-56 sm:h-72 rounded-2xl overflow-hidden border border-[#C9A45C]/30 hover:border-[#C9A45C] text-start transition-colors"
                        >
                          <img
                            src={`${import.meta.env.BASE_URL}${choice.img}`}
                            alt={choice.titleEn}
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#141719] via-[#141719]/30 to-transparent" />
                          <div className="absolute bottom-4 inset-x-4">
                            <div className="font-display text-xl sm:text-2xl text-[#E8DDC8] leading-snug">
                              {isAr ? choice.titleAr : choice.titleEn}
                            </div>
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* ============================================================
                STAGE 4: TANGIBLE MOSAIC ASSEMBLY SEQUENCE
                ============================================================ */}
            {wizardStep === 4 && (
              <motion.div
                key="stage-assembly"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
              >
                <MosaicAssemblyReveal
                  journey={assembledJourney}
                  onEnterJourney={() => {
                    if (assembledJourney) nav(`/journey/${assembledJourney.id}`);
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* SCROLL-DRIVEN 3-ACT EDITORIAL MUSEUM STORY (ONLY ON LANDING) */}
      {wizardStep === 0 && (
        <section className="mx-auto w-full max-w-6xl px-5 py-16">
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                img: 'images/stop-grand-hall-ramses.png',
                eyebrowEn: '01 · Ticket to Gallery',
                eyebrowAr: '٠١ · من التذكرة للقاعة',
                titleEn: 'Enter without friction',
                titleAr: 'دخول بلا أي عوائق',
                descEn: 'No app store, no login. Start at your exact entrance gate and step straight into the Grand Hall.',
                descAr: 'بدون تحميل أو تسجيل. تبدأ من بوابتك الصحيحة مباشرة نحو البهو العظيم.',
              },
              {
                img: 'images/stop-khufu-boat.png',
                eyebrowEn: '02 · Mosaic Together',
                eyebrowAr: '٠٢ · فسيفساء معاً',
                titleEn: 'One screen, every voice',
                titleAr: 'شاشة واحدة، لكل صوت مكان',
                descEn: 'Families vote visually together so every adult and child gets their own personalized moments.',
                descAr: 'تصوّت العائلة بصرياً معاً ليحصل كل فرد على لحظاته الخاصة في رحلة واحدة.',
              },
              {
                img: 'images/stop-giza-window.png',
                eyebrowEn: '03 · Living Companion',
                eyebrowAr: '٠٣ · رفيق حي يتكيّف',
                titleEn: 'Evolves as you walk',
                titleAr: 'يتطوّر مع كل خطوة',
                descEn: 'Eyes-up discoveries, calm crowd detours, and gentle rest pauses shaped around your real energy.',
                descAr: 'اكتشافات ترفع عينيك للأثر، وتحويلات هادئة عند الزحام أو التعب.',
              },
            ].map((act, i) => (
              <motion.article
                key={act.eyebrowEn}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45, delay: i * 0.08 }}
                className="group rounded-3xl overflow-hidden bg-[#191D20] border border-[#C9A45C]/20 flex flex-col"
              >
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={`${import.meta.env.BASE_URL}${act.img}`}
                    alt={isAr ? act.titleAr : act.titleEn}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#191D20] via-transparent to-transparent" />
                </div>
                <div className="p-6 space-y-2 flex-1">
                  <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#C9A45C]">
                    {isAr ? act.eyebrowAr : act.eyebrowEn}
                  </div>
                  <h2 className="font-display text-2xl text-[#E8DDC8]">
                    {isAr ? act.titleAr : act.titleEn}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#B49A76] leading-relaxed">
                    {isAr ? act.descAr : act.descEn}
                  </p>
                </div>
              </motion.article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
