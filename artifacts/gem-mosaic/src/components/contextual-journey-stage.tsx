import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Baby,
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Coffee,
  Compass,
  Eye,
  Flag,
  Footprints,
  Heart,
  Map as MapIcon,
  MapPin,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import type { Journey, JourneyReplanInputTrigger, JourneyStop } from '@workspace/api-client-react';
import {
  classifyStopPriority,
  findNearbyAmenities,
  recommendContextualAmenities,
  recommendDailyEvents,
  type GemDailyEvent,
  type ScheduledJourneyEvent,
} from '@api-lib/gemExperiences';
import { img } from '@/lib/gem';
import { useI18n } from '@/lib/i18n';
import { getAvatarSpec, VOTING_AVATARS } from '@/lib/visual-voting';
import {
  buildHumanRecommendation,
  type VisitorJourneyPhase,
} from '@/lib/journey-state';
import { computeEmergencySafeRoute, nodeIdForStop } from '@/lib/museumGraph3D';
import { cn } from '@/lib/utils';

interface ContextualJourneyStageProps {
  phase: VisitorJourneyPhase;
  journey: Journey;
  currentStop: JourneyStop | null;
  nextStop: JourneyStop | null;
  justCompletedStop: JourneyStop | null;
  doneCount: number;
  totalStops: number;
  livingWhisper: string | null;
  replanNotice: string | null;
  detourSummary: {
    congestedName: string;
    waitMinutes: number;
    detourName: string;
    minutesSaved: number;
    hook: string;
  } | null;
  busy: boolean;
  onArrive: () => void;
  onBeginDiscovery: () => void;
  onCompleteDiscovery: () => void;
  onContinueToNext: () => void;
  onOpenMap: () => void;
  onOpenComfort: () => void;
  onCloseComfort: () => void;
  onReplanTrigger: (trigger: JourneyReplanInputTrigger) => void;
  onSkipCurrentStop: (stopId: string) => void;
  onAddEventToJourney: (event: GemDailyEvent) => void;
  onOpenAccessibilityDrawer: () => void;
  onAcceptDetour: () => void;
  onDismissDetour: () => void;
  onDismissReplan: () => void;
  onFascinated: (stopId: string) => void;
  onDeepDive: (stopId: string) => void;
  onUndoWhisper: () => void;
}

export function ContextualJourneyStage({
  phase,
  journey,
  currentStop,
  nextStop,
  justCompletedStop,
  doneCount,
  totalStops,
  livingWhisper,
  replanNotice,
  detourSummary,
  busy,
  onArrive,
  onBeginDiscovery,
  onCompleteDiscovery,
  onContinueToNext,
  onOpenMap,
  onOpenComfort,
  onCloseComfort,
  onReplanTrigger,
  onSkipCurrentStop,
  onAddEventToJourney,
  onOpenAccessibilityDrawer,
  onAcceptDetour,
  onDismissDetour,
  onDismissReplan,
  onFascinated,
  onDeepDive,
  onUndoWhisper,
}: ContextualJourneyStageProps) {
  const { lang } = useI18n();
  const isAr = lang === 'ar';
  const isGroup = journey.mode === 'group' && journey.members.length > 1;

  const [storyOpen, setStoryOpen] = useState(false);
  const [deepDiveOpen, setDeepDiveOpen] = useState(false);
  const [activeMemberIdx, setActiveMemberIdx] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [fascinatedLocal, setFascinatedLocal] = useState(false);
  const [comfortSubView, setComfortSubView] = useState<'actions' | 'restroom' | 'events' | 'emergency'>('actions');

  const persistedScheduledEvents: ScheduledJourneyEvent[] =
    (journey as unknown as { scheduledEvents?: ScheduledJourneyEvent[] }).scheduledEvents ?? [];
  const bookedEventIds = persistedScheduledEvents.map((e) => e.eventId);

  const hasChildMember = journey.members.some((m) => m.ageGroup === 'child');
  const currentFloor = (currentStop?.stop.floorId === 'L2' ? 'L2' : 'L1') as 'L1' | 'L2';
  const remainingMins = journey.stops
    .filter((s) => s.status === 'current' || s.status === 'upcoming')
    .reduce((acc, s) => acc + s.walkingMinutesFromPrev + s.estimatedMinutes, 0);

  const contextualDiningRecs = recommendContextualAmenities({
    intent: 'hungry',
    remainingMinutes: remainingMins,
    currentFloor,
    withChildren: hasChildMember,
    wheelchairOnly: Boolean(journey.accessibility?.wheelchairFriendly || journey.accessibility?.stepFreeRequired),
    upcomingScheduledEvent: persistedScheduledEvents[0] ?? null,
  });

  const nearbyRestrooms = findNearbyAmenities({
    category: 'restroom',
    currentFloor,
    wheelchairOnly: Boolean(journey.accessibility?.wheelchairFriendly || journey.accessibility?.stepFreeRequired),
  });
  const recommendedEvents = recommendDailyEvents({
    vector: journey.evolvedVector,
    remainingMinutes: Math.max(25, remainingMins),
    withChildren: hasChildMember || Boolean(journey.accessibility?.childFriendly),
    wheelchairOnly: Boolean(journey.accessibility?.wheelchairFriendly || journey.accessibility?.stepFreeRequired),
    bookedEventIds,
  }).slice(0, 4);

  const priorityTier = currentStop
    ? classifyStopPriority(currentStop.stop, Math.max(0, currentStop.order - 1))
    : 'recommended';
  const priorityLabel =
    priorityTier === 'must_see'
      ? isAr
        ? 'محطة أساسية'
        : 'Must-See'
      : priorityTier === 'optional'
        ? isAr
          ? 'اكتشاف اختياري'
          : 'Optional Gem'
        : isAr
          ? 'موصى بها لك'
          : 'Recommended';

  useEffect(() => {
    setStoryOpen(false);
    setDeepDiveOpen(false);
    setFascinatedLocal(Boolean(currentStop?.fascinated));
    setSpeaking(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [currentStop?.stopId, phase]);

  const stopName = (s: JourneyStop | null) =>
    !s ? '' : isAr ? s.stop.arabicName || s.stop.name : s.stop.name;

  const activePerspective =
    currentStop?.memberPerspectives?.[activeMemberIdx] ?? currentStop?.memberPerspectives?.[0] ?? null;

  const toggleAudio = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !activePerspective) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(activePerspective.audioScript || activePerspective.story);
    utter.lang = isAr ? 'ar-EG' : 'en-US';
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  // Phase pill indicator
  const phaseMeta: Record<VisitorJourneyPhase, { en: string; ar: string }> = {
    walking: { en: 'Walking to Next Stop', ar: 'في الطريق للمحطة القادمة' },
    arrival: { en: 'You Have Arrived', ar: 'وصلت إلى المحطة' },
    discovery: { en: 'Eyes-Up Discovery', ar: 'اكتشف بعينيك' },
    completion: { en: 'Discovery Unlocked', ar: 'اكتشاف مكتمل' },
    comfort: { en: 'Take a Calm Pause', ar: 'استراحة وتعديل مريح' },
    replanning: { en: 'Route Adapted', ar: 'تحديث ذكي للمسار' },
  };

  return (
    <div className="space-y-4" data-testid="contextual-journey-stage" data-phase={phase}>
      {/* Natural-language Living DNA Evolution Whisper (no raw scores!) */}
      <AnimatePresence>
        {livingWhisper && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            data-testid="banner-living-dna-whisper"
            className="rounded-2xl bg-[#C8A25A]/12 border border-[#C8A25A]/40 px-4 py-3 flex items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <Sparkles className="h-4 w-4 text-[#C8A25A] shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-[#F6F1E7] leading-snug">{livingWhisper}</p>
            </div>
            <button
              type="button"
              onClick={onUndoWhisper}
              className="shrink-0 text-xs text-[#C8A25A] hover:underline font-medium"
            >
              {isAr ? 'تراجع' : 'Undo'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {/* ============================================================
            1. REPLANNING STATE
            ============================================================ */}
        {phase === 'replanning' && (
          <motion.section
            key="phase-replanning"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-3xl bg-[#12141A] border border-[#C8A25A]/45 p-5 sm:p-6 space-y-4"
            data-testid="state-replanning"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#C8A25A]">
                <Repeat className="h-3.5 w-3.5" />
                {isAr ? phaseMeta.replanning.ar : phaseMeta.replanning.en}
              </span>
              <button
                type="button"
                onClick={detourSummary ? onDismissDetour : onDismissReplan}
                aria-label="Close"
                className="p-1.5 rounded-full hover:bg-white/10 text-[#B8AC99]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {detourSummary ? (
              <>
                <h2 className="font-display text-2xl sm:text-3xl text-[#F6F1E7] leading-snug">
                  {isAr
                    ? `${detourSummary.congestedName} مزدحمة الآن (~${detourSummary.waitMinutes} دقيقة)`
                    : `${detourSummary.congestedName} is busy right now (~${detourSummary.waitMinutes} min wait)`}
                </h2>
                <p className="text-sm text-[#D9CFC0] leading-relaxed">
                  {isAr
                    ? `ننصحك بالتوجه إلى «${detourSummary.detourName}» الآن والعودة لاحقاً بدون انتظار — ستوفر حوالي ${detourSummary.minutesSaved} دقيقة.`
                    : `Visit ${detourSummary.detourName} now and loop back once the gallery clears — saving about ${detourSummary.minutesSaved} minutes. ${detourSummary.hook}`}
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onAcceptDetour}
                    data-testid="button-accept-calm-detour"
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#C8A25A] text-[#0B0D12] py-3.5 px-5 text-sm font-bold hover:bg-[#D8B46C] transition-colors"
                  >
                    <Check className="h-4 w-4" />
                    <span>
                      {isAr
                        ? `تبديل للمسار الهادئ (وفّر ${detourSummary.minutesSaved} د)`
                        : `Take Calm Detour (Save ~${detourSummary.minutesSaved}m)`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onDismissDetour}
                    className="rounded-full border border-white/15 px-5 py-3 text-xs font-medium text-[#D9CFC0] hover:bg-white/5"
                  >
                    {isAr ? 'الاستمرار كما أنا' : 'Keep Current Path'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="font-display text-2xl text-[#F6F1E7]">
                  {isAr ? 'تم تحديث مسارك بهدوء' : 'Your route has evolved'}
                </h2>
                <p className="text-sm text-[#D9CFC0] leading-relaxed">{replanNotice}</p>

                {/* Compact Before → After Visual Summary */}
                <div className="grid sm:grid-cols-2 gap-2.5 pt-1" data-testid="replan-before-after">
                  <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/25 p-3 space-y-1">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                      {isAr ? 'محفوظ في رحلتك' : 'Safely Preserved'}
                    </div>
                    <div className="text-xs text-[#F6F1E7]">
                      {isAr
                        ? `${doneCount} محطات مكتملة`
                        : `${doneCount} completed stop${doneCount === 1 ? '' : 's'}`}
                      {persistedScheduledEvents.length > 0 && (
                        <span className="text-[#E7D4B0]">
                          {isAr
                            ? ` · ${persistedScheduledEvents.length} فعالية مجدولة`
                            : ` · ${persistedScheduledEvents.length} scheduled event${persistedScheduledEvents.length === 1 ? '' : 's'}`}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#C8A25A]/10 border border-[#C8A25A]/30 p-3 space-y-1">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#C8A25A]">
                      {isAr ? 'مسارك المحدّث القادم' : 'Updated Next Stops'}
                    </div>
                    <div className="text-xs text-[#F6F1E7] truncate">
                      {journey.stops
                        .filter((s) => s.status === 'current' || s.status === 'upcoming')
                        .slice(0, 3)
                        .map((s) => (isAr ? s.stop.arabicName || s.stop.name : s.stop.name))
                        .join(' → ')}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onDismissReplan}
                  className="w-full rounded-full bg-[#C8A25A] text-[#0B0D12] py-3.5 text-sm font-bold hover:bg-[#D8B46C]"
                >
                  {isAr ? 'متابعة الرحلة' : 'Continue Journey'}
                </button>
              </>
            )}
          </motion.section>
        )}

        {/* ============================================================
            2. COMFORT STATE
            ============================================================ */}
        {phase === 'comfort' && (
          <motion.section
            key="phase-comfort"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-3xl bg-[#12141A] border border-[#C8A25A]/35 p-5 sm:p-6 space-y-4"
            data-testid="state-comfort"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#C8A25A]">
                <Coffee className="h-3.5 w-3.5" />
                {isAr ? phaseMeta.comfort.ar : phaseMeta.comfort.en}
              </span>
              <button
                type="button"
                onClick={onCloseComfort}
                aria-label="Close comfort"
                className="p-1.5 rounded-full hover:bg-white/10 text-[#B8AC99]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl text-[#F6F1E7]">
              {isAr ? 'كيف تشعر الآن؟' : 'How is your energy right now?'}
            </h2>
            <p className="text-xs sm:text-sm text-[#B8AC99]">
              {isAr
                ? 'اختر ما تحتاجه وسنعيد ضبط المسار القادم فوراً مع الحفاظ على محطاتك المكتملة.'
                : 'Tap what you need and we will gently reshape what comes next while keeping your progress.'}
            </p>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'actions', en: 'Adjust Route', ar: 'تعديل المسار' },
                  { id: 'events', en: "What's On Today", ar: 'فعاليات اليوم' },
                  { id: 'restroom', en: 'Nearest Restroom', ar: 'أقرب دورة مياه' },
                  { id: 'emergency', en: 'Emergency / First-Aid', ar: 'طوارئ / إسعافات' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setComfortSubView(tab.id)}
                  data-testid={`comfort-tab-${tab.id}`}
                  className={cn(
                    'rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors',
                    comfortSubView === tab.id
                      ? 'bg-[#C8A25A] text-[#0B0D12] border-[#C8A25A]'
                      : 'bg-white/[0.04] text-[#D9CFC0] border-white/12 hover:border-[#C8A25A]/50',
                  )}
                >
                  {isAr ? tab.ar : tab.en}
                </button>
              ))}
            </div>

            {comfortSubView === 'actions' && (
              <>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: 'tired', en: 'I Need a Break', ar: 'أحتاج استراحة وجلوس', subEn: 'Add shaded oasis pause & shorter walks', subAr: 'إضافة استراحة وتقليل المشي' },
                      { id: 'hungry', en: "I'm Hungry / Café", ar: 'جائع / مقهى أو مطعم', subEn: 'Route toward Giza dining or Atrium Café', subAr: 'التوجيه نحو المطاعم أو مقهى البهو' },
                      { id: 'less_time', en: 'I Have Less Time', ar: 'وقتي أصبح أقل', subEn: 'Trim to must-see stops within time', subAr: 'التركيز على المحطات الأساسية فقط' },
                      { id: 'more_time', en: 'I Have More Time', ar: 'لدي وقت إضافي', subEn: 'Add a hidden gem or garden stop', subAr: 'إضافة محطة مميزة لمسارك' },
                      { id: 'spent_longer', en: 'Spent Longer Here (+15m)', ar: 'أطلتُ الوقوف هنا (+١٥ د)', subEn: 'Rebalance remaining stops & protect events', subAr: 'إعادة موازنة المحطات والفعاليات المتبقية' },
                      { id: 'avoid_crowds', en: 'Prefer Quieter Galleries', ar: 'أفضل قاعات أهدأ', subEn: 'Steer around peak queues', subAr: 'الابتعاد عن القاعات المزدحمة' },
                      ...(hasChildMember
                        ? [{ id: 'child_tired' as const, en: 'My Children Are Tired', ar: 'الأطفال متعبون', subEn: 'Switch to calm family rest & shorter walks', subAr: 'استراحة عائلية هادئة وتقليل المشي' }]
                        : []),
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        onCloseComfort();
                        onReplanTrigger(opt.id as JourneyReplanInputTrigger);
                      }}
                      data-testid={`comfort-trigger-${opt.id}`}
                      className="rounded-2xl bg-white/[0.04] hover:bg-[#C8A25A]/15 border border-white/12 hover:border-[#C8A25A]/55 p-3.5 text-start transition-all"
                    >
                      <div className="text-sm font-semibold text-[#F6F1E7]">{isAr ? opt.ar : opt.en}</div>
                      <div className="text-[11px] text-[#B8AC99] mt-0.5">{isAr ? opt.subAr : opt.subEn}</div>
                    </button>
                  ))}
                </div>

                {contextualDiningRecs.length > 0 && (
                  <div className="rounded-2xl bg-white/[0.03] border border-[#C8A25A]/25 p-3.5 space-y-2">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#C8A25A]">
                      {isAr ? 'توصية استراحة / طعام مناسبة لوقتك (بيانات تجريبية)' : 'Contextual Break Match (Demo Hours)'}
                    </div>
                    {contextualDiningRecs.slice(0, 2).map((rec) => (
                      <div key={rec.amenity.id} className="flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-[#F6F1E7] truncate">
                            {isAr ? rec.labelAr : rec.labelEn} · {isAr ? rec.amenity.nameAr : rec.amenity.nameEn}
                          </div>
                          <div className="text-[11px] text-[#B8AC99]">{isAr ? rec.reasonAr : rec.reasonEn}</div>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            onCloseComfort();
                            onReplanTrigger(rec.replanTrigger ?? 'hungry');
                          }}
                          className="shrink-0 rounded-full border border-[#C8A25A]/50 bg-[#C8A25A]/15 px-3 py-1 text-[11px] font-semibold text-[#F5DC9B] hover:bg-[#C8A25A]/25"
                        >
                          {isAr ? 'أضف للمسار' : 'Route Here'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onCloseComfort();
                    onOpenAccessibilityDrawer();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#C8A25A]/35 py-3 text-xs font-semibold text-[#E7D4B0] hover:bg-[#C8A25A]/10"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>{isAr ? 'إعدادات المصاعد وإتاحة الحركة' : 'Step-Free & Accessibility Settings'}</span>
                </button>
              </>
            )}

            {comfortSubView === 'restroom' && (
              <div className="space-y-2.5" data-testid="panel-nearest-restrooms">
                <p className="text-xs text-[#B8AC99]">
                  {isAr
                    ? `أقرب دورات المياه الميسّرة لموقعك الحالي (${currentFloor}):`
                    : `Nearest accessible & family restrooms to your current level (${currentFloor}):`}
                </p>
                {nearbyRestrooms.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl bg-white/[0.04] border border-[#C8A25A]/30 p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F6F1E7] inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#C8A25A]" />
                        {isAr ? r.nameAr : r.nameEn}
                      </span>
                      <span className="font-mono text-[10px] text-[#C8A25A]">{r.floorId}</span>
                    </div>
                    <div className="text-xs text-[#E7D4B0]">{isAr ? r.locationAr : r.locationEn}</div>
                    <div className="text-[11px] text-[#B8AC99]">{isAr ? r.noteAr : r.noteEn}</div>
                  </div>
                ))}
              </div>
            )}

            {comfortSubView === 'emergency' && (() => {
              const fromNode = currentStop ? nodeIdForStop(currentStop) : 'gate-entry';
              const exitRoute = computeEmergencySafeRoute(fromNode, 'exit', { avoidStairs: true });
              const medRoute = computeEmergencySafeRoute(fromNode, 'medical', { avoidStairs: true });
              return (
                <div className="space-y-2.5" data-testid="panel-emergency-help">
                  <p className="text-xs text-red-200/90 flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 text-red-400 shrink-0" />
                    {isAr
                      ? 'مسارات طوارئ وإسعافات أولية مستوية بدون سلالم (بيانات GIS تجريبية — اتبع إرشادات أمن المتحف دائماً):'
                      : 'Step-free emergency exit & first-aid routes (simulated GIS demo — always follow GEM security staff):'}
                  </p>
                  <div className="rounded-2xl bg-red-950/55 border border-red-500/45 p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-red-100">
                        {isAr ? 'أقرب مخرج طوارئ آمن (بدون سلالم)' : 'Nearest Emergency Safe Exit (Step-Free)'}
                      </span>
                      <span className="font-mono text-[11px] text-red-300">
                        ~{exitRoute.estimatedMinutes}m · {Math.round(exitRoute.totalMeters)}m
                      </span>
                    </div>
                    <div className="text-[11px] text-red-100/80">{exitRoute.accessibilityNote}</div>
                  </div>
                  <div className="rounded-2xl bg-red-950/40 border border-red-500/35 p-3.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-red-100">
                        {isAr ? 'نقطة الإسعافات الأولية والرعاية الطبية' : 'First-Aid & Medical Assist Station'}
                      </span>
                      <span className="font-mono text-[11px] text-red-300">
                        ~{medRoute.estimatedMinutes}m · {Math.round(medRoute.totalMeters)}m
                      </span>
                    </div>
                    <div className="text-[11px] text-red-100/80">
                      {isAr ? 'الطابق الأرضي · قرب البهو الرئيسي بمسار مستوٍ كامل.' : 'Ground Level (L1) · Near Main Atrium via step-free corridor.'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onCloseComfort();
                      onOpenMap();
                    }}
                    className="w-full rounded-full bg-red-600 hover:bg-red-500 text-white py-2.5 text-xs font-bold transition-colors"
                  >
                    {isAr ? 'عرض مسار الطوارئ على الخريطة ثلاثية الأبعاد' : 'Open Emergency Controls on 3D Site Map'}
                  </button>
                </div>
              );
            })()}

            {comfortSubView === 'events' && (
              <div className="space-y-2.5" data-testid="panel-whats-on-today">
                <p className="text-xs text-[#B8AC99]">
                  {isAr
                    ? 'فعاليات اليوم المقترحة حسب شغفك ووقتك المتبقي (جدول تجريبي للعرض):'
                    : "Today's events matched to your interests & remaining time (demonstration schedule):"}
                </p>
                {recommendedEvents.map(({ event, conflictWarning, alternativeEvent }) => {
                  const isAdded = bookedEventIds.includes(event.id);
                  return (
                    <div
                      key={event.id}
                      className="rounded-2xl bg-white/[0.04] border border-white/12 p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-mono text-[10px] text-[#C8A25A] inline-flex items-center gap-1.5">
                            <CalendarClock className="h-3 w-3" />
                            <span>{event.startTime} · {event.durationMinutes}m</span>
                          </div>
                          <div className="text-sm font-semibold text-[#F6F1E7] leading-snug mt-0.5">
                            {isAr ? event.titleAr : event.titleEn}
                          </div>
                        </div>
                        {!conflictWarning ? (
                          <button
                            type="button"
                            disabled={busy || isAdded}
                            onClick={() => {
                              onCloseComfort();
                              onAddEventToJourney(event);
                            }}
                            data-testid={`button-add-event-${event.id}`}
                            className="shrink-0 rounded-full bg-[#C8A25A] text-[#0B0D12] px-3 py-1.5 text-[11px] font-bold hover:bg-[#D8B46C]"
                          >
                            {isAdded ? (isAr ? 'في خطتك ✓ (تجريبي)' : 'In Itinerary ✓') : (isAr ? '+ أضف لخطتي' : '+ Add to Plan')}
                          </button>
                        ) : null}
                      </div>
                      <div className="text-[11px] text-[#B8AC99]">
                        {isAr ? event.locationAr : event.locationEn} · {isAr ? event.additionalCostAr : event.additionalCostEn}
                      </div>
                      {conflictWarning && (
                        <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-2 text-[11px] text-amber-200 flex flex-wrap items-center justify-between gap-2">
                          <span>{conflictWarning}</span>
                          {alternativeEvent && (
                            <button
                              type="button"
                              onClick={() => {
                                onCloseComfort();
                                onAddEventToJourney(alternativeEvent);
                              }}
                              className="underline font-semibold text-[#F5DC9B]"
                            >
                              {isAr ? `جرّب: ${alternativeEvent.titleAr}` : `Try: ${alternativeEvent.titleEn}`}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </motion.section>
        )}

        {/* ============================================================
            3. COMPLETION STATE
            ============================================================ */}
        {phase === 'completion' && (
          <motion.section
            key="phase-completion"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="rounded-3xl bg-[#12141A] border border-[#C8A25A]/45 p-6 text-center space-y-5"
            data-testid="state-completion"
          >
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 18 }}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#C8A25A]/15 border border-[#C8A25A]/55"
            >
              <Check className="h-7 w-7 text-[#C8A25A]" />
            </motion.div>

            <div className="space-y-1.5">
              <div className="font-mono text-[11px] uppercase tracking-widest text-[#C8A25A]">
                {isAr
                  ? `${doneCount} من ${totalStops} اكتشافات مكتملة`
                  : `${doneCount} of ${totalStops} Discoveries Unlocked`}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl text-[#F6F1E7]">
                {justCompletedStop
                  ? isAr
                    ? `أضفنا «${stopName(justCompletedStop)}» لفسيفسائك`
                    : `${stopName(justCompletedStop)} added to your mosaic`
                  : isAr
                    ? 'أتممت رحلتك في المتحف!'
                    : 'Your Museum Journey is Complete'}
              </h2>
            </div>

            {currentStop ? (
              <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 flex items-center gap-3 text-start">
                <img
                  src={img(currentStop.stop.imageUrl)}
                  alt={stopName(currentStop)}
                  className="h-14 w-14 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-mono uppercase text-[#C8A25A]">
                    {isAr ? 'المحطة القادمة' : 'Up Next'}
                  </div>
                  <div className="font-display text-lg text-[#F6F1E7] truncate">
                    {stopName(currentStop)}
                  </div>
                  <div className="text-xs text-[#B8AC99]">
                    {currentStop.walkingMinutesFromPrev} {isAr ? 'د مشي' : 'min walk'} · {currentStop.stop.zone}
                  </div>
                </div>
              </div>
            ) : null}

            {currentStop ? (
              <button
                type="button"
                onClick={onContinueToNext}
                data-testid="button-walk-next-stop"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#C8A25A] text-[#0B0D12] py-4 text-sm font-bold hover:bg-[#D8B46C] transition-colors"
              >
                <span>{isAr ? 'التوجه للمحطة القادمة' : 'Walk to Next Stop'}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            ) : (
              <Link
                href={`/keepsake/${journey.id}`}
                data-testid="link-open-keepsake"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#C8A25A] text-[#0B0D12] py-4 text-sm font-bold hover:bg-[#D8B46C] transition-colors"
              >
                <Flag className="h-4 w-4" />
                <span>{isAr ? 'افتح تذكار الفسيفساء الخاص بك' : 'Open Your Mosaic Keepsake'}</span>
              </Link>
            )}
          </motion.section>
        )}

        {/* ============================================================
            4. WALKING STATE — "Where am I going now?"
            ============================================================ */}
        {phase === 'walking' && currentStop && (
          <motion.section
            key={`walking-${currentStop.stopId}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-3xl overflow-hidden bg-[#12141A] border border-[#C8A25A]/25"
            data-testid="state-walking"
          >
            <div className="relative h-48 sm:h-56 overflow-hidden">
              <img
                src={img(currentStop.stop.imageUrl)}
                alt={stopName(currentStop)}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#12141A] via-[#12141A]/35 to-transparent" />
              <div className="absolute top-4 start-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0D12]/80 backdrop-blur-md border border-[#C8A25A]/40 px-3 py-1 text-[11px] font-medium text-[#E7D4B0]">
                  <Footprints className="h-3.5 w-3.5 text-[#C8A25A]" />
                  <span>{isAr ? phaseMeta.walking.ar : phaseMeta.walking.en}</span>
                </span>
              </div>
              <div className="absolute bottom-4 inset-x-5">
                <div className="flex items-center gap-2 text-xs text-[#C8A25A] font-medium">
                  <span>{currentStop.stop.zone}</span>
                  <span className="opacity-50">·</span>
                  <span className="text-[#E8DDC8]/90">{priorityLabel}</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl text-[#F6F1E7] leading-tight">
                  {stopName(currentStop)}
                </h2>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* Clear Walking Directions & Timing */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#D9CFC0]">
                <span className="inline-flex items-center gap-1.5">
                  <Footprints className="h-3.5 w-3.5 text-[#C8A25A]" />
                  <strong>{currentStop.walkingMinutesFromPrev} {isAr ? 'دقائق مشي' : 'min walk'}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#C8A25A]" />
                  <span>~{currentStop.estimatedMinutes} {isAr ? 'دقيقة استكشاف' : 'min here'}</span>
                </span>
                {currentStop.stop.floorId && (
                  <span className="text-[#B8AC99]">
                    {currentStop.stop.floorId === 'L2'
                      ? isAr
                        ? 'الطابق العلوي (L2)'
                        : 'Upper Galleries (L2)'
                      : isAr
                        ? 'الطابق الأرضي (L1)'
                        : 'Ground Level (L1)'}
                  </span>
                )}
              </div>

              {currentStop.directionsFromPrev && (
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-1.5">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#C8A25A]">
                    {isAr ? 'اتجاه المشي' : 'Walking Guidance'}
                  </div>
                  <p className="text-sm text-[#F6F1E7] leading-relaxed">
                    {currentStop.directionsFromPrev.summary}
                  </p>
                  {currentStop.directionsFromPrev.signageCue && (
                    <p className="text-xs text-[#E7D4B0]/85 pt-0.5">
                      {currentStop.directionsFromPrev.signageCue}
                    </p>
                  )}
                  {currentStop.directionsFromPrev.floorChange && (
                    <p className="text-xs text-emerald-300/90 pt-0.5">
                      {currentStop.directionsFromPrev.floorChange}
                    </p>
                  )}
                </div>
              )}

              {/* One Primary Contextual Action + Fast Discovery + Map */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={onArrive}
                  data-testid="button-confirm-arrived"
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#C8A25A] text-[#0B0D12] py-4 px-6 text-sm font-bold hover:bg-[#D8B46C] active:scale-[0.99] transition-all"
                >
                  <Compass className="h-4 w-4" />
                  <span>{isAr ? 'وصلت إلى المحطة' : "I've Arrived"}</span>
                </button>
                <button
                  type="button"
                  onClick={onBeginDiscovery}
                  data-testid="button-quick-discover"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#C8A25A]/35 bg-[#C8A25A]/10 px-4 py-3.5 text-xs font-semibold text-[#E7D4B0] hover:bg-[#C8A25A]/20 transition-colors"
                >
                  <Eye className="h-3.5 w-3.5 text-[#C8A25A]" />
                  <span>{isAr ? 'افتح القصة فوراً' : 'Open Story Now'}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenMap}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-3.5 text-xs font-semibold text-[#F6F1E7] hover:bg-white/[0.09] transition-colors"
                >
                  <MapIcon className="h-3.5 w-3.5 text-[#C8A25A]" />
                  <span>{isAr ? 'الخريطة' : 'Map'}</span>
                </button>
              </div>
              <p className="text-[11px] text-center text-[#B8AC99]/75">
                {isAr
                  ? 'تأكيد بنقرة واحدة أو مسح QR اللوحة اليوم · المرحلة ٢: ربط تلقائي عبر Wi-Fi / BLE المتحف'
                  : '1-tap or gallery plaque QR check-in today · Phase 2: GEM Wi-Fi / BLE auto-check-in'}
              </p>
            </div>
          </motion.section>
        )}

        {/* ============================================================
            5. ARRIVAL STATE — "Why is this recommended for me?"
            ============================================================ */}
        {phase === 'arrival' && currentStop && (
          <motion.section
            key={`arrival-${currentStop.stopId}`}
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35 }}
            className="rounded-3xl overflow-hidden bg-[#12141A] border border-[#C8A25A]/40"
            data-testid="state-arrival"
          >
            {/* Immersive Artifact Reveal */}
            <div className="relative h-64 sm:h-80 overflow-hidden">
              <motion.img
                initial={{ scale: 1.07 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                src={img(currentStop.stop.imageUrl)}
                alt={stopName(currentStop)}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#12141A] via-[#12141A]/30 to-transparent" />
              <div className="absolute top-4 start-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C8A25A] text-[#0B0D12] px-3 py-1 text-[11px] font-bold">
                  <Sparkles className="h-3 w-3" />
                  <span>{isAr ? phaseMeta.arrival.ar : phaseMeta.arrival.en}</span>
                </span>
              </div>
              <div className="absolute bottom-5 inset-x-5 space-y-1">
                <div className="text-xs text-[#E7D4B0]">{currentStop.stop.zone}</div>
                <h2 className="font-display text-3xl sm:text-4xl text-[#F6F1E7] leading-tight">
                  {stopName(currentStop)}
                </h2>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* Warm Human Explanation — Why Recommended */}
              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#C8A25A]">
                  {isAr ? 'لماذا هذه المحطة لك؟' : 'Why This Stop For You'}
                </div>
                <p className="text-base text-[#F6F1E7] leading-relaxed">
                  {buildHumanRecommendation(currentStop, journey, isAr)}
                </p>
              </div>

              {/* Contextual Group Avatars (Distinct Family Experience) */}
              {isGroup && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#B8AC99]">
                    <Users className="h-3.5 w-3.5 text-[#C8A25A]" />
                    {currentStop.role === 'your_moment' && currentStop.assignedToMember
                      ? isAr
                        ? `لحظة ${currentStop.assignedToMember}`
                        : `${currentStop.assignedToMember}’s Moment`
                      : isAr
                        ? 'اكتشاف مشترك'
                        : 'Crossroads · Everyone'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {journey.members.map((m, idx) => {
                      const highlighted =
                        currentStop.role !== 'your_moment' ||
                        currentStop.assignedToMember === m.name;
                      const av = getAvatarSpec(VOTING_AVATARS[idx % VOTING_AVATARS.length].id, idx);
                      return (
                        <span
                          key={m.name}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium border transition-opacity',
                            highlighted
                              ? 'border-[#C8A25A]/60 bg-[#C8A25A]/15 text-[#F6F1E7]'
                              : 'border-white/10 bg-white/[0.03] text-[#B8AC99] opacity-55',
                          )}
                        >
                          <span
                            className="h-4 w-4 rounded-full inline-grid place-items-center text-[9px] font-bold"
                            style={{ backgroundColor: av.bg, color: av.text }}
                          >
                            {m.name.slice(0, 1).toUpperCase()}
                          </span>
                          <span>{m.name}</span>
                        </span>
                      );
                    })}
                  </div>
                  {currentStop.memberPerspectives && currentStop.memberPerspectives.length > 1 && (
                    <div
                      className="w-full grid sm:grid-cols-2 gap-2 rounded-2xl bg-white/[0.03] border border-[#C8A25A]/22 p-3 mt-1"
                      data-testid="group-harmony-lenses"
                    >
                      {currentStop.memberPerspectives.slice(0, 4).map((mp) => (
                        <div key={mp.memberName} className="text-xs leading-snug">
                          <span className="font-semibold text-[#E7D4B0]">{mp.memberName}: </span>
                          <span className="text-[#B8AC99]">{mp.hook}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={onBeginDiscovery}
                data-testid="button-begin-discovery"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#C8A25A] text-[#0B0D12] py-4 text-sm font-bold hover:bg-[#D8B46C] active:scale-[0.99] transition-all"
              >
                <Eye className="h-4 w-4" />
                <span>{isAr ? 'ابدأ الاكتشاف بعينيك' : 'Begin Eyes-Up Discovery'}</span>
              </button>
            </div>
          </motion.section>
        )}

        {/* ============================================================
            6. DISCOVERY STATE — "What should I discover when I arrive?"
            ============================================================ */}
        {phase === 'discovery' && currentStop && (
          <motion.section
            key={`discovery-${currentStop.stopId}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="rounded-3xl bg-[#12141A] border border-[#C8A25A]/35 p-5 sm:p-6 space-y-5"
            data-testid="state-discovery"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#C8A25A]">
                  <Eye className="h-3.5 w-3.5" />
                  <span>{isAr ? 'ارفع عينيك للأثر الحقيقي' : 'Look Up at the Real Artifact'}</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl text-[#F6F1E7] mt-1">
                  {stopName(currentStop)}
                </h2>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setFascinatedLocal(true);
                  onFascinated(currentStop.stopId);
                }}
                aria-label={isAr ? 'أبهرني هذا الأثر' : 'This fascinates me'}
                data-testid="button-fascinated-stop"
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all',
                  fascinatedLocal
                    ? 'bg-[#C8A25A]/20 border-[#C8A25A] text-[#F5DC9B]'
                    : 'bg-white/[0.04] border-white/15 text-[#D9CFC0] hover:border-[#C8A25A]/50',
                )}
              >
                <Heart className={cn('h-3.5 w-3.5', fascinatedLocal && 'fill-[#C8A25A] text-[#C8A25A]')} />
                <span>{isAr ? 'أبهرني' : 'Love This'}</span>
              </button>
            </div>

            {/* Eyes-Up Look Up Prompt */}
            <div className="rounded-2xl bg-[#C8A25A]/10 border border-[#C8A25A]/35 p-4 space-y-2">
              <p className="font-display text-lg sm:text-xl text-[#F6F1E7] leading-snug">
                “{isGroup ? currentStop.stop.lookUp.groupQuestion : currentStop.stop.lookUp.soloQuestion}”
              </p>
              {currentStop.stop.lookUp.visualDetailHint && (
                <p className="text-xs text-[#E7D4B0]/90">
                  {currentStop.stop.lookUp.visualDetailHint}
                </p>
              )}
              <p className="text-[11px] text-[#B8AC99]">
                {isAr
                  ? 'ضع هاتفك جانباً للحظة وتأمل التفاصيل أمامك.'
                  : 'Lower your phone for a moment and spot this detail in person.'}
              </p>
            </div>

            {/* Group Perspective Switcher (when in Group Mode) */}
            {isGroup && currentStop.memberPerspectives.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                {currentStop.memberPerspectives.map((mp, idx) => (
                  <button
                    key={mp.memberName}
                    type="button"
                    onClick={() => setActiveMemberIdx(idx)}
                    className={cn(
                      'rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors',
                      idx === activeMemberIdx
                        ? 'bg-[#C8A25A] text-[#0B0D12] border-[#C8A25A]'
                        : 'bg-white/[0.04] text-[#D9CFC0] border-white/15 hover:border-[#C8A25A]/50',
                    )}
                  >
                    {mp.memberName}
                  </button>
                ))}
              </div>
            )}

            {/* Progressive Disclosure: Story + Audio + Deep Dive */}
            {activePerspective && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStoryOpen((v) => !v)}
                    data-testid="button-toggle-story"
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 px-3.5 py-2 text-xs font-medium text-[#F6F1E7]"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#C8A25A]" />
                    <span>{storyOpen ? (isAr ? 'إخفاء القصة' : 'Hide Story') : (isAr ? 'اقرأ القصة' : 'Reveal Story')}</span>
                    {storyOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={toggleAudio}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 px-3.5 py-2 text-xs font-medium text-[#F6F1E7]"
                  >
                    {speaking ? <Pause className="h-3.5 w-3.5 text-[#C8A25A]" /> : <Volume2 className="h-3.5 w-3.5 text-[#C8A25A]" />}
                    <span>{speaking ? (isAr ? 'إيقاف الصوت' : 'Pause Audio') : (isAr ? 'استمع للقصة' : 'Listen')}</span>
                  </button>
                </div>

                <AnimatePresence>
                  {storyOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-3 text-sm text-[#D9CFC0] leading-relaxed">
                        <div className="font-semibold text-[#E7D4B0]">{activePerspective.angleTitle}</div>
                        <p>{activePerspective.story}</p>
                        {!deepDiveOpen ? (
                          <button
                            type="button"
                            onClick={() => {
                              setDeepDiveOpen(true);
                              onDeepDive(currentStop.stopId);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#C8A25A] hover:underline"
                          >
                            <Play className="h-3 w-3" />
                            <span>{isAr ? 'تعمّق أكثر في القصة' : 'Go Deeper'}</span>
                          </button>
                        ) : (
                          <p className="pt-2 border-t border-white/10 text-xs sm:text-sm text-[#B8AC99]">
                            {activePerspective.deepDive}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Primary Completion CTA + Skip / Show Similar */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={onCompleteDiscovery}
                data-testid="button-complete-discovery"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#C8A25A] text-[#0B0D12] py-4 text-sm font-bold hover:bg-[#D8B46C] active:scale-[0.99] transition-all"
              >
                <Check className="h-4 w-4" />
                <span>
                  {nextStop
                    ? isAr
                      ? 'أتممت الاكتشاف'
                      : 'Complete Discovery'
                    : isAr
                      ? 'إنهاء الرحلة وفتح التذكار'
                      : 'Complete Final Discovery'}
                </span>
              </button>
              <div className="flex items-center justify-center gap-4 text-xs text-[#B8AC99]">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onSkipCurrentStop(currentStop.stopId)}
                  className="inline-flex items-center gap-1 hover:text-[#E8DDC8] transition-colors"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  <span>{isAr ? 'تخطي المحطة' : 'Skip this stop'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onReplanTrigger('something_different')}
                  className="inline-flex items-center gap-1 hover:text-[#C8A25A] transition-colors"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>{isAr ? 'اقترح شيئاً مشابهاً' : 'Show something similar'}</span>
                </button>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Quiet One-Handed Comfort Trigger (hidden when already in comfort/replanning) */}
      {phase !== 'comfort' && phase !== 'replanning' && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={onOpenComfort}
            data-testid="button-need-a-break"
            className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#12141A]/90 px-4 py-2 text-xs font-medium text-[#B8AC99] hover:text-[#F6F1E7] hover:border-[#C8A25A]/40 transition-colors"
          >
            <Coffee className="h-3.5 w-3.5 text-[#C8A25A]" />
            <span>{isAr ? 'تحتاج استراحة أو تعديل المسار؟' : 'Need a break or route adjustment?'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
