import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useParams, Link } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import {
  useGetJourney, getGetJourneyQueryKey, useReplanJourney, useInteractWithStop, useListStops, useGetStop, getGetStopQueryKey,
} from '@workspace/api-client-react';
import type { Journey, JourneyStop, JourneyReplanInputTrigger, StopInteractionInputAction } from '@workspace/api-client-react';
import {
  Map as MapIcon, List, WifiOff, Shuffle, Users2, X, Play, Pause, Square,
  Heart, BookOpen, Check, SkipForward, Eye, Footprints, ShieldCheck, FlaskConical, Activity, Repeat, Sparkles, Flag,
  Navigation, Compass, ChevronDown, ChevronUp, ArrowRight, Accessibility, Clock, Volume2, LogIn, LogOut,
} from 'lucide-react';
import { cacheJourney, cachedJourney, MEMBER_COLORS, ROLE_META, topDim, nearbyGemTip } from '@/lib/gem';
import {
  GEM_GATES,
  resolveFrontendGate,
  LEGACY_RING_META,
  getLegacyRingForStop,
  type AccessGateId,
} from '@/lib/accessGates';
import { syncJourneyToOfflineCache, warmJourneyOfflineCache } from '@/lib/offline-sw';
import { getActiveJuryScenario, recordJourneyPreferences } from '@/lib/returning-visitor';
import { useI18n } from '@/lib/i18n';
import { useComfort } from '@/lib/comfort';
import { DnaRadar, StopImage, ErrorPanel, Pill } from '@/components/gem-ui';
import { IndoorMap } from '@/components/indoor-map';
import { ContentDepthViewer } from '@/components/content-depth-viewer';
import { LivePulseStrip } from '@/components/live-pulse-strip';
import { LivingMosaicCard, type LivingMosaicPayload } from '@/components/living-mosaic-card';
import { ContextualJourneyStage } from '@/components/contextual-journey-stage';
import { buildLivingDnaWhisper, parseStopCheckInParam, resolveVisitorPhase } from '@/lib/journey-state';
import { compareWithStandardTour } from '@api-lib/personalizationProof';
import { JuryDemoModal } from '@/components/jury-demo-panel';
import { CrowdRedistributionCard } from '@/components/crowd-redistribution-card';
import { GemRewardsDrawer } from '@/components/gem-rewards-drawer';
import {
  GEM_DEMO_REWARDS,
  type CrowdAlternativeOption,
  type CrowdDemoScenarioId,
  type CrowdRedistributionAdvisory,
  type GemDemoRewardOffer,
  type JourneyRewardsWallet,
  type ReturnToGalleryPrompt,
} from '@api-lib/crowdRewardsEngine';
import { cn } from '@/lib/utils';

/** Deduplicate consecutive identical zone names in signage breadcrumbs (e.g. A → B → B => A → B) */
function dedupeSignageCue(raw: string): string {
  const sep = raw.includes('→') ? '→' : raw.includes('->') ? '->' : null;
  if (!sep) return raw;
  const parts = raw
    .split(sep)
    .map((p) => p.trim())
    .filter(Boolean);
  const deduped: string[] = [];
  for (const p of parts) {
    if (deduped.length === 0 || deduped[deduped.length - 1].toLowerCase() !== p.toLowerCase()) {
      deduped.push(p);
    }
  }
  return deduped.join(' → ');
}

interface DnaShiftBannerData {
  dimensionLabelEn: string;
  dimensionLabelAr: string;
  deltaPercent: number;
  previousArchetype: string;
  newArchetype: string;
  upgradedStopCandidate: {
    replacedStopName: string;
    replacedStopArabicName: string;
    newStopId: string;
    newStopName: string;
    newStopArabicName: string;
  } | null;
}

interface SmartDetourDealData {
  id: string;
  congestedStopId: string;
  congestedStopName: string;
  congestedStopArabicName: string;
  currentWaitMinutes: number;
  projectedClearInMinutes: number;
  detourStop: {
    stopId: string;
    name: string;
    arabicName: string;
    zone: string;
    category: string;
    estimatedMinutes: number;
    walkMinutes: number;
    imageUrl: string;
  };
  dnaMatchPercent: number;
  bonusHookEn: string;
  bonusHookAr: string;
  minutesSaved: number;
}

export default function JourneyPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { t, lang } = useI18n();
  const { setDrawerOpen: setComfortOpen } = useComfort();
  const qc = useQueryClient();
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const q = useGetJourney(id, {
    query: {
      enabled: !!id,
      queryKey: getGetJourneyQueryKey(id),
      retry: online ? 1 : 0,
    },
  });
  const [view, setView] = useState<'now' | 'map' | 'route'>(() => {
    if (typeof window === 'undefined') return 'now';
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab === 'map') return 'map';
    if (tab === 'route' || tab === 'timeline' || tab === 'dna') return 'route';
    return 'now';
  });
  const [autoStartMapNav, setAutoStartMapNav] = useState(false);
  const [openStop, setOpenStop] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);
  const [swapFor, setSwapFor] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [juryModalOpen, setJuryModalOpen] = useState(false);
  const [livingData, setLivingData] = useState<LivingMosaicPayload | null>(null);
  const [livingBusy, setLivingBusy] = useState(false);
  const [dnaShift, setDnaShift] = useState<DnaShiftBannerData | null>(null);
  const [detourDeal, setDetourDeal] = useState<SmartDetourDealData | null>(null);
  const [highlightedStopId, setHighlightedStopId] = useState<string | null>(null);
  const [deferredStopId, setDeferredStopId] = useState<string | null>(null);
  const [aiExplainOpen, setAiExplainOpen] = useState(false);
  const [demoStepConsumed, setDemoStepConsumed] = useState(false);
  const [gatePickerOpen, setGatePickerOpen] = useState(false);
  const [harmonySheetOpen, setHarmonySheetOpen] = useState(false);
  const [gateSwitching, setGateSwitching] = useState(false);
  const [manualPhase, setManualPhase] = useState<'walking' | 'arrival' | 'discovery'>('walking');
  const [justCompletedStop, setJustCompletedStop] = useState<JourneyStop | null>(null);
  const [comfortActive, setComfortActive] = useState(false);
  const [crowdAdvisory, setCrowdAdvisory] = useState<CrowdRedistributionAdvisory | null>(null);
  const [returnPrompt, setReturnPrompt] = useState<ReturnToGalleryPrompt | null>(null);
  const [rewardsWallet, setRewardsWallet] = useState<JourneyRewardsWallet | null>(null);
  const [demoRewardsCatalog, setDemoRewardsCatalog] = useState<GemDemoRewardOffer[]>(GEM_DEMO_REWARDS);
  const [crowdScenario, setCrowdScenario] = useState<CrowdDemoScenarioId>('normal');
  const [rewardsDrawerOpen, setRewardsDrawerOpen] = useState(false);
  const [crowdBusy, setCrowdBusy] = useState(false);
  const replan = useReplanJourney();
  const quickInteract = useInteractWithStop();

  const refreshCrowdStatus = async (journeyId: string) => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journeyId)}/crowd-status`);
      if (res.ok) {
        const data = await res.json();
        setCrowdScenario(data.scenario ?? 'normal');
        setCrowdAdvisory(data.advisory ?? null);
        setReturnPrompt(data.returnPrompt ?? null);
        setRewardsWallet(data.wallet ?? null);
        setDemoRewardsCatalog(data.demoRewardsCatalog ?? []);
      }
    } catch {
      /* offline-safe */
    }
  };

  const triggerCrowdScenario = async (journeyId: string, scenario: CrowdDemoScenarioId) => {
    setCrowdBusy(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journeyId)}/crowd-scenario`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenario }),
      });
      if (res.ok) {
        const data = await res.json();
        setCrowdScenario(data.scenario ?? scenario);
        setCrowdAdvisory(data.advisory ?? null);
        setReturnPrompt(data.returnPrompt ?? null);
        setRewardsWallet(data.wallet ?? null);
        setDemoRewardsCatalog(data.demoRewardsCatalog ?? []);
      }
    } catch {
      /* offline-safe */
    } finally {
      setCrowdBusy(false);
    }
  };

  const refreshLivingMosaic = async (journeyId: string) => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journeyId)}/living-mosaic`);
      if (res.ok) {
        setLivingData((await res.json()) as LivingMosaicPayload);
      }
    } catch {
      /* offline-safe */
    }
  };

  useEffect(() => {
    if (id && online) {
      void refreshLivingMosaic(id);
      const urlCrowd = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('crowd') : null;
      if (urlCrowd === 'tutankhamun_surge' || urlCrowd === 'tutankhamun_cleared' || urlCrowd === 'cafe_full_displacement_test') {
        void triggerCrowdScenario(id, urlCrowd);
      } else {
        void refreshCrowdStatus(id);
      }
    }
  }, [id, online]);

  useEffect(() => {
    const on = () => {
      setOnline(true);
      if (id) void qc.invalidateQueries({ queryKey: getGetJourneyQueryKey(id) });
    };
    const off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, [id, qc]);

  const localCached = useMemo(() => (id ? cachedJourney(id) : null), [id]);
  const journey: Journey | null = q.data ?? localCached;
  const isOfflineView = !online || (q.isError && Boolean(journey));

  useEffect(() => {
    if (q.data) {
      cacheJourney(q.data);
      recordJourneyPreferences(q.data);
      void warmJourneyOfflineCache(q.data, import.meta.env.BASE_URL);
    }
  }, [q.data]);

  // Gallery plaque QR check-in (?stop=<stopId> or ?checkin=<stopId>) jumps straight into Discovery
  useEffect(() => {
    if (!journey || typeof window === 'undefined') return;
    const checkedStopId = parseStopCheckInParam(window.location.search);
    if (!checkedStopId) return;
    const matched = journey.stops.find((s) => s.stopId === checkedStopId);
    if (!matched) return;
    const activeStop =
      journey.stops.find((s) => s.status === 'current') ??
      journey.stops.find((s) => s.status === 'upcoming') ??
      null;
    if (activeStop && activeStop.stopId === matched.stopId) {
      setManualPhase('discovery');
    } else {
      setOpenStop(matched.stopId);
    }
  }, [journey?.id]);

  const setJourney = (j: Journey) => {
    qc.setQueryData(getGetJourneyQueryKey(id), j);
    cacheJourney(j);
    recordJourneyPreferences(j);
    void syncJourneyToOfflineCache(j);
  };
  const activeJuryMeta = journey ? getActiveJuryScenario(journey.id) : null;

  const doReplan = (trigger: JourneyReplanInputTrigger, extra: Record<string, unknown> = {}) => {
    if (!journey) return;
    if (!online) {
      setNote(t('jrn.offlineEditNotice'));
      return;
    }
    replan.mutate({ id, data: { trigger, ...extra } }, {
      onSuccess: (j) => { setJourney(j); setNote(j.lastReplanReason ?? 'Route updated.'); setSwapFor(null); },
      onError: () => { setNote(t('jrn.offlineEditNotice')); },
    });
  };

  // Auto-dismiss soft preference-shift toast after 5 seconds (must stay above early returns)
  useEffect(() => {
    if (!dnaShift) return;
    const timer = setTimeout(() => setDnaShift(null), 5000);
    return () => clearTimeout(timer);
  }, [dnaShift]);

  // Support 1-click Jury 60-Second Showcase deep-links (?demoStep=mutate|detour) — must stay above early returns
  useEffect(() => {
    if (demoStepConsumed || !journey || typeof window === 'undefined') return;
    const step = new URLSearchParams(window.location.search).get('demoStep');
    if (step !== 'mutate' && step !== 'detour') return;
    const activeSt =
      journey.stops.find((s) => s.status === 'current') ??
      journey.stops.find((s) => s.status === 'upcoming') ??
      null;
    if (!activeSt) return;
    setDemoStepConsumed(true);
    if (step === 'mutate') {
      void fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/living-mosaic/mutate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stopId: activeSt.stopId, signal: 'deep_dive_opened' }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.journey) {
            setJourney(data.journey);
            if (data.dnaShift) setDnaShift(data.dnaShift);
            void refreshLivingMosaic(journey.id);
          }
        })
        .catch(() => {});
    } else if (step === 'detour') {
      void fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/living-mosaic/detour-preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetStopId: 'tutankhamun-galleries' }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.deal) setDetourDeal(data.deal);
        })
        .catch(() => {});
    }
  }, [demoStepConsumed, journey]);

  if (q.isLoading && !journey) return <JourneySkeleton />;
  if (!journey) return <ErrorPanel title="We couldn't find this journey" onRetry={() => q.refetch()} />;

  const isGroup = journey.mode === 'group';
  const stops = [...journey.stops].sort((a, b) => a.order - b.order);
  const active = stops.find((s) => s.stopId === openStop) ?? null;
  const done = stops.filter((s) => s.status === 'completed').length;
  const stampedCount = stops.filter((s) => s.lookUpDone).length;
  const currentStop = stops.find((s) => s.status === 'current') ?? stops.find((s) => s.status === 'upcoming') ?? null;
  const nextStop = currentStop ? stops.find((s) => s.order > currentStop.order && s.status !== 'skipped' && s.status !== 'completed') ?? null : null;
  const remainingMinutes = stops
    .filter((s) => s.status === 'current' || s.status === 'upcoming')
    .reduce((acc, s) => acc + s.walkingMinutesFromPrev + s.estimatedMinutes, 0);
  const estFinishTime = new Date(Date.now() + remainingMinutes * 60_000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  const handleAcceptCrowdOption = async (opt: CrowdAlternativeOption) => {
    if (!opt.stopId) return;
    setCrowdBusy(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/crowd-redistribution/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chosenStopId: opt.stopId,
          targetStopId: crowdAdvisory?.targetStopId ?? 'tutankhamun-galleries',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.journey) {
          qc.setQueryData(getGetJourneyQueryKey(journey.id), data.journey);
          cacheJourney(data.journey);
        }
        if (data.wallet) setRewardsWallet(data.wallet);
        setCrowdAdvisory(null);
        setNote(lang === 'ar' ? data.explanationAr : data.explanationEn);
        setManualPhase('walking');
      }
    } finally {
      setCrowdBusy(false);
    }
  };

  const handleDeclineCrowdOption = async () => {
    setCrowdBusy(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/crowd-redistribution/decline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetStopId: crowdAdvisory?.targetStopId ?? 'tutankhamun-galleries' }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.wallet) setRewardsWallet(data.wallet);
        setCrowdAdvisory(null);
      }
    } finally {
      setCrowdBusy(false);
    }
  };

  const handleVerifyRewardCheckin = async (stopId: string) => {
    setCrowdBusy(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/rewards/verify-checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stopId, bypassCooldownForDemo: true }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.journey) {
          qc.setQueryData(getGetJourneyQueryKey(journey.id), data.journey);
          cacheJourney(data.journey);
        }
        if (data.wallet) setRewardsWallet(data.wallet);
        setNote(lang === 'ar' ? data.messageAr : data.messageEn);
        // After completing the break in a demo surge, transition simulated crowd to cleared so return prompt appears
        if (crowdScenario === 'tutankhamun_surge' || crowdScenario === 'cafe_full_displacement_test') {
          await triggerCrowdScenario(journey.id, 'tutankhamun_cleared');
        } else if (data.returnPrompt) {
          setReturnPrompt(data.returnPrompt);
        }
      }
    } finally {
      setCrowdBusy(false);
    }
  };

  const handleRedeemDemoReward = async (rewardOfferId: string) => {
    setCrowdBusy(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/rewards/redeem`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rewardOfferId }),
      });
      const data = await res.json();
      if (res.ok && data.wallet) {
        setRewardsWallet(data.wallet);
      }
      return data;
    } finally {
      setCrowdBusy(false);
    }
  };

  const activePendingRewardForCurrentStop =
    rewardsWallet?.pendingCommitments.find(
      (c) => c.status === 'pending_checkin' && currentStop && c.stopId === currentStop.stopId
    ) ?? null;

  const completeCurrentAndAdvance = () => {
    if (!currentStop) return;
    if (!online) {
      setNote(t('jrn.offlineEditNotice'));
      return;
    }
    const completedSnapshot = currentStop;
    quickInteract.mutate(
      { id: journey.id, stopId: currentStop.stopId, data: { action: 'complete', memberName: null } },
      {
        onSuccess: (r) => {
          setJourney(r.journey);
          setJustCompletedStop(completedSnapshot);
          setManualPhase('walking');
        },
        onError: () => {
          setNote(t('jrn.offlineEditNotice'));
        },
      }
    );
  };

  const stampCurrentLookUp = () => {
    if (!currentStop) return;
    if (!online) {
      setNote(t('jrn.offlineEditNotice'));
      return;
    }
    quickInteract.mutate(
      { id: journey.id, stopId: currentStop.stopId, data: { action: 'lookup_done', memberName: null } },
      {
        onSuccess: (r) => {
          setJourney(r.journey);
        },
        onError: () => {
          setNote(t('jrn.offlineEditNotice'));
        },
      }
    );
  };

  const handleLockTile = async (stopId: string) => {
    if (!online) {
      setNote(t('jrn.offlineEditNotice'));
      return;
    }
    setLivingBusy(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/living-mosaic/lock-tile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stopId }),
      });
      if (res.ok) {
        const data = (await res.json()) as { journey: Journey; lockedTileStopIds: string[] };
        setJourney(data.journey);
        setLivingData((prev) => (prev ? { ...prev, lockedTileStopIds: data.lockedTileStopIds } : prev));
      }
    } finally {
      setLivingBusy(false);
    }
  };

  const handlePassEcho = async (stopId: string, echoId: string, moodTag: string) => {
    if (!online) {
      setNote(t('jrn.offlineEditNotice'));
      return;
    }
    setLivingBusy(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/living-mosaic/pass-echo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stopId, echoId, moodTag }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          journey: Journey;
          passedEchoes: LivingMosaicPayload['passedEchoes'];
          lockedTileStopIds: string[];
        };
        setJourney(data.journey);
        setLivingData((prev) =>
          prev ? { ...prev, passedEchoes: data.passedEchoes, lockedTileStopIds: data.lockedTileStopIds } : prev
        );
      }
    } finally {
      setLivingBusy(false);
    }
  };

  const handleMutateDna = async (stopId: string, interactionType: 'amazed' | 'deep_dive_opened' | 'extended_dwell' | 'skipped' | 'too_crowded') => {
    if (!online) return;
    setLivingBusy(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/living-mosaic/mutate-dna`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stopId, interactionType }),
      });
      if (res.ok) {
        const data = (await res.json()) as { journey: Journey; dnaShiftSummary: DnaShiftBannerData | null };
        setJourney(data.journey);
        if (data.dnaShiftSummary) {
          setDnaShift(data.dnaShiftSummary);
          if (data.dnaShiftSummary.upgradedStopCandidate?.newStopId) {
            setHighlightedStopId(data.dnaShiftSummary.upgradedStopCandidate.newStopId);
          }
        }
        void refreshLivingMosaic(journey.id);
      }
    } finally {
      setLivingBusy(false);
    }
  };

  const handleUndoDnaShift = async () => {
    if (!online) return;
    setLivingBusy(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/living-mosaic/mutate-dna`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ undo: true }),
      });
      if (res.ok) {
        const data = (await res.json()) as { journey: Journey };
        setJourney(data.journey);
        setDnaShift(null);
        void refreshLivingMosaic(journey.id);
      }
    } finally {
      setLivingBusy(false);
    }
  };

  const handlePreviewDetour = async (congestedStopId?: string | null) => {
    if (!online) {
      setNote(t('jrn.offlineEditNotice'));
      return;
    }
    setLivingBusy(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/living-mosaic/detour-deal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'preview', congestedStopId: congestedStopId ?? null }),
      });
      if (res.ok) {
        const data = (await res.json()) as { deal: SmartDetourDealData };
        setDetourDeal(data.deal);
      }
    } finally {
      setLivingBusy(false);
    }
  };

  const handleAcceptDetour = async () => {
    if (!detourDeal || !online) return;
    setLivingBusy(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/living-mosaic/detour-deal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'accept', congestedStopId: detourDeal.congestedStopId }),
      });
      if (res.ok) {
        const data = (await res.json()) as { journey: Journey; deal: SmartDetourDealData };
        setJourney(data.journey);
        setHighlightedStopId(data.deal.detourStop.stopId);
        setDeferredStopId(data.deal.congestedStopId);
        setDetourDeal(null);
        setNote(
          lang === 'ar'
            ? `تم تفعيل المسار البديل إلى ${data.deal.detourStop.arabicName} — وفّرت ~${data.deal.minutesSaved} دقيقة!`
            : `Smart Detour active → ${data.deal.detourStop.name} (${data.deal.dnaMatchPercent}% DNA match, saved ~${data.deal.minutesSaved}m).`
        );
        setView('map');
        setAutoStartMapNav(true);
        void refreshLivingMosaic(journey.id);
      }
    } finally {
      setLivingBusy(false);
    }
  };

  const handleSwitchGate = async (gateId: AccessGateId) => {
    if (!journey) return;
    if (!online) {
      setNote(t('jrn.offlineEditNotice'));
      return;
    }
    setGateSwitching(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/gate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entryGateId: gateId }),
      });
      if (res.ok) {
        const updated = (await res.json()) as Journey;
        setJourney(updated);
        const g = resolveFrontendGate(gateId);
        setNote(
          lang === 'ar'
            ? `تم تحديث بوابة الدخول إلى ${g.pillAr} وإعادة حساب المسار والمشي الأولي (~${g.walkMinutes} د).`
            : `Entry Gate updated to ${g.pillEn} — recalculated first-leg walk (~${g.walkMinutes}m) & campus order.`
        );
        setGatePickerOpen(false);
      }
    } finally {
      setGateSwitching(false);
    }
  };

  const handleAddBridge = async (sourceStopId: string) => {
    if (!journey || !online) return;
    setLivingBusy(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/living-mosaic/bridge-add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceStopId }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          journey: Journey;
          bridge: { presentExtensionEn: string; presentExtensionAr: string; targetStopId: string; walkMinutes: number };
          added: boolean;
        };
        setJourney(data.journey);
        setHighlightedStopId(data.bridge.targetStopId);
        setNote(
          lang === 'ar'
            ? `تمت إضافة تجربة الحاضر إلى مسارك: ${data.bridge.presentExtensionAr} (${data.bridge.walkMinutes} د).`
            : `Bridged Past → Present: added ${data.bridge.presentExtensionEn} (${data.bridge.walkMinutes}m away) to your journey.`
        );
        void refreshLivingMosaic(journey.id);
      }
    } finally {
      setLivingBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 md:px-6 py-5 pb-32">
      {/* Offline Mode Banner when browsing cached journey without signal */}
      {isOfflineView && (
        <div
          role="status"
          aria-live="polite"
          data-testid="banner-offline-mode"
          className="mb-3 rounded-2xl bg-terracotta/12 border border-terracotta/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <WifiOff className="h-4 w-4 text-terracotta shrink-0 mt-0.5" />
            <div className="min-w-0">
              <span className="font-semibold text-foreground block">
                {t('jrn.offlineBannerTitle')}
              </span>
              <span className="block text-[11px] text-muted-foreground leading-snug">
                {t('jrn.offlineBannerDesc')}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void q.refetch()}
            data-testid="button-offline-retry"
            className="rounded-full bg-card border border-terracotta/40 text-terracotta px-3 py-1 text-[11px] font-semibold hover:bg-terracotta/10 transition-colors shrink-0"
          >
            {t('jrn.offlineRetry')}
          </button>
        </div>
      )}

      {/* Jury Demonstration Simulation Banner (when launched via Jury Demo Mode) */}
      {activeJuryMeta && (
        <div
          className="mb-3 rounded-2xl bg-terracotta/12 border border-terracotta/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
          data-testid="banner-jury-active"
        >
          <div className="flex items-center gap-2 min-w-0">
            <FlaskConical className="h-4 w-4 text-terracotta shrink-0" />
            <div className="min-w-0">
              <span className="font-semibold text-foreground">
                {t('jury.activeBadge')}: {lang === 'ar' ? activeJuryMeta.titleAr : activeJuryMeta.titleEn}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                {t('jury.simBanner')}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setJuryModalOpen(true)}
            data-testid="button-switch-jury-scenario"
            className="rounded-full bg-terracotta text-white px-3 py-1 text-[11px] font-semibold hover:opacity-95 transition-opacity shrink-0"
          >
            {t('jury.switchBtn')}
          </button>
        </div>
      )}

      {/* Calm, minimal editorial journey header */}
      <div className="rounded-2xl bg-[#12141A]/90 border border-[#C8A25A]/20 px-4 py-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono text-[#B8AC99]">
              <span>
                {lang === 'ar'
                  ? `المحطة ${Math.min(done + 1, stops.length)} من ${stops.length}`
                  : `Stop ${Math.min(done + 1, stops.length)} of ${stops.length}`}
              </span>
              {isOfflineView && (
                <span className="text-terracotta inline-flex items-center gap-1">
                  <WifiOff className="h-3 w-3" /> {t('jrn.offlineSaved')}
                </span>
              )}
            </div>
            <h1 className="text-xl md:text-2xl font-display leading-tight truncate mt-0.5 text-[#F6F1E7]" data-testid="text-narrative-title">
              {journey.narrativeThread.title}
            </h1>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setRewardsDrawerOpen(true)}
              data-testid="button-gem-rewards-pill"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C8A25A]/15 hover:bg-[#C8A25A]/25 border border-[#C8A25A]/45 px-2.5 py-1.5 text-xs font-semibold text-[#E8C97E] transition-colors"
              title={lang === 'ar' ? 'نقاط GEM والمكافآت التجريبية' : 'GEM Points & Proposed Rewards'}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#C8A25A]" />
              <span>{rewardsWallet?.balance ?? 0} GEM</span>
            </button>
            <button
              type="button"
              disabled={crowdBusy}
              onClick={() =>
                void triggerCrowdScenario(
                  journey.id,
                  crowdScenario === 'tutankhamun_surge' ? 'tutankhamun_cleared' : 'tutankhamun_surge'
                )
              }
              data-testid="button-toggle-crowd-sim"
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] px-2.5 py-1.5 text-[11px] font-medium text-[#CFC5B4] transition-colors"
              title={lang === 'ar' ? 'محاكاة ازدحام قاعة توت عنخ آمون' : 'Simulate Tutankhamun Crowd Surge (Demo)'}
            >
              <Activity className="h-3 w-3 text-[#C8A25A]" />
              <span>
                {crowdScenario === 'tutankhamun_surge'
                  ? lang === 'ar'
                    ? 'هدوء الزحام'
                    : 'Clear Crowd'
                  : lang === 'ar'
                    ? 'محاكاة زحام'
                    : 'Crowd Sim'}
              </span>
            </button>
            {isGroup && (
              <button
                type="button"
                onClick={() => setHarmonySheetOpen(true)}
                data-testid="button-group-harmony-pill"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C8A25A]/15 hover:bg-[#C8A25A]/25 border border-[#C8A25A]/45 px-3 py-1.5 text-xs font-semibold text-[#E7D4B0] transition-colors"
              >
                <Users2 className="h-3.5 w-3.5 text-[#C8A25A]" />
                <span>{lang === 'ar' ? `العائلة (${journey.members.length})` : `Group (${journey.members.length})`}</span>
              </button>
            )}
          </div>
        </div>
        <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-[#C8A25A] transition-all duration-500"
            style={{ width: `${stops.length ? Math.max(8, (done / stops.length) * 100) : 0}%` }}
          />
        </div>
      </div>

      {/* Clean 3-tab segmented switcher: Journey | Map | Route */}
      <div className="mt-4 grid grid-cols-3 rounded-2xl bg-[#12141A] p-1 gap-1 border border-white/10">
        <button
          onClick={() => { setView('now'); setAutoStartMapNav(false); }}
          data-testid="button-view-now"
          className={cn(
            'py-2.5 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-all',
            view === 'now' ? 'bg-[#C8A25A] text-[#0B0D12] font-semibold' : 'text-[#B8AC99] hover:text-[#F6F1E7]'
          )}
        >
          <Eye className="h-3.5 w-3.5" /> {lang === 'ar' ? 'الآن' : 'Journey'}
        </button>
        <button
          onClick={() => { setView('map'); setAutoStartMapNav(false); }}
          data-testid="button-view-map"
          className={cn(
            'py-2.5 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-all',
            view === 'map' ? 'bg-[#C8A25A] text-[#0B0D12] font-semibold' : 'text-[#B8AC99] hover:text-[#F6F1E7]'
          )}
        >
          <MapIcon className="h-3.5 w-3.5" /> {t('jrn.siteMap')}
        </button>
        <button
          onClick={() => { setView('route'); setAutoStartMapNav(false); }}
          data-testid="button-view-timeline"
          className={cn(
            'py-2.5 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-all',
            view === 'route' ? 'bg-[#C8A25A] text-[#0B0D12] font-semibold' : 'text-[#B8AC99] hover:text-[#F6F1E7]'
          )}
        >
          <List className="h-3.5 w-3.5" /> {lang === 'ar' ? `المسار (${stops.length})` : `Route (${stops.length})`}
        </button>
      </div>

      {/* Focused single-mode content area */}
      <div className="mt-4">
        <AnimatePresence mode="wait">
          {view === 'now' && (
            <motion.div key="now" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {(() => {
                const resolvedPhase = resolveVisitorPhase({
                  currentStop,
                  manualPhase,
                  justCompletedStop,
                  comfortActive,
                  replanNotice: note,
                  hasDetourOffer: Boolean(detourDeal),
                });
                const livingWhisper = dnaShift
                  ? buildLivingDnaWhisper(
                      dnaShift.dimensionLabelEn,
                      dnaShift.dimensionLabelAr,
                      dnaShift.upgradedStopCandidate?.newStopName ?? null,
                      dnaShift.upgradedStopCandidate?.newStopArabicName ?? null,
                      isGroup,
                      lang === 'ar',
                    )
                  : null;
                return (
                  <div className="grid lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-8 space-y-4">
                      <CrowdRedistributionCard
                        advisory={crowdAdvisory}
                        activePendingForCurrentStop={activePendingRewardForCurrentStop}
                        returnPrompt={returnPrompt}
                        busy={crowdBusy}
                        onAcceptOption={(opt) => void handleAcceptCrowdOption(opt)}
                        onDecline={() => void handleDeclineCrowdOption()}
                        onVerifyCheckin={(stopId) => void handleVerifyRewardCheckin(stopId)}
                        onReturnToGallery={() => {
                          setReturnPrompt(null);
                          setView('map');
                          setAutoStartMapNav(true);
                        }}
                        onOpenRewards={() => setRewardsDrawerOpen(true)}
                      />
                      <ContextualJourneyStage
                        phase={resolvedPhase}
                        journey={journey}
                        currentStop={currentStop}
                        nextStop={nextStop}
                        justCompletedStop={justCompletedStop}
                        doneCount={done}
                        totalStops={stops.length}
                        livingWhisper={livingWhisper}
                        replanNotice={note}
                        detourSummary={
                          detourDeal
                            ? {
                                congestedName: lang === 'ar' ? detourDeal.congestedStopArabicName : detourDeal.congestedStopName,
                                waitMinutes: detourDeal.currentWaitMinutes,
                                detourName: lang === 'ar' ? detourDeal.detourStop.arabicName : detourDeal.detourStop.name,
                                minutesSaved: detourDeal.minutesSaved,
                                hook: lang === 'ar' ? detourDeal.bonusHookAr : detourDeal.bonusHookEn,
                              }
                            : null
                        }
                        busy={quickInteract.isPending || replan.isPending || livingBusy}
                        onArrive={() => setManualPhase('arrival')}
                        onBeginDiscovery={() => {
                          setManualPhase('discovery');
                          stampCurrentLookUp();
                        }}
                        onCompleteDiscovery={completeCurrentAndAdvance}
                        onContinueToNext={() => {
                          setJustCompletedStop(null);
                          setManualPhase('walking');
                        }}
                        onOpenMap={() => { setView('map'); setAutoStartMapNav(true); }}
                        onOpenComfort={() => setComfortActive(true)}
                        onCloseComfort={() => setComfortActive(false)}
                        onReplanTrigger={(trigger) => {
                          if (trigger === 'avoid_crowds') {
                            void handlePreviewDetour();
                          } else {
                            doReplan(trigger);
                          }
                        }}
                        onSkipCurrentStop={(sid) => {
                          quickInteract.mutate(
                            { id: journey.id, stopId: sid, data: { action: 'skip', memberName: null } },
                            {
                              onSuccess: (r) => {
                                setJourney(r.journey);
                                setManualPhase('walking');
                              },
                            },
                          );
                        }}
                        onAddEventToJourney={(evt) => {
                          doReplan('add_event' as JourneyReplanInputTrigger, { eventId: evt.id });
                        }}
                        onOpenAccessibilityDrawer={() => setComfortOpen(true)}
                        onAcceptDetour={() => void handleAcceptDetour()}
                        onDismissDetour={() => setDetourDeal(null)}
                        onDismissReplan={() => setNote(null)}
                        onFascinated={(sid) => void handleMutateDna(sid, 'amazed')}
                        onDeepDive={(sid) => void handleMutateDna(sid, 'deep_dive_opened')}
                        onUndoWhisper={() => void handleUndoDnaShift()}
                      />
                    </div>

                    {/* Desktop Architectural Route Progression Rail */}
                    <aside className="hidden lg:block lg:col-span-4 rounded-3xl bg-[#191D20] border border-[#C9A45C]/22 p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#C9A45C]">
                          {lang === 'ar' ? 'تسلسل محطاتك' : 'Your Living Trail'}
                        </span>
                        <span className="font-mono text-[11px] text-[#B49A76]">
                          ~{remainingMinutes} {lang === 'ar' ? 'د' : 'min'}
                        </span>
                      </div>
                      <ol className="space-y-2">
                        {stops.map((s, idx) => {
                          const isCurrent = currentStop?.stopId === s.stopId;
                          const isDone = s.status === 'completed';
                          return (
                            <li key={s.stopId}>
                              <button
                                type="button"
                                onClick={() => setOpenStop(s.stopId)}
                                className={cn(
                                  'w-full flex items-center gap-3 rounded-2xl p-2.5 text-start border transition-all',
                                  isCurrent
                                    ? 'bg-[#C9A45C]/14 border-[#C9A45C]/60'
                                    : isDone
                                      ? 'bg-emerald-500/8 border-emerald-500/25 opacity-80'
                                      : 'bg-white/[0.02] border-white/8 hover:border-[#C9A45C]/35',
                                )}
                              >
                                <span
                                  className={cn(
                                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-mono font-bold',
                                    isDone
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : isCurrent
                                        ? 'bg-[#C9A45C] text-[#141719]'
                                        : 'bg-white/8 text-[#B49A76]',
                                  )}
                                >
                                  {isDone ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="truncate text-xs font-semibold text-[#E8DDC8]">
                                    {lang === 'ar' ? s.stop.arabicName || s.stop.name : s.stop.name}
                                  </div>
                                  <div className="text-[10px] text-[#B49A76]">
                                    {s.walkingMinutesFromPrev}m · {s.stop.zone}
                                  </div>
                                </div>
                              </button>
                            </li>
                          );
                        })}
                      </ol>
                      {(() => {
                        const proof = compareWithStandardTour(stops);
                        if (proof.personalStopIds.length === 0 || proof.uniqueToVisitorIds.length === 0) return null;
                        return (
                          <div className="rounded-2xl bg-[#C9A45C]/8 border border-[#C9A45C]/25 px-3.5 py-2.5 text-[11px] text-[#E8DDC8]/90 leading-relaxed">
                            <span className="font-mono text-[10px] uppercase tracking-wider text-[#C9A45C] block mb-0.5">
                              {lang === 'ar' ? 'مقارنة بالجولة القياسية' : 'Beyond a Standard Tour'}
                            </span>
                            {lang === 'ar'
                              ? `${proof.uniqueToVisitorIds.length} من أصل ${proof.personalStopIds.length} محطات مخصصة لذوقكم خارج الجولة التقليدية — بترتيب يراعي تدفّق المتحف.`
                              : `${proof.uniqueToVisitorIds.length} of ${proof.personalStopIds.length} stops are tailored beyond a standard highlights tour — ordered with GEM’s natural flow.`}
                          </div>
                        );
                      })()}
                    </aside>
                  </div>
                );
              })()}
            </motion.div>
          )}

          {view === 'map' && (
            <motion.div key="m" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <IndoorMap
                stops={stops}
                entryGate={journey.entryGate}
                journey={journey}
                onOpen={setOpenStop}
                onGateChange={(gid) => void handleSwitchGate(gid)}
                onAddStop={(sid) => doReplan('swap_stop', { swapStopId: null, replacementStopId: sid })}
                autoStartNav={autoStartMapNav}
                isOffline={isOfflineView}
                highlightedStopId={highlightedStopId}
                deferredStopId={deferredStopId}
              />
            </motion.div>
          )}

          {view === 'route' && (
            <motion.div key="r" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
              <ol className="space-y-1">
                {stops.map((s, i) => (
                  <TimelineItem
                    key={s.stopId}
                    s={s}
                    i={i}
                    members={journey.members.map((m) => m.name)}
                    onOpen={() => setOpenStop(s.stopId)}
                    onSwap={() => setSwapFor(s.stopId)}
                  />
                ))}
              </ol>

              {/* Collapsed Technical Transparency Disclosure ("How AI Picked This") */}
              <div className="rounded-2xl bg-card border border-card-border overflow-hidden">
                <button
                  type="button"
                  onClick={() => setAiExplainOpen((v) => !v)}
                  data-testid="button-how-ai-picked"
                  className="w-full px-4 py-3 flex items-center justify-between gap-2 text-xs font-semibold text-foreground hover:bg-secondary/50 transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    {t('lm.howAiPicked')}
                  </span>
                  {aiExplainOpen ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                </button>
                <AnimatePresence>
                  {aiExplainOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden border-t border-border p-4 space-y-4"
                    >
                      <div className="grid sm:grid-cols-2 gap-4">
                        <Balance j={journey} />
                        {isGroup && <Harmony j={journey} />}
                      </div>
                      {journey.feasibilityNotices && journey.feasibilityNotices.length > 0 && (
                        <div className="space-y-1.5 text-xs text-muted-foreground">
                          {journey.feasibilityNotices.map((n) => (
                            <div key={n.code} className="rounded-xl bg-secondary/50 px-3 py-2">
                              <strong className="text-foreground">{n.message}</strong>
                              <span className="block text-[11px] mt-0.5">{n.practicalAlternative}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Link
                href={`/keepsake/${journey.id}`}
                data-testid="link-finish-visit"
                className="flex items-center justify-center gap-2 rounded-full border-2 border-gold py-3.5 font-display text-base hover:bg-gold/10 transition-colors"
              >
                <Flag className="h-4 w-4 text-gold" /> {t('jrn.finish')}
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {active && <StopDrawer key={active.stopId + (selectedMember ?? '')} js={active} journey={journey} initialMember={selectedMember} onClose={() => { setOpenStop(null); setSelectedMember(null); }} onUpdate={setJourney} onSwapTo={(sid) => doReplan('swap_stop', { swapStopId: null, replacementStopId: sid })} />}
        {swapFor && <SwapSheet journey={journey} stopId={swapFor} onClose={() => setSwapFor(null)} onPick={(rid) => doReplan('swap_stop', { swapStopId: swapFor, replacementStopId: rid })} pending={replan.isPending} />}
      </AnimatePresence>

      <GemRewardsDrawer
        open={rewardsDrawerOpen}
        wallet={rewardsWallet}
        catalog={demoRewardsCatalog}
        busy={crowdBusy}
        onClose={() => setRewardsDrawerOpen(false)}
        onRedeem={handleRedeemDemoReward}
      />

      <JuryDemoModal
        open={juryModalOpen}
        onClose={() => setJuryModalOpen(false)}
        activeScenarioId={activeJuryMeta?.scenarioId ?? null}
      />

      {/* CLEAN HUMAN-FRIENDLY GROUP HARMONY SHEET (Groups Only) */}
      <AnimatePresence>
        {isGroup && harmonySheetOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHarmonySheetOpen(false)}
            data-testid="sheet-group-harmony"
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 280, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[#0E121B]/98 backdrop-blur-2xl border-t sm:border border-[#D4AF37]/40 shadow-2xl p-6 pb-8 max-h-[82dvh] overflow-y-auto dark-scroll text-[#F6F1E7] space-y-5"
            >
              <div className="w-10 h-1 rounded-full bg-white/20 mx-auto sm:hidden" />

              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2D06B]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      {t('ux.groupHarmonyPill', {
                        pct: Math.round(
                          journey.fairnessHarmonyIndex * (journey.fairnessHarmonyIndex <= 1 ? 100 : 1)
                        ),
                      })}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl text-[#F6F1E7] mt-1">{t('ux.groupHarmonyTitle')}</h3>
                  <p className="text-xs text-[#F6F1E7]/70 mt-1">{t('ux.groupHarmonySubtitle')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setHarmonySheetOpen(false)}
                  aria-label="Close"
                  className="p-2 rounded-full hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3">
                {journey.members.map((member, mIdx) => {
                  const fairnessRow = journey.fairnessScores.find((f) => f.memberName === member.name);
                  const rawSat =
                    fairnessRow?.satisfactionScore ??
                    journey.fairnessHarmonyIndex ??
                    0.92;
                  const pct = Math.max(70, Math.min(99, Math.round(rawSat <= 1 ? rawSat * 100 : rawSat)));

                  const memberStops = journey.stops
                    .filter(
                      (js) =>
                        js.assignedToMember === member.name ||
                        js.memberPerspectives.some((p) => p.memberName === member.name)
                    )
                    .slice(0, 2);
                  const fallbackStops =
                    memberStops.length > 0
                      ? memberStops
                      : journey.stops.slice(mIdx % Math.max(1, journey.stops.length), (mIdx % Math.max(1, journey.stops.length)) + 2);
                  const stopNames = fallbackStops
                    .map((js) => (lang === 'ar' ? js.stop.arabicName : js.stop.name))
                    .join(lang === 'ar' ? '، ' : ' & ');

                  return (
                    <div
                      key={member.name}
                      data-testid={`harmony-member-${member.name}`}
                      className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-sm text-[#F6F1E7] truncate">{member.name}</span>
                          {member.ageGroup && (
                            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-[#F6F1E7]/75">
                              {member.ageGroup === 'child'
                                ? t('ux.ageChild')
                                : member.ageGroup === 'teen'
                                  ? t('ux.ageTeen')
                                  : t('ux.ageAdult')}
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-sm font-bold text-[#F2D06B]">{pct}%</span>
                      </div>

                      <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#E87722] to-[#F2D06B]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      {stopNames && (
                        <p className="text-xs text-[#F6F1E7]/75 leading-relaxed">
                          <span className="text-[#F2D06B]/90 font-medium">
                            {t('ux.pickedForMember', { name: member.name })}{' '}
                          </span>
                          {stopNames}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CLEAN 4-TAB BOTTOM NAVIGATION: Now | Map | My Prism | Comfort */}
      <nav
        aria-label="Museum Guide Navigation"
        data-testid="floating-living-dock"
        className="no-print fixed bottom-0 inset-x-0 md:bottom-4 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 z-40 bg-[#0D111C]/96 backdrop-blur-2xl border-t md:border border-[#D4AF37]/35 md:rounded-full shadow-[0_-10px_40px_rgba(0,0,0,0.75)] px-3 py-2 md:px-4 md:py-2 grid grid-cols-4 md:flex md:items-center gap-1.5"
      >
        <button
          type="button"
          onClick={() => setView('now')}
          data-testid="dock-mosaic"
          className={cn(
            'flex flex-col md:flex-row items-center justify-center gap-1 md:gap-1.5 rounded-xl md:rounded-full px-3 py-1.5 text-[11px] md:text-xs font-semibold transition-all',
            view === 'now'
              ? 'bg-[#D4AF37] text-[#0B0D12]'
              : 'text-[#F6F1E7]/80 hover:bg-white/10'
          )}
        >
          <Sparkles className="h-4 w-4 md:h-3.5 md:w-3.5" />
          <span>{t('ux.tabNow')}</span>
        </button>
        <button
          type="button"
          onClick={() => setView('map')}
          data-testid="dock-map"
          className={cn(
            'flex flex-col md:flex-row items-center justify-center gap-1 md:gap-1.5 rounded-xl md:rounded-full px-3 py-1.5 text-[11px] md:text-xs font-semibold transition-all',
            view === 'map'
              ? 'bg-[#D4AF37] text-[#0B0D12]'
              : 'text-[#F6F1E7]/80 hover:bg-white/10'
          )}
        >
          <MapIcon className="h-4 w-4 md:h-3.5 md:w-3.5" />
          <span>{t('ux.tabMap')}</span>
        </button>
        <Link
          href={`/keepsake/${journey.id}`}
          data-testid="dock-keepsake"
          className="flex flex-col md:flex-row items-center justify-center gap-1 md:gap-1.5 rounded-xl md:rounded-full bg-[#D4AF37]/15 hover:bg-[#D4AF37]/28 border border-[#D4AF37]/35 px-3 py-1.5 text-[11px] md:text-xs font-semibold text-[#F2D06B] transition-all"
        >
          <Flag className="h-4 w-4 md:h-3.5 md:w-3.5" />
          <span>{t('ux.tabMyPrism')}</span>
        </Link>
        <button
          type="button"
          onClick={() => setComfortOpen(true)}
          data-testid="dock-comfort"
          className="flex flex-col md:flex-row items-center justify-center gap-1 md:gap-1.5 rounded-xl md:rounded-full px-3 py-1.5 text-[11px] md:text-xs font-semibold text-[#F6F1E7]/80 hover:bg-white/10 transition-all"
        >
          <Accessibility className="h-4 w-4 md:h-3.5 md:w-3.5 text-[#F2D06B]" />
          <span>{t('ux.tabComfort')}</span>
        </button>
      </nav>
    </div>
  );
}

function JourneySkeleton() {
  return <div className="mx-auto max-w-6xl px-5 py-8 space-y-4"><div className="skeleton h-52 rounded-3xl" />{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-24" />)}</div>;
}

function LiveCompanionCard({
  stop,
  nextStop,
  totalStops,
  estFinishTime,
  journey,
  livingData,
  onLockTile,
  onPassEcho,
  onGoDeeperSignal,
  onAmazedSignal,
  onAddBridge,
  onNavigateMap,
  onCompleteNext,
  onStampLookUp,
  busy,
}: {
  stop: JourneyStop;
  nextStop: JourneyStop | null;
  totalStops: number;
  estFinishTime: string;
  journey: Journey;
  livingData: LivingMosaicPayload | null;
  onLockTile: (stopId: string) => void;
  onPassEcho: (stopId: string, echoId: string, moodTag: string) => void;
  onGoDeeperSignal: (stopId: string) => void;
  onAmazedSignal: (stopId: string) => void;
  onAddBridge: (stopId: string) => void;
  onNavigateMap: () => void;
  onOpenGuide: (memberName?: string) => void;
  onCompleteNext: () => void;
  onStampLookUp: () => void;
  busy: boolean;
}) {
  const { t, lang, roleLabel, meta: langMeta } = useI18n();
  const [speaking, setSpeaking] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const dirs = stop.directionsFromPrev;
  const roleMeta = ROLE_META[stop.role] ?? ROLE_META.match;

  useEffect(() => () => { window.speechSynthesis?.cancel(); }, [stop.stopId]);

  const toggleQuickAudio = () => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    synth.cancel();
    const dim = topDim(journey.evolvedVector);
    const lens = stop.stop.lenses.find((l) => l.dimension === dim) ?? stop.stop.lenses[0];
    const text = `${dirs.summary}. ${dirs.steps.join(' ')} ${lens?.audioScript ?? stop.stop.shortDescription}`;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = langMeta.speechLang;
    u.rate = 0.96;
    u.onend = () => setSpeaking(false);
    synth.speak(u);
    setSpeaking(true);
  };

  return (
    <motion.section
      key={stop.stopId}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      data-testid="card-live-companion"
      className="mt-4 rounded-2xl bg-card border border-gold/50 shadow-sm overflow-hidden"
    >
      {/* Full-Bleed Architectural Hero Banner — Flex Layout Guarantees Zero Overlap in EN & AR */}
      <div className="relative min-h-[200px] sm:min-h-[220px] w-full overflow-hidden border-b border-[#D4AF37]/25 flex flex-col justify-between p-3.5 sm:p-4 gap-4">
        <StopImage src={stop.stop.imageUrl} alt={stop.stop.imageAlt} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/50 to-[#0B0D12]/35" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <span className={cn('rounded-full px-2.5 py-0.5 text-[10px] font-mono font-semibold backdrop-blur-md', LEGACY_RING_META[getLegacyRingForStop(stop.stopId)].badgeClass)}>
            {lang === 'ar'
              ? LEGACY_RING_META[getLegacyRingForStop(stop.stopId)].shortAr
              : LEGACY_RING_META[getLegacyRingForStop(stop.stopId)].shortEn}
          </span>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-[#F6F1E7] bg-[#0B0D12]/80 backdrop-blur-md border border-[#D4AF37]/30 rounded-full px-2.5 py-1">
            <span className="inline-flex items-center gap-1 whitespace-nowrap"><Footprints className="h-3 w-3 text-[#E87722]" /> {t('jrn.walkMin', { m: stop.walkingMinutesFromPrev })}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap"><Clock className="h-3 w-3 text-[#F2D06B]" /> {t('jrn.estFinish', { time: estFinishTime })}</span>
          </div>
        </div>
        <div className="relative z-10 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E87722] text-[#0B0D12] px-2.5 py-0.5 text-[10px] font-mono font-bold whitespace-nowrap">
                {t('jrn.upNow', { n: stop.order, t: totalStops })}
              </span>
              <Pill className={roleMeta.color}>{roleLabel(stop.role)}</Pill>
              <Pill className="bg-[#0B0D12]/80 text-[#F6F1E7] border border-white/15">{stop.stop.floorLevel}</Pill>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl leading-tight text-[#F6F1E7] break-words">
              {lang === 'ar' ? stop.stop.arabicName : stop.stop.name}
            </h2>
            <p className="text-xs text-[#F6F1E7]/75 mt-0.5 truncate">{stop.stop.zone} · ~{stop.estimatedMinutes} min</p>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-3.5">

        {/* Clean 1-line directions summary — tap to expand step-by-step */}
        <div className="rounded-xl bg-secondary/60 border border-border overflow-hidden" data-testid="panel-live-directions">
          <button
            type="button"
            onClick={() => setStepsOpen((v) => !v)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-start text-xs hover:bg-secondary/90 transition-colors"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Navigation className="h-3.5 w-3.5 text-gold shrink-0" />
              <span className="truncate font-medium text-foreground">{dedupeSignageCue(dirs.signageCue)}</span>
            </span>
            <span className="shrink-0 inline-flex items-center gap-1 text-primary font-medium">
              {stepsOpen ? t('jrn.hideDirections') : t('jrn.showDirections')}
              {stepsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </span>
          </button>
          <AnimatePresence>
            {stepsOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden border-t border-border/70 px-3.5 py-3 space-y-2 text-xs"
              >
                <ol className="space-y-1.5">
                  {dirs.steps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="h-4 w-4 rounded-full bg-primary text-primary-foreground text-[10px] font-mono grid place-items-center shrink-0 mt-0.5">{idx + 1}</span>
                      <span className="leading-snug text-foreground/90">{step}</span>
                    </li>
                  ))}
                </ol>
                <div className="pt-1.5 text-[11px] text-muted-foreground flex items-start gap-1.5">
                  <Accessibility className="h-3.5 w-3.5 text-nile shrink-0 mt-0.5" />
                  <span>{dirs.accessibleRouteNote}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* EYES-UP LIVING MOSAIC CENTERPIECE: Asymmetric Group Tiles / Solo DNA-Twin Echo + Interactive Spot-It + Single "Go Deeper" Toggle */}
        <LivingMosaicCard
          journey={journey}
          stop={stop}
          livingData={livingData}
          onLockTile={onLockTile}
          onPassEcho={onPassEcho}
          onGoDeeperSignal={onGoDeeperSignal}
          onAmazedSignal={onAmazedSignal}
          onAddBridge={onAddBridge}
          onSpotDetail={onStampLookUp}
          busy={busy}
        />

        {/* ONE clean action row: Guide Me -> Audio Play -> Next Stop (redundant Full Story removed) */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onNavigateMap}
            data-testid="button-companion-navigate"
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F2D06B] text-[#090B10] px-4 py-2.5 text-sm font-bold active:scale-[0.98] transition-all shadow-[0_0_16px_rgba(212,175,55,0.28)]"
          >
            <Navigation className="h-4 w-4" /> {lang === 'ar' ? 'أرشدني' : 'Guide Me'}
          </button>
          <button
            onClick={onCompleteNext}
            disabled={busy}
            data-testid="button-companion-next"
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-full bg-white/[0.06] border border-[#D4AF37]/45 text-[#F7F3EA] px-4 py-2.5 text-sm font-semibold hover:bg-white/[0.12] active:scale-[0.98] transition-all disabled:opacity-50"
          >
            <span>{lang === 'ar' ? 'المحطة التالية' : 'Next Stop'}</span>
            <ArrowRight className="h-4 w-4 text-[#F2D06B] rtl:rotate-180" />
          </button>
          <button
            onClick={toggleQuickAudio}
            aria-label={speaking ? t('jrn.playing') : t('jrn.audioBrief')}
            title={speaking ? t('jrn.playing') : t('jrn.audioBrief')}
            data-testid="button-companion-audio"
            className={cn(
              'p-2.5 rounded-full border transition-colors',
              speaking ? 'bg-terracotta/15 border-terracotta text-terracotta' : 'border-border hover:bg-secondary text-primary'
            )}
          >
            {speaking ? <Square className="h-4 w-4 fill-current" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>

        {nextStop && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ArrowRight className="h-3 w-3 text-gold rtl:rotate-180 shrink-0" />
            <span className="truncate"><strong className="text-foreground">{t('jrn.nextUp')}</strong> {lang === 'ar' ? nextStop.stop.arabicName : nextStop.stop.name} ({nextStop.walkingMinutesFromPrev} min)</span>
          </div>
        )}
      </div>
    </motion.section>
  );
}

function TimelineItem({ s, i, members, onOpen, onSwap }: { s: JourneyStop; i: number; members: string[]; onOpen: () => void; onSwap: () => void }) {
  const { t, roleLabel, lang } = useI18n();
  const [showDirs, setShowDirs] = useState(false);
  const meta = ROLE_META[s.role] ?? ROLE_META.match;
  const memberIdx = s.assignedToMember ? members.indexOf(s.assignedToMember) : -1;
  const dirs = s.directionsFromPrev;
  return (
    <motion.li initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
      {dirs && (
        <div className="ms-9 ps-4 border-s-2 border-dotted border-gold/60 py-1.5">
          <button
            type="button"
            onClick={() => setShowDirs((v) => !v)}
            data-testid={`button-directions-${s.stopId}`}
            className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 transition-colors"
          >
            <Navigation className="h-3 w-3 text-gold" />
            <span>{t('jrn.walkMin', { m: s.walkingMinutesFromPrev })}</span>
            <span className="opacity-60">·</span>
            <span className="text-primary font-medium">{showDirs ? t('jrn.hideDirections') : t('jrn.showDirections')}</span>
            {showDirs ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
          <AnimatePresence>
            {showDirs && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-2 mb-1 rounded-xl bg-secondary/70 border border-border p-3 text-xs space-y-1.5">
                  <div className="font-medium text-foreground flex items-center justify-between gap-2">
                    <span>{dirs.summary}</span>
                    {dirs.floorChange && <span className="rounded-full bg-lapis/10 text-lapis px-2 py-0.5 text-[10px]">{dirs.floorChange}</span>}
                  </div>
                  <ol className="space-y-1 text-muted-foreground list-decimal list-inside">
                    {dirs.steps.map((st, idx) => <li key={idx}>{st}</li>)}
                  </ol>
                  <div className="text-[11px] text-primary pt-1 flex items-center gap-1">
                    <Compass className="h-3 w-3 text-gold shrink-0" /> {dirs.signageCue}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      <div className={cn(
        'flex gap-3 items-stretch rounded-2xl bg-card border p-2.5 pe-3 transition-all',
        s.status === 'current' ? 'border-gold shadow-md ring-1 ring-gold/30' : 'border-card-border',
        s.status === 'skipped' && 'opacity-45',
        s.status === 'completed' && 'bg-secondary/60'
      )}>
        <button onClick={onOpen} data-testid={`button-open-stop-${s.stopId}`} className="flex gap-3 flex-1 text-start min-w-0 items-center">
          <div className="relative shrink-0">
            <StopImage src={s.stop.imageUrl} alt={s.stop.imageAlt} className="h-20 w-20 rounded-xl" />
            <span className={cn(
              'absolute -top-1.5 -start-1.5 h-6 w-6 rounded-full text-[11px] font-mono grid place-items-center',
              s.status === 'completed' ? 'bg-nile text-white' : s.status === 'current' ? 'bg-gold text-foreground font-bold' : 'bg-primary text-primary-foreground'
            )}>{s.status === 'completed' ? <Check className="h-3 w-3" /> : i + 1}</span>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap gap-1 mb-1">
              <Pill className={meta.color}>{roleLabel(s.role)}</Pill>
              {memberIdx >= 0 && <Pill className="text-white"><span className="h-2 w-2 rounded-full" style={{ background: MEMBER_COLORS[memberIdx % 6] }} />{s.assignedToMember}</Pill>}
            </div>
            <div className="font-display text-lg leading-tight truncate">{lang === 'ar' ? s.stop.arabicName : s.stop.name}</div>
            <div className="text-xs text-muted-foreground truncate">{s.stop.zone} · {s.estimatedMinutes} min</div>
          </div>
        </button>
        {s.status === 'upcoming' && <button onClick={onSwap} aria-label={t('jrn.swapStop')} data-testid={`button-swap-${s.stopId}`} className="self-center p-2 rounded-full hover:bg-secondary"><Shuffle className="h-4 w-4 text-muted-foreground" /></button>}
      </div>
    </motion.li>
  );
}

function Balance({ j }: { j: Journey }) {
  const { t } = useI18n();
  const b = j.discoveryBalance;
  const parts = [[t('jrn.matches'), b.matchCount, 'bg-gold'], [t('jrn.signatures'), b.signatureCount, 'bg-lapis'], [t('jrn.hiddenGems'), b.hiddenGemCount, 'bg-nile'], [t('jrn.pauses'), b.breakCount, 'bg-terracotta']] as const;
  const total = parts.reduce((a, p) => a + p[1], 0) || 1;
  return (
    <div className="rounded-2xl bg-card border border-card-border p-5" data-testid="panel-discovery-balance">
      <div className="eyebrow text-muted-foreground">{t('jrn.balance')}</div>
      <div className="mt-3 flex h-3 rounded-full overflow-hidden">{parts.map(([l, n, c]) => <motion.div key={l} className={c} initial={{ flexGrow: 0 }} animate={{ flexGrow: n / total }} />)}</div>
      <ul className="mt-3 space-y-1.5 text-sm">{parts.map(([l, n, c]) => <li key={l} className="flex items-center gap-2"><span className={cn('h-2.5 w-2.5 rounded-sm', c)} /><span className="flex-1">{l}</span><span className="font-mono">{n}</span></li>)}</ul>
      <div className="mt-4 grid grid-cols-2 gap-2 items-center">
        <DnaRadar size={160} labels={false} layers={[{ v: j.initialVector, color: 'hsl(var(--muted-foreground))', dashed: true, fill: 0.05 }, { v: j.evolvedVector, color: 'hsl(var(--gold))' }]} />
        <p className="text-xs text-muted-foreground">{t('jrn.dnaLegend')}</p>
      </div>
    </div>
  );
}

function Harmony({ j }: { j: Journey }) {
  const { t } = useI18n();
  return (
    <div className="rounded-2xl bg-card border border-card-border p-5" data-testid="panel-group-harmony">
      <div className="flex items-center justify-between"><div className="eyebrow text-muted-foreground">{t('jrn.groupHarmony')}</div><Users2 className="h-4 w-4 text-terracotta" /></div>
      <div className="font-display text-4xl mt-1">{Math.round(j.fairnessHarmonyIndex * (j.fairnessHarmonyIndex <= 1 ? 100 : 1))}<span className="text-lg text-muted-foreground">/100</span></div>
      <p className="text-xs text-muted-foreground">{t('jrn.fairnessDesc')}</p>
      <ul className="mt-4 space-y-3">
        {j.fairnessScores.map((f, i) => {
          const pct = f.satisfactionScore <= 1 ? f.satisfactionScore * 100 : f.satisfactionScore;
          return (
            <li key={f.memberName}>
              <div className="flex justify-between text-sm"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: MEMBER_COLORS[i % 6] }} />{f.memberName}</span><span className="font-mono text-xs">{Math.round(pct)}%</span></div>
              <div className="h-1.5 rounded-full bg-muted mt-1 overflow-hidden"><motion.div className="h-full origin-left" style={{ background: MEMBER_COLORS[i % 6] }} initial={{ scaleX: 0 }} animate={{ scaleX: pct / 100 }} /></div>
              <div className="text-[11px] text-muted-foreground mt-0.5">{f.dedicatedMoments} · {f.crossroadsMatches}</div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SwapSheet({ journey, stopId, onClose, onPick, pending }: { journey: Journey; stopId: string; onClose: () => void; onPick: (id: string) => void; pending: boolean }) {
  const all = useListStops();
  const used = new Set(journey.stops.map((s) => s.stopId));
  const options = (all.data ?? []).filter((s) => !used.has(s.id));
  return (
    <Sheet onClose={onClose} title="Swap this stop">
      {all.isLoading && <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-20" />)}</div>}
      {!all.isLoading && options.length === 0 && <p className="text-muted-foreground text-sm py-6 text-center">Every curated stop is already on your route.</p>}
      <div className="grid gap-2">
        {options.map((s) => (
          <button key={s.id} disabled={pending} onClick={() => onPick(s.id)} data-testid={`button-swap-option-${s.id}`} className="flex gap-3 items-center rounded-xl border border-card-border p-2 text-left hover:bg-secondary">
            <StopImage src={s.imageUrl} alt={s.imageAlt} className="h-14 w-14 rounded-lg shrink-0" />
            <div className="min-w-0"><div className="font-medium truncate">{s.name}</div><div className="text-xs text-muted-foreground">{s.zone} · {s.estimatedMinutes} min · {s.simulatedCrowdLevel} crowd</div></div>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

function Sheet({ children, onClose, title }: { children: ReactNode; onClose: () => void; title: string }) {
  return (
    <>
      <motion.div className="fixed inset-0 z-50 bg-[hsl(226_50%_10%/0.45)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div role="dialog" aria-label={title} className="fixed z-50 inset-x-0 bottom-0 md:inset-y-0 md:left-auto md:w-[560px] max-h-[92dvh] md:max-h-none overflow-y-auto rounded-t-3xl md:rounded-none bg-background shadow-2xl"
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 260 }}>
        <div className="sticky top-0 z-10 bg-background/90 backdrop-blur flex items-center justify-between px-5 py-3 border-b border-border">
          <span className="eyebrow text-muted-foreground">{title}</span>
          <button onClick={onClose} aria-label="Close" data-testid="button-close-sheet" className="p-2 rounded-full hover:bg-secondary"><X className="h-4 w-4" /></button>
        </div>
        <div className="p-5">{children}</div>
      </motion.div>
    </>
  );
}

function StopDrawer({ js, journey, initialMember, onClose, onUpdate, onSwapTo }: { js: JourneyStop; journey: Journey; initialMember?: string | null; onClose: () => void; onUpdate: (j: Journey) => void; onSwapTo: (id: string) => void }) {
  const { t, dimLabel, roleLabel, lang, meta: langMeta } = useI18n();
  const detail = useGetStop(js.stopId, {
    query: {
      enabled: !!js.stopId,
      queryKey: getGetStopQueryKey(js.stopId),
      retry: typeof navigator !== 'undefined' && !navigator.onLine ? 0 : 1,
    },
  });
  const stop = detail.data ?? js.stop;
  const interact = useInteractWithStop();
  const isGroup = journey.mode === 'group';
  const members = journey.members;
  const [member, setMember] = useState(initialMember ?? js.assignedToMember ?? members[0]?.name ?? '');
  const [dnaNote, setDnaNote] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<{ suggestedStopId: string; suggestedStopName: string; reason: string } | null>(null);
  const [showDeep, setShowDeep] = useState(false);
  const [detailRevealed, setDetailRevealed] = useState(js.lookUpDone);
  const [speaking, setSpeaking] = useState<'idle' | 'playing' | 'paused'>('idle');

  const soloDim = topDim(journey.evolvedVector);
  const [lensDim, setLensDim] = useState<string>(soloDim);

  const perspective = useMemo(() => {
    if (isGroup) {
      const p = js.memberPerspectives.find((x) => x.memberName === member);
      if (p) return p;
    }
    return stop.lenses.find((l) => l.dimension === lensDim) ?? stop.lenses[0];
  }, [isGroup, js.memberPerspectives, member, stop.lenses, lensDim]);

  useEffect(() => () => { window.speechSynthesis?.cancel(); }, []);

  const speak = () => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    if (speaking === 'paused') { synth.resume(); setSpeaking('playing'); return; }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(perspective?.audioScript ?? stop.shortDescription);
    u.lang = langMeta.speechLang;
    u.rate = 0.95; u.onend = () => setSpeaking('idle');
    synth.speak(u); setSpeaking('playing');
  };

  const act = (action: StopInteractionInputAction) => {
    interact.mutate({ id: journey.id, stopId: js.stopId, data: { action, memberName: isGroup ? member : null } }, {
      onSuccess: (r) => { onUpdate(r.journey); setDnaNote(r.dnaShiftNote); setSuggestion(r.optionalSuggestion); },
    });
  };

  const meta = ROLE_META[js.role] ?? ROLE_META.match;

  return (
    <Sheet onClose={onClose} title={`${js.order} · ${stop.zone}`}>
      <StopImage src={stop.imageUrl} alt={stop.imageAlt} className="aspect-[4/3] rounded-2xl -mt-1" />
      <div className="flex flex-wrap gap-1.5 mt-4">
        <Pill className={meta.color}>{roleLabel(js.role)}</Pill>
        {stop.dataStatus === 'verified_zone' ? <Pill className="bg-nile/10 text-nile"><ShieldCheck className="h-3 w-3" /> {t('jrn.verifiedZone')}</Pill> : <Pill className="bg-terracotta/10 text-terracotta"><FlaskConical className="h-3 w-3" /> {t('jrn.demoContent')}</Pill>}
        <Pill className="bg-secondary text-secondary-foreground"><Activity className="h-3 w-3" /> {t('jrn.simCrowd')} {stop.simulatedCrowdLevel}</Pill>
      </div>
      <h2 className="text-3xl font-display mt-3 leading-tight" data-testid="text-stop-name">{lang === 'ar' ? stop.arabicName : stop.name}</h2>
      {lang !== 'ar' && <p className="font-ar text-xl text-primary">{stop.arabicName}</p>}
      <p className="text-xs text-muted-foreground mt-1">{stop.floorLevel} · {js.estimatedMinutes} min · {stop.wayfindingLandmark}</p>

      {/* Primary Stop Actions — prominent near the top of the drawer */}
      <div className="mt-4 rounded-2xl bg-secondary/75 border border-border/80 p-2.5 shadow-xs">
        <div className="grid grid-cols-2 gap-2">
          <ActBtn on={js.fascinated} icon={Heart} label={t('jrn.fascinated')} onClick={() => act('fascinated')} disabled={interact.isPending} id="fascinated" tone="terracotta" />
          <ActBtn on={js.deepDiveOpened || showDeep} icon={BookOpen} label={t('jrn.deepDive')} onClick={() => { setShowDeep(true); act('deep_dive'); }} disabled={interact.isPending} id="deep-dive" tone="primary" />
          <ActBtn on={js.status === 'completed'} icon={Check} label={t('jrn.markVisited')} onClick={() => act('complete')} disabled={interact.isPending} id="complete" tone="nile" />
          <ActBtn on={js.status === 'skipped'} icon={SkipForward} label={t('jrn.skip')} onClick={() => act('skip')} disabled={interact.isPending} id="skip" tone="neutral" />
        </div>
      </div>

      <AnimatePresence>
        {dnaNote && <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-xl bg-gold/15 border border-gold/35 p-3 text-sm flex gap-2" data-testid="text-dna-shift"><Sparkles className="h-4 w-4 text-gold shrink-0 mt-0.5" />{dnaNote}</motion.div>}
        {suggestion && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-xl border border-dashed border-primary/40 bg-card p-4" data-testid="card-suggestion">
            <div className="eyebrow text-primary">{t('jrn.optionalSug')}</div>
            <div className="font-display text-lg mt-1">{suggestion.suggestedStopName}</div>
            <p className="text-sm text-muted-foreground">{suggestion.reason}</p>
            <div className="mt-3 flex gap-2">
              <button onClick={() => { onSwapTo(suggestion.suggestedStopId); setSuggestion(null); }} data-testid="button-accept-suggestion" className="rounded-full bg-primary text-primary-foreground px-4 py-1.5 text-sm">{t('jrn.addToRoute')}</button>
              <button onClick={() => setSuggestion(null)} data-testid="button-decline-suggestion" className="rounded-full px-4 py-1.5 text-sm">{t('jrn.noThanks')}</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-4 rounded-xl bg-secondary/70 p-3 text-sm"><span className="eyebrow text-gold block mb-1">{t('jrn.whyHere')}</span>{js.whyRecommended}</div>

      {(() => {
        const tip = nearbyGemTip(stop.zone);
        return (
          <div className="mt-3 rounded-xl bg-gold/10 border border-gold/30 px-3 py-2 text-xs flex items-start gap-2">
            <Sparkles className="h-3.5 w-3.5 text-gold shrink-0 mt-0.5" />
            <span><strong className="text-foreground">{tip.tag}:</strong> <span className="text-muted-foreground">{tip.text}</span></span>
          </div>
        );
      })()}

      {isGroup && members.length > 1 && (
        <div className="mt-5 space-y-3">
          {js.memberPerspectives.length >= 2 && (
            <div className="rounded-2xl border border-gold/40 bg-gold/5 p-3.5">
              <div className="eyebrow text-gold mb-2">Everyone's perspective on this artifact</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                {js.memberPerspectives.map((p, idx) => (
                  <button
                    key={p.memberName}
                    type="button"
                    onClick={() => setMember(p.memberName)}
                    className={cn(
                      'rounded-xl bg-card border p-2.5 text-start transition-colors',
                      member === p.memberName ? 'border-gold ring-1 ring-gold/40' : 'border-card-border hover:border-gold/60'
                    )}
                  >
                    <div className="flex items-center gap-1.5 font-medium mb-1">
                      <span className="h-2 w-2 rounded-full shrink-0" style={{ background: MEMBER_COLORS[idx % 6] }} />
                      {p.memberName}
                    </div>
                    <div className="text-muted-foreground leading-snug">{p.angleTitle}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <div className="eyebrow text-muted-foreground mb-2">{t('jrn.whoseEyes')}</div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {members.map((m, i) => (
                <button key={m.name} onClick={() => setMember(m.name)} data-testid={`button-member-${i}`}
                  className={cn('shrink-0 inline-flex items-center gap-2 rounded-full ps-1 pe-3 py-1 text-sm border transition-all', member === m.name ? 'border-transparent text-white' : 'border-card-border bg-card')}
                  style={member === m.name ? { background: MEMBER_COLORS[i % 6] } : undefined}>
                  <span className="h-6 w-6 rounded-full grid place-items-center text-[11px] bg-white/25" style={member !== m.name ? { background: MEMBER_COLORS[i % 6], color: 'white' } : undefined}>{m.name[0]}</span>{m.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {!isGroup && stop.lenses.length > 1 && (
        <div className="mt-5">
          <div className="eyebrow text-muted-foreground mb-2">{t('jrn.yourLens')}</div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {stop.lenses.map((l) => (
              <button key={l.dimension} onClick={() => setLensDim(l.dimension)} data-testid={`button-lens-${l.dimension}`}
                className={cn('shrink-0 rounded-full px-3 py-1.5 text-xs border', lensDim === l.dimension ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-card-border')}>
                {dimLabel(l.dimension)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 5-Level Personalized Content Depth Switcher */}
      <div className="mt-5">
        <ContentDepthViewer
          stop={stop}
          journey={journey}
          activeMemberName={isGroup ? member : journey.members[0]?.name}
          onDepthChange={(d) => {
            if (d === 'deep_dive' && !js.deepDiveOpened) {
              setShowDeep(true);
              act('deep_dive');
            }
          }}
        />
      </div>

      <AnimatePresence mode="wait">
        {perspective && (
          <motion.article key={perspective.angleTitle + member} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4">
            <div className="eyebrow text-gold">{dimLabel(perspective.dimension)}</div>
            <h3 className="font-display text-2xl mt-1">{perspective.angleTitle}</h3>
            <p className="mt-2 leading-relaxed">{perspective.story}</p>
            {showDeep && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 text-sm leading-relaxed border-s-2 border-gold ps-3 text-muted-foreground">{perspective.deepDive}</motion.p>}
          </motion.article>
        )}
      </AnimatePresence>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button onClick={speak} data-testid="button-audio-play" className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-2 text-sm">{speaking === 'playing' ? <><Pause className="h-4 w-4" onClick={(e) => { e.stopPropagation(); window.speechSynthesis.pause(); setSpeaking('paused'); }} /> {t('jrn.playing')}</> : <><Play className="h-4 w-4" /> {speaking === 'paused' ? t('jrn.resume') : t('jrn.listen')}</>}</button>
        {speaking !== 'idle' && <>
          <button onClick={() => { window.speechSynthesis.pause(); setSpeaking('paused'); }} aria-label="Pause" data-testid="button-audio-pause" className="p-2 rounded-full border border-border"><Pause className="h-4 w-4" /></button>
          <button onClick={() => { window.speechSynthesis.cancel(); setSpeaking('idle'); }} aria-label="Stop" data-testid="button-audio-stop" className="p-2 rounded-full border border-border"><Square className="h-4 w-4" /></button>
        </>}
      </div>

      <div className="mt-6 rounded-2xl lapis-panel p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 eyebrow text-[hsl(39_80%_68%)]"><Eye className="h-3.5 w-3.5" /> {t('jrn.lookUp')} · Spot the Detail</div>
          {js.lookUpDone && <span className="rounded-full bg-[hsl(39_80%_60%)] text-[hsl(226_50%_12%)] px-2.5 py-0.5 text-[10px] font-mono font-bold">TILE STAMPED</span>}
        </div>
        <p className="font-display text-xl mt-2">{isGroup ? stop.lookUp.groupQuestion : stop.lookUp.soloQuestion}</p>
        {detailRevealed ? (
          <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="text-sm opacity-90 mt-2 rounded-xl bg-white/10 p-3">
            <strong className="text-[hsl(39_80%_75%)]">{t('jrn.findIt')}</strong> {stop.lookUp.visualDetailHint}
          </motion.p>
        ) : (
          <p className="text-xs opacity-70 mt-2">Look closely at the real artifact first — then tap below to reveal the hidden detail and stamp your Mosaic tile.</p>
        )}
        <button
          disabled={js.lookUpDone || interact.isPending}
          onClick={() => { setDetailRevealed(true); act('lookup_done'); }}
          data-testid="button-lookup-done"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-[hsl(39_80%_60%)] text-[hsl(226_50%_12%)] px-4 py-2 text-sm font-medium disabled:opacity-60"
        >
          <Check className="h-4 w-4" />{js.lookUpDone ? 'Detail spotted · Tile stamped' : 'I spotted it — Reveal & stamp tile'}
        </button>
      </div>
    </Sheet>
  );
}

const ACT_BTN_TONES = {
  terracotta: {
    idle: 'bg-card border-terracotta/40 text-foreground hover:bg-terracotta/10 hover:border-terracotta/70',
    active: 'bg-terracotta text-white border-terracotta shadow-sm',
    iconIdle: 'bg-terracotta/15 text-terracotta',
    iconActive: 'bg-white/20 text-white',
  },
  primary: {
    idle: 'bg-card border-primary/35 text-foreground hover:bg-primary/10 hover:border-primary/65',
    active: 'bg-primary text-primary-foreground border-primary shadow-sm',
    iconIdle: 'bg-primary/12 text-primary',
    iconActive: 'bg-white/20 text-white',
  },
  nile: {
    idle: 'bg-card border-nile/45 text-foreground hover:bg-nile/10 hover:border-nile/75',
    active: 'bg-nile text-white border-nile shadow-sm',
    iconIdle: 'bg-nile/15 text-nile',
    iconActive: 'bg-white/20 text-white',
  },
  neutral: {
    idle: 'bg-card border-border text-foreground hover:bg-secondary hover:border-foreground/30',
    active: 'bg-foreground text-background border-foreground shadow-sm',
    iconIdle: 'bg-secondary text-foreground/75',
    iconActive: 'bg-background/20 text-background',
  },
} as const;

function ActBtn({
  on,
  icon: Icon,
  label,
  onClick,
  disabled,
  id,
  tone = 'neutral',
}: {
  on: boolean;
  icon: typeof Heart;
  label: string;
  onClick: () => void;
  disabled: boolean;
  id: string;
  tone?: keyof typeof ACT_BTN_TONES;
}) {
  const styles = ACT_BTN_TONES[tone];
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      disabled={disabled}
      data-testid={`button-action-${id}`}
      className={cn(
        'flex items-center gap-2.5 rounded-xl border-2 px-3 py-2.5 text-sm font-semibold shadow-xs transition-all disabled:opacity-60 text-start',
        on ? styles.active : styles.idle
      )}
    >
      <span className={cn('h-7 w-7 rounded-full grid place-items-center shrink-0 transition-colors', on ? styles.iconActive : styles.iconIdle)}>
        <Icon className={cn('h-4 w-4', on && id === 'fascinated' && 'fill-current')} />
      </span>
      <span className="leading-tight truncate">{label}</span>
    </motion.button>
  );
}
