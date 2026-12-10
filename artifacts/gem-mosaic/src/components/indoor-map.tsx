import { useMemo, useState } from 'react';
import {
  Activity,
  Box,
  Compass,
  Eye,
  Layers,
  Map as MapIcon,
  Accessibility,
  DoorOpen,
  ArrowRight,
  Flag,
} from 'lucide-react';
import type { Journey, JourneyStop } from '@workspace/api-client-react';
import { useI18n } from '@/lib/i18n';
import { useComfort } from '@/lib/comfort';
import { cn } from '@/lib/utils';
import {
  computeSpatialRoute,
  nodeIdForStop,
  type FloorFilter,
} from '@/lib/museumGraph3D';
import { GEM_GATES_CLIENT, resolveClientGate, type OfficialGateId } from '@/lib/gem-gates';
import { GemScene3D, STOP_PHOTO_MAP } from '@/components/gem-scene-3d';

interface IndoorMapProps {
  stops: JourneyStop[];
  entryGate: string;
  journey?: Journey;
  onOpen: (stopId: string) => void;
  onAddStop?: (stopId: string) => void;
  onSwitchGate?: (gateId: OfficialGateId) => void;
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
  onSwitchGate,
  highlightedStopId = null,
  deferredStopId = null,
}: IndoorMapProps) {
  const { lang, t } = useI18n();
  const { prefs } = useComfort();
  const isAr = lang === 'ar';

  const ordered = useMemo(() => [...stops].sort((a, b) => a.order - b.order), [stops]);
  const currentStop = ordered.find((s) => s.status === 'current') ?? ordered[0] ?? null;

  const [localGateId, setLocalGateId] = useState<OfficialGateId>(() => resolveClientGate(entryGate).id);
  const activeGate = resolveClientGate(onSwitchGate ? entryGate : localGateId);

  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [floorFilter, setFloorFilter] = useState<FloorFilter>('all');
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [showTraffic, setShowTraffic] = useState(false);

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

  const route = useMemo(
    () =>
      computeSpatialRoute(
        prevStop ? nodeIdForStop(prevStop) : 'gate-entry',
        nodeIdForStop(focusStop),
        { wheelchairFriendly: stepFreeOnly, avoidStairs: stepFreeOnly }
      ),
    [prevStop, focusStop, stepFreeOnly]
  );

  const journeyStopIds = useMemo(() => ordered.map((s) => s.stopId), [ordered]);

  const handleGatePick = (gid: OfficialGateId) => {
    setLocalGateId(gid);
    onSwitchGate?.(gid);
  };

  const floorPills: { id: FloorFilter; en: string; ar: string }[] = [
    { id: 'all', en: 'Campus', ar: 'الحرم بالكامل' },
    { id: 'L1', en: 'Ground L1', ar: 'الأرضي L1' },
    { id: 'L2', en: 'Galleries L2', ar: 'القاعات L2' },
  ];

  return (
    <div className="space-y-3.5" data-testid="indoor-map-root">
      {/* 1. DEDICATED HEADER TOOLBAR ABOVE THE MAP CANVAS (ZERO OVERLAP WITH PYRAMIDS!) */}
      <div className="rounded-2xl luxury-glass p-3 space-y-2.5" data-testid="prism-map-toolbar">
        {/* Entry Gate Pill Selector */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-[#F2D06B]">
            <span className="inline-flex items-center gap-1.5">
              <DoorOpen className="h-3.5 w-3.5 text-[#E87722]" />
              {isAr ? 'اختر بوابة دخولك (بوابات المتحف الرسمية)' : 'Official GEM Access Gate · Tap to Re-Anchor'}
            </span>
            <span className="text-[#F6F1E7]/65">~{activeGate.approachMin}m {isAr ? 'دخول' : 'entry'}</span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {GEM_GATES_CLIENT.map((g) => {
              const active = g.id === activeGate.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleGatePick(g.id)}
                  data-testid={`toolbar-gate-${g.id}`}
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold border transition-all active:scale-95',
                    active
                      ? 'bg-[#E87722] text-white border-[#F6F1E7]/70 shadow-[0_0_16px_rgba(232,119,34,0.45)]'
                      : 'bg-white/[0.04] border-amber-200/15 text-[#F6F1E7]/80 hover:bg-white/[0.1]'
                  )}
                >
                  {isAr ? g.shortAr : g.shortEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Level Filter + Crowds + 2.5D Tilt Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-200/10">
          <div className="inline-flex items-center gap-1 rounded-full bg-[#0B0D12] border border-amber-200/15 p-1">
            <Layers className="h-3.5 w-3.5 text-[#D4AF37] ms-1.5 me-0.5 hidden sm:block" />
            {floorPills.map((fp) => (
              <button
                key={fp.id}
                type="button"
                onClick={() => setFloorFilter(fp.id)}
                data-testid={`button-floor-${fp.id}`}
                className={cn(
                  'rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all',
                  floorFilter === fp.id
                    ? 'bg-[#D4AF37] text-[#0B0D12]'
                    : 'text-[#F6F1E7]/75 hover:text-[#F6F1E7]'
                )}
              >
                {isAr ? fp.ar : fp.en}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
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
                'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all',
                showTraffic
                  ? 'bg-[#E87722]/25 text-amber-200 border-[#E87722]'
                  : 'bg-white/[0.04] text-[#F6F1E7]/80 border-amber-200/15 hover:text-[#F6F1E7]'
              )}
            >
              <Activity className="h-3 w-3 text-[#F2D06B]" />
              <span>{isAr ? 'الزحام الحي' : 'Live Crowds'}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode((v) => (v === '3d' ? '2d' : '3d'))}
              data-testid="button-toggle-2d-map"
              className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-[#D4AF37]/40 px-2.5 py-1 text-[11px] font-semibold text-[#F2D06B] transition-all"
            >
              {viewMode === '3d' ? <MapIcon className="h-3 w-3" /> : <Box className="h-3 w-3" />}
              <span>{viewMode === '3d' ? t('lm.show2dMap') : t('lm.show3dMap')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. UNCLIPPED GEM PRISM ARCHITECTURAL MAP CANVAS */}
      <div className="relative h-[400px] sm:h-[460px] w-full rounded-3xl overflow-hidden border border-[#D4AF37]/30 bg-[#0B0D12] shadow-2xl">
        <GemScene3D
          route={route}
          progress={0}
          floorFilter={floorFilter}
          cameraMode={viewMode}
          selectedStopId={selectedStopId}
          journeyStopIds={journeyStopIds}
          journeyStops={ordered}
          entryGateId={activeGate.id}
          dnaVector={journey?.evolvedVector}
          showTraffic={showTraffic}
          highlightedStopId={highlightedStopId}
          deferredStopId={deferredStopId}
          onSelectArtifact={(sid) => setSelectedStopId(sid)}
          onSelectGate={handleGatePick}
        />
      </div>

      {/* 3. DEDICATED DARK OBSIDIAN PREVIEW CARD (NEVER CLIPPED INSIDE CANVAS) */}
      {focusStop && (() => {
        const crowd = focusStop.stop.simulatedCrowdLevel;
        const crowdDot =
          crowd === 'busy' ? 'bg-red-400' : crowd === 'moderate' ? 'bg-amber-400' : 'bg-emerald-400';
        const crowdLabel =
          crowd === 'busy'
            ? (isAr ? 'ذروة' : 'Peak')
            : crowd === 'moderate'
              ? (isAr ? 'متوسط' : 'Moderate')
              : (isAr ? 'هادئ' : 'Calm');
        const floorLabel =
          focusStop.stop.floorId === 'L2' ? (isAr ? 'الطابق ٢' : 'Level 2') : (isAr ? 'الطابق ١' : 'Level 1');
        const photoRel = STOP_PHOTO_MAP[focusStop.stopId] ?? 'images/stop-grand-hall-ramses.png';
        const walkMin = focusIdx === 0 ? activeGate.approachMin : focusStop.walkingMinutesFromPrev;

        return (
          <div
            data-testid="card-eyes-up-sightline-strip"
            className="rounded-2xl bg-[#111520]/95 backdrop-blur-xl border border-[#D4AF37]/30 p-3.5 text-[#F6F1E7] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg"
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={`${import.meta.env.BASE_URL}${photoRel}`}
                alt={focusStop.stop.name}
                className="h-12 w-12 rounded-xl object-cover border border-[#E87722]/50 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-display text-base font-semibold text-[#F6F1E7] truncate">
                    {isAr ? focusStop.stop.arabicName : focusStop.stop.name}
                  </h4>
                  <span className="rounded-full bg-[#E87722]/20 border border-[#E87722]/45 px-2 py-0.5 text-[10px] font-mono text-amber-200">
                    {floorLabel} · {walkMin}m {isAr ? 'مشي' : 'walk'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-[#F6F1E7]/75">
                    <span className={cn('h-1.5 w-1.5 rounded-full', crowdDot)} />
                    {crowdLabel}
                  </span>
                </div>
                <p className="text-xs text-[#F6F1E7]/70 flex items-center gap-1.5 mt-0.5 truncate">
                  <Compass className="h-3.5 w-3.5 text-[#E87722] shrink-0" />
                  <span className="truncate">
                    {focusIdx === 0
                      ? `${isAr ? activeGate.shortAr : activeGate.shortEn} → ${focusStop.stop.zone}`
                      : focusStop.directionsFromPrev?.signageCue || focusStop.stop.wayfindingLandmark}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpen(focusStop.stopId)}
              data-testid="button-sightline-open-stop"
              className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#E87722] to-[#D4AF37] text-[#0B0D12] px-4 py-2 text-xs font-bold hover:brightness-110 active:scale-95 transition-all"
            >
              <Eye className="h-3.5 w-3.5" />
              {isAr ? 'افتح المحطة' : 'Focus Stop →'}
            </button>
          </div>
        );
      })()}

      {/* 4. PAIRED HORIZONTAL "ARCHITECTURAL PHOTO RAIL" (Start Gate -> Stop Photos -> Exit Gate) */}
      <div className="flex items-stretch gap-2.5 overflow-x-auto pb-2 no-scrollbar" data-testid="architectural-photo-rail">
        {/* Start Gate Card */}
        <div className="shrink-0 w-36 rounded-2xl bg-[#E87722]/15 border border-[#E87722]/45 p-2.5 flex flex-col justify-between">
          <div className="text-[9px] font-mono uppercase tracking-wider text-amber-300">
            {isAr ? 'بوابة الدخول' : 'START GATE'}
          </div>
          <div className="font-display text-sm font-semibold text-[#F6F1E7] leading-tight mt-1">
            {isAr ? activeGate.shortAr : activeGate.shortEn}
          </div>
          <div className="text-[10px] font-mono text-amber-200/80 mt-2">
            ~{activeGate.approachMin}m → #1
          </div>
        </div>

        {/* Journey Stop Photo Cards */}
        {ordered.map((s, idx) => {
          const isSelected = focusStop?.stopId === s.stopId;
          const photoRel = STOP_PHOTO_MAP[s.stopId] ?? 'images/stop-grand-hall-ramses.png';
          return (
            <button
              key={s.stopId}
              type="button"
              onClick={() => setSelectedStopId(s.stopId)}
              className={cn(
                'shrink-0 w-40 rounded-2xl overflow-hidden text-start border transition-all relative group',
                isSelected
                  ? 'border-[#E87722] ring-1 ring-[#E87722] shadow-[0_0_20px_rgba(232,119,34,0.3)]'
                  : 'border-amber-200/15 hover:border-[#D4AF37]/50 bg-[#121622]'
              )}
            >
              <div className="relative h-20 w-full overflow-hidden">
                <img
                  src={`${import.meta.env.BASE_URL}${photoRel}`}
                  alt={s.stop.name}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/30 to-transparent" />
                <span className="absolute top-1.5 start-1.5 rounded-full bg-[#0B0D12]/80 border border-[#D4AF37]/50 px-2 py-0.5 text-[9px] font-mono font-bold text-[#F2D06B]">
                  #{idx + 1} · {s.estimatedMinutes}m
                </span>
              </div>
              <div className="p-2 bg-[#111520]">
                <div className="text-xs font-semibold text-[#F6F1E7] truncate">
                  {isAr ? s.stop.arabicName : s.stop.name}
                </div>
                <div className="text-[10px] text-[#F6F1E7]/55 truncate flex items-center gap-1 mt-0.5">
                  <ArrowRight className="h-2.5 w-2.5 text-[#E87722] rtl:rotate-180" />
                  <span>{idx === 0 ? `${activeGate.approachMin}m` : `${s.walkingMinutesFromPrev}m`}</span>
                </div>
              </div>
            </button>
          );
        })}

        {/* Exit Gate Return Card */}
        <div className="shrink-0 w-44 rounded-2xl bg-emerald-500/12 border border-emerald-400/35 p-2.5 flex flex-col justify-between">
          <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300 flex items-center gap-1">
            <Flag className="h-3 w-3" /> {isAr ? 'العودة عند الخروج' : 'EXIT RETURN'}
          </div>
          <p className="text-[11px] text-[#F6F1E7]/90 leading-snug mt-1">
            {isAr ? activeGate.exitCueAr : activeGate.exitCueEn}
          </p>
        </div>
      </div>
    </div>
  );
}
