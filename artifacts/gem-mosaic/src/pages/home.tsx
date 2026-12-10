import { useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  ArrowLeft,
  User,
  Users,
  Baby,
  Compass,
  Sparkles,
  Car,
  Bus,
  Utensils,
  Crown,
  Copy,
  Check,
  Navigation,
  Ticket,
  Plus,
  X,
} from 'lucide-react';
import { useGenerateJourney } from '@workspace/api-client-react';
import type { DnaVector } from '@workspace/api-client-react';
import { cacheJourney, DIMS, setSession } from '@/lib/gem';
import {
  resolveFrontendGate,
  type AccessGateId,
} from '@/lib/accessGates';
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
import { MosaicTogetherVoting } from '@/components/mosaic-together-voting';

type QuickGroup = 'solo' | 'family' | 'adults';
type ArrivalTransportId = 'uber' | 'car' | 'bus' | 'dining' | 'vip';

function defaultDraftsFor(group: QuickGroup, isAr: boolean): VotingMember[] {
  if (group === 'family') {
    return [
      { id: 'm1', name: isAr ? 'الأب / الأم' : 'John', ageGroup: 'adult', avatarId: VOTING_AVATARS[0].id },
      { id: 'm2', name: isAr ? 'الشريك' : 'Sarah', ageGroup: 'adult', avatarId: VOTING_AVATARS[1].id },
      { id: 'm3', name: isAr ? 'الطفل ١' : 'Adam', ageGroup: 'child', avatarId: VOTING_AVATARS[2].id },
      { id: 'm4', name: isAr ? 'الطفل ٢' : 'Emma', ageGroup: 'child', avatarId: VOTING_AVATARS[3].id },
    ];
  }
  return [
    { id: 'm1', name: isAr ? 'أنت' : 'You', ageGroup: 'adult', avatarId: VOTING_AVATARS[0].id },
    { id: 'm2', name: isAr ? 'صديقك' : 'Friend', ageGroup: 'adult', avatarId: VOTING_AVATARS[1].id },
  ];
}

const ARRIVAL_OPTIONS: {
  id: ArrivalTransportId;
  gateId: AccessGateId;
  labelEn: string;
  labelAr: string;
  noteEn: string;
  noteAr: string;
  driverEn: string;
  driverAr: string;
}[] = [
  {
    id: 'uber',
    gateId: 'gate-2',
    labelEn: 'Uber',
    labelAr: 'أوبر',
    noteEn: 'saves ~12 min walking',
    noteAr: 'توفّر ~١٢ دقيقة مشياً',
    driverEn: 'Drop-off: Grand Egyptian Museum — Gate 2 (Uber & Visitor Drop-off)',
    driverAr: 'نقطة النزول: المتحف المصري الكبير — بوابة ٢ (أوبر وتوصيل الزوار)',
  },
  {
    id: 'car',
    gateId: 'gate-3-4',
    labelEn: 'My Car',
    labelAr: 'سيارتي',
    noteEn: 'East visitor parking (P1)',
    noteAr: 'موقف الزوار الشرقي (P1)',
    driverEn: 'Parking: Grand Egyptian Museum — Gates 3 & 4 (EGOTH 1 / P1)',
    driverAr: 'الموقف: المتحف المصري الكبير — بوابتي ٣ و٤ (موقف إيجوث ١)',
  },
  {
    id: 'bus',
    gateId: 'zone-10',
    labelEn: 'Tour Bus',
    labelAr: 'حافلة سياحية',
    noteEn: 'direct via The Village & Glass Court',
    noteAr: 'مباشرة عبر القرية والساحة الزجاجية',
    driverEn: 'Coach Drop-off: Grand Egyptian Museum — Zone 10 (Bus Pick-up / The Village)',
    driverAr: 'الحافلات: المتحف المصري الكبير — منطقة ١٠ (الحافلات والقرية)',
  },
  {
    id: 'dining',
    gateId: 'gate-7',
    labelEn: 'Dining / Evening',
    labelAr: 'المطاعم / المساء',
    noteEn: '2 min to Giza-view Fine Dining',
    noteAr: 'دقيقتان إلى المطاعم بإطلالة الجيزة',
    driverEn: 'Drop-off: Grand Egyptian Museum — Gate 7 (Fine Dining South Access)',
    driverAr: 'نقطة النزول: المتحف المصري الكبير — بوابة ٧ (مدخل المطاعم الجنوبي)',
  },
  {
    id: 'vip',
    gateId: 'gate-9',
    labelEn: 'Event / VIP',
    labelAr: 'فعالية / VIP',
    noteEn: 'Art Cairo, GEM Talks & RiseUp',
    noteAr: 'آرت كايرو وحوارات المتحف ورايز أب',
    driverEn: 'Drop-off: Grand Egyptian Museum — Gate 9 (VIP & Events Entrance)',
    driverAr: 'نقطة النزول: المتحف المصري الكبير — بوابة ٩ (الفعاليات وكبار الشخصيات)',
  },
];

const DURATION_OPTIONS = [
  { minutes: 120, en: '2 Hours', ar: 'ساعتان' },
  { minutes: 240, en: 'Half Day', ar: 'نصف يوم' },
  { minutes: 360, en: 'Full Day', ar: 'يوم كامل' },
];

interface VisualPair {
  id: string;
  left: { titleEn: string; titleAr: string; img: string; boost: Partial<DnaVector> };
  right: { titleEn: string; titleAr: string; img: string; boost: Partial<DnaVector> };
}

/** 4 fast, uncluttered visual pair cards — zero jargon! */
const QUICK_VISUAL_PAIRS: VisualPair[] = [
  {
    id: 'scale-vs-detail',
    left: {
      titleEn: 'Towering Statues',
      titleAr: 'تماثيل شاهقة',
      img: 'images/stop-grand-hall-ramses.png',
      boost: { monumentality: 0.24, powerRoyalty: 0.14 },
    },
    right: {
      titleEn: 'Intricate Gold Craft',
      titleAr: 'تفاصيل ذهبية دقيقة',
      img: 'images/stop-tutankhamun.png',
      boost: { artisticDetail: 0.24, powerRoyalty: 0.14 },
    },
  },
  {
    id: 'engineering-vs-human',
    left: {
      titleEn: 'Ancient Engineering',
      titleAr: 'عبقرية الهندسة',
      img: 'images/stop-khufu-boat.png',
      boost: { engineeringInnovation: 0.26, monumentality: 0.1 },
    },
    right: {
      titleEn: 'Everyday Life & Letters',
      titleAr: 'حياة الناس اليومية',
      img: 'images/stop-daily-life.png',
      boost: { humanStories: 0.26, artisticDetail: 0.1 },
    },
  },
  {
    id: 'mystery-vs-views',
    left: {
      titleEn: 'Hidden Tombs & Secrets',
      titleAr: 'أسرار المقابر والرموز',
      img: 'images/stop-senet-mystery.png',
      boost: { mystery: 0.26, artisticDetail: 0.1 },
    },
    right: {
      titleEn: 'Pyramids & Open Views',
      titleAr: 'إطلالة الأهرامات',
      img: 'images/stop-giza-window.png',
      boost: { monumentality: 0.22, humanStories: 0.12 },
    },
  },
  {
    id: 'hands-on-vs-science',
    left: {
      titleEn: 'Hands-On & Stories',
      titleAr: 'تجارب وورش حية',
      img: 'images/stop-children-museum.png',
      boost: { humanStories: 0.22, artisticDetail: 0.14 },
    },
    right: {
      titleEn: 'Live Conservation Labs',
      titleAr: 'معامل الترميم الحية',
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

  // 0 = Cinematic Museum Entrance, 1 = Arrival Gate, 2 = Solo or Group, 3 = Visual DNA / Mosaic Together
  const [wizardStep, setWizardStep] = useState<0 | 1 | 2 | 3>(0);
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
    [transportId]
  );
  const selectedGate = useMemo(() => resolveFrontendGate(selectedTransport.gateId), [selectedTransport]);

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
    votedSkipped: string[] = []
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
          nav(`/journey/${journey.id}`);
        },
        onError: () => {
          nav('/discover');
        },
      }
    );
  };

  const isGroupWizard = quickGroup !== 'solo';
  const totalStep3Turns = QUICK_VISUAL_PAIRS.length;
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

  return (
    <div className="min-h-[calc(100dvh-64px)] bg-[#0B0D12] text-[#F6F1E7] flex flex-col">
      {/* CINEMATIC MUSEUM ENTRANCE HERO OR FLUID 3-STEP ONBOARDING */}
      <section
        ref={heroRef}
        className="relative min-h-[calc(100dvh-64px)] flex items-center justify-center px-5 py-12 md:py-16 overflow-hidden"
      >
        <motion.div
          style={{ y: heroImageY, scale: heroImageScale }}
          className="absolute inset-0 pointer-events-none"
        >
          <img
            src={`${import.meta.env.BASE_URL}images/gem-aerial-hero.png`}
            alt="Grand Egyptian Museum facing the Pyramids of Giza"
            className="h-full w-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B0D12]/60 via-[#0B0D12]/68 to-[#0B0D12]" />
        </motion.div>

        {/* Subtle geometric GEM mosaic fragments inspired by the alabaster facade */}
        {!prefersReducedMotion && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
            <motion.svg
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.14, y: [0, -10, 0] }}
              transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute top-12 end-[8%] w-40 h-40 text-[#C8A25A]"
              viewBox="0 0 120 120"
              fill="none"
            >
              <polygon points="60,8 112,102 8,102" stroke="currentColor" strokeWidth="1" />
              <polygon points="60,34 86,82 34,82" stroke="currentColor" strokeWidth="0.7" fill="currentColor" fillOpacity="0.08" />
            </motion.svg>
            <motion.svg
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.1, y: [0, 12, 0] }}
              transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute bottom-20 start-[6%] w-32 h-32 text-[#C8A25A]"
              viewBox="0 0 120 120"
              fill="none"
            >
              <polygon points="60,12 108,98 12,98" stroke="currentColor" strokeWidth="1" />
            </motion.svg>
          </div>
        )}

        <div className="relative z-10 w-full max-w-xl mx-auto">
          <AnimatePresence mode="wait">
            {wizardStep === 0 && (
              <motion.div
                key="hero-calm"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="text-center space-y-7"
              >
                {ticketEntry.fromTicket ? (
                  <div
                    data-testid="banner-ticket-recognized"
                    className="inline-flex items-center gap-2 rounded-full bg-[#C8A25A]/15 border border-[#C8A25A]/55 px-4 py-1.5 text-xs text-[#F5DC9B]"
                  >
                    <Ticket className="h-3.5 w-3.5 text-[#C8A25A]" />
                    <span>
                      {isAr
                        ? ticketEntry.ticketType === 'digital'
                          ? 'تم التعرف على تذكرتك الرقمية · مرحباً بك في المتحف'
                          : 'تم مسح تذكرة المتحف المصري الكبير · مرحباً بك'
                        : ticketEntry.ticketType === 'digital'
                          ? 'GEM Digital Ticket Recognized · Ready Before Arrival'
                          : 'GEM Ticket Scanned · Welcome to the Museum'}
                    </span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#0B0D12]/70 border border-[#C8A25A]/30 px-4 py-1.5 text-xs tracking-wide text-[#E7D4B0]">
                    <Sparkles className="h-3.5 w-3.5 text-[#C8A25A]" />
                    <span>{isAr ? 'المتحف المصري الكبير · الجيزة' : 'Grand Egyptian Museum · Giza'}</span>
                  </div>
                )}

                <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-light leading-[1.06] text-[#F6F1E7] tracking-tight">
                  {isAr ? (
                    <>
                      رحلة{' '}
                      <span className="font-semibold text-[#D8B46C]">تتطوّر معك.</span>
                    </>
                  ) : (
                    <>
                      A Journey That{' '}
                      <span className="font-semibold text-[#D8B46C]">Evolves With You.</span>
                    </>
                  )}
                </h1>

                <p className="text-base sm:text-lg text-[#D9CFC0]/85 max-w-md mx-auto leading-relaxed">
                  {isAr
                    ? 'من تذكرتك مباشرة إلى قلب المتحف — دليل حي يلتقط فضولك، يجمع العائلة، وينحني بهدوء مع خطواتك.'
                    : 'From your museum ticket straight into the galleries — a living companion shaped around what moves you.'}
                </p>

                <div className="pt-2 flex flex-col items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => setWizardStep(ticketEntry.fromTicket ? 2 : 1)}
                    data-testid="button-plan-my-visit"
                    className="w-full sm:w-auto min-w-[260px] inline-flex items-center justify-center gap-2.5 rounded-full bg-[#C8A25A] text-[#0B0D12] px-8 py-4 text-base font-bold shadow-[0_14px_38px_rgba(200,162,90,0.34)] hover:bg-[#D8B46C] active:scale-[0.98] transition-all"
                  >
                    <span>{isAr ? 'ابدأ رحلتك' : 'Start Your Journey'}</span>
                    <ArrowRight className="h-5 w-5 rtl:rotate-180" />
                  </button>

                  {last && (
                    <Link
                      href={`/journey/${last}`}
                      data-testid="link-resume-journey"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#C8A25A]/35 bg-[#0B0D12]/60 px-4 py-2 text-xs text-[#E7D4B0] hover:border-[#C8A25A] hover:text-white font-medium transition-colors"
                    >
                      <Compass className="h-3.5 w-3.5 text-[#C8A25A]" /> {t('home.resume')}
                    </Link>
                  )}
                </div>
              </motion.div>
            )}

            {wizardStep > 0 && (
              <motion.div
                key={`step-${wizardStep}`}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                data-testid={`wizard-step-${wizardStep}`}
                className="rounded-3xl bg-[#111520]/95 backdrop-blur-2xl border border-[#D4AF37]/35 p-6 sm:p-8 shadow-2xl space-y-6"
              >
                {/* Clean 1 • 2 • 3 Progress Dots */}
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      if (wizardStep === 3 && pairIdx > 0) {
                        setPairIdx(pairIdx - 1);
                      } else {
                        setWizardStep((wizardStep - 1) as 0 | 1 | 2);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-xs text-[#F6F1E7]/70 hover:text-white"
                  >
                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
                    {isAr ? 'رجوع' : 'Back'}
                  </button>

                  <div className="flex items-center gap-2" aria-label={`Step ${wizardStep} of 3`}>
                    {[1, 2, 3].map((n) => (
                      <span
                        key={n}
                        className={cn(
                          'h-2 rounded-full transition-all',
                          n === wizardStep
                            ? 'w-7 bg-[#E87722]'
                            : n < wizardStep
                              ? 'w-2 bg-[#D4AF37]'
                              : 'w-2 bg-white/20'
                        )}
                      />
                    ))}
                  </div>

                  <span className="font-mono text-xs text-[#F2D06B]">
                    {wizardStep} / 3
                  </span>
                </div>

                {/* STEP 1: HOW ARE YOU GETTING HERE? */}
                {wizardStep === 1 && (
                  <div className="space-y-5">
                    <h2 className="font-display text-3xl text-[#F6F1E7]">
                      {t('ux.howGettingHere')}
                    </h2>

                    <div className="flex flex-wrap gap-2">
                      {ARRIVAL_OPTIONS.map((opt) => {
                        const active = transportId === opt.id;
                        const Icon =
                          opt.id === 'uber'
                            ? Navigation
                            : opt.id === 'car'
                              ? Car
                              : opt.id === 'bus'
                                ? Bus
                                : opt.id === 'dining'
                                  ? Utensils
                                  : Crown;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setTransportId(opt.id)}
                            data-testid={`transport-chip-${opt.id}`}
                            className={cn(
                              'inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold border transition-all active:scale-95',
                              active
                                ? 'bg-[#E87722] text-[#0B0D12] border-[#FFB37A] shadow-lg'
                                : 'bg-white/[0.04] text-[#F6F1E7]/85 border-white/15 hover:border-[#D4AF37]/60'
                            )}
                          >
                            <Icon className="h-4 w-4" />
                            <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Simple, reassuring 1-line Gate card + small Copy for driver */}
                    <div
                      data-testid="card-pre-arrival-gate-pass"
                      className="rounded-2xl bg-[#0B0D12] border border-[#D4AF37]/35 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="text-sm text-[#F6F1E7]">
                        <span className="text-[#F6F1E7]/70">{t('ux.bestEntrance')} </span>
                        <strong className="text-[#F2D06B]">
                          {isAr ? selectedGate.gateNumberAr : selectedGate.gateNumberEn}
                        </strong>
                        <span className="text-[#F6F1E7]/70">
                          {' '}
                          ({isAr ? selectedTransport.noteAr : selectedTransport.noteEn})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={copyDriverNote}
                        data-testid="button-copy-driver-instructions"
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-medium text-[#F2D06B] transition-colors"
                      >
                        {driverCopied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{driverCopied ? (isAr ? 'تم النسخ' : 'Copied') : t('ux.copyForDriver')}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setWizardStep(2)}
                      data-testid="button-wizard-next-1"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E87722] to-[#D4AF37] text-[#0B0D12] py-3.5 text-sm font-bold hover:brightness-105 active:scale-[0.99] transition-all"
                    >
                      <span>{isAr ? 'التالي' : 'Next'}</span>
                      <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                    </button>
                  </div>
                )}

                {/* STEP 2: WHO'S VISITING & HOW LONG? */}
                {wizardStep === 2 && (
                  <div className="space-y-6">
                    <h2 className="font-display text-3xl text-[#F6F1E7]">
                      {t('ux.whoAndHowLong')}
                    </h2>

                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          { id: 'solo', icon: User, en: 'Just Me', ar: 'وحدي' },
                          { id: 'family', icon: Baby, en: 'Family', ar: 'عائلة' },
                          { id: 'adults', icon: Users, en: 'Friends', ar: 'أصدقاء' },
                        ] as const
                      ).map((g) => {
                        const Icon = g.icon;
                        const active = quickGroup === g.id;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => {
                              setQuickGroup(g.id);
                              if (g.id !== 'solo') {
                                setGroupDrafts(defaultDraftsFor(g.id, isAr));
                                setGroupVotes({});
                                setSkippedCards([]);
                              }
                            }}
                            data-testid={`button-quick-${g.id}`}
                            className={cn(
                              'rounded-2xl py-4 px-2 text-sm font-semibold border flex flex-col items-center gap-2 transition-all active:scale-95',
                              active
                                ? 'bg-[#D4AF37] text-[#0B0D12] border-[#F2D06B]'
                                : 'bg-white/[0.04] border-white/15 text-[#F6F1E7]/85 hover:bg-white/[0.08]'
                            )}
                          >
                            <Icon className="h-5 w-5" />
                            <span>{isAr ? g.ar : g.en}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* LIGHTWEIGHT "WHO'S COMING?" GROUP BUILDER (Groups Only — Hidden for Solo!) */}
                    <AnimatePresence initial={false}>
                      {quickGroup !== 'solo' && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                          data-testid="card-group-builder"
                        >
                          <div className="rounded-2xl bg-[#0B0D12]/80 border border-[#D4AF37]/30 p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-[#F2D06B] flex items-center gap-1.5">
                                <Users className="h-3.5 w-3.5" />
                                {t('ux.whosComing')}
                              </span>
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
                                  className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-medium text-[#F2D06B] transition-colors"
                                >
                                  <Plus className="h-3 w-3" />
                                  <span>{t('ux.addPerson').replace(/^\+\s*/, '')}</span>
                                </button>
                              )}
                            </div>

                            <div className="space-y-2">
                              {groupDrafts.map((member, idx) => {
                                const av = getAvatarSpec(member.avatarId, idx);
                                const initial = (member.name.trim() || `G${idx + 1}`).slice(0, 1).toUpperCase();
                                return (
                                  <div
                                    key={member.id}
                                    data-testid={`group-member-row-${idx}`}
                                    className="rounded-xl bg-white/[0.04] border border-white/10 p-2.5"
                                  >
                                    <div className="flex items-center gap-2">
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
                                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold border border-white/20 transition-transform active:scale-95"
                                        style={{ backgroundColor: av.bg, color: av.text }}
                                      >
                                        {initial}
                                      </button>
                                      <input
                                        type="text"
                                        value={member.name}
                                        onChange={(e) =>
                                          setGroupDrafts((prev) =>
                                            prev.map((m) => (m.id === member.id ? { ...m, name: e.target.value } : m))
                                          )
                                        }
                                        placeholder={isAr ? `الاسم ${idx + 1}` : `Name ${idx + 1}`}
                                        aria-label={isAr ? 'الاسم' : 'Member name'}
                                        className="flex-1 min-w-0 rounded-lg bg-[#0B0D12] border border-white/15 px-2.5 py-1 text-xs text-[#F6F1E7] focus:outline-none focus:border-[#D4AF37]"
                                      />
                                      <div className="flex items-center gap-1 shrink-0">
                                        {(['adult', 'teen', 'child'] as const).map((ag) => (
                                          <button
                                            key={ag}
                                            type="button"
                                            onClick={() =>
                                              setGroupDrafts((prev) =>
                                                prev.map((m) => (m.id === member.id ? { ...m, ageGroup: ag } : m))
                                              )
                                            }
                                            className={cn(
                                              'rounded-full px-2 py-0.5 text-[10px] font-medium border transition-colors',
                                              member.ageGroup === ag
                                                ? 'bg-[#D4AF37] text-[#0B0D12] border-[#F2D06B]'
                                                : 'bg-transparent text-[#F6F1E7]/70 border-white/15 hover:border-white/30'
                                            )}
                                          >
                                            {ag === 'adult' ? t('ux.ageAdult') : ag === 'teen' ? t('ux.ageTeen') : t('ux.ageChild')}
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
                                          className="p-1 rounded-full text-white/50 hover:text-white hover:bg-white/10"
                                        >
                                          <X className="h-3.5 w-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="grid grid-cols-3 gap-2.5">
                      {DURATION_OPTIONS.map((d) => {
                        const active = quickMinutes === d.minutes;
                        return (
                          <button
                            key={d.minutes}
                            type="button"
                            onClick={() => setQuickMinutes(d.minutes)}
                            className={cn(
                              'rounded-2xl py-3.5 text-sm font-semibold border transition-all active:scale-95',
                              active
                                ? 'bg-[#E87722] text-[#0B0D12] border-[#FFB37A]'
                                : 'bg-white/[0.04] border-white/15 text-[#F6F1E7]/80 hover:bg-white/[0.08]'
                            )}
                          >
                            {isAr ? d.ar : d.en}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setPairIdx(0);
                        setWizardStep(3);
                      }}
                      data-testid="button-wizard-next-2"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E87722] to-[#D4AF37] text-[#0B0D12] py-3.5 text-sm font-bold hover:brightness-105 active:scale-[0.99] transition-all"
                    >
                      <span>{isAr ? 'التالي' : 'Next'}</span>
                      <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                    </button>
                  </div>
                )}

                {/* STEP 3: SOLO = 4 VISUAL PICKS | GROUP = MOSAIC TOGETHER — VISUAL VOTING */}
                {wizardStep === 3 && (
                  <div className="space-y-5">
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
                      <>
                        <div className="flex items-baseline justify-between gap-3">
                          <h2 className="font-display text-2xl sm:text-3xl text-[#F6F1E7]">
                            {t('ux.pickWhatCatchesEye')}
                          </h2>
                          <span className="font-mono text-xs text-[#F2D06B] shrink-0 whitespace-nowrap">
                            {pairIdx + 1} / {totalStep3Turns}
                          </span>
                        </div>

                        {gen.isPending ? (
                          <div className="py-14 flex flex-col items-center justify-center gap-4 text-[#E7D4B0]">
                            <motion.svg
                              animate={prefersReducedMotion ? undefined : { rotate: 360 }}
                              transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                              width="56"
                              height="56"
                              viewBox="0 0 64 64"
                              fill="none"
                            >
                              <polygon points="32,6 58,54 6,54" stroke="#C8A25A" strokeWidth="1.8" fill="rgba(200,162,90,0.12)" />
                              <polygon points="32,20 45,46 19,46" stroke="#F5DC9B" strokeWidth="1.2" fill="rgba(200,162,90,0.35)" />
                            </motion.svg>
                            <div className="text-center space-y-1">
                              <p className="font-display text-xl text-[#F6F1E7]">
                                {isAr ? 'نشكّل رحلتك داخل المتحف...' : 'Constructing your museum journey…'}
                              </p>
                              <p className="text-xs text-[#B8AC99]">
                                {isAr ? 'نرتّب القاعات والاتجاهات حسب فضولك' : 'Weaving galleries, pacing, and stories around your curiosity'}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {/* Subtle emerging Visual DNA construction strip */}
                            <div className="grid grid-cols-6 gap-1.5" aria-label="Emerging Visual DNA">
                              {DIMS.map((d) => {
                                const val = Math.round(vector[d.key] * 100);
                                return (
                                  <div key={d.key} className="space-y-1">
                                    <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                                      <motion.div
                                        className="h-full rounded-full bg-[#C8A25A]"
                                        animate={{ width: `${val}%` }}
                                        transition={{ duration: 0.35 }}
                                      />
                                    </div>
                                    <div className="text-[9px] text-center text-[#B8AC99] truncate">
                                      {isAr ? d.ar : d.short}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="grid grid-cols-2 gap-3.5">
                              {[currentPair.left, currentPair.right].map((choice, idx) => (
                                <motion.button
                                  key={`${pairIdx}-${choice.titleEn}`}
                                  type="button"
                                  whileTap={{ scale: 0.97 }}
                                  onClick={() => handleVisualPick(choice.boost)}
                                  data-testid={`visual-choice-${pairIdx}-${idx}`}
                                  className="group relative h-52 sm:h-60 rounded-2xl overflow-hidden border border-[#C8A25A]/35 hover:border-[#F5DC9B] text-start transition-colors"
                                >
                                  <img
                                    src={`${import.meta.env.BASE_URL}${choice.img}`}
                                    alt={choice.titleEn}
                                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/35 to-transparent" />
                                  <div className="absolute bottom-3.5 inset-x-3.5">
                                    <div className="font-display text-lg sm:text-xl text-[#F6F1E7] leading-snug">
                                      {isAr ? choice.titleAr : choice.titleEn}
                                    </div>
                                  </div>
                                </motion.button>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* SCROLL-DRIVEN 3-ACT EDITORIAL MUSEUM STORY (ONLY ON LANDING HERO) */}
      {wizardStep === 0 && (
        <section className="mx-auto w-full max-w-5xl px-5 py-16 space-y-12">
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
                className="group rounded-3xl overflow-hidden bg-[#12141A] border border-[#C8A25A]/20 flex flex-col"
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={`${import.meta.env.BASE_URL}${act.img}`}
                    alt={isAr ? act.titleAr : act.titleEn}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#12141A] via-transparent to-transparent" />
                </div>
                <div className="p-5 space-y-2 flex-1">
                  <div className="font-mono text-[10px] tracking-widest uppercase text-[#C8A25A]">
                    {isAr ? act.eyebrowAr : act.eyebrowEn}
                  </div>
                  <h2 className="font-display text-2xl text-[#F6F1E7]">
                    {isAr ? act.titleAr : act.titleEn}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#B8AC99] leading-relaxed">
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
