import { useMemo, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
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
  ChevronDown,
  ChevronUp,
  Loader2,
  FlaskConical,
  Plus,
  X,
} from 'lucide-react';
import { useGenerateJourney } from '@workspace/api-client-react';
import type { DnaVector } from '@workspace/api-client-react';
import { cacheJourney, setSession } from '@/lib/gem';
import {
  resolveFrontendGate,
  type AccessGateId,
} from '@/lib/accessGates';
import { useI18n } from '@/lib/i18n';
import { useComfort } from '@/lib/comfort';
import { cn } from '@/lib/utils';

type QuickGroup = 'solo' | 'family' | 'adults';
type ArrivalTransportId = 'uber' | 'car' | 'bus' | 'dining' | 'vip';
type MemberInterestId = 'architecture' | 'royalty' | 'mysteries' | 'workshops' | 'artFood';
type MemberAge = 'adult' | 'teen' | 'child';

interface QuickMemberDraft {
  id: string;
  name: string;
  ageGroup: MemberAge;
  interest: MemberInterestId;
}

const MEMBER_INTERESTS: {
  id: MemberInterestId;
  en: string;
  ar: string;
  titleEn: string;
  titleAr: string;
  vec: DnaVector;
}[] = [
  {
    id: 'architecture',
    en: 'Architecture',
    ar: 'العمارة والهندسة',
    titleEn: 'Architecture Explorer',
    titleAr: 'مستكشف العمارة',
    vec: { monumentality: 0.9, artisticDetail: 0.55, mystery: 0.45, humanStories: 0.45, powerRoyalty: 0.65, engineeringInnovation: 0.88 },
  },
  {
    id: 'royalty',
    en: 'Royalty & Gold',
    ar: 'الملوك والذهب',
    titleEn: 'Royal Treasury Seeker',
    titleAr: 'باحث عن كنوز الملوك',
    vec: { monumentality: 0.72, artisticDetail: 0.9, mystery: 0.6, humanStories: 0.5, powerRoyalty: 0.92, engineeringInnovation: 0.45 },
  },
  {
    id: 'mysteries',
    en: 'Mysteries',
    ar: 'الأسرار والرموز',
    titleEn: 'Mystery Decoder',
    titleAr: 'فكّاك الأسرار',
    vec: { monumentality: 0.5, artisticDetail: 0.68, mystery: 0.94, humanStories: 0.62, powerRoyalty: 0.55, engineeringInnovation: 0.6 },
  },
  {
    id: 'workshops',
    en: 'Workshops & Play',
    ar: 'الورش والتجارب',
    titleEn: 'Hands-On Explorer',
    titleAr: 'مستكشف بالتجربة',
    vec: { monumentality: 0.48, artisticDetail: 0.72, mystery: 0.65, humanStories: 0.92, powerRoyalty: 0.45, engineeringInnovation: 0.7 },
  },
  {
    id: 'artFood',
    en: 'Art & Food',
    ar: 'الفن والمطاعم',
    titleEn: 'Art & Culture Lover',
    titleAr: 'محب الفن والثقافة',
    vec: { monumentality: 0.55, artisticDetail: 0.92, mystery: 0.5, humanStories: 0.86, powerRoyalty: 0.55, engineeringInnovation: 0.48 },
  },
];

function defaultDraftsFor(group: QuickGroup, isAr: boolean): QuickMemberDraft[] {
  if (group === 'family') {
    return [
      { id: 'm1', name: isAr ? 'الأب / الأم' : 'Parent', ageGroup: 'adult', interest: 'architecture' },
      { id: 'm2', name: isAr ? 'الشريك' : 'Partner', ageGroup: 'adult', interest: 'royalty' },
      { id: 'm3', name: isAr ? 'الطفل (٨)' : 'Child (8)', ageGroup: 'child', interest: 'workshops' },
    ];
  }
  return [
    { id: 'm1', name: isAr ? 'أنت' : 'You', ageGroup: 'adult', interest: 'architecture' },
    { id: 'm2', name: isAr ? 'صديقك' : 'Friend', ageGroup: 'adult', interest: 'mysteries' },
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

  // 0 = Clean Hero Landing, 1 = How arriving?, 2 = Who & How long?, 3 = 4 visual taps -> launch!
  const [wizardStep, setWizardStep] = useState<0 | 1 | 2 | 3>(0);
  const [transportId, setTransportId] = useState<ArrivalTransportId>('uber');
  const [driverCopied, setDriverCopied] = useState(false);
  const [quickGroup, setQuickGroup] = useState<QuickGroup>('solo');
  const [groupDrafts, setGroupDrafts] = useState<QuickMemberDraft[]>(() => defaultDraftsFor('family', false));
  const [quickMinutes, setQuickMinutes] = useState<number>(120);
  const [pairIdx, setPairIdx] = useState<number>(0);
  const [memberBoosts, setMemberBoosts] = useState<Record<string, Partial<DnaVector>>>({});
  const [vector, setVector] = useState<DnaVector>({
    monumentality: 0.5,
    artisticDetail: 0.5,
    mystery: 0.5,
    humanStories: 0.5,
    powerRoyalty: 0.5,
    engineeringInnovation: 0.5,
  });
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);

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
    perMemberBoosts: Record<string, Partial<DnaVector>> = {}
  ) => {
    const mode: 'solo' | 'group' = quickGroup === 'solo' ? 'solo' : 'group';
    const hasChildMember = mode === 'group' && groupDrafts.some((m) => m.ageGroup === 'child');
    if (quickGroup === 'family' || hasChildMember) {
      updatePrefs({ childFriendly: true });
    }

    const applyMemberBoost = (base: DnaVector, boost?: Partial<DnaVector>): DnaVector => ({
      monumentality: Math.min(0.98, Math.max(0.15, base.monumentality + (boost?.monumentality ?? 0) * 0.7)),
      artisticDetail: Math.min(0.98, Math.max(0.15, base.artisticDetail + (boost?.artisticDetail ?? 0) * 0.7)),
      mystery: Math.min(0.98, Math.max(0.15, base.mystery + (boost?.mystery ?? 0) * 0.7)),
      humanStories: Math.min(0.98, Math.max(0.15, base.humanStories + (boost?.humanStories ?? 0) * 0.7)),
      powerRoyalty: Math.min(0.98, Math.max(0.15, base.powerRoyalty + (boost?.powerRoyalty ?? 0) * 0.7)),
      engineeringInnovation: Math.min(0.98, Math.max(0.15, base.engineeringInnovation + (boost?.engineeringInnovation ?? 0) * 0.7)),
    });

    const members =
      mode === 'group'
        ? groupDrafts.map((draft, idx) => {
            const spec = MEMBER_INTERESTS.find((i) => i.id === draft.interest) ?? MEMBER_INTERESTS[0];
            const fallbackName = isAr ? `زائر ${idx + 1}` : `Guest ${idx + 1}`;
            return {
              name: draft.name.trim() || fallbackName,
              ageGroup: draft.ageGroup,
              profileId: null,
              vector: applyMemberBoost(spec.vec, perMemberBoosts[draft.id]),
              title: isAr ? spec.titleAr : spec.titleEn,
            };
          })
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
  const totalStep3Turns = isGroupWizard ? groupDrafts.length : QUICK_VISUAL_PAIRS.length;
  const activeGroupMember = isGroupWizard ? groupDrafts[pairIdx] ?? groupDrafts[0] : null;
  const currentPair = QUICK_VISUAL_PAIRS[pairIdx % QUICK_VISUAL_PAIRS.length];

  const handleVisualPick = (boost: Partial<DnaVector>) => {
    if (isGroupWizard && activeGroupMember) {
      const nextBoosts = { ...memberBoosts, [activeGroupMember.id]: boost };
      setMemberBoosts(nextBoosts);

      if (pairIdx + 1 < groupDrafts.length) {
        setPairIdx(pairIdx + 1);
      } else {
        launchJourney(vector, nextBoosts);
      }
      return;
    }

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
    <div className="min-h-[calc(100dvh-64px)] bg-[#0B0D12] text-[#F6F1E7] flex flex-col justify-between pb-14">
      {/* BREATHABLE FULL-BLEED HERO OR 3-STEP GUIDED WIZARD */}
      <section className="relative flex-1 flex items-center justify-center px-5 py-10 md:py-16 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={`${import.meta.env.BASE_URL}images/gem-aerial-hero.png`}
            alt="Grand Egyptian Museum facing the Pyramids of Giza"
            className="h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B0D12]/65 via-[#0B0D12]/72 to-[#0B0D12]" />
        </div>

        <div className="relative z-10 w-full max-w-xl mx-auto">
          <AnimatePresence mode="wait">
            {wizardStep === 0 && (
              <motion.div
                key="hero-calm"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="text-center space-y-6"
              >
                <div className="inline-flex items-center gap-2 rounded-full bg-[#0B0D12]/75 border border-[#D4AF37]/35 px-4 py-1.5 text-xs text-[#F2D06B]">
                  <Sparkles className="h-3.5 w-3.5 text-[#E87722]" />
                  <span>{isAr ? 'المتحف المصري الكبير' : 'Grand Egyptian Museum'}</span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-light leading-[1.06] text-[#F6F1E7]">
                  {isAr ? (
                    <>
                      متحف واحد.{' '}
                      <span className="font-semibold text-[#F2D06B]">رحلتك الخاصة.</span>
                    </>
                  ) : (
                    <>
                      One Museum.{' '}
                      <span className="font-semibold text-[#F2D06B]">Your Own Story.</span>
                    </>
                  )}
                </h1>

                <p className="text-base sm:text-lg text-[#F6F1E7]/80 max-w-md mx-auto leading-relaxed">
                  {isAr
                    ? 'دليل هادئ يبدأ من بوابة دخولك الصحيحة، ويختار لك أجمل المحطات بدون زحام.'
                    : 'A calm guide that starts at your exact gate and shapes the museum around what moves you.'}
                </p>

                {/* ONE PROMINENT GLOWING PRIMARY CTA */}
                <div className="pt-2 flex flex-col items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    data-testid="button-plan-my-visit"
                    className="w-full sm:w-auto min-w-[260px] inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#E87722] via-[#D4AF37] to-[#F2D06B] text-[#0B0D12] px-8 py-4 text-base font-bold shadow-[0_0_32px_rgba(232,119,34,0.45)] hover:brightness-105 active:scale-[0.98] transition-all"
                  >
                    <span>{t('ux.planMyVisit')}</span>
                    <ArrowRight className="h-5 w-5 rtl:rotate-180" />
                  </button>

                  <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-xs">
                    {last && (
                      <Link
                        href={`/journey/${last}`}
                        data-testid="link-resume-journey"
                        className="inline-flex items-center gap-1.5 text-[#F2D06B] hover:underline font-medium"
                      >
                        <Compass className="h-3.5 w-3.5" /> {t('home.resume')}
                      </Link>
                    )}
                    <Link
                      href="/jury"
                      data-testid="link-explore-jury-demo"
                      className="inline-flex items-center gap-1.5 text-[#F6F1E7]/65 hover:text-[#F2D06B] transition-colors"
                    >
                      <FlaskConical className="h-3.5 w-3.5" /> {t('ux.exploreJuryLink')}
                    </Link>
                  </div>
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
                              {groupDrafts.length < 4 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextIdx = groupDrafts.length + 1;
                                    const nextInterest = MEMBER_INTERESTS[(nextIdx - 1) % MEMBER_INTERESTS.length].id;
                                    setGroupDrafts((prev) => [
                                      ...prev,
                                      {
                                        id: `m-${Date.now()}`,
                                        name: isAr ? `زائر ${nextIdx}` : `Guest ${nextIdx}`,
                                        ageGroup: 'adult',
                                        interest: nextInterest,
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
                              {groupDrafts.map((member, idx) => (
                                <div
                                  key={member.id}
                                  data-testid={`group-member-row-${idx}`}
                                  className="rounded-xl bg-white/[0.04] border border-white/10 p-2.5 space-y-2"
                                >
                                  <div className="flex items-center gap-2">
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
                                        onClick={() =>
                                          setGroupDrafts((prev) => prev.filter((m) => m.id !== member.id))
                                        }
                                        className="p-1 rounded-full text-white/50 hover:text-white hover:bg-white/10"
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap gap-1">
                                    {MEMBER_INTERESTS.map((intr) => {
                                      const picked = member.interest === intr.id;
                                      return (
                                        <button
                                          key={intr.id}
                                          type="button"
                                          onClick={() =>
                                            setGroupDrafts((prev) =>
                                              prev.map((m) => (m.id === member.id ? { ...m, interest: intr.id } : m))
                                            )
                                          }
                                          className={cn(
                                            'rounded-full px-2.5 py-0.5 text-[10px] font-medium border transition-colors',
                                            picked
                                              ? 'bg-[#E87722] text-[#0B0D12] border-[#FFB37A]'
                                              : 'bg-white/[0.03] text-[#F6F1E7]/75 border-white/10 hover:border-[#D4AF37]/40'
                                          )}
                                        >
                                          {isAr ? intr.ar : intr.en}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))}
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
                        setMemberBoosts({});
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

                {/* STEP 3: SOLO = 4 VISUAL PICKS | GROUP = 1 PASS-THE-PHONE PICK PER MEMBER */}
                {wizardStep === 3 && (
                  <div className="space-y-5">
                    {isGroupWizard && activeGroupMember ? (
                      <div className="space-y-2" data-testid="group-pass-the-phone-header">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/45 px-3 py-1 text-xs font-semibold text-[#F2D06B]">
                            <Users className="h-3.5 w-3.5" />
                            <span>
                              {activeGroupMember.name.trim() || (isAr ? `زائر ${pairIdx + 1}` : `Guest ${pairIdx + 1}`)}
                            </span>
                            <span className="text-[#F6F1E7]/70 font-normal">
                              ·{' '}
                              {activeGroupMember.ageGroup === 'child'
                                ? t('ux.ageChild')
                                : activeGroupMember.ageGroup === 'teen'
                                  ? t('ux.ageTeen')
                                  : t('ux.ageAdult')}
                            </span>
                          </span>
                          <span className="font-mono text-xs text-[#F2D06B] shrink-0 whitespace-nowrap">
                            {t('ux.memberTurnBadge', { n: pairIdx + 1, t: totalStep3Turns })}
                          </span>
                        </div>
                        <h2 className="font-display text-2xl sm:text-3xl text-[#F6F1E7] leading-snug">
                          {t('ux.passToMemberPick', {
                            name: activeGroupMember.name.trim() || (isAr ? `زائر ${pairIdx + 1}` : `Guest ${pairIdx + 1}`),
                          })}
                        </h2>
                      </div>
                    ) : (
                      <div className="flex items-baseline justify-between gap-3">
                        <h2 className="font-display text-2xl sm:text-3xl text-[#F6F1E7]">
                          {t('ux.pickWhatCatchesEye')}
                        </h2>
                        <span className="font-mono text-xs text-[#F2D06B] shrink-0 whitespace-nowrap">
                          {pairIdx + 1} / {totalStep3Turns}
                        </span>
                      </div>
                    )}

                    {gen.isPending ? (
                      <div className="py-16 flex flex-col items-center justify-center gap-3 text-[#F2D06B]">
                        <Loader2 className="h-8 w-8 animate-spin text-[#E87722]" />
                        <p className="text-sm font-medium">
                          {isAr ? 'نجهّز مسارك الخاص في المتحف...' : 'Crafting your calm GEM route...'}
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-3.5">
                          {[currentPair.left, currentPair.right].map((choice, idx) => (
                            <button
                              key={`${pairIdx}-${choice.titleEn}`}
                              type="button"
                              onClick={() => handleVisualPick(choice.boost)}
                              data-testid={`visual-choice-${pairIdx}-${idx}`}
                              className="group relative h-52 sm:h-60 rounded-2xl overflow-hidden border border-[#D4AF37]/35 hover:border-[#F2D06B] text-start transition-all active:scale-[0.97]"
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
                            </button>
                          ))}
                        </div>

                        {isGroupWizard && (
                          <div className="pt-1 text-center">
                            <button
                              type="button"
                              onClick={() => launchJourney(vector, {})}
                              data-testid="button-skip-group-visual-picks"
                              className="text-xs text-[#F6F1E7]/65 hover:text-[#F2D06B] underline-offset-4 hover:underline transition-colors"
                            >
                              {t('ux.planningForEveryoneSkip')}
                            </button>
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

      {/* MINIMAL COLLAPSIBLE "SEE HOW IT WORKS" BELOW THE FOLD (ZERO WALL OF BOXES) */}
      <section className="mx-auto w-full max-w-2xl px-5 pt-4">
        <button
          type="button"
          onClick={() => setHowItWorksOpen((v) => !v)}
          data-testid="button-see-how-it-works"
          className="w-full rounded-2xl bg-[#111520]/80 border border-white/10 px-5 py-3.5 flex items-center justify-between text-sm font-medium text-[#F6F1E7]/80 hover:text-white transition-colors"
        >
          <span>{t('ux.seeHowItWorks')}</span>
          {howItWorksOpen ? <ChevronUp className="h-4 w-4 text-[#F2D06B]" /> : <ChevronDown className="h-4 w-4 text-[#F2D06B]" />}
        </button>

        <AnimatePresence>
          {howItWorksOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-3 rounded-2xl bg-[#111520] border border-[#D4AF37]/25 p-5 grid sm:grid-cols-3 gap-4 text-xs text-[#F6F1E7]/80">
                <div className="space-y-1">
                  <div className="font-semibold text-[#F2D06B]">
                    {isAr ? '١. ابدأ من بوابتك' : '1. Start at your gate'}
                  </div>
                  <p>
                    {isAr
                      ? 'نرشدك من بوابة أوبر أو الموقف مباشرة بدون مشي زائد.'
                      : 'We match your ride to the closest GEM gate and guide you straight inside.'}
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-[#F2D06B]">
                    {isAr ? '٢. استمتع بعينيك' : '2. Look up, not down'}
                  </div>
                  <p>
                    {isAr
                      ? 'فكرة قصيرة لكل محطة، وتعديل فوري لو المكان زحمة أو تعبت.'
                      : 'One quick clue per stop, with calm detours whenever a gallery gets busy.'}
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-[#F2D06B]">
                    {isAr ? '٣. احتفظ بمنشورك' : '3. Keep your Prism'}
                  </div>
                  <p>
                    {isAr
                      ? 'اجمع قطع زيارتك وارجع لفتح الباقي في زيارتك القادمة.'
                      : 'Collect your unlocked pieces today and return for Chapter 2 next time.'}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
