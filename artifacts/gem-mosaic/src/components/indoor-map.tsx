import { useMemo, useState } from 'react';
import {
  Activity,
  Box,
  Compass,
  Eye,
  Layers,
  Map as MapIcon,
  Accessibility,
  WifiOff,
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
import { GemScene3D, STOP_PHOTO_MAP } from '@/components/gem-scene-3d';

interface IndoorMapProps {
  stops: JourneyStop[];
  entryGate: string;
  journey?: Journey;
  onOpen: (stopId: string) => void;
  onAddStop?: (stopId: string) => void;
  autoStartNav?: boolean;
  isOffline?: boolean;
  highlightedStopId?: string | null;
  deferredStopId?: string | null;
}

export function IndoorMap({
  stops,
  journey,
  onOpen,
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

  const floorPills: { id: FloorFilter; en: string; ar: string }[] = [
    { id: 'all', en: 'All Levels', ar: 'كل الطوابق' },
    { id: 'L1', en: 'Ground (L1)', ar: 'الأرضي L1' },
    { id: 'L2', en: 'Galleries (L2)', ar: 'القاعات L2' },
  ];

  return (
    <div className="space-y-3" data-testid="indoor-map-root">
      {/* Unified Dark Obsidian Spatial Constellation Stage */}
      <div className="relative h-[460px] sm:h-[520px] w-full rounded-3xl overflow-hidden border border-[#D4AF37]/25 bg-[#0A0D14] shadow-2xl select-none">
        <GemScene3D
          route={route}
          progress={0}
          floorFilter={floorFilter}
          cameraMode={viewMode}
          selectedStopId={selectedStopId}
          journeyStopIds={journeyStopIds}
          journeyStops={ordered}
          dnaVector={journey?.evolvedVector}
          showTraffic={showTraffic}
          highlightedStopId={highlightedStopId}
          deferredStopId={deferredStopId}
          onSelectArtifact={(sid) => setSelectedStopId(sid)}
        />

        {/* Top Floating Obsidian Glass Controls: Floor Filters + 2.5D/2D Toggle + Crowds */}
        <div className="absolute top-3 inset-x-3 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          {/* Floor Filter Pills */}
          <div className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-[#111520]/88 backdrop-blur-xl border border-amber-200/15 p-1 shadow-lg">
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
                      ? 'bg-[#D4AF37] text-[#090B10]'
                      : 'text-[#F7F3EA]/75 hover:text-[#F7F3EA] hover:bg-white/5'
                  )}
                >
                  {isAr ? fp.ar : fp.en}
                </button>
              );
            })}
          </div>

          {/* Right Utility Pills: 2.5D Spatial / 2D Flat Toggle + Crowds + Step-Free Indicator */}
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
            {offlineMode && (
              <span
                data-testid="badge-map-offline"
                className="inline-flex items-center gap-1 rounded-full bg-terracotta/90 text-white px-2.5 py-1 text-[10px] font-semibold"
              >
                <WifiOff className="h-3 w-3" /> {t('mapCtx.offlineMap')}
              </span>
            )}
            {stepFreeOnly && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/18 border border-emerald-400/40 text-emerald-200 px-2.5 py-1 text-[10px] font-semibold backdrop-blur-md">
                <Accessibility className="h-3 w-3" /> {isAr ? 'بدون سلالم' : 'Step-Free'}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowTraffic((v) => !v)}
              data-testid="button-toggle-traffic"
              className={cn(
                'inline-flex items-center gap-1 rounded-full backdrop-blur-xl border px-2.5 py-1.5 text-[10px] sm:text-[11px] font-semibold transition-all shadow-md',
                showTraffic
                  ? 'bg-amber-500/25 text-amber-200 border-amber-400/60'
                  : 'bg-[#111520]/88 text-[#F7F3EA]/80 border-amber-200/15 hover:text-[#F7F3EA]'
              )}
            >
              <Activity className="h-3 w-3 text-[#F2D06B]" />
              <span>{isAr ? 'كثافة الزحام' : 'Simulated Crowds'}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode((v) => (v === '3d' ? '2d' : '3d'))}
              data-testid="button-toggle-2d-map"
              className="inline-flex items-center gap-1 rounded-full bg-[#111520]/88 hover:bg-[#192032] backdrop-blur-xl border border-[#D4AF37]/40 px-3 py-1.5 text-[10px] sm:text-[11px] font-semibold text-[#F2D06B] shadow-md transition-all"
            >
              {viewMode === '3d' ? <MapIcon className="h-3 w-3" /> : <Box className="h-3 w-3" />}
              <span>{viewMode === '3d' ? t('lm.show2dMap') : t('lm.show3dMap')}</span>
            </button>
          </div>
        </div>

        {/* Clean Dark Floating Obsidian Glass Bottom Preview Bar (NEVER a clashing white box!) */}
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
          const walkMeters = Math.max(40, Math.round(route.totalMeters || focusStop.walkingMinutesFromPrev * 55));

          return (
            <div
              data-testid="card-eyes-up-sightline-strip"
              className="absolute bottom-0 inset-x-0 z-30 bg-[#111520]/92 backdrop-blur-xl border-t border-amber-200/15 px-3.5 py-3 text-[#F7F3EA] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={`${import.meta.env.BASE_URL}${photoRel}`}
                  alt={focusStop.stop.name}
                  className="h-11 w-11 rounded-xl object-cover border border-[#D4AF37]/45 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-display text-sm sm:text-base font-semibold text-[#F7F3EA] truncate">
                      {isAr ? focusStop.stop.arabicName : focusStop.stop.name}
                    </h4>
                    <span className="rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/35 px-2 py-0.5 text-[10px] font-mono text-[#F2D06B]">
                      {floorLabel} · {focusStop.walkingMinutesFromPrev}m ({walkMeters}m)
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-[#F7F3EA]/75">
                      <span className={cn('h-1.5 w-1.5 rounded-full', crowdDot)} />
                      {crowdLabel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#F7F3EA]/70 flex items-center gap-1.5 mt-0.5 truncate">
                    <Compass className="h-3 w-3 text-[#D4AF37] shrink-0" />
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
                className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F2D06B] text-[#090B10] px-4 py-2 text-xs font-bold hover:brightness-105 active:scale-95 transition-all shadow-[0_0_16px_rgba(212,175,55,0.3)]"
              >
                <Eye className="h-3.5 w-3.5" />
                {isAr ? 'افتح المحطة' : 'Focus Stop'}
              </button>
            </div>
          );
        })()}
      </div>

      {/* Quick 1-Tap Stop Selector Strip (Obsidian Luxury Style) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {ordered.map((s, idx) => {
          const isSelected = focusStop?.stopId === s.stopId;
          return (
            <button
              key={s.stopId}
              type="button"
              onClick={() => setSelectedStopId(s.stopId)}
              className={cn(
                'shrink-0 rounded-full px-3 py-1.5 text-xs font-medium border transition-all inline-flex items-center gap-1.5',
                isSelected
                  ? 'bg-[#D4AF37] text-[#090B10] border-[#F2D06B] font-semibold'
                  : 'bg-white/[0.04] border-amber-200/15 text-[#F7F3EA]/80 hover:bg-white/[0.09]'
              )}
            >
              <span className="font-mono text-[10px] opacity-80">{idx + 1}</span>
              <span>{isAr ? s.stop.arabicName : s.stop.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
