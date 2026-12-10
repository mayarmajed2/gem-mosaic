import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Battery,
  BatteryLow,
  Check,
  Clock,
  Footprints,
  Loader2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  Waves,
  X,
  ArrowDownRight,
  Plus,
  Minus,
} from 'lucide-react';
import type { DnaDimensionKey, Journey, JourneyStop } from '@workspace/api-client-react';
import { topDim } from '@/lib/gem';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export interface ElasticStopDelta {
  stopId: string;
  name: string;
  arabicName: string;
  beforeMinutes?: number;
  afterMinutes?: number;
  reason?: string;
}

export interface ElasticDiff {
  keptStops: ElasticStopDelta[];
  compressedStops: ElasticStopDelta[];
  expandedStops: ElasticStopDelta[];
  addedStops: ElasticStopDelta[];
  removedStops: ElasticStopDelta[];
  walkingMetersBefore: number;
  walkingMetersAfter: number;
  walkingMetersSaved: number;
  remainingMinutesBefore: number;
  remainingMinutesAfter: number;
  remainingBudgetTarget: number;
  projectedEndEnergyBefore: number;
  projectedEndEnergyAfter: number;
  fairnessBefore: number;
  fairnessAfter: number;
  preservedConstraints: string[];
  headlineEn: string;
  headlineAr: string;
}

export interface ElasticRippleResponse {
  proposedJourney: Journey;
  diff: ElasticDiff;
  energyTrajectory: {
    startEnergy: number;
    endEnergy: number;
    lowestEnergy: number;
    totalWalkingMeters: number;
    needsRestRecommended: boolean;
  };
}

interface ElasticPulsePayload {
  remainingMinutesTarget?: number | null;
  lingeredMinutes?: number | null;
  energyLevel?: number | null;
  crowdSensitivity?: 'normal' | 'avoid_crowds' | null;
  curiosityBoostDimension?: DnaDimensionKey | null;
  preview?: boolean;
}

interface ElasticPulseBarProps {
  journey: Journey;
  currentStop: JourneyStop | null;
  remainingMinutes: number;
  isOffline: boolean;
  onJourneyUpdated: (updated: Journey, headline: string) => void;
  onCrowdDetourRequested?: () => void;
}

export function ElasticPulseBar({
  journey,
  currentStop,
  remainingMinutes,
  isOffline,
  onJourneyUpdated,
  onCrowdDetourRequested,
}: ElasticPulseBarProps) {
  const { lang, dimLabel } = useI18n();
  const isAr = lang === 'ar';

  const [slidersOpen, setSlidersOpen] = useState(false);
  const [timeSlider, setTimeSlider] = useState<number>(Math.max(20, Math.min(240, remainingMinutes || 90)));
  const [committedEnergy, setCommittedEnergy] = useState<number>(78);
  const [energyLevel, setEnergyLevel] = useState<number>(78);
  const [activePulse, setActivePulse] = useState<string | null>(null);
  const [pendingPayload, setPendingPayload] = useState<ElasticPulsePayload | null>(null);
  const [previewResult, setPreviewResult] = useState<ElasticRippleResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!previewResult) {
      setTimeSlider(Math.max(20, Math.min(240, remainingMinutes || 90)));
    }
  }, [remainingMinutes, previewResult]);

  const currentTopDim: DnaDimensionKey = useMemo(() => {
    if (currentStop?.stop?.vector) {
      return topDim(currentStop.stop.vector);
    }
    return topDim(journey.evolvedVector);
  }, [currentStop, journey.evolvedVector]);

  const runPreview = async (payload: ElasticPulsePayload, pulseId: string) => {
    if (isOffline) {
      setErrorMsg(
        isAr
          ? 'التكيّف الحي يتطلب اتصالاً مؤقتاً بالخادم.'
          : 'Live elastic reflow requires a brief connection to the server.'
      );
      return;
    }
    setActivePulse(pulseId);
    setPendingPayload(payload);
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/elastic`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, preview: true }),
      });
      if (!res.ok) throw new Error('Failed to preview elastic ripple');
      const data = (await res.json()) as ElasticRippleResponse;
      setPreviewResult(data);
    } catch {
      setErrorMsg(isAr ? 'تعذر حساب التعديل الآن.' : 'Could not compute elastic reflow right now.');
    } finally {
      setLoading(false);
    }
  };

  const scheduleSliderPreview = (nextTime: number, nextEnergy: number) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void runPreview(
        {
          remainingMinutesTarget: nextTime,
          energyLevel: nextEnergy,
          crowdSensitivity: 'normal',
        },
        'sliders'
      );
    }, 180);
  };

  const applyRipple = async () => {
    if (!pendingPayload) return;
    setCommitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/elastic`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...pendingPayload, preview: false }),
      });
      if (!res.ok) throw new Error('Failed to apply elastic ripple');
      const data = (await res.json()) as ElasticRippleResponse;
      setCommittedEnergy(energyLevel);
      onJourneyUpdated(data.proposedJourney, isAr ? data.diff.headlineAr : data.diff.headlineEn);
      setPreviewResult(null);
      setPendingPayload(null);
      setActivePulse(null);
      setSlidersOpen(false);
    } catch {
      setErrorMsg(isAr ? 'تعذر تطبيق التعديل.' : 'Could not apply changes right now.');
    } finally {
      setCommitting(false);
    }
  };

  const dismissPreview = () => {
    setPreviewResult(null);
    setPendingPayload(null);
    setActivePulse(null);
    setErrorMsg(null);
    setEnergyLevel(committedEnergy);
    setTimeSlider(Math.max(20, Math.min(240, remainingMinutes || 90)));
  };

  const estExitLabel = useMemo(() => {
    const mins = previewResult ? previewResult.diff.remainingMinutesAfter : remainingMinutes;
    return new Date(Date.now() + mins * 60_000).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
  }, [previewResult, remainingMinutes]);

  const energyColor =
    energyLevel <= 40
      ? 'text-terracotta'
      : energyLevel <= 65
        ? 'text-gold'
        : 'text-nile';

  const pulses = [
    {
      id: 'linger',
      icon: Clock,
      label: isAr ? 'تأخرت +٢٠ د' : 'Lingered +20m',
      onClick: () => {
        const nextBudget = Math.max(20, remainingMinutes - 20);
        setTimeSlider(nextBudget);
        void runPreview(
          { remainingMinutesTarget: nextBudget, lingeredMinutes: 20, energyLevel },
          'linger'
        );
      },
    },
    {
      id: 'tired',
      icon: BatteryLow,
      label: isAr ? 'طاقتي انخفضت' : 'Low Energy',
      onClick: () => {
        setEnergyLevel(32);
        void runPreview(
          { remainingMinutesTarget: remainingMinutes, energyLevel: 32 },
          'tired'
        );
      },
    },
    {
      id: 'crowds',
      icon: Waves,
      label: isAr ? 'زحام مفاجئ · مسار بديل' : 'Crowd Surge · Smart Detour',
      onClick: () => {
        if (onCrowdDetourRequested) {
          onCrowdDetourRequested();
          return;
        }
        void runPreview(
          { remainingMinutesTarget: remainingMinutes, energyLevel, crowdSensitivity: 'avoid_crowds' },
          'crowds'
        );
      },
    },
    {
      id: 'more_like_this',
      icon: Sparkles,
      label: isAr ? `المزيد من ${dimLabel(currentTopDim)}` : `More ${dimLabel(currentTopDim)}`,
      onClick: () => {
        void runPreview(
          {
            remainingMinutesTarget: remainingMinutes,
            energyLevel,
            curiosityBoostDimension: currentTopDim,
          },
          'more_like_this'
        );
      },
    },
  ];

  return (
    <section
      data-testid="elastic-pulse-bar"
      className="mt-3 rounded-2xl bg-card border border-gold/45 shadow-sm overflow-hidden"
    >
      {/* Top Status Strip */}
      <div className="px-4 py-3 bg-gradient-to-r from-[hsl(226_55%_14%)] to-[hsl(224_48%_20%)] text-[hsl(42_60%_97%)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-7 w-7 rounded-xl bg-[hsl(39_80%_60%/0.2)] border border-[hsl(39_80%_60%/0.5)] grid place-items-center">
              <Activity className="h-4 w-4 text-[hsl(39_85%_70%)]" />
            </span>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[hsl(39_85%_72%)] font-semibold">
                {isAr ? 'النبض المرن للرحلة · تكيّف فوري' : 'Living Elastic Journey · Live Reflow'}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs mt-0.5">
                <span className="font-mono font-semibold">
                  {remainingMinutes} {isAr ? 'د متبقية' : 'min left'}
                </span>
                <span className="opacity-50">·</span>
                <span className="opacity-90">
                  {isAr ? `الخروج ~${estExitLabel}` : `Exit ~${estExitLabel}`}
                </span>
                <span className="opacity-50">·</span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <Battery className="h-3.5 w-3.5 text-[hsl(39_85%_70%)]" />
                  {energyLevel}%
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSlidersOpen((v) => !v)}
            data-testid="button-toggle-elastic-sliders"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors',
              slidersOpen
                ? 'bg-[hsl(39_80%_60%)] text-[hsl(226_55%_12%)] border-transparent'
                : 'bg-white/10 hover:bg-white/20 text-white border-white/25'
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {isAr ? 'شريط الوقت والطاقة' : 'Time & Energy Sliders'}
          </button>
        </div>

        {/* 1-Tap Reality Pulses */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {pulses.map((p) => {
            const Icon = p.icon;
            const isActive = activePulse === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={loading || committing}
                onClick={p.onClick}
                data-testid={`button-elastic-pulse-${p.id}`}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all active:scale-[0.97]',
                  isActive
                    ? 'bg-[hsl(39_80%_60%)] text-[hsl(226_55%_12%)] shadow-sm'
                    : 'bg-white/10 hover:bg-white/20 text-white/95 border border-white/15'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Expandable Live Time & Energy Sliders */}
      <AnimatePresence>
        {slidersOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-b border-border bg-secondary/40 px-4 py-3.5"
          >
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-foreground inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    {isAr ? 'الوقت المتبقي لديك' : 'Remaining Time Budget'}
                  </span>
                  <span className="font-mono font-semibold text-primary">
                    {timeSlider} {isAr ? 'دقيقة' : 'min'}
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={240}
                  step={5}
                  value={timeSlider}
                  aria-label="Remaining time budget in minutes"
                  data-testid="slider-elastic-time"
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setTimeSlider(val);
                    scheduleSliderPreview(val, energyLevel);
                  }}
                  className="w-full accent-primary cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground font-mono mt-0.5">
                  <span>20m</span>
                  <span>60m</span>
                  <span>120m</span>
                  <span>240m</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-foreground inline-flex items-center gap-1.5">
                    <Battery className={cn('h-3.5 w-3.5', energyColor)} />
                    {isAr ? 'مستوى طاقتك الآن' : 'Current Energy Level'}
                  </span>
                  <span className={cn('font-mono font-semibold', energyColor)}>
                    {energyLevel}% {energyLevel <= 40 ? (isAr ? '(متعب)' : '(Tired)') : energyLevel >= 75 ? (isAr ? '(نشيط)' : '(Fresh)') : (isAr ? '(متوسط)' : '(Steady)')}
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  value={energyLevel}
                  aria-label="Current visitor energy level"
                  data-testid="slider-elastic-energy"
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setEnergyLevel(val);
                    scheduleSliderPreview(timeSlider, val);
                  }}
                  className="w-full accent-primary cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground mt-0.5">
                  <span>{isAr ? 'تحتاج استراحة' : 'Need rest'}</span>
                  <span>{isAr ? 'متوسط' : 'Steady'}</span>
                  <span>{isAr ? 'نشيط' : 'Fresh'}</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading / Error State */}
      {loading && (
        <div className="px-4 py-3 flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-gold" />
          {isAr ? 'جاري حساب أفضل توازن لمسارك المتبقي...' : 'Re-optimizing your remaining GEM journey...'}
        </div>
      )}

      {errorMsg && (
        <div className="px-4 py-2.5 bg-terracotta/10 text-terracotta text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss error">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Explainable Ripple Diff Preview Card */}
      <AnimatePresence>
        {previewResult && !loading && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            data-testid="card-elastic-ripple-diff"
            className="p-4 bg-gold/8 border-t border-gold/30 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="eyebrow text-gold">
                  {isAr ? 'معاينة التكيّف المرن (قبل التطبيق)' : 'Live Ripple Preview · Transparent Trade-Offs'}
                </div>
                <p className="text-sm font-medium text-foreground mt-0.5 leading-snug">
                  {isAr ? previewResult.diff.headlineAr : previewResult.diff.headlineEn}
                </p>
              </div>
              <button
                type="button"
                onClick={dismissPreview}
                aria-label="Close ripple preview"
                className="p-1 rounded-full hover:bg-secondary text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Key Before -> After Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="rounded-xl bg-card border border-card-border p-2.5">
                <div className="text-[10px] text-muted-foreground">{isAr ? 'الوقت المتبقي' : 'Remaining Time'}</div>
                <div className="font-mono font-semibold mt-0.5 text-foreground">
                  {previewResult.diff.remainingMinutesBefore}m →{' '}
                  <span className="text-primary">{previewResult.diff.remainingMinutesAfter}m</span>
                </div>
              </div>
              <div className="rounded-xl bg-card border border-card-border p-2.5">
                <div className="text-[10px] text-muted-foreground inline-flex items-center gap-1">
                  <Footprints className="h-3 w-3 text-gold" />
                  {isAr ? 'مسافة المشي' : 'Walking'}
                </div>
                <div className="font-mono font-semibold mt-0.5 text-foreground">
                  {previewResult.diff.walkingMetersAfter}m
                  {previewResult.diff.walkingMetersSaved > 0 && (
                    <span className="text-nile ms-1">(-{previewResult.diff.walkingMetersSaved}m)</span>
                  )}
                </div>
              </div>
              <div className="rounded-xl bg-card border border-card-border p-2.5">
                <div className="text-[10px] text-muted-foreground">{isAr ? 'الطاقة عند الخروج' : 'End Energy'}</div>
                <div className="font-mono font-semibold mt-0.5 text-foreground">
                  {previewResult.diff.projectedEndEnergyBefore}% →{' '}
                  <span className={previewResult.diff.projectedEndEnergyAfter >= previewResult.diff.projectedEndEnergyBefore ? 'text-nile' : 'text-gold'}>
                    {previewResult.diff.projectedEndEnergyAfter}%
                  </span>
                </div>
              </div>
              <div className="rounded-xl bg-card border border-card-border p-2.5">
                <div className="text-[10px] text-muted-foreground inline-flex items-center gap-1">
                  <Users className="h-3 w-3 text-primary" />
                  {journey.mode === 'group' ? (isAr ? 'عدالة المجموعة' : 'Group Fairness') : (isAr ? 'المحطات' : 'Stops')}
                </div>
                <div className="font-mono font-semibold mt-0.5 text-foreground">
                  {journey.mode === 'group'
                    ? `${previewResult.diff.fairnessBefore}% → ${previewResult.diff.fairnessAfter}%`
                    : `${previewResult.diff.keptStops.length + previewResult.diff.compressedStops.length + previewResult.diff.expandedStops.length + previewResult.diff.addedStops.length} ${isAr ? 'متبقية' : 'left'}`}
                </div>
              </div>
            </div>

            {/* Stop-Level Diff Chips */}
            <div className="flex flex-wrap gap-1.5 text-xs">
              {previewResult.diff.compressedStops.map((s) => (
                <span
                  key={`comp-${s.stopId}`}
                  className="inline-flex items-center gap-1 rounded-full bg-gold/20 border border-gold/40 px-2.5 py-1 text-foreground"
                >
                  <ArrowDownRight className="h-3 w-3 text-gold" />
                  <span className="font-medium">{isAr ? s.arabicName : s.name}</span>
                  <span className="font-mono text-[11px] opacity-80">
                    {s.beforeMinutes}m→{s.afterMinutes}m
                  </span>
                </span>
              ))}
              {previewResult.diff.addedStops.map((s) => (
                <span
                  key={`add-${s.stopId}`}
                  className="inline-flex items-center gap-1 rounded-full bg-nile/15 border border-nile/40 px-2.5 py-1 text-foreground"
                >
                  <Plus className="h-3 w-3 text-nile" />
                  <span className="font-medium">{isAr ? s.arabicName : s.name}</span>
                  {s.reason && <span className="text-[10px] opacity-75">· {s.reason}</span>}
                </span>
              ))}
              {previewResult.diff.removedStops.map((s) => (
                <span
                  key={`rem-${s.stopId}`}
                  className="inline-flex items-center gap-1 rounded-full bg-terracotta/12 border border-terracotta/35 px-2.5 py-1 text-foreground line-through decoration-terracotta/70"
                >
                  <Minus className="h-3 w-3 text-terracotta" />
                  <span>{isAr ? s.arabicName : s.name}</span>
                </span>
              ))}
            </div>

            {/* Preserved Hard Constraints */}
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              {previewResult.diff.preservedConstraints.map((c) => (
                <span key={c} className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-nile" /> {c}
                </span>
              ))}
            </div>

            {/* Commit / Cancel Actions */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={committing}
                onClick={() => void applyRipple()}
                data-testid="button-apply-elastic-ripple"
                className="inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-60"
              >
                {committing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                {isAr ? 'تطبيق التعديل المرن' : 'Apply Elastic Reflow'}
              </button>
              <button
                type="button"
                disabled={committing}
                onClick={dismissPreview}
                data-testid="button-cancel-elastic-ripple"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
              >
                {isAr ? 'الإبقاء على المسار الحالي' : 'Keep Current Route'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
