import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Box,
  Compass,
  Eye,
  Footprints,
  Layers,
  LogIn,
  LogOut,
  Map as MapIcon,
  Accessibility,
  AlertTriangle,
  Cross,
  WifiOff,
} from 'lucide-react';
import type { Journey, JourneyStop } from '@workspace/api-client-react';
import { useI18n } from '@/lib/i18n';
import { useComfort } from '@/lib/comfort';
import { cn } from '@/lib/utils';
import {
  computeEmergencySafeRoute,
  computeSpatialRoute,
  nodeIdForStop,
  type EmergencyTargetKind,
  type FloorFilter,
} from '@/lib/museumGraph3D';
import {
  GEM_GATES,
  resolveFrontendGate,
  LEGACY_RING_META,
  getLegacyRingForStop,
  type AccessGateId,
} from '@/lib/accessGates';
import { GemScene3D, STOP_PHOTO_MAP } from '@/components/gem-scene-3d';

interface IndoorMapProps {
  stops: JourneyStop[];
  entryGate: string;
  journey?: Journey;
  onOpen: (stopId: string) => void;
  onGateChange?: (gateId: AccessGateId) => void;
  onAddStop?: (stopId: string) => void;
  autoStartNav?: boolean;
  isOffline?: boolean;
  highlightedStopId?: string | null;
  deferredStopId?: string | null;
}

export function IndoorMap({
  stops,
  entryGate,
  journey,
  onOpen,
  onGateChange,
  isOffline,
  highlightedStopId = null,
  deferredStopId = null,
}: IndoorMapProps) {
  const { lang, t } = useI18n();
  const { prefs } = useComfort();
  const isAr = lang === 'ar';
  const offlineMode = isOffline ?? (typeof navigator !== 'undefined' && !navigator.onLine);

  const ordered = useMemo(() => [...stops].sort((a, b) => a.order - b.order), [stops]);
  const currentStop = ordered.find((s) => s.status === 'current') ?? ordered[0] ?? null;

  const initialGate = resolveFrontendGate(journey?.entryGateId ?? entryGate);
  const [activeGateId, setActiveGateId] = useState<AccessGateId>(initialGate.id);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [floorFilter, setFloorFilter] = useState<FloorFilter>('all');
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [showTraffic, setShowTraffic] = useState(false);
  const [emergencyMode, setEmergencyMode] = useState<EmergencyTargetKind | null>(null);

  useEffect(() => {
    setActiveGateId(resolveFrontendGate(journey?.entryGateId ?? entryGate).id);
  }, [journey?.entryGateId, entryGate]);

  const activeGate = useMemo(() => resolveFrontendGate(activeGateId), [activeGateId]);

  const handleGatePick = (gateId: AccessGateId) => {
    setActiveGateId(gateId);
    onGateChange?.(gateId);
  };

  const stepFreeOnly = Boolean(
    journey?.accessibility?.wheelchairFriendly ||
      journey?.accessibility?.avoidStairs ||
      journey?.accessibility?.stepFreeRequired ||
      prefs.wheelchairFriendly ||
      prefs.stepFreeRequired ||
      prefs.avoidStairs
  );

  const focusStop =
    (selectedStopId ? ordered.find((s) => s.stopId === selectedStopId) : null) ??
    currentStop;

  const focusIdx = focusStop ? ordered.findIndex((s) => s.stopId === focusStop.stopId) : 0;
  const prevStop = focusIdx > 0 ? ordered[focusIdx - 1] : null;

  const route = useMemo(() => {
    if (emergencyMode) {
      return computeEmergencySafeRoute(
        focusStop ? nodeIdForStop(focusStop) : 'gate-entry',
        emergencyMode,
        { avoidStairs: true }
      );
    }
    return computeSpatialRoute(
      prevStop ? nodeIdForStop(prevStop) : 'gate-entry',
      nodeIdForStop(focusStop),
      { wheelchairFriendly: stepFreeOnly, avoidStairs: stepFreeOnly }
    );
  }, [prevStop, focusStop, stepFreeOnly, emergencyMode]);

  const journeyStopIds = useMemo(() => ordered.map((s) => s.stopId), [ordered]);

  const floorPills: { id: FloorFilter; en: string; ar: string }[] = [
    { id: 'all', en: 'Campus', ar: 'الحرم' },
    { id: 'L1', en: 'Ground L1', ar: 'الأرضي L1' },
    { id: 'L2', en: 'Galleries L2', ar: 'القاعات L2' },
  ];

  const toolbarGates = GEM_GATES.filter((g) => g.featuredInToolbar);

  return (
    <div className="space-y-3" data-testid="indoor-map-root">
      {/* DEDICATED HEADER TOOLBAR ABOVE THE MAP CANVAS — ZERO OVERLAP WITH PYRAMIDS OR MAP GEOMETRY */}
      <div
        data-testid="prism-map-toolbar"
        className="rounded-2xl bg-[#111520] border border-[#D4AF37]/25 p-3 space-y-2.5 shadow-lg"
      >
        {/* Row 1: Entry Gate Pill Selector */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-[#F2D06B]">
            <span className="inline-flex items-center gap-1.5">
              <LogIn className="h-3.5 w-3.5 text-[#E87722]" />
              {t('prism.entryGateSelector')}
            </span>
            <span className="text-[#F6F1E7]/65">
              {isAr ? `~${activeGate.walkMinutes} د إلى البداية` : `~${activeGate.walkMinutes}m first-leg approach`}
            </span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 dark-scroll">
            {toolbarGates.map((gate) => {
              const active = gate.id === activeGate.id;
              return (
                <button
                  key={gate.id}
                  type="button"
                  onClick={() => handleGatePick(gate.id)}
                  data-testid={`toolbar-gate-${gate.id}`}
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold border transition-all active:scale-95',
                    active
                      ? 'bg-[#E87722] text-[#0B0D12] border-[#FFB37A] shadow-[0_0_16px_rgba(232,119,34,0.45)]'
                      : 'bg-white/[0.04] text-[#F6F1E7]/80 border-[#D4AF37]/20 hover:border-[#E87722]/60 hover:text-white'
                  )}
                >
                  {isAr ? gate.pillAr : gate.pillEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 2: Level Filter + Live Crowds + 2.5D/Flat Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/10">
          <div className="inline-flex items-center gap-1 rounded-full bg-[#0B0D12] border border-[#D4AF37]/20 p-1">
            <Layers className="h-3.5 w-3.5 text-[#D4AF37] ms-2 me-0.5 hidden sm:block" />
            {floorPills.map((fp) => {
              const active = floorFilter === fp.id;
              return (
                <button
                  key={fp.id}
                  type="button"
                  onClick={() => setFloorFilter(fp.id)}
                  data-testid={`button-floor-${fp.id}`}
                  className={cn(
                    'rounded-full px-2.5 py-1 text-[10px] sm:text-[11px] font-semibold transition-all',
                    active
                      ? 'bg-[#D4AF37] text-[#0B0D12]'
                      : 'text-[#F6F1E7]/75 hover:text-[#F6F1E7] hover:bg-white/5'
                  )}
                >
                  {isAr ? fp.ar : fp.en}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {offlineMode && (
              <span
                data-testid="badge-map-offline"
                className="inline-flex items-center gap-1 rounded-full bg-[#E87722]/90 text-[#0B0D12] px-2.5 py-1 text-[10px] font-bold"
              >
                <WifiOff className="h-3 w-3" /> {t('mapCtx.offlineMap')}
              </span>
            )}
            {stepFreeOnly && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/18 border border-emerald-400/40 text-emerald-200 px-2.5 py-1 text-[10px] font-semibold">
                <Accessibility className="h-3 w-3" /> {isAr ? 'بدون سلالم' : 'Step-Free'}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowTraffic((v) => !v)}
              data-testid="button-toggle-traffic"
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[10px] sm:text-[11px] font-semibold transition-all',
                showTraffic
                  ? 'bg-[#E87722]/25 text-[#FFB37A] border-[#E87722]/60'
                  : 'bg-[#0B0D12] text-[#F6F1E7]/80 border-[#D4AF37]/20 hover:text-white'
              )}
            >
              <Activity className="h-3 w-3 text-[#F2D06B]" />
              <span>{t('prism.liveCrowds')}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode((v) => (v === '3d' ? '2d' : '3d'))}
              data-testid="button-toggle-2d-map"
              className="inline-flex items-center gap-1 rounded-full bg-[#0B0D12] hover:bg-[#192032] border border-[#D4AF37]/45 px-3 py-1.5 text-[10px] sm:text-[11px] font-semibold text-[#F2D06B] transition-all"
            >
              {viewMode === '3d' ? <MapIcon className="h-3 w-3" /> : <Box className="h-3 w-3" />}
              <span>{viewMode === '3d' ? t('prism.flatBlueprint') : t('prism.isometricTilt')}</span>
            </button>
            <button
              type="button"
              onClick={() => setEmergencyMode((m) => (m === 'exit' ? null : 'exit'))}
              data-testid="button-emergency-exit"
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[10px] sm:text-[11px] font-bold transition-all',
                emergencyMode === 'exit'
                  ? 'bg-red-600 text-white border-red-400 shadow-[0_0_16px_rgba(239,68,68,0.45)]'
                  : 'bg-red-950/60 hover:bg-red-900/70 border-red-500/45 text-red-200'
              )}
            >
              <AlertTriangle className="h-3 w-3" />
              <span>{isAr ? 'مخرج طوارئ' : 'Safe Exit'}</span>
            </button>
            <button
              type="button"
              onClick={() => setEmergencyMode((m) => (m === 'medical' ? null : 'medical'))}
              data-testid="button-emergency-medical"
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[10px] sm:text-[11px] font-bold transition-all',
                emergencyMode === 'medical'
                  ? 'bg-red-600 text-white border-red-400 shadow-[0_0_16px_rgba(239,68,68,0.45)]'
                  : 'bg-red-950/60 hover:bg-red-900/70 border-red-500/45 text-red-200'
              )}
            >
              <Cross className="h-3 w-3" />
              <span>{isAr ? 'إسعافات أولية' : 'First-Aid'}</span>
            </button>
          </div>
        </div>
      </div>

      {emergencyMode && (
        <div
          data-testid="banner-emergency-route"
          role="alert"
          className="rounded-2xl bg-red-950/85 border border-red-500/60 p-3.5 text-red-50 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="space-y-0.5 min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-red-300 flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" />
              {emergencyMode === 'medical'
                ? isAr
                  ? 'مسار الإسعافات الأولية الميسّر (خريطة تجريبية)'
                  : 'Step-Free First-Aid Route (Simulated GIS Demo)'
                : isAr
                  ? 'مسار مخرج الطوارئ الآمن (خريطة تجريبية)'
                  : 'Step-Free Emergency Safe Exit (Simulated GIS Demo)'}
            </div>
            <p className="text-xs text-red-100/90">
              {route.estimatedMinutes} {isAr ? 'دقائق مشي' : 'min walk'} · ~{Math.round(route.totalMeters)}m ·{' '}
              {route.accessibilityNote}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEmergencyMode(null)}
            className="shrink-0 rounded-full border border-red-300/40 bg-red-900/60 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
          >
            {isAr ? 'إلغاء وضع الطوارئ' : 'Exit Emergency View'}
          </button>
        </div>
      )}

      {/* UNCLIPPED GEM PRISM ARCHITECTURAL CANVAS */}
      <div className="relative h-[400px] sm:h-[460px] w-full rounded-3xl overflow-hidden border border-[#D4AF37]/30 bg-[#0B0D12] shadow-2xl select-none">
        <GemScene3D
          route={route}
          progress={0}
          floorFilter={floorFilter}
          cameraMode={viewMode}
          selectedStopId={selectedStopId}
          journeyStopIds={journeyStopIds}
          journeyStops={ordered}
          entryGateId={activeGate.id}
          onSelectGate={handleGatePick}
          dnaVector={journey?.evolvedVector}
          showTraffic={showTraffic}
          isEmergencyRoute={Boolean(emergencyMode)}
          highlightedStopId={highlightedStopId}
          deferredStopId={deferredStopId}
          onSelectArtifact={(sid) => setSelectedStopId(sid)}
        />
      </div>

      {/* SAFE-BOUNDED GLASS PHOTO PREVIEW CARD (NEVER CLIPS OR OVERLAPS MAP NODES!) */}
      {focusStop && (() => {
        const crowd = focusStop.stop.simulatedCrowdLevel;
        const crowdDot =
          crowd === 'busy' ? 'bg-red-400' : crowd === 'moderate' ? 'bg-[#E87722]' : 'bg-emerald-400';
        const crowdLabel =
          crowd === 'busy'
            ? (isAr ? 'ذروة' : 'Peak')
            : crowd === 'moderate'
              ? (isAr ? 'متوسط' : 'Moderate')
              : (isAr ? 'هادئ' : 'Calm');
        const floorLabel =
          focusStop.stop.floorId === 'L2' ? (isAr ? 'القاعات L2' : 'Galleries L2') : (isAr ? 'الأرضي L1' : 'Ground L1');
        const photoRel = STOP_PHOTO_MAP[focusStop.stopId] ?? 'images/stop-grand-hall-ramses.png';
        const ring = LEGACY_RING_META[getLegacyRingForStop(focusStop.stopId)];
        const walkMin = focusIdx === 0 ? activeGate.walkMinutes : focusStop.walkingMinutesFromPrev;

        return (
          <div
            data-testid="card-eyes-up-sightline-strip"
            className="rounded-2xl bg-[#111520] border border-[#D4AF37]/35 p-3.5 text-[#F6F1E7] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xl"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={`${import.meta.env.BASE_URL}${photoRel}`}
                alt={focusStop.stop.name}
                className="h-14 w-14 rounded-xl object-cover border border-[#D4AF37]/50 shrink-0"
              />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={cn('rounded-full px-2 py-0.5 text-[9px] font-mono font-semibold', ring.badgeClass)}>
                    {isAr ? ring.shortAr : ring.shortEn}
                  </span>
                  <span className="rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/35 px-2 py-0.5 text-[10px] font-mono text-[#F2D06B]">
                    {floorLabel} · {walkMin}m {focusIdx === 0 ? (isAr ? `من ${activeGate.gateNumberAr}` : `from ${activeGate.gateNumberEn}`) : ''}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-[#F6F1E7]/75">
                    <span className={cn('h-1.5 w-1.5 rounded-full', crowdDot)} />
                    {crowdLabel}
                  </span>
                </div>
                <h4 className="font-display text-base sm:text-lg font-semibold text-[#F6F1E7] truncate">
                  {isAr ? focusStop.stop.arabicName : focusStop.stop.name}
                </h4>
                <p className="text-[11px] text-[#F6F1E7]/70 flex items-center gap-1.5 truncate">
                  <Compass className="h-3 w-3 text-[#E87722] shrink-0" />
                  <span className="truncate">
                    {focusStop.directionsFromPrev?.signageCue || focusStop.stop.wayfindingLandmark}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpen(focusStop.stopId)}
              data-testid="button-sightline-open-stop"
              className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#E87722] via-[#D4AF37] to-[#F2D06B] text-[#0B0D12] px-5 py-2.5 text-xs font-bold hover:brightness-105 active:scale-95 transition-all shadow-[0_0_20px_rgba(232,119,34,0.35)]"
            >
              <Eye className="h-3.5 w-3.5" />
              {isAr ? 'افتح المحطة ←' : 'Focus Stop →'}
            </button>
          </div>
        );
      })()}

      {/* PAIRED HORIZONTAL "ARCHITECTURAL PHOTO RAIL": Start Gate -> Stop 1..N -> Exit Gate */}
      <div className="space-y-1.5" data-testid="architectural-photo-rail">
        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#F2D06B]/85 px-1">
          <span>{t('prism.photoRailTitle')}</span>
          <span className="text-[#F6F1E7]/55">{isAr ? 'اسحب لاستعراض المحطات' : 'Swipe stops →'}</span>
        </div>
        <div className="flex items-stretch gap-2.5 overflow-x-auto pb-2 dark-scroll">
          {/* Start Gate Card */}
          <div className="shrink-0 w-40 rounded-2xl bg-gradient-to-br from-[#E87722]/22 via-[#151A26] to-[#0B0D12] border border-[#E87722]/55 p-3 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#E87722] text-[#0B0D12] px-2 py-0.5 text-[9px] font-mono font-bold">
                {isAr ? 'البداية' : 'START'}
              </span>
              <LogIn className="h-3.5 w-3.5 text-[#FFB37A]" />
            </div>
            <div className="mt-2">
              <div className="font-display text-sm font-semibold text-[#F6F1E7] leading-tight">
                {isAr ? activeGate.pillAr : activeGate.pillEn}
              </div>
              <div className="text-[10px] text-[#F6F1E7]/70 mt-1 line-clamp-2">
                {isAr ? activeGate.subtitleAr : activeGate.subtitleEn}
              </div>
            </div>
          </div>

          {/* Stop Photo Cards connected by walking-minute badges */}
          {ordered.map((s, idx) => {
            const isSelected = focusStop?.stopId === s.stopId;
            const photoRel = STOP_PHOTO_MAP[s.stopId] ?? 'images/stop-grand-hall-ramses.png';
            const walkMin = idx === 0 ? activeGate.walkMinutes : s.walkingMinutesFromPrev;
            return (
              <div key={s.stopId} className="shrink-0 flex items-center gap-2">
                <div className="flex flex-col items-center justify-center text-[9px] font-mono text-[#F2D06B]/80 shrink-0">
                  <Footprints className="h-3 w-3 text-[#E87722] mb-0.5" />
                  <span>{walkMin}m</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStopId(s.stopId)}
                  data-testid={`photo-rail-card-${s.stopId}`}
                  className={cn(
                    'group relative w-44 h-28 rounded-2xl overflow-hidden text-start border transition-all active:scale-95',
                    isSelected
                      ? 'border-[#F2D06B] ring-2 ring-[#E87722]/50 shadow-[0_0_20px_rgba(212,175,55,0.35)]'
                      : 'border-[#D4AF37]/25 hover:border-[#F2D06B]/70'
                  )}
                >
                  <img
                    src={`${import.meta.env.BASE_URL}${photoRel}`}
                    alt={s.stop.name}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/45 to-transparent" />
                  <div className="relative h-full p-2.5 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-[#0B0D12]/80 border border-[#D4AF37]/60 text-[10px] font-mono font-bold text-[#F2D06B] grid place-items-center">
                        {idx + 1}
                      </span>
                      <span className="rounded-full bg-[#0B0D12]/75 px-1.5 py-0.5 text-[9px] font-mono text-[#F6F1E7]/90">
                        ~{s.estimatedMinutes}m
                      </span>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#F6F1E7] leading-tight line-clamp-2">
                        {isAr ? s.stop.arabicName : s.stop.name}
                      </div>
                    </div>
                  </div>
                </button>
              </div>
            );
          })}

          {/* Exit Gate Return Card */}
          <div className="shrink-0 flex items-center gap-2">
            <div className="flex flex-col items-center justify-center text-[9px] font-mono text-emerald-300/80 shrink-0">
              <Footprints className="h-3 w-3 text-emerald-400 mb-0.5" />
              <span>{activeGate.walkMinutes}m</span>
            </div>
            <div className="shrink-0 w-44 rounded-2xl bg-gradient-to-br from-emerald-500/18 via-[#111820] to-[#0B0D12] border border-emerald-400/45 p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-400 text-[#0B0D12] px-2 py-0.5 text-[9px] font-mono font-bold">
                  {isAr ? 'العودة' : 'EXIT'}
                </span>
                <LogOut className="h-3.5 w-3.5 text-emerald-300" />
              </div>
              <div className="mt-2">
                <div className="font-display text-sm font-semibold text-[#F6F1E7] leading-tight">
                  {isAr ? activeGate.gateNumberAr : activeGate.gateNumberEn}
                </div>
                <div className="text-[10px] text-[#F6F1E7]/75 mt-1 line-clamp-2">
                  {isAr ? activeGate.exitCueAr : activeGate.exitCueEn}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Honest Location & Simulated Conditions Legend */}
        <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#B8AC99]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {isAr ? 'مكتملة' : 'Completed'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#C8A25A]" />
              {isAr ? 'المحطة الحالية' : 'Current'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-white/40" />
              {isAr ? 'قادمة' : 'Upcoming'}
            </span>
          </div>
          <span>
            {isAr
              ? 'تأكيد موقع يدوي · كثافة قاعات محاكاة للعرض (بدون GPS داخلي)'
              : 'Manual arrival confirmation · Simulated gallery density (no indoor GPS)'}
          </span>
        </div>
      </div>
    </div>
  );
}
