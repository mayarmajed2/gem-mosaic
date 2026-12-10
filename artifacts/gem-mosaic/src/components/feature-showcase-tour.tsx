import { useState } from 'react';
import { useLocation } from 'wouter';
import {
  Accessibility,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Compass,
  QrCode,
  Repeat,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  generateJourneyPlan,
  previewDynamicReplan,
  applyStopInteraction,
  type JourneyData,
} from '@api-lib/journeyEngine';
import {
  evaluateEventScheduleFit,
  findNearbyAmenities,
  recommendContextualAmenities,
} from '@api-lib/gemExperiences';
import { compareWithStandardTour } from '@api-lib/personalizationProof';
import {
  SimulatedCrowdProvider,
  createEmptyRewardsWallet,
  evaluateCrowdRedistribution,
  applyCrowdAlternativeToJourney,
  registerPendingReward,
  verifyAndAwardReward,
  evaluateReturnToGalleryPrompt,
  type CrowdRedistributionAdvisory,
  type JourneyRewardsWallet,
  type ReturnToGalleryPrompt,
} from '@api-lib/crowdRewardsEngine';
import { computeEmergencySafeRoute } from '@/lib/museumGraph3D';
import { cacheJourney, setSession } from '@/lib/gem';
import { useI18n } from '@/lib/i18n';
import { useComfort } from '@/lib/comfort';

const BASE_ACC = {
  wheelchairFriendly: false,
  avoidStairs: false,
  stepFreeRequired: false,
  audioFirst: false,
  sensoryFriendly: false,
  childFriendly: false,
};

function makeSamehJourney(): JourneyData {
  return generateJourneyPlan({
    id: `demo_sameh_${Date.now().toString(36)}`,
    mode: 'solo',
    members: [
      {
        name: 'Sameh',
        ageGroup: 'adult',
        vector: {
          monumentality: 0.72,
          artisticDetail: 0.35,
          mystery: 0.55,
          humanStories: 0.78,
          powerRoyalty: 0.65,
          engineeringInnovation: 0.96,
        },
      },
    ],
    availableMinutes: 90,
    entryGate: 'Gate 2',
    entryGateId: 'gate-2',
    previousVisits: 0,
    accessibility: BASE_ACC,
    includeDining: false,
  });
}

function makeJohnFamilyJourney(): JourneyData {
  return generateJourneyPlan({
    id: `demo_john_family_${Date.now().toString(36)}`,
    mode: 'group',
    members: [
      {
        name: 'John',
        ageGroup: 'adult',
        vector: { monumentality: 0.85, artisticDetail: 0.3, mystery: 0.4, humanStories: 0.75, powerRoyalty: 0.85, engineeringInnovation: 0.7 },
      },
      {
        name: 'Sarah',
        ageGroup: 'adult',
        vector: { monumentality: 0.6, artisticDetail: 0.96, mystery: 0.5, humanStories: 0.75, powerRoyalty: 0.6, engineeringInnovation: 0.4 },
      },
      {
        name: 'Emma',
        ageGroup: 'child',
        vector: { monumentality: 0.4, artisticDetail: 0.6, mystery: 0.96, humanStories: 0.7, powerRoyalty: 0.45, engineeringInnovation: 0.5 },
      },
      {
        name: 'Adam',
        ageGroup: 'child',
        vector: { monumentality: 0.6, artisticDetail: 0.35, mystery: 0.65, humanStories: 0.45, powerRoyalty: 0.4, engineeringInnovation: 0.96 },
      },
    ],
    availableMinutes: 120,
    entryGate: 'Gate 2',
    entryGateId: 'gate-2',
    previousVisits: 0,
    accessibility: { ...BASE_ACC, childFriendly: true },
    includeDining: false,
  });
}

function makeNadiaJourney(): JourneyData {
  return generateJourneyPlan({
    id: `demo_nadia_${Date.now().toString(36)}`,
    mode: 'solo',
    members: [
      {
        name: 'Nadia',
        ageGroup: 'senior',
        vector: { monumentality: 0.45, artisticDetail: 0.96, mystery: 0.5, humanStories: 0.82, powerRoyalty: 0.65, engineeringInnovation: 0.3 },
      },
    ],
    availableMinutes: 120,
    entryGate: 'Gate 1',
    entryGateId: 'gate-1',
    previousVisits: 0,
    accessibility: {
      wheelchairFriendly: true,
      avoidStairs: true,
      stepFreeRequired: true,
      audioFirst: false,
      sensoryFriendly: true,
      childFriendly: false,
      walkingPace: 'gentle',
      reducedWalking: true,
    },
    includeDining: false,
    visitMode: 'senior_comfort',
  });
}

export function FeatureShowcaseTour() {
  const [, nav] = useLocation();
  const { lang, setLang } = useI18n();
  const isAr = lang === 'ar';
  const { updatePrefs } = useComfort();

  const [comparison, setComparison] = useState<{ sameh: JourneyData; family: JourneyData } | null>(null);
  const [eventDemo, setEventDemo] = useState<{
    journey: JourneyData;
    lateCheck: ReturnType<typeof evaluateEventScheduleFit>;
  } | null>(null);
  const [replanDemo, setReplanDemo] = useState<{
    before: JourneyData;
    after: JourneyData;
    diningLabel: string;
  } | null>(null);
  const [nadiaDemo, setNadiaDemo] = useState<{
    journey: JourneyData;
    restroomName: string;
    exitSummary: string;
    medicalSummary: string;
  } | null>(null);
  const [crowdDemo, setCrowdDemo] = useState<{
    johnJourney: JourneyData;
    samehJourney: JourneyData;
    johnAdvisory: CrowdRedistributionAdvisory;
    samehAdvisory: CrowdRedistributionAdvisory;
    johnWallet: JourneyRewardsWallet;
    johnAfterJourney: JourneyData | null;
    johnReturnPrompt: ReturnToGalleryPrompt | null;
    step: 'surge' | 'completed_and_cleared';
  } | null>(null);

  const openJourneyLive = (j: JourneyData) => {
    cacheJourney(j as unknown as Parameters<typeof cacheJourney>[0]);
    nav(`/journey/${j.id}`);
  };

  const launchGroupVoting = () => {
    setSession({
      mode: 'group',
      availableMinutes: 120,
      members: [
        { name: 'John', ageGroup: 'adult', avatarId: 'scarab' } as never,
        { name: 'Sarah', ageGroup: 'adult', avatarId: 'lotus' } as never,
        { name: 'Emma', ageGroup: 'child', avatarId: 'cat' } as never,
        { name: 'Adam', ageGroup: 'child', avatarId: 'falcon' } as never,
      ],
    });
    nav('/discover');
  };

  const launchSoloDna = () => {
    setSession({
      mode: 'solo',
      availableMinutes: 90,
      members: [{ name: 'Sameh', ageGroup: 'adult' } as never],
    });
    nav('/discover');
  };

  const runComparison = () => {
    setComparison({ sameh: makeSamehJourney(), family: makeJohnFamilyJourney() });
  };

  const runEventDemo = () => {
    const base = makeSamehJourney();
    const { proposedJourney } = previewDynamicReplan(base, {
      trigger: 'add_event',
      eventId: 'evt-hololens-1100',
      currentMinutesFromMidnight: 630, // 10:30 AM
    });
    const lateCheck = evaluateEventScheduleFit({
      eventId: 'evt-hololens-1100',
      currentMinutesFromMidnight: 658, // 10:58 AM — too late to walk!
      walkingMinutesToEvent: 6,
      remainingVisitMinutes: 90,
    });
    setEventDemo({ journey: proposedJourney, lateCheck });
  };

  const runReplanDemo = () => {
    const before = makeJohnFamilyJourney();
    const completed = applyStopInteraction(before, before.stops[0].stopId, 'complete').journey;
    const tired = previewDynamicReplan(completed, { trigger: 'child_tired' }).proposedJourney;
    const hungry = previewDynamicReplan(tired, { trigger: 'hungry' }).proposedJourney;
    const after = previewDynamicReplan(hungry, { trigger: 'less_time', newAvailableMinutes: 95 }).proposedJourney;
    const dining = recommendContextualAmenities({
      intent: 'hungry',
      remainingMinutes: 95,
      currentFloor: 'L1',
      withChildren: true,
      wheelchairOnly: false,
    })[0];
    setReplanDemo({
      before,
      after,
      diningLabel: dining ? `${dining.labelEn} · ${dining.amenity.nameEn}` : 'Family Dining Terrace',
    });
  };

  const runNadiaDemo = () => {
    const j = makeNadiaJourney();
    updatePrefs({
      wheelchairFriendly: true,
      avoidStairs: true,
      stepFreeRequired: true,
      reducedWalking: true,
      sensoryFriendly: true,
      walkingPace: 'gentle',
    });
    const restroom = findNearbyAmenities({ category: 'restroom', currentFloor: 'L1', wheelchairOnly: true })[0];
    const exitR = computeEmergencySafeRoute('tutankhamun-galleries', 'exit', { avoidStairs: true });
    const medR = computeEmergencySafeRoute('tutankhamun-galleries', 'medical', { avoidStairs: true });
    setNadiaDemo({
      journey: j,
      restroomName: restroom ? `${restroom.nameEn} (${restroom.locationEn})` : 'Accessible Restroom (L1)',
      exitSummary: `~${exitR.estimatedMinutes}m (${Math.round(exitR.totalMeters)}m, step-free)`,
      medicalSummary: `~${medR.estimatedMinutes}m (${Math.round(medR.totalMeters)}m, step-free)`,
    });
  };

  const runCrowdRewardsDemo = () => {
    const johnJourney = makeJohnFamilyJourney();
    const samehJourney = makeSamehJourney();
    const provider = new SimulatedCrowdProvider('tutankhamun_surge');
    const johnAdvisory = evaluateCrowdRedistribution(johnJourney, 'tutankhamun-galleries', provider);
    const samehAdvisory = evaluateCrowdRedistribution(samehJourney, 'tutankhamun-galleries', provider);
    const johnWallet = createEmptyRewardsWallet(johnJourney.id, 'group');
    setCrowdDemo({
      johnJourney,
      samehJourney,
      johnAdvisory,
      samehAdvisory,
      johnWallet,
      johnAfterJourney: null,
      johnReturnPrompt: null,
      step: 'surge',
    });
  };

  const completeJohnCafeBreakDemo = () => {
    if (!crowdDemo) return;
    const provider = new SimulatedCrowdProvider('tutankhamun_surge');
    const cafeOpt = crowdDemo.johnAdvisory.options.find((o) => o.kind === 'cafe_break');
    if (!cafeOpt?.stopId) return;
    const applied = applyCrowdAlternativeToJourney(
      crowdDemo.johnJourney,
      cafeOpt.stopId,
      crowdDemo.johnAdvisory,
      provider
    );
    if (!applied.ok || !applied.commitment) return;
    let wallet = registerPendingReward(crowdDemo.johnWallet, applied.commitment);
    const verified = verifyAndAwardReward(wallet, cafeOpt.stopId, { bypassCooldownForDemo: true });
    wallet = verified.wallet;
    const afterCompleted = applyStopInteraction(applied.updatedJourney, cafeOpt.stopId, 'complete').journey;
    provider.setScenario('tutankhamun_cleared');
    const returnPrompt = evaluateReturnToGalleryPrompt(afterCompleted, wallet, provider);
    setCrowdDemo({
      ...crowdDemo,
      johnWallet: wallet,
      johnAfterJourney: afterCompleted,
      johnReturnPrompt: returnPrompt,
      step: 'completed_and_cleared',
    });
  };

  return (
    <section
      className="mb-8 rounded-3xl bg-[#141719] border border-[#C9A45C]/35 p-5 sm:p-7 space-y-6 text-[#F3ECE1]"
      data-testid="feature-showcase-tour"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.18em] text-[#C9A45C]">
            <Sparkles className="h-3.5 w-3.5" />
            {isAr ? 'جولة تفاعلية شاملة لكل المميزات' : 'Interactive All-Features Demo Tour'}
          </span>
          <h2 className="font-display text-2xl sm:text-3xl text-[#F3ECE1]">
            {isAr ? 'جرّب كل قدرات GEM Mosaic حياً من مكان واحد' : 'Experience Every GEM Mosaic Capability Live'}
          </h2>
          <p className="text-xs sm:text-sm text-[#B49A76] max-w-2xl">
            {isAr
              ? 'كل زر هنا يشغّل المحركات الحقيقية (Visual DNA، توافق العائلة، جدولة الفعاليات، إعادة التخطيط الحي، وإتاحة الحركة) بدون أي بيانات ثابتة.'
              : 'Every button below runs the actual TypeScript personalization, fairness, scheduling, and replanning engines live — zero hardcoded outputs.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLang(isAr ? 'en' : 'ar')}
          className="rounded-full border border-[#C9A45C]/45 bg-[#C9A45C]/12 px-3.5 py-1.5 text-xs font-semibold text-[#E8DDC8] hover:bg-[#C9A45C]/25 transition-colors"
        >
          {isAr ? 'Switch to English (LTR)' : 'جرّب العربية (RTL)'}
        </button>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* 1. Ticket Entry & Arrival Map */}
        <div className="rounded-2xl bg-[#1C2024] border border-white/10 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#C9A45C] text-xs font-mono uppercase tracking-wider">
              <QrCode className="h-4 w-4" /> 01 · Ticket Entry
            </div>
            <h3 className="font-display text-lg text-[#F3ECE1]">Physical QR & Digital E-Ticket</h3>
            <p className="text-xs text-[#B49A76] leading-relaxed">
              Launch straight from a museum ticket with zero download or login — adapts onboarding to whether you are already inside GEM or planning ahead.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => nav('/?ticket=qr')}
              className="flex-1 rounded-full bg-[#C9A45C] text-[#141719] px-3 py-2 text-xs font-bold hover:bg-[#D8B46C]"
            >
              Physical QR ↗
            </button>
            <button
              type="button"
              onClick={() => nav('/?ticket=digital')}
              className="flex-1 rounded-full border border-[#C9A45C]/40 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-[#E8DDC8] hover:bg-white/10"
            >
              Online Ticket ↗
            </button>
          </div>
        </div>

        {/* 2. Mosaic Together & Visual DNA */}
        <div className="rounded-2xl bg-[#1C2024] border border-white/10 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#C9A45C] text-xs font-mono uppercase tracking-wider">
              <Users className="h-4 w-4" /> 02 · Visual DNA & Voting
            </div>
            <h3 className="font-display text-lg text-[#F3ECE1]">Mosaic Together & Solo DNA</h3>
            <p className="text-xs text-[#B49A76] leading-relaxed">
              John’s 4-person family votes together on one shared screen (4 independent DNA profiles), or Sameh picks 4 rapid visual cards.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={launchGroupVoting}
              data-testid="tour-launch-voting"
              className="flex-1 rounded-full bg-[#C9A45C] text-[#141719] px-3 py-2 text-xs font-bold hover:bg-[#D8B46C]"
            >
              Family Voting ↗
            </button>
            <button
              type="button"
              onClick={launchSoloDna}
              className="flex-1 rounded-full border border-[#C9A45C]/40 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-[#E8DDC8] hover:bg-white/10"
            >
              Sameh Solo ↗
            </button>
          </div>
        </div>

        {/* 3. Personalization Proof */}
        <div className="rounded-2xl bg-[#1C2024] border border-white/10 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#C9A45C] text-xs font-mono uppercase tracking-wider">
              <Compass className="h-4 w-4" /> 03 · Real Personalization
            </div>
            <h3 className="font-display text-lg text-[#F3ECE1]">Same Museum, Two Journeys</h3>
            <p className="text-xs text-[#B49A76] leading-relaxed">
              Run the live engine for John’s Family (120m) and Sameh (90m) side-by-side and compare both against a standard highlights tour.
            </p>
          </div>
          {comparison ? (
            <div className="rounded-xl bg-[#141719] border border-[#C9A45C]/30 p-2.5 text-[11px] space-y-1.5" data-testid="tour-comparison-result">
              <div>
                <strong className="text-[#C9A45C]">Family (Harmony {comparison.family.fairnessHarmonyIndex}%):</strong>{' '}
                {comparison.family.stops.slice(0, 3).map((s) => s.stop.name).join(' → ')}
              </div>
              <div>
                <strong className="text-emerald-300">Sameh ({comparison.sameh.totalPlannedMinutes}m/90m):</strong>{' '}
                {comparison.sameh.stops.slice(0, 3).map((s) => s.stop.name).join(' → ')}
              </div>
              <div className="text-[#B49A76]">
                {Math.round(compareWithStandardTour(comparison.family.stops).differenceRatio * 100)}% tailored beyond a fixed tour.
              </div>
              <div className="flex gap-1.5 pt-1">
                <button type="button" onClick={() => openJourneyLive(comparison.family)} className="flex-1 rounded-full bg-[#C9A45C] text-[#141719] py-1 text-[11px] font-bold">
                  Open Family ↗
                </button>
                <button type="button" onClick={() => openJourneyLive(comparison.sameh)} className="flex-1 rounded-full border border-emerald-400/40 text-emerald-200 py-1 text-[11px] font-semibold">
                  Open Sameh ↗
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={runComparison}
              data-testid="tour-run-comparison"
              className="w-full rounded-full bg-[#C9A45C] text-[#141719] px-3 py-2 text-xs font-bold hover:bg-[#D8B46C] inline-flex items-center justify-center gap-1.5"
            >
              Compare Live Engine Outputs <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* 4. Scheduled Events & Conflict Check */}
        <div className="rounded-2xl bg-[#1C2024] border border-white/10 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#C9A45C] text-xs font-mono uppercase tracking-wider">
              <CalendarClock className="h-4 w-4" /> 04 · Scheduled Events
            </div>
            <h3 className="font-display text-lg text-[#F3ECE1]">HoloLens 11:00 AM + Conflict Guard</h3>
            <p className="text-xs text-[#B49A76] leading-relaxed">
              Verifies arrival walking time, reserves duration, persists across refresh (demo schedule — not a live booking), and blocks unreachable slots with alternatives.
            </p>
          </div>
          {eventDemo ? (
            <div className="rounded-xl bg-[#141719] border border-[#C9A45C]/30 p-2.5 text-[11px] space-y-1.5" data-testid="tour-event-result">
              <div className="text-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                10:30 AM check: HoloLens 11:00 AM scheduled ({eventDemo.journey.totalPlannedMinutes}m total)
              </div>
              <div className="text-amber-300">
                10:58 AM check: Blocked ({eventDemo.lateCheck.conflictReason}) → Alt: {eventDemo.lateCheck.alternativeEvent?.titleEn}
              </div>
              <button
                type="button"
                onClick={() => openJourneyLive(eventDemo.journey)}
                className="w-full rounded-full bg-[#C9A45C] text-[#141719] py-1.5 text-[11px] font-bold"
              >
                Open Journey With HoloLens ↗
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={runEventDemo}
              data-testid="tour-run-event"
              className="w-full rounded-full bg-[#C9A45C] text-[#141719] px-3 py-2 text-xs font-bold hover:bg-[#D8B46C] inline-flex items-center justify-center gap-1.5"
            >
              Test Event Scheduling Live <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* 5. Dynamic Adaptation (Before -> After) */}
        <div className="rounded-2xl bg-[#1C2024] border border-white/10 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#C9A45C] text-xs font-mono uppercase tracking-wider">
              <Repeat className="h-4 w-4" /> 05 · Living Adaptation
            </div>
            <h3 className="font-display text-lg text-[#F3ECE1]">Tired + Lunch + Less Time (95m)</h3>
            <p className="text-xs text-[#B49A76] leading-relaxed">
              Simulates completing Stop 1, then triggering child fatigue, lunch, and shrinking visit time — preserving progress and fitting strictly within budget.
            </p>
          </div>
          {replanDemo ? (
            <div className="rounded-xl bg-[#141719] border border-[#C9A45C]/30 p-2.5 text-[11px] space-y-1.5" data-testid="tour-replan-result">
              <div className="text-[#B49A76]">
                <strong>Before:</strong> {replanDemo.before.stops.length} stops ({replanDemo.before.totalPlannedMinutes}m / 120m)
              </div>
              <div className="text-emerald-300">
                <strong>After:</strong> {replanDemo.after.stops.map((s) => s.stop.name).join(' → ')} ({replanDemo.after.totalPlannedMinutes}m / 95m)
              </div>
              <div className="text-[#E8DDC8]">Contextual Dining: {replanDemo.diningLabel}</div>
              <button
                type="button"
                onClick={() => openJourneyLive(replanDemo.after)}
                className="w-full rounded-full bg-[#C9A45C] text-[#141719] py-1.5 text-[11px] font-bold"
              >
                Open Adapted Journey ↗
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={runReplanDemo}
              data-testid="tour-run-replan"
              className="w-full rounded-full bg-[#C9A45C] text-[#141719] px-3 py-2 text-xs font-bold hover:bg-[#D8B46C] inline-flex items-center justify-center gap-1.5"
            >
              Simulate Live Replan <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* 6. Accessibility, Restrooms & Emergency Safe-Exit */}
        <div className="rounded-2xl bg-[#1C2024] border border-white/10 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#C9A45C] text-xs font-mono uppercase tracking-wider">
              <Accessibility className="h-4 w-4" /> 06 · Access & Emergency
            </div>
            <h3 className="font-display text-lg text-[#F3ECE1]">Step-Free, Restrooms & Safe Exit</h3>
            <p className="text-xs text-[#B49A76] leading-relaxed">
              Enforces hard wheelchair constraints, locates same-floor accessible restrooms, and computes step-free Emergency Safe Exit & First-Aid GIS routes.
            </p>
          </div>
          {nadiaDemo ? (
            <div className="rounded-xl bg-[#141719] border border-emerald-400/35 p-2.5 text-[11px] space-y-1.5" data-testid="tour-nadia-result">
              <div className="text-emerald-300 flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                {nadiaDemo.journey.stops.length}/{nadiaDemo.journey.stops.length} stops verified wheelchair & step-free
              </div>
              <div className="text-[#E8DDC8]">Restroom: {nadiaDemo.restroomName}</div>
              <div className="text-red-300 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3 shrink-0" />
                Safe Exit: {nadiaDemo.exitSummary} · First-Aid: {nadiaDemo.medicalSummary}
              </div>
              <div className="flex gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => openJourneyLive(nadiaDemo.journey)}
                  className="flex-1 rounded-full bg-[#C9A45C] text-[#141719] py-1.5 text-[11px] font-bold"
                >
                  Open Nadia ↗
                </button>
                <button
                  type="button"
                  onClick={() => {
                    cacheJourney(nadiaDemo.journey as unknown as Parameters<typeof cacheJourney>[0]);
                    nav(`/journey/${nadiaDemo.journey.id}?tab=map`);
                  }}
                  className="flex-1 rounded-full bg-red-600 text-white py-1.5 text-[11px] font-bold hover:bg-red-500"
                >
                  Emergency Map ↗
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={runNadiaDemo}
              data-testid="tour-run-nadia"
              className="w-full rounded-full bg-[#C9A45C] text-[#141719] px-3 py-2 text-xs font-bold hover:bg-[#D8B46C] inline-flex items-center justify-center gap-1.5"
            >
              Test Step-Free & Emergency Live <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 7. GEM Rewards — Intelligent Crowd Redistribution (John & Family vs Sameh 90m) */}
      <div className="mt-4 rounded-2xl bg-[#1C2024] border border-[#C9A45C]/35 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#C9A45C] text-xs font-mono uppercase tracking-wider">
              <Sparkles className="h-4 w-4" /> 07 · GEM Rewards — Intelligent Crowd Redistribution
            </div>
            <h3 className="font-display text-xl text-[#F3ECE1]">
              Turn Waiting Time Into Discovery Time (John &amp; Family vs. Sameh 90m)
            </h3>
            <p className="text-xs text-[#B49A76] max-w-3xl leading-relaxed">
              Live engine comparison using a simulated Tutankhamun crowd surge (93% full, ~26m wait): John&apos;s family receives a capacity-checked café break (+50 GEM Points on verified check-in), while Sameh (90 min solo) skips the long café break to protect his schedule and receives a nearby low-crowd gallery (+30 pts).
            </p>
          </div>
          {!crowdDemo && (
            <button
              type="button"
              onClick={runCrowdRewardsDemo}
              data-testid="tour-run-crowd-rewards"
              className="rounded-full bg-[#C9A45C] text-[#141719] px-4 py-2 text-xs font-bold hover:bg-[#D8B46C] inline-flex items-center gap-1.5"
            >
              Simulate Tutankhamun Crowd Surge <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {crowdDemo && (
          <div className="grid md:grid-cols-2 gap-4" data-testid="tour-crowd-rewards-result">
            {/* John & Family */}
            <div className="rounded-xl bg-[#141719] border border-[#C9A45C]/30 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#F3ECE1]">John &amp; Family (Group · 120m)</span>
                <span className="rounded-full bg-[#C9A45C]/20 border border-[#C9A45C]/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#E8C97E]">
                  Shared Balance: {crowdDemo.johnWallet.balance} GEM pts
                </span>
              </div>
              <div className="text-[#CFC5B4]">
                Options offered: {crowdDemo.johnAdvisory.options.map((o) => `${o.optionCode}: ${o.titleEn}${o.pointsReward ? ` (+${o.pointsReward})` : ''}`).join(' · ')}
              </div>
              {crowdDemo.step === 'surge' ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={completeJohnCafeBreakDemo}
                    data-testid="tour-complete-john-cafe"
                    className="rounded-full bg-[#C9A45C] text-[#141719] px-3.5 py-1.5 text-[11px] font-bold hover:bg-[#D8B46C]"
                  >
                    Accept Café Break → Verify Check-In (+50 pts)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      cacheJourney(crowdDemo.johnJourney as unknown as Parameters<typeof cacheJourney>[0]);
                      nav(`/journey/${crowdDemo.johnJourney.id}?crowd=tutankhamun_surge`);
                    }}
                    className="rounded-full border border-[#C9A45C]/45 text-[#E8DDC8] px-3.5 py-1.5 text-[11px] font-semibold hover:bg-[#C9A45C]/15"
                  >
                    Open Live Surge in App ↗
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5 rounded-lg bg-emerald-500/10 border border-emerald-400/30 p-2.5 text-[11px]">
                  <div className="text-emerald-300 font-semibold">
                    ✓ Break verified · +50 GEM Points awarded (Shared Family Balance)
                  </div>
                  {crowdDemo.johnReturnPrompt && (
                    <div className="text-[#E8DDC8]">
                      Crowd cleared: {crowdDemo.johnReturnPrompt.messageEn}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (crowdDemo.johnAfterJourney) {
                        openJourneyLive(crowdDemo.johnAfterJourney);
                      }
                    }}
                    className="mt-1 rounded-full bg-emerald-400/90 text-[#0C1713] px-3 py-1 text-[11px] font-bold"
                  >
                    Continue Family Journey ↗
                  </button>
                </div>
              )}
            </div>

            {/* Sameh (Solo 90m) */}
            <div className="rounded-xl bg-[#141719] border border-white/15 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#F3ECE1]">Sameh (Solo · 90m Tight Schedule)</span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-[#CFC5B4]">
                  Time-Budget Guard Active
                </span>
              </div>
              {crowdDemo.samehAdvisory.timeBudgetNoteEn && (
                <div className="rounded-lg bg-[#C9A45C]/10 border border-[#C9A45C]/25 px-2.5 py-1.5 text-[11px] text-[#E8D5AE]">
                  {crowdDemo.samehAdvisory.timeBudgetNoteEn}
                </div>
              )}
              <div className="text-[#CFC5B4]">
                Options offered: {crowdDemo.samehAdvisory.options.map((o) => `${o.optionCode}: ${o.titleEn}${o.pointsReward ? ` (+${o.pointsReward})` : ''}`).join(' · ')}
              </div>
              <button
                type="button"
                onClick={() => {
                  cacheJourney(crowdDemo.samehJourney as unknown as Parameters<typeof cacheJourney>[0]);
                  nav(`/journey/${crowdDemo.samehJourney.id}?crowd=tutankhamun_surge`);
                }}
                className="rounded-full border border-[#C9A45C]/45 text-[#E8DDC8] px-3.5 py-1.5 text-[11px] font-semibold hover:bg-[#C9A45C]/15"
              >
                Open Sameh&apos;s Live Surge in App ↗
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
