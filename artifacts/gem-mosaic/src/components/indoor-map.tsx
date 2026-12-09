import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Navigation, ArrowUp, CornerUpRight, CornerUpLeft, ArrowUpRight, ArrowDownRight, Flag,
  Play, Pause, X, Eye, Search, Compass, Crosshair, Maximize2, MapPin, Accessibility,
  ChevronUp, ChevronDown, Plus, Sparkles, Info, Layers, Footprints, Map as MapIcon, Box,
} from 'lucide-react';
import type { Journey, JourneyStop } from '@workspace/api-client-react';
import { dimLabel } from '@/lib/gem';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import {
  ASSET_BY_STOP,
  ASSET_REGISTRY_3D,
  NODE_MAP,
  SPATIAL_EDGES,
  SPATIAL_NODES,
  computeArtifactDnaMatch,
  computeSpatialRoute,
  nodeIdForStop,
  sampleRoute3D,
  type FloorFilter,
  type ManeuverType,
  type PlaceCategory,
} from '@/lib/museumGraph3D';
import { GemScene3D, type CameraCommand } from '@/components/gem-scene-3d';

type MapViewMode = '3d' | 'walk' | '2d';

function ManeuverIcon({ type, className }: { type: ManeuverType; className?: string }) {
  switch (type) {
    case 'right': return <CornerUpRight className={className} />;
    case 'left': return <CornerUpLeft className={className} />;
    case 'elevator_up':
    case 'stairs_up': return <ArrowUpRight className={className} />;
    case 'elevator_down':
    case 'stairs_down': return <ArrowDownRight className={className} />;
    case 'arrive': return <Flag className={className} />;
    default: return <ArrowUp className={className} />;
  }
}

interface IndoorMapProps {
  stops: JourneyStop[];
  entryGate: string;
  journey?: Journey;
  onOpen: (stopId: string) => void;
  onAddStop?: (stopId: string) => void;
  autoStartNav?: boolean;
}

export function IndoorMap({
  stops,
  entryGate,
  journey,
  onOpen,
  onAddStop,
  autoStartNav = false,
}: IndoorMapProps) {
  const { lang } = useI18n();
  const isAr = lang === 'ar';

  const currentStop = stops.find((s) => s.status === 'current') ?? stops[0] ?? null;
  const currentIdx = Math.max(0, stops.findIndex((s) => s.stopId === currentStop?.stopId));
  const prevStop = currentIdx > 0 ? stops[currentIdx - 1] : null;

  // Navigation & View state
  const [viewMode, setViewMode] = useState<MapViewMode>('3d');
  const [webglFailed, setWebglFailed] = useState(false);
  const [floorFilter, setFloorFilter] = useState<FloorFilter>('all');
  const [navigating, setNavigating] = useState(autoStartNav);
  const [simPlaying, setSimPlaying] = useState(autoStartNav);
  const [progress, setProgress] = useState(0);
  const [sheetExpanded, setSheetExpanded] = useState(false);

  // Origin (Confirmed Location) & Destination
  const [originNodeId, setOriginNodeId] = useState<string>(() =>
    prevStop ? nodeIdForStop(prevStop) : 'gate-entry'
  );
  const [destNodeId, setDestNodeId] = useState<string>(() => nodeIdForStop(currentStop));
  const [confirmedLocation, setConfirmedLocation] = useState(false);
  const [showConfirmPicker, setShowConfirmPicker] = useState(false);

  // Accessibility step-free routing (defaults to journey's accessibility profile)
  const [stepFreeOnly, setStepFreeOnly] = useState<boolean>(
    Boolean(journey?.accessibility?.wheelchairFriendly || journey?.accessibility?.avoidStairs)
  );

  // Search, Filter & Selected 3D Artifact Info Sheet
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<PlaceCategory | 'all'>('all');
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [cameraCommand, setCameraCommand] = useState<CameraCommand | null>(null);

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  // Sync autoStartNav from LiveCompanionCard
  useEffect(() => {
    if (autoStartNav) {
      setOriginNodeId(prevStop ? nodeIdForStop(prevStop) : 'gate-entry');
      setDestNodeId(nodeIdForStop(currentStop));
      setViewMode(webglFailed ? '2d' : '3d');
      setNavigating(true);
      setSimPlaying(true);
      setProgress(0);
    }
  }, [autoStartNav, currentStop, prevStop, webglFailed]);

  // Compute real multi-floor Dijkstra spatial route
  const route = useMemo(
    () =>
      computeSpatialRoute(originNodeId, destNodeId, {
        avoidStairs: stepFreeOnly,
        wheelchairFriendly: stepFreeOnly,
      }),
    [originNodeId, destNodeId, stepFreeOnly]
  );

  // Continuous Jury Simulation animation (clearly labeled as simulation)
  useEffect(() => {
    if (!simPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
      return;
    }
    const tick = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;
      setProgress((p) => {
        const next = p + dt / 18; // smooth 18-second full-route walk preview
        if (next >= 1) {
          setSimPlaying(false);
          return 1;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [simPlaying]);

  const triggerCamera = (kind: CameraCommand['kind']) => {
    setCameraCommand((prev) => ({ kind, seq: (prev?.seq ?? 0) + 1 }));
  };

  // Current active maneuver based on simulation/visitor progress
  const activeManeuver = useMemo(() => {
    const found = route.maneuvers.find((m) => progress >= m.progressStart && progress <= m.progressEnd);
    return found ?? route.maneuvers[0];
  }, [route.maneuvers, progress]);

  const remainingMeters = Math.max(0, Math.round(route.totalMeters * (1 - progress)));
  const remainingMinutes = Math.max(remainingMeters > 0 ? 1 : 0, Math.round(remainingMeters / (stepFreeOnly ? 38 : 48)));

  const originNode = NODE_MAP.get(originNodeId);
  const destNode = NODE_MAP.get(destNodeId);

  // Search results filtered by query and category
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SPATIAL_NODES.filter((n) => {
      if (n.kind === 'junction') return false;
      if (activeCategory !== 'all' && n.category !== activeCategory) return false;
      if (!q) return activeCategory !== 'all';
      return (
        n.name.toLowerCase().includes(q) ||
        n.arabicName.toLowerCase().includes(q) ||
        n.zone.toLowerCase().includes(q)
      );
    }).slice(0, 6);
  }, [searchQuery, activeCategory]);

  const journeyStopIds = useMemo(() => stops.map((s) => s.stopId), [stops]);
  const selectedAsset = selectedStopId ? ASSET_BY_STOP.get(selectedStopId) ?? null : null;
  const selectedJourneyStop = selectedStopId ? stops.find((s) => s.stopId === selectedStopId) ?? null : null;
  const selectedDnaMatch = selectedAsset
    ? Math.round(computeArtifactDnaMatch(selectedAsset, journey?.evolvedVector) * 100)
    : null;

  const navigateToNode = (targetId: string) => {
    setDestNodeId(targetId);
    setNavigating(true);
    setProgress(0);
    setSimPlaying(true);
    setSelectedStopId(null);
    setSearchQuery('');
    setActiveCategory('all');
    triggerCamera('fitRoute');
  };

  const confirmVisitorAt = (nodeId: string) => {
    setOriginNodeId(nodeId);
    setConfirmedLocation(true);
    setProgress(0);
    setSimPlaying(false);
    setShowConfirmPicker(false);
    triggerCamera('recenter');
  };

  const sampled2D = sampleRoute3D(route.points, progress);

  return (
    <div className="space-y-3" data-testid="indoor-map-root">
      {/* Main Interactive 3D / Walk / 2D Map Stage */}
      <div className="relative h-[520px] sm:h-[580px] w-full rounded-2xl overflow-hidden border border-border bg-[#f3ece0] shadow-sm select-none">
        {/* 3D Three.js Scene OR Lightweight 2D SVG Fallback */}
        {viewMode !== '2d' && !webglFailed ? (
          <GemScene3D
            route={route}
            progress={progress}
            floorFilter={floorFilter}
            cameraMode={viewMode === 'walk' ? 'walk' : '3d'}
            selectedStopId={selectedStopId}
            journeyStopIds={journeyStopIds}
            dnaVector={journey?.evolvedVector}
            cameraCommand={cameraCommand}
            onSelectArtifact={(sid) => setSelectedStopId(sid)}
            onWebGLError={() => {
              setWebglFailed(true);
              setViewMode('2d');
            }}
          />
        ) : (
          <FallbackMap2D
            route={route}
            floorFilter={floorFilter}
            selectedStopId={selectedStopId}
            journeyStopIds={journeyStopIds}
            visitorPos={sampled2D.pos}
            onSelectArtifact={(sid) => setSelectedStopId(sid)}
          />
        )}

        {/* TOP BAR: Google Maps Turn-by-Turn Banner (when navigating) OR Search + Filters (when browsing) */}
        <div className="absolute top-3 left-3 right-3 sm:right-44 z-20 pointer-events-none flex flex-col gap-1.5 max-w-md">
          {navigating && activeManeuver ? (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              data-testid="turn-by-turn-banner"
              className="pointer-events-auto rounded-2xl bg-[#136f45] text-white shadow-lg px-3.5 py-2.5 flex items-center gap-3"
            >
              <span className="h-10 w-10 rounded-xl bg-white/15 grid place-items-center shrink-0">
                <ManeuverIcon type={activeManeuver.type} className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px] font-mono text-white/80">
                  <span>{remainingMeters > 0 ? `${remainingMeters} m` : 'Arrived'}</span>
                  <span>·</span>
                  <span>{activeManeuver.floor === 'L2' ? 'L2 Upper' : 'L1 Ground'}</span>
                  {stepFreeOnly && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-white/20 px-1.5 py-0.5 text-[10px]">
                      <Accessibility className="h-3 w-3" /> Step-free
                    </span>
                  )}
                </div>
                <p className="text-sm font-medium leading-snug line-clamp-2">{activeManeuver.instruction}</p>
              </div>
              <button
                onClick={() => {
                  setNavigating(false);
                  setSimPlaying(false);
                }}
                aria-label="Exit navigation"
                className="h-7 w-7 rounded-full bg-white/15 hover:bg-white/25 grid place-items-center shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ) : (
            <div className="pointer-events-auto space-y-2">
              {/* Compact Google Maps Search Box */}
              <div className="relative flex items-center rounded-full bg-card/95 backdrop-blur-md shadow-md border border-border/80 px-3.5 py-2">
                <Search className="h-4 w-4 text-muted-foreground shrink-0" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search artifacts, galleries, dining, elevators..."
                  data-testid="input-map-search"
                  className="w-full bg-transparent px-2.5 text-xs sm:text-sm focus:outline-none placeholder:text-muted-foreground"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} aria-label="Clear search">
                    <X className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                )}
              </div>

              {/* Compact Category Filter Pills */}
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 pr-12 sm:pr-0">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'artifact', label: 'Artifacts' },
                    { id: 'gallery', label: 'Galleries' },
                    { id: 'food', label: 'Food' },
                    { id: 'accessibility', label: 'Accessibility' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[11px] font-medium shadow-sm transition-colors backdrop-blur-md',
                      activeCategory === cat.id
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-card/90 text-foreground border border-border/70 hover:bg-card'
                    )}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Autocomplete Search Results */}
              {searchResults.length > 0 && (
                <div className="rounded-2xl bg-card/95 backdrop-blur-md border border-border shadow-lg overflow-hidden divide-y divide-border/60">
                  {searchResults.map((node) => (
                    <button
                      key={node.id}
                      onClick={() => {
                        if (node.stopId && ASSET_BY_STOP.has(node.stopId)) {
                          setSelectedStopId(node.stopId);
                          setSearchQuery('');
                          setActiveCategory('all');
                        } else {
                          navigateToNode(node.id);
                        }
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-secondary/60 flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate">
                          {isAr ? node.arabicName : node.name}
                        </div>
                        <div className="text-[10px] text-muted-foreground truncate">
                          {node.zone} · {node.floor === 'L2' ? 'Upper Level' : 'Ground Level'}
                        </div>
                      </div>
                      <span className="text-[10px] font-medium text-blue-600 shrink-0">Go →</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Compact Simulation / Confirmed Location Status Pill */}
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-card/90 backdrop-blur-md border border-border/80 px-2.5 py-1 text-[10px] font-medium shadow-sm">
              <span className={cn('h-2 w-2 rounded-full', confirmedLocation ? 'bg-emerald-500' : 'bg-blue-600')} />
              {confirmedLocation
                ? `Location confirmed: ${originNode?.name ?? entryGate}`
                : simPlaying
                  ? 'Jury Simulation Mode (Simulated walk)'
                  : `Start: ${originNode?.name ?? entryGate}`}
            </span>
            <button
              onClick={() => setShowConfirmPicker((v) => !v)}
              data-testid="button-confirm-location"
              className="inline-flex items-center gap-1 rounded-full bg-card/90 hover:bg-card backdrop-blur-md border border-border/80 px-2.5 py-1 text-[10px] font-medium shadow-sm text-primary"
            >
              <MapPin className="h-3 w-3" /> Confirm location
            </button>
          </div>
        </div>

        {/* RIGHT-SIDE FLOATING CONTROLS: View Switcher + Floor Selector + Camera Tools */}
        <div className="absolute top-28 sm:top-3 right-3 z-20 flex flex-col items-end gap-1.5 sm:gap-2">
          {/* View Switcher: 3D Map (default) | Walk | 2D */}
          <div className="inline-flex rounded-full bg-card/95 backdrop-blur-md border border-border/80 p-0.5 shadow-md">
            <button
              onClick={() => !webglFailed && setViewMode('3d')}
              disabled={webglFailed}
              data-testid="button-view-3d"
              className={cn(
                'px-2.5 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1 transition-colors',
                viewMode === '3d' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                webglFailed && 'opacity-40 cursor-not-allowed'
              )}
            >
              <Box className="h-3 w-3" /> 3D
            </button>
            <button
              onClick={() => !webglFailed && setViewMode('walk')}
              disabled={webglFailed}
              data-testid="button-view-walk"
              className={cn(
                'px-2.5 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1 transition-colors',
                viewMode === 'walk' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                webglFailed && 'opacity-40 cursor-not-allowed'
              )}
            >
              <Footprints className="h-3 w-3" /> Walk
            </button>
            <button
              onClick={() => setViewMode('2d')}
              data-testid="button-view-2d"
              className={cn(
                'px-2.5 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1 transition-colors',
                viewMode === '2d' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <MapIcon className="h-3 w-3" /> 2D
            </button>
          </div>

          {/* Floor Selector: All | L1 | L2 */}
          <div className="flex flex-col rounded-xl bg-card/95 backdrop-blur-md border border-border/80 p-1 shadow-md">
            <span className="px-1.5 py-0.5 text-[9px] font-mono uppercase text-muted-foreground text-center flex items-center justify-center gap-0.5">
              <Layers className="h-2.5 w-2.5" /> Floor
            </span>
            {(['all', 'L2', 'L1'] as FloorFilter[]).map((fl) => (
              <button
                key={fl}
                onClick={() => setFloorFilter(fl)}
                data-testid={`button-floor-${fl}`}
                className={cn(
                  'px-2 py-1 rounded-lg text-[11px] font-mono font-medium transition-colors',
                  floorFilter === fl ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary'
                )}
              >
                {fl === 'all' ? 'All' : fl}
              </button>
            ))}
          </div>

          {/* Camera Actions: Recenter, Fit Route, North-Up */}
          {viewMode === '3d' && !webglFailed && (
            <div className="flex flex-col gap-1.5">
              <button
                onClick={() => triggerCamera('recenter')}
                title="Recenter on visitor"
                aria-label="Recenter on visitor"
                className="h-8 w-8 rounded-full bg-card/95 backdrop-blur-md border border-border/80 shadow-md grid place-items-center text-foreground hover:bg-secondary"
              >
                <Crosshair className="h-4 w-4" />
              </button>
              <button
                onClick={() => triggerCamera('fitRoute')}
                title="Fit entire route"
                aria-label="Fit entire route"
                className="h-8 w-8 rounded-full bg-card/95 backdrop-blur-md border border-border/80 shadow-md grid place-items-center text-foreground hover:bg-secondary"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => triggerCamera('northUp')}
                title="Top-down North orientation"
                aria-label="Top-down North orientation"
                className="h-8 w-8 rounded-full bg-card/95 backdrop-blur-md border border-border/80 shadow-md grid place-items-center text-foreground hover:bg-secondary"
              >
                <Compass className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* CONFIRM YOUR LOCATION LANDMARK PICKER POPOVER */}
        <AnimatePresence>
          {showConfirmPicker && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="absolute top-28 left-3 right-3 sm:right-auto sm:w-80 z-30 rounded-2xl bg-card/98 backdrop-blur-md border border-border shadow-xl p-3.5"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-semibold flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600" /> Confirm Your Location
                </div>
                <button onClick={() => setShowConfirmPicker(false)} aria-label="Close">
                  <X className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground mb-2.5">
                Indoor GPS can drift inside stone halls. Pick the nearest landmark to anchor your live 3D route:
              </p>
              <div className="grid grid-cols-1 gap-1 max-h-48 overflow-y-auto">
                {SPATIAL_NODES.filter((n) => n.kind === 'stop' || n.kind === 'gate' || n.kind === 'elevator').map(
                  (node) => (
                    <button
                      key={node.id}
                      onClick={() => confirmVisitorAt(node.id)}
                      className={cn(
                        'text-left px-2.5 py-1.5 rounded-xl text-xs transition-colors flex items-center justify-between',
                        originNodeId === node.id
                          ? 'bg-emerald-500/15 text-emerald-800 font-medium'
                          : 'hover:bg-secondary'
                      )}
                    >
                      <span className="truncate">{isAr ? node.arabicName : node.name}</span>
                      <span className="text-[10px] font-mono text-muted-foreground shrink-0 ml-2">{node.floor}</span>
                    </button>
                  )
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* INTERACTIVE 3D ARTIFACT INFO SHEET (shown on clicking any 3D sculpture or search result) */}
        <AnimatePresence>
          {selectedAsset && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 14 }}
              data-testid="artifact-info-sheet"
              className="absolute bottom-24 left-3 right-3 sm:left-3 sm:right-auto sm:w-96 z-30 rounded-2xl bg-card/98 backdrop-blur-md border border-border shadow-xl p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
                      {selectedAsset.floor === 'L2' ? 'L2 Upper' : 'L1 Ground'} · {selectedAsset.zone}
                    </span>
                    {selectedDnaMatch !== null && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-gold/20 text-foreground">
                        <Sparkles className="h-3 w-3 text-gold" /> {selectedDnaMatch}% DNA Match
                      </span>
                    )}
                  </div>
                  <h4 className="font-display text-lg mt-1 leading-tight">
                    {isAr ? selectedAsset.arabicName : selectedAsset.name}
                  </h4>
                </div>
                <button
                  onClick={() => setSelectedStopId(null)}
                  aria-label="Close artifact info"
                  className="p-1 rounded-full hover:bg-secondary"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                {selectedJourneyStop?.stop.shortDescription ?? selectedAsset.reconstructionNote}
              </p>

              {/* Visual DNA & Group Perspective preview */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedAsset.primaryDimensions.map((dim) => (
                  <span
                    key={dim}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium"
                  >
                    {dimLabel(dim)}
                  </span>
                ))}
                {journey?.mode === 'group' && selectedJourneyStop?.assignedToMember && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-nile/15 text-nile font-medium">
                    Highlight for {selectedJourneyStop.assignedToMember}
                  </span>
                )}
              </div>

              {/* Transparent 3D Registry notice */}
              <div className="mt-2 text-[10px] text-muted-foreground flex items-center gap-1">
                <Info className="h-3 w-3 shrink-0" />
                <span>Representative 3D sculpture · Verified GEM campus zone</span>
              </div>

              {/* 3 Clear Actions: Explore | Navigate Here | Add to Journey */}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => navigateToNode(selectedAsset.nodeId)}
                  data-testid="button-artifact-navigate"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 text-xs font-medium transition-colors"
                >
                  <Navigation className="h-3.5 w-3.5" /> Navigate Here
                </button>
                {selectedJourneyStop ? (
                  <button
                    onClick={() => onOpen(selectedAsset.stopId)}
                    data-testid="button-artifact-explore"
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-secondary hover:bg-secondary/80 px-3.5 py-2 text-xs font-medium"
                  >
                    <Eye className="h-3.5 w-3.5" /> Explore
                  </button>
                ) : (
                  onAddStop && (
                    <button
                      onClick={() => {
                        onAddStop(selectedAsset.stopId);
                        setSelectedStopId(null);
                      }}
                      data-testid="button-artifact-add"
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-border hover:bg-secondary px-3.5 py-2 text-xs font-medium"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add to Journey
                    </button>
                  )
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* EXPANDABLE GOOGLE MAPS-STYLE BOTTOM SHEET */}
        <div className="absolute bottom-0 inset-x-0 z-20 bg-card/96 backdrop-blur-md border-t border-border shadow-2xl rounded-t-2xl transition-all">
          {/* Drag / Expand Handle */}
          <button
            onClick={() => setSheetExpanded((e) => !e)}
            data-testid="button-toggle-bottom-sheet"
            className="w-full pt-2 pb-1 flex flex-col items-center gap-0.5 text-muted-foreground hover:text-foreground"
            aria-label={sheetExpanded ? 'Collapse route details' : 'Expand route details'}
          >
            <span className="h-1 w-10 rounded-full bg-border" />
          </button>

          {/* Collapsed Summary Row */}
          <div className="px-4 pb-3 flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {remainingMinutes} min ({remainingMeters} m)
                </span>
                <span>·</span>
                <span className="truncate">{destNode?.floor === 'L2' ? 'Upper Level (L2)' : 'Ground Level (L1)'}</span>
              </div>
              <div className="font-display text-base sm:text-lg truncate leading-tight">
                {destNode ? (isAr ? destNode.arabicName : destNode.name) : 'Grand Egyptian Museum'}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => {
                  if (!navigating) {
                    setNavigating(true);
                    setSimPlaying(true);
                    if (progress >= 0.99) setProgress(0);
                  } else {
                    setSimPlaying((p) => !p);
                  }
                }}
                data-testid="button-start-pause-nav"
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-xs font-medium shadow-sm transition-colors"
              >
                {simPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {!navigating ? 'Start' : simPlaying ? 'Pause' : 'Resume'}
              </button>
              <button
                onClick={() => setSheetExpanded((e) => !e)}
                className="h-8 w-8 rounded-full bg-secondary grid place-items-center"
                aria-label="Toggle route sheet"
              >
                {sheetExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Expanded Sheet Content: Turn-by-Turn Steps + Accessibility + Quick Actions */}
          <AnimatePresence>
            {sheetExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden border-t border-border/70"
              >
                <div className="px-4 py-3 max-h-56 overflow-y-auto space-y-3">
                  {/* Step-Free Accessibility Toggle + Jury Simulation Scrubber */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/60 px-3 py-2">
                    <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={stepFreeOnly}
                        onChange={(e) => setStepFreeOnly(e.target.checked)}
                        className="rounded border-border"
                      />
                      <Accessibility className="h-3.5 w-3.5 text-nile" />
                      <span className="font-medium">Step-free elevator routing</span>
                    </label>
                    <span className="text-[11px] text-muted-foreground">{route.accessibilityNote}</span>
                  </div>

                  {/* Dynamic Turn-by-Turn Steps */}
                  <ol className="space-y-1.5">
                    {route.maneuvers.map((m) => {
                      const isCurrentStep = activeManeuver?.id === m.id;
                      return (
                        <li key={m.id}>
                          <button
                            onClick={() => {
                              setProgress(m.progressStart);
                              setNavigating(true);
                            }}
                            className={cn(
                              'w-full text-left px-2.5 py-2 rounded-xl text-xs flex items-center gap-2.5 transition-colors',
                              isCurrentStep ? 'bg-blue-600/10 text-foreground font-medium' : 'hover:bg-secondary/70 text-muted-foreground'
                            )}
                          >
                            <span
                              className={cn(
                                'h-6 w-6 rounded-lg grid place-items-center shrink-0',
                                isCurrentStep ? 'bg-blue-600 text-white' : 'bg-secondary text-foreground'
                              )}
                            >
                              <ManeuverIcon type={m.type} className="h-3.5 w-3.5" />
                            </span>
                            <span className="flex-1 leading-snug">{m.instruction}</span>
                            {m.distanceMeters > 0 && (
                              <span className="font-mono text-[10px] shrink-0">{m.distanceMeters} m</span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ol>

                  {/* Quick Actions + Transparency Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/60">
                    <div className="flex gap-2">
                      {destNode?.stopId && stops.some((s) => s.stopId === destNode.stopId) && (
                        <button
                          onClick={() => onOpen(destNode.stopId!)}
                          className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium hover:bg-secondary/80"
                        >
                          <Eye className="h-3.5 w-3.5" /> Open Guide
                        </button>
                      )}
                      {navigating && (
                        <button
                          onClick={() => {
                            setNavigating(false);
                            setSimPlaying(false);
                            setProgress(0);
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
                        >
                          End Navigation
                        </button>
                      )}
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      3D Asset Registry: Representative sculptures · Verified GEM zones
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Quick Journey Stop Pills below the 3D canvas for 1-tap destination switching */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {stops.map((s, idx) => {
          const isDest = destNodeId === nodeIdForStop(s);
          return (
            <button
              key={s.stopId}
              onClick={() => {
                setDestNodeId(nodeIdForStop(s));
                setSelectedStopId(s.stopId);
                setProgress(0);
              }}
              className={cn(
                'shrink-0 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors inline-flex items-center gap-1.5',
                isDest
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card border-border hover:bg-secondary'
              )}
            >
              <span className="font-mono text-[10px] opacity-75">{idx + 1}</span>
              <span>{isAr ? s.stop.arabicName : s.stop.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Lightweight synchronized 2D top-down architectural fallback map (also used if WebGL is unavailable) */
function FallbackMap2D({
  route,
  floorFilter,
  selectedStopId,
  journeyStopIds,
  visitorPos,
  onSelectArtifact,
}: {
  route: ReturnType<typeof computeSpatialRoute>;
  floorFilter: FloorFilter;
  selectedStopId: string | null;
  journeyStopIds: string[];
  visitorPos: { x: number; y: number; z: number };
  onSelectArtifact: (stopId: string) => void;
}) {
  const journeySet = new Set(journeyStopIds);
  // Project world X [-24, 30] -> [35, 565] and Z [-22, 26] -> [35, 365]
  const px = (x: number) => ((x + 25) / 56) * 540 + 30;
  const py = (z: number) => ((z + 23) / 50) * 340 + 30;

  const visibleNodes = SPATIAL_NODES.filter(
    (n) => floorFilter === 'all' || n.floor === floorFilter
  );

  const routePathD = route.points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${px(pt.x).toFixed(1)} ${py(pt.z).toFixed(1)}`)
    .join(' ');

  return (
    <div className="w-full h-full bg-[#f3ece0] flex items-center justify-center p-2" data-testid="fallback-map-2d">
      <svg viewBox="0 0 600 400" className="w-full h-full max-h-full">
        {/* Campus zones */}
        <rect x="20" y="20" width="560" height="360" rx="18" fill="#ebe0cc" stroke="#d1bfa2" strokeWidth="1.5" />
        <rect x="240" y="60" width="230" height="190" rx="12" fill="#f5efe4" stroke="#cbb899" />
        <rect x="40" y="130" width="160" height="220" rx="12" fill="#dae4d1" stroke="#b9c9ac" />
        <rect x="85" y="75" width="195" height="215" rx="12" fill="#efe4d0" fillOpacity="0.82" stroke="#b08a49" strokeDasharray="4 3" />

        {/* Zone labels */}
        <text x="355" y="82" textAnchor="middle" fontSize="10" fill="#7c684a" fontWeight="600">GRAND HALL & COURTYARD (L1)</text>
        <text x="180" y="96" textAnchor="middle" fontSize="10" fill="#7c5f2d" fontWeight="600">UPPER GALLERIES & TUTANKHAMUN (L2)</text>
        <text x="120" y="340" textAnchor="middle" fontSize="9" fill="#4f6b47">GARDENS & CHILDREN&apos;S PARK</text>
        <text x="300" y="374" textAnchor="middle" fontSize="9" fill="#8b7350">▼ GIZA PYRAMIDS HORIZON ▼</text>

        {/* Walkable network edges */}
        {SPATIAL_EDGES.map((e, i) => {
          const a = NODE_MAP.get(e.from);
          const b = NODE_MAP.get(e.to);
          if (!a || !b) return null;
          return (
            <line
              key={i}
              x1={px(a.pos.x)}
              y1={py(a.pos.z)}
              x2={px(b.pos.x)}
              y2={py(b.pos.z)}
              stroke={e.isElevator ? '#2b7a78' : '#cab89a'}
              strokeWidth={e.isElevator ? 2.5 : 1.2}
              strokeDasharray={e.isElevator ? '3 2' : undefined}
            />
          );
        })}

        {/* Active blue route */}
        {route.points.length >= 2 && (
          <>
            <path d={routePathD} fill="none" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            <path d={routePathD} fill="none" stroke="#2563eb" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}

        {/* Artifact & Landmark pins */}
        {visibleNodes
          .filter((n) => n.kind !== 'junction')
          .map((n) => {
            const isSel = n.stopId === selectedStopId;
            const inJourney = n.stopId ? journeySet.has(n.stopId) : false;
            return (
              <g
                key={n.id}
                onClick={() => n.stopId && onSelectArtifact(n.stopId)}
                className={n.stopId ? 'cursor-pointer' : undefined}
              >
                <circle
                  cx={px(n.pos.x)}
                  cy={py(n.pos.z)}
                  r={isSel ? 8 : inJourney ? 6.5 : 4.5}
                  fill={isSel ? '#2563eb' : inJourney ? '#c8963e' : n.kind === 'elevator' ? '#2b7a78' : '#7a6852'}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                {(isSel || inJourney || ASSET_REGISTRY_3D.some((a) => a.stopId === n.stopId && a.archetype !== 'gallery_pedestal')) && (
                  <text
                    x={px(n.pos.x)}
                    y={py(n.pos.z) - 10}
                    textAnchor="middle"
                    fontSize="8.5"
                    fill="#3a3022"
                    fontWeight={isSel ? '700' : '500'}
                  >
                    {n.name.length > 22 ? `${n.name.slice(0, 20)}…` : n.name}
                  </text>
                )}
              </g>
            );
          })}

        {/* Visitor live blue puck */}
        <circle cx={px(visitorPos.x)} cy={py(visitorPos.z)} r="9" fill="#3b82f6" fillOpacity="0.28" />
        <circle cx={px(visitorPos.x)} cy={py(visitorPos.z)} r="5.5" fill="#2563eb" stroke="#ffffff" strokeWidth="2.5" />
      </svg>
    </div>
  );
}
