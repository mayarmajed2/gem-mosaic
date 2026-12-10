import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Navigation, ArrowUp, CornerUpRight, CornerUpLeft, ArrowUpRight, ArrowDownRight, Flag,
  Play, Pause, X, Eye, Search, Compass, Crosshair, Maximize2, MapPin, Accessibility,
  ChevronUp, ChevronDown, Plus, Sparkles, Info, Layers, Footprints, Map as MapIcon, Box,
  Volume2, VolumeX, ShieldAlert, Activity, Camera, Baby, GraduationCap, ShieldCheck, WifiOff,
} from 'lucide-react';
import type { Journey, JourneyStop } from '@workspace/api-client-react';
import { dimLabel } from '@/lib/gem';
import { loadVisitorHistory } from '@/lib/returning-visitor';
import { useI18n } from '@/lib/i18n';
import { useComfort } from '@/lib/comfort';
import { cn } from '@/lib/utils';
import {
  ASSET_BY_STOP,
  ASSET_REGISTRY_3D,
  NODE_MAP,
  NODE_TRAFFIC,
  SPATIAL_EDGES,
  SPATIAL_NODES,
  computeArtifactDnaMatch,
  computeEmergencySafeRoute,
  computeSpatialRoute,
  formatManeuverInstruction,
  nodeIdForStop,
  sampleRoute3D,
  type EmergencyTargetKind,
  type FloorFilter,
  type ManeuverType,
  type PlaceCategory,
} from '@/lib/museumGraph3D';
import { GemScene3D, STOP_PHOTO_MAP, type CameraCommand } from '@/components/gem-scene-3d';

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
  isOffline?: boolean;
  highlightedStopId?: string | null;
  deferredStopId?: string | null;
}

export function IndoorMap({
  stops,
  entryGate,
  journey,
  onOpen,
  onAddStop,
  autoStartNav = false,
  isOffline,
  highlightedStopId = null,
  deferredStopId = null,
}: IndoorMapProps) {
  const { lang, t, meta: langMeta } = useI18n();
  const { prefs } = useComfort();
  const isAr = lang === 'ar';
  const offlineMode = isOffline ?? (typeof navigator !== 'undefined' && !navigator.onLine);
  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const currentStop = stops.find((s) => s.status === 'current') ?? stops[0] ?? null;
  const currentIdx = Math.max(0, stops.findIndex((s) => s.stopId === currentStop?.stopId));
  const prevStop = currentIdx > 0 ? stops[currentIdx - 1] : null;

  // Navigation & View state: spotlight 3D Scene for route updates, tuck 2D behind explicit toggle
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

  // Accessibility step-free routing (defaults to journey's accessibility profile or comfort prefs)
  const journeyRequiresStepFree = Boolean(
    journey?.accessibility?.wheelchairFriendly ||
      journey?.accessibility?.avoidStairs ||
      journey?.accessibility?.stepFreeRequired ||
      prefs.wheelchairFriendly ||
      prefs.stepFreeRequired ||
      prefs.avoidStairs
  );
  const [stepFreeOnly, setStepFreeOnly] = useState<boolean>(journeyRequiresStepFree);

  useEffect(() => {
    setStepFreeOnly(journeyRequiresStepFree);
  }, [journeyRequiresStepFree]);

  // Hands-free voice guidance (auto-enabled when journey's audioFirst preference is set)
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(
    Boolean(journey?.accessibility?.audioFirst)
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const userToggledVoiceRef = useRef(false);
  const lastSpokenKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!userToggledVoiceRef.current) {
      setVoiceEnabled(Boolean(journey?.accessibility?.audioFirst));
    }
  }, [journey?.accessibility?.audioFirst]);

  // Search, Filter, Smart-City Traffic & Emergency Safe-Exit Protocol
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<PlaceCategory | 'all'>('all');
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [cameraCommand, setCameraCommand] = useState<CameraCommand | null>(null);
  const [showTraffic, setShowTraffic] = useState(false);
  const [emergencyMode, setEmergencyMode] = useState<EmergencyTargetKind | null>(null);
  const [showEmergencyMenu, setShowEmergencyMenu] = useState(false);

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  // Sync autoStartNav from LiveCompanionCard
  useEffect(() => {
    if (autoStartNav) {
      setEmergencyMode(null);
      setOriginNodeId(prevStop ? nodeIdForStop(prevStop) : 'gate-entry');
      setDestNodeId(nodeIdForStop(currentStop));
      setViewMode(webglFailed ? '2d' : '3d');
      setNavigating(true);
      setSimPlaying(true);
      setProgress(0);
    }
  }, [autoStartNav, currentStop, prevStop, webglFailed]);

  // Compute real multi-floor Dijkstra spatial route (or Emergency Safe-Exit override)
  const route = useMemo(
    () =>
      emergencyMode
        ? computeEmergencySafeRoute(originNodeId, emergencyMode, { avoidStairs: true })
        : computeSpatialRoute(originNodeId, destNodeId, {
            avoidStairs: stepFreeOnly,
            wheelchairFriendly: stepFreeOnly,
          }),
    [originNodeId, destNodeId, stepFreeOnly, emergencyMode]
  );

  const triggerEmergency = (kind: EmergencyTargetKind) => {
    setEmergencyMode(kind);
    setShowEmergencyMenu(false);
    setNavigating(true);
    setSimPlaying(true);
    setProgress(0);
    setSelectedStopId(null);
    triggerCamera('fitRoute');
  };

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
    if (route.maneuvers.length === 0) return undefined;
    const arrive = route.maneuvers[route.maneuvers.length - 1];
    if (arrive && progress >= arrive.progressStart) return arrive;
    const found = route.maneuvers.find((m) => progress >= m.progressStart && progress < m.progressEnd);
    return found ?? route.maneuvers[0];
  }, [route.maneuvers, progress]);

  const activeManeuverText = useMemo(
    () => (activeManeuver ? formatManeuverInstruction(activeManeuver, isAr, t) : ''),
    [activeManeuver, isAr, t]
  );

  // Announce each turn-by-turn maneuver via Web Speech API in the active language
  useEffect(() => {
    if (!speechSupported) return;
    const synth = window.speechSynthesis;

    if (!navigating || !voiceEnabled || !activeManeuver || !activeManeuverText) {
      synth.cancel();
      setIsSpeaking(false);
      lastSpokenKeyRef.current = null;
      return;
    }

    const maneuverKey = `${originNodeId}->${destNodeId}:${stepFreeOnly ? 'sf' : 'std'}:${activeManeuver.id}:${lang}`;
    if (lastSpokenKeyRef.current === maneuverKey) return;
    lastSpokenKeyRef.current = maneuverKey;

    try {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(activeManeuverText);
      utterance.lang = langMeta.speechLang;
      utterance.rate = 0.98;
      const voices = synth.getVoices?.() ?? [];
      const exactVoice =
        voices.find((v) => v.lang.toLowerCase() === langMeta.speechLang.toLowerCase()) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase()));
      if (exactVoice) utterance.voice = exactVoice;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      synth.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  }, [
    speechSupported,
    navigating,
    voiceEnabled,
    activeManeuver,
    activeManeuverText,
    originNodeId,
    destNodeId,
    stepFreeOnly,
    lang,
    langMeta.speechLang,
  ]);

  // Cancel any active speech synthesis when unmounting
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleVoiceGuidance = () => {
    if (!speechSupported) return;
    userToggledVoiceRef.current = true;
    setVoiceEnabled((prev) => {
      const next = !prev;
      if (!next) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        lastSpokenKeyRef.current = null;
      }
      return next;
    });
  };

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
  const completedHistorySet = useMemo(() => {
    const local = loadVisitorHistory()?.completedStopIds ?? [];
    const fromJourney = journey?.completedHistoryStopIds ?? [];
    const doneNow = stops.filter((s) => s.status === 'completed').map((s) => s.stopId);
    return new Set([...local, ...fromJourney, ...doneNow]);
  }, [journey?.completedHistoryStopIds, stops]);

  const destJourneyStop = useMemo(
    () => (destNode?.stopId ? stops.find((s) => s.stopId === destNode.stopId) ?? null : currentStop),
    [destNode?.stopId, stops, currentStop],
  );

  const unfamiliarNearbyAssets = useMemo(
    () =>
      ASSET_REGISTRY_3D.filter(
        (a) =>
          !completedHistorySet.has(a.stopId) &&
          a.stopId !== destNode?.stopId &&
          a.stopId !== currentStop?.stopId,
      ).slice(0, 3),
    [completedHistorySet, destNode?.stopId, currentStop?.stopId],
  );

  const isReturningContext = Boolean(
    journey?.visitMode === 'returning_visitor' ||
      journey?.visitMode === 'hidden_gems' ||
      (journey?.previousVisits ?? 0) > 0 ||
      journey?.visitorContext?.isReturningVisitor,
  );
  const isFamilyContext = Boolean(
    journey?.visitMode === 'family_kids' ||
      journey?.accessibility?.childFriendly ||
      journey?.visitorContext?.withChildren ||
      prefs.childFriendly,
  );
  const isPhotoContext = journey?.visitMode === 'photography_architecture';
  const isResearchContext = Boolean(
    journey?.visitMode === 'academic_study' ||
      journey?.visitMode === 'deep_cultural' ||
      journey?.preferredContentDepth === 'deep_dive',
  );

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
            isEmergencyRoute={Boolean(emergencyMode)}
            showTraffic={showTraffic}
            highlightedStopId={highlightedStopId}
            deferredStopId={deferredStopId}
            onSelectArtifact={(sid) => setSelectedStopId(sid)}
            onWebGLError={() => {
              setWebglFailed(true);
              setViewMode('2d');
            }}
          />
        ) : (
          <LuxuryBlueprint2D
            stops={stops}
            selectedStopId={selectedStopId}
            highlightedStopId={highlightedStopId}
            deferredStopId={deferredStopId}
            showTraffic={showTraffic}
            isAr={isAr}
            onSelectStop={(sid) => {
              setSelectedStopId(sid);
              const matched = stops.find((s) => s.stopId === sid);
              if (matched) setDestNodeId(nodeIdForStop(matched));
            }}
          />
        )}

        {/* TOP BAR: Google Maps Turn-by-Turn Banner (or Emergency Safe-Exit Protocol) OR Search + Filters */}
        <div className="absolute top-3 left-3 right-3 sm:right-44 z-20 pointer-events-none flex flex-col gap-1.5 max-w-md">
          {navigating && activeManeuver ? (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              data-testid="turn-by-turn-banner"
              className={cn(
                'pointer-events-auto rounded-2xl text-white shadow-lg px-3.5 py-2.5 flex items-center gap-3',
                emergencyMode ? 'bg-red-600 ring-2 ring-red-300' : 'bg-[#136f45]'
              )}
            >
              <span className="h-10 w-10 rounded-xl bg-white/15 grid place-items-center shrink-0">
                {emergencyMode ? <ShieldAlert className="h-5 w-5" /> : <ManeuverIcon type={activeManeuver.type} className="h-5 w-5" />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px] font-mono text-white/85 flex-wrap">
                  {emergencyMode && <span className="font-bold uppercase tracking-wider">SAFE EXIT ·</span>}
                  <span>{remainingMeters > 0 ? `${remainingMeters} m` : t('nav3d.arrived')}</span>
                  <span>·</span>
                  <span>{activeManeuver.floor === 'L2' ? t('nav3d.level2') : t('nav3d.level1')}</span>
                  {(stepFreeOnly || emergencyMode) && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-white/20 px-1.5 py-0.5 text-[10px]">
                      <Accessibility className="h-3 w-3" /> {t('nav3d.stepFree')}
                    </span>
                  )}
                </div>
                <p className="text-sm font-medium leading-snug line-clamp-2" data-testid="text-active-maneuver">
                  {activeManeuverText}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={toggleVoiceGuidance}
                  disabled={!speechSupported}
                  aria-label={voiceEnabled ? t('nav3d.muteVoice') : t('nav3d.unmuteVoice')}
                  aria-pressed={voiceEnabled}
                  title={
                    !speechSupported
                      ? t('nav3d.voiceUnsupported')
                      : voiceEnabled
                        ? t('nav3d.muteVoice')
                        : t('nav3d.unmuteVoice')
                  }
                  data-testid="button-toggle-voice-guidance"
                  className={cn(
                    'h-8 w-8 rounded-full grid place-items-center shrink-0 transition-colors',
                    voiceEnabled
                      ? 'bg-white text-[#136f45] hover:bg-white/90'
                      : 'bg-white/15 text-white hover:bg-white/25',
                    isSpeaking && voiceEnabled && 'ring-2 ring-white/60',
                    !speechSupported && 'opacity-40 cursor-not-allowed'
                  )}
                >
                  {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmergencyMode(null);
                    setNavigating(false);
                    setSimPlaying(false);
                  }}
                  aria-label={t('nav3d.exitNav')}
                  data-testid="button-exit-navigation"
                  className="h-8 w-8 rounded-full bg-white/15 hover:bg-white/25 grid place-items-center shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="pointer-events-auto space-y-1.5">
              {/* Compact Google Maps Search Box */}
              <div className="relative flex items-center rounded-full bg-card/95 backdrop-blur-md shadow-md border border-border/80 px-3.5 py-2">
                <Search className="h-4 w-4 text-muted-foreground shrink-0" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search monuments, galleries, dining, elevators..."
                  data-testid="input-map-search"
                  className="w-full bg-transparent px-2.5 text-xs sm:text-sm focus:outline-none placeholder:text-muted-foreground"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} aria-label="Clear search">
                    <X className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                )}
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

          {/* Single clean row of utility pills: Simulated Status · Offline · Confirm location · City Traffic · Safe Exit */}
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
            {offlineMode && (
              <span
                data-testid="badge-map-offline"
                className="inline-flex items-center gap-1 rounded-full bg-terracotta/90 text-white border border-terracotta px-2.5 py-1 text-[10px] font-semibold shadow-sm"
              >
                <WifiOff className="h-3 w-3" /> {t('mapCtx.offlineMap')}
              </span>
            )}
            <span
              data-testid="badge-simulated-positioning"
              className="inline-flex items-center gap-1.5 rounded-full bg-card/90 backdrop-blur-md border border-border/80 px-2.5 py-1 text-[10px] font-medium shadow-sm"
            >
              <span className={cn('h-2 w-2 rounded-full', confirmedLocation ? 'bg-emerald-500' : 'bg-blue-600')} />
              {confirmedLocation
                ? `Location confirmed: ${originNode?.name ?? entryGate}`
                : `${t('mapCtx.simulatedPos')} · ${originNode?.name ?? entryGate}`}
            </span>
            <button
              onClick={() => setShowConfirmPicker((v) => !v)}
              data-testid="button-confirm-location"
              className="inline-flex items-center gap-1 rounded-full bg-card/90 hover:bg-card backdrop-blur-md border border-border/80 px-2.5 py-1 text-[10px] font-medium shadow-sm text-primary"
            >
              <MapPin className="h-3 w-3" /> {confirmedLocation ? (originNode?.name.slice(0, 18) ?? 'Confirmed') : 'Confirm location'}
            </button>
            <button
              onClick={() => setShowTraffic((v) => !v)}
              data-testid="button-toggle-traffic"
              className={cn(
                'inline-flex items-center gap-1 rounded-full backdrop-blur-md border px-2.5 py-1 text-[10px] font-medium shadow-sm transition-colors',
                showTraffic
                  ? 'bg-amber-600 text-white border-amber-700'
                  : 'bg-card/90 hover:bg-card border-border/80 text-foreground'
              )}
            >
              <Activity className="h-3 w-3" /> {isAr ? 'كثافة الزحام (محاكاة)' : 'Simulated Crowds'}
            </button>
            {!webglFailed && (
              <button
                type="button"
                onClick={() => setViewMode((v) => (v === '2d' ? '3d' : '2d'))}
                data-testid="button-toggle-2d-map"
                className="inline-flex items-center gap-1 rounded-full bg-card/90 hover:bg-card backdrop-blur-md border border-border/80 px-2.5 py-1 text-[10px] font-medium shadow-sm text-foreground"
              >
                {viewMode === '2d' ? <Box className="h-3 w-3 text-primary" /> : <MapIcon className="h-3 w-3 text-primary" />}
                {viewMode === '2d' ? t('lm.show3dMap') : t('lm.show2dMap')}
              </button>
            )}
          </div>

          {showTraffic && (
            <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full bg-card/95 backdrop-blur-md border border-border/80 px-3 py-1 text-[10px] shadow-sm w-fit">
              <span className="font-semibold text-muted-foreground">{isAr ? 'تدفق الزوار (محاكاة):' : 'Crowd Flow (Simulated):'}</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-600" /> Low</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-600" /> Moderate</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-red-600" /> High</span>
            </div>
          )}

          {showEmergencyMenu && (
            <div
              data-testid="panel-emergency-protocol"
              className="pointer-events-auto rounded-2xl bg-card/98 backdrop-blur-md border-2 border-red-500/70 shadow-xl p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-red-700 inline-flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4" />
                  {isAr ? 'بروتوكول الطوارئ والمخارج الآمنة (GIS)' : 'Emergency & Crisis GIS Protocol'}
                </span>
                <button onClick={() => setShowEmergencyMenu(false)} aria-label="Close"><X className="h-3.5 w-3.5" /></button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {isAr
                  ? 'يتجاوز التخصيص فوراً ويحسب أقرب مسار آمن بالمصاعد بعيداً عن المناطق المزدحمة (محاكاة توضيحية).'
                  : 'Instantly overrides personalization and routes step-free away from high-traffic corridors (simulated GIS demo).'}
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => triggerEmergency('exit')}
                  data-testid="button-emergency-exit"
                  className="rounded-xl bg-red-600 hover:bg-red-700 text-white px-2.5 py-2 text-[11px] font-semibold text-center"
                >
                  {isAr ? 'أقرب مخرج آمن' : 'Nearest Safe Exit'}
                </button>
                <button
                  onClick={() => triggerEmergency('medical')}
                  data-testid="button-emergency-medical"
                  className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-2.5 py-2 text-[11px] font-semibold text-center"
                >
                  {isAr ? 'إسعافات أولية' : 'First-Aid Point'}
                </button>
                <button
                  onClick={() => triggerEmergency('assembly')}
                  data-testid="button-emergency-assembly"
                  className="rounded-xl bg-slate-800 hover:bg-slate-900 text-white px-2.5 py-2 text-[11px] font-semibold text-center"
                >
                  {isAr ? 'تجمع العائلات' : 'Assembly Point'}
                </button>
              </div>
            </div>
          )}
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

          {/* Single clean Recenter button */}
          {viewMode === '3d' && !webglFailed && (
            <button
              onClick={() => triggerCamera('recenter')}
              title="Recenter on visitor"
              aria-label="Recenter on visitor"
              className="h-8 w-8 rounded-full bg-card/95 backdrop-blur-md border border-border/80 shadow-md grid place-items-center text-foreground hover:bg-secondary"
            >
              <Crosshair className="h-4 w-4" />
            </button>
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

              {/* Visual DNA, Returning Visitor & Group Perspective preview */}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedAsset.primaryDimensions.map((dim) => (
                  <span
                    key={dim}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium"
                  >
                    {dimLabel(dim)}
                  </span>
                ))}
                {completedHistorySet.size > 0 && (
                  <span
                    className={cn(
                      'text-[10px] px-2 py-0.5 rounded-full font-medium',
                      completedHistorySet.has(selectedAsset.stopId)
                        ? 'bg-secondary text-muted-foreground'
                        : 'bg-nile/15 text-nile',
                    )}
                  >
                    {completedHistorySet.has(selectedAsset.stopId) ? t('ret.visitedBefore') : t('ret.newToYou')}
                  </span>
                )}
                {journey?.mode === 'group' && selectedJourneyStop?.assignedToMember && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-nile/15 text-nile font-medium">
                    Highlight for {selectedJourneyStop.assignedToMember}
                  </span>
                )}
              </div>

              {/* Context-aware verification & highlight callout */}
              {selectedJourneyStop?.stop.verification && (
                <div className="mt-2 rounded-xl bg-secondary/65 p-2 space-y-1 text-[10px] text-muted-foreground">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-foreground font-medium">
                      {selectedJourneyStop.stop.verification.stepFreeVerified ? (
                        <ShieldCheck className="h-3 w-3 text-nile" />
                      ) : (
                        <ShieldAlert className="h-3 w-3 text-terracotta" />
                      )}
                      {selectedJourneyStop.stop.verification.stepFreeVerified
                        ? t('mapCtx.stepFreeVerified')
                        : 'Check step-free access on site'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Camera className="h-3 w-3 text-gold" />
                      {selectedJourneyStop.stop.verification.photographyPolicy === 'allowed_no_flash'
                        ? t('mapCtx.photoAllowed')
                        : selectedJourneyStop.stop.verification.photographyPolicy === 'restricted'
                          ? t('mapCtx.photoRestricted')
                          : t('mapCtx.photoUnverified')}
                    </span>
                  </div>
                  {!selectedJourneyStop.stop.verification.elevatorLocationVerified && stepFreeOnly && (
                    <p className="text-terracotta leading-snug">{t('mapCtx.elevatorUnverified')}</p>
                  )}
                </div>
              )}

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
                      disabled={offlineMode}
                      onClick={() => {
                        onAddStop(selectedAsset.stopId);
                        setSelectedStopId(null);
                      }}
                      data-testid="button-artifact-add"
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-border hover:bg-secondary px-3.5 py-2 text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed"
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
                            <span className="flex-1 leading-snug">
                              {formatManeuverInstruction(m, isAr, t)}
                            </span>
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

      {/* Context-Adaptive Visitor Navigation HUD Strip (prioritizes cues by visitor context & visit mode) */}
      <div
        className="rounded-2xl bg-card border border-card-border p-3.5 space-y-2.5 text-xs"
        data-testid="map-visitor-context-hud"
      >
        {/* Step-Free / Mobility Priority */}
        {(stepFreeOnly || journey?.visitMode === 'senior_comfort') && (
          <div className="flex items-start gap-2 rounded-xl bg-nile/10 border border-nile/30 p-2.5">
            <Accessibility className="h-4 w-4 text-nile shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-semibold text-foreground">{t('mapCtx.stepFreeVerified')}</div>
              <p className="text-muted-foreground leading-snug">
                {destJourneyStop?.stop.verification && !destJourneyStop.stop.verification.elevatorLocationVerified
                  ? t('mapCtx.elevatorUnverified')
                  : route.accessibilityNote}
              </p>
            </div>
          </div>
        )}

        {/* Family / Kids Priority */}
        {isFamilyContext && (
          <div className="flex items-start gap-2 rounded-xl bg-gold/12 border border-gold/35 p-2.5">
            <Baby className="h-4 w-4 text-gold shrink-0 mt-0.5" />
            <div className="space-y-1 flex-1">
              <div className="font-semibold text-foreground">{t('mapCtx.familySpot')}</div>
              <p className="text-muted-foreground leading-snug">
                {destJourneyStop?.stop.contentLevels?.young_explorer?.observationActivity ??
                  'Nearby family rest & interactive highlight: Children’s Museum & Atrium Garden benches.'}
              </p>
            </div>
          </div>
        )}

        {/* Photography & Architecture Priority */}
        {isPhotoContext && (
          <div className="flex items-start gap-2 rounded-xl bg-secondary/70 border border-border p-2.5">
            <Camera className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-semibold text-foreground">
                {destJourneyStop?.stop.verification?.photographyPolicy === 'allowed_no_flash'
                  ? t('mapCtx.photoAllowed')
                  : destJourneyStop?.stop.verification?.photographyPolicy === 'restricted'
                    ? t('mapCtx.photoRestricted')
                    : t('mapCtx.photoUnverified')}
              </div>
              {destJourneyStop?.stop.verification?.verificationNote && (
                <p className="text-muted-foreground leading-snug">
                  {destJourneyStop.stop.verification.verificationNote}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Researcher / Deep Cultural Priority */}
        {isResearchContext && destJourneyStop?.stop.contentLevels?.deep_dive && (
          <div className="flex items-start gap-2 rounded-xl bg-primary/8 border border-primary/25 p-2.5">
            <GraduationCap className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold text-foreground">{t('mapCtx.researcherLinks')}</div>
              <p className="text-muted-foreground leading-snug">
                {destJourneyStop.stop.contentLevels.deep_dive.scholarlyContext}
              </p>
              {destJourneyStop.stop.thematicTags && destJourneyStop.stop.thematicTags.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {destJourneyStop.stop.thematicTags.slice(0, 4).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-card border border-border px-2 py-0.5 text-[10px] font-mono text-muted-foreground"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Returning Visitor / Hidden Gems: Unfamiliar Nearby Stops */}
        {(isReturningContext || completedHistorySet.size > 0) && unfamiliarNearbyAssets.length > 0 && (
          <div className="space-y-1.5">
            <div className="font-semibold text-foreground flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-gold" /> {t('mapCtx.unfamiliarNearby')}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {unfamiliarNearbyAssets.map((a) => (
                <button
                  key={a.stopId}
                  type="button"
                  onClick={() => setSelectedStopId(a.stopId)}
                  data-testid={`button-unfamiliar-stop-${a.stopId}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-secondary hover:bg-secondary/80 border border-border px-2.5 py-1 text-[11px] font-medium transition-colors"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-nile" />
                  {isAr ? a.arabicName : a.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Landmark Wayfinding Cue (always available as concise anchor) */}
        {destJourneyStop && (
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <Compass className="h-3.5 w-3.5 text-gold shrink-0" />
            <span>
              <strong className="text-foreground">{t('mapCtx.landmarkCue')}:</strong>{' '}
              {destJourneyStop.stop.wayfindingLandmark}
            </span>
          </div>
        )}
      </div>

      {/* Bottom "Eyes-Up" Landmark Sightline Strip (Next Move Card) */}
      {(selectedJourneyStop ?? currentStop) && (() => {
        const focusStop = selectedJourneyStop ?? currentStop!;
        const crowd = focusStop.stop.simulatedCrowdLevel;
        const crowdDot =
          crowd === 'busy' ? 'bg-red-500' : crowd === 'moderate' ? 'bg-amber-500' : 'bg-emerald-500';
        const crowdLabel =
          crowd === 'busy'
            ? (isAr ? 'مزدحم' : 'Busy')
            : crowd === 'moderate'
              ? (isAr ? 'متوسط' : 'Moderate')
              : (isAr ? 'هادئ' : 'Calm');
        const floorBadge = focusStop.stop.floorId === 'L2' ? (isAr ? 'الطابق ٢' : 'Level 2') : (isAr ? 'الطابق ١' : 'Level 1');
        return (
          <div
            data-testid="card-eyes-up-sightline-strip"
            className="rounded-2xl bg-card border border-gold/40 p-3.5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded-full bg-primary/10 text-primary px-2.5 py-0.5 font-semibold">
                  {floorBadge} · {focusStop.walkingMinutesFromPrev} {isAr ? 'د مشي' : 'min walk'}
                </span>
                <span className="inline-flex items-center gap-1.5 text-muted-foreground font-medium">
                  <span className={cn('h-2 w-2 rounded-full', crowdDot)} />
                  {crowdLabel}
                </span>
                <span className="font-semibold text-foreground truncate">
                  {isAr ? focusStop.stop.arabicName : focusStop.stop.name}
                </span>
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5 leading-snug">
                <Compass className="h-3.5 w-3.5 text-gold shrink-0" />
                <span className="truncate">
                  {focusStop.directionsFromPrev?.signageCue || focusStop.stop.wayfindingLandmark}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpen(focusStop.stopId)}
              data-testid="button-sightline-open-stop"
              className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold hover:opacity-95 active:scale-[0.98] transition-all"
            >
              <Eye className="h-3.5 w-3.5" />
              {isAr ? 'افتح المحطة' : 'Open Stop'}
            </button>
          </div>
        );
      })()}

      {/* Quick Journey Stop Pills below the map for 1-tap destination switching */}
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

/** Luxury Architectural Blueprint Overlay + Animated Golden Trail + Clean Numbered Pins */
function LuxuryBlueprint2D({
  stops,
  selectedStopId,
  highlightedStopId = null,
  deferredStopId = null,
  showTraffic = false,
  isAr = false,
  onSelectStop,
}: {
  stops: JourneyStop[];
  selectedStopId: string | null;
  highlightedStopId?: string | null;
  deferredStopId?: string | null;
  showTraffic?: boolean;
  isAr?: boolean;
  onSelectStop: (stopId: string) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const ordered = useMemo(() => [...stops].sort((a, b) => a.order - b.order), [stops]);
  const activeStop = ordered.find((s) => s.status === 'current') ?? ordered[0] ?? null;
  const focusedId = hoveredId ?? selectedStopId ?? activeStop?.stopId ?? null;

  // Clamp coordinates cleanly inside [10%, 90%] so pins & pills never clip on mobile or desktop
  const coords = useMemo(
    () =>
      ordered.map((s) => ({
        stop: s,
        x: Math.max(10, Math.min(90, s.stop.mapX)),
        y: Math.max(12, Math.min(88, s.stop.mapY)),
      })),
    [ordered]
  );

  // Build smooth curved quadratic SVG path segments in 0..100 coordinate space
  const segments = useMemo(() => {
    const out: {
      key: string;
      d: string;
      kind: 'normal' | 'detour' | 'bypassed';
    }[] = [];
    for (let i = 0; i < coords.length - 1; i++) {
      const a = coords[i];
      const b = coords[i + 1];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      // Gentle perpendicular arch for luxury editorial wayfinding feel
      const cx = mx - dy * 0.14;
      const cy = my + dx * 0.14;
      const d = `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;

      const isDetour =
        Boolean(highlightedStopId) &&
        (a.stop.stopId === highlightedStopId || b.stop.stopId === highlightedStopId);
      const isBypassed =
        Boolean(deferredStopId) &&
        (a.stop.stopId === deferredStopId || b.stop.stopId === deferredStopId);

      out.push({
        key: `${a.stop.stopId}-${b.stop.stopId}`,
        d,
        kind: isDetour ? 'detour' : isBypassed ? 'bypassed' : 'normal',
      });
    }
    return out;
  }, [coords, highlightedStopId, deferredStopId]);

  return (
    <div
      className="relative w-full h-full bg-[#101726] overflow-hidden select-none"
      data-testid="fallback-map-2d"
    >
      {/* Lightweight Zoom Controls */}
      <div className="absolute bottom-3 right-3 z-30 flex items-center gap-1 rounded-full bg-[#101726]/85 backdrop-blur-md border border-[hsl(39_80%_60%/0.35)] p-1 text-[hsl(42_60%_96%)] shadow-lg">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.75, Number((z + 0.25).toFixed(2))))}
          aria-label="Zoom in blueprint"
          className="h-7 w-7 rounded-full hover:bg-white/15 text-xs font-bold grid place-items-center"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
          aria-label="Zoom out blueprint"
          className="h-7 w-7 rounded-full hover:bg-white/15 text-xs font-bold grid place-items-center"
        >
          −
        </button>
        {zoom > 1 && (
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label="Reset blueprint zoom"
            className="px-2 h-7 rounded-full hover:bg-white/15 text-[10px] font-mono"
          >
            1×
          </button>
        )}
      </div>

      {/* Scaled Blueprint Stage */}
      <div
        className="relative w-full h-full transition-transform duration-300 ease-out"
        style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
      >
        {/* Architectural Blueprint Asset with Luxury Obsidian/Limestone Treatment */}
        {!imgFailed && (
          <img
            src={`${import.meta.env.BASE_URL}images/gem-site-plan.png`}
            alt="Grand Egyptian Museum architectural site blueprint"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-80 brightness-90 contrast-115 saturate-75 pointer-events-none"
          />
        )}

        {/* Subtle Luxury Vignette & Warm Gold Architectural Border */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(16,23,38,0.08) 38%, rgba(11,16,28,0.68) 100%)',
          }}
        />

        {/* Minimalist Animated SVG Layer — STRICTLY for the Wayfinding Trail */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <filter id="goldTrailGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="0.65" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {segments.map((seg) => {
            const stroke =
              seg.kind === 'detour'
                ? '#10b981'
                : seg.kind === 'bypassed'
                  ? '#f87171'
                  : '#e6b85c';
            return (
              <g key={seg.key}>
                <path
                  d={seg.d}
                  fill="none"
                  stroke="#0b101c"
                  strokeOpacity={seg.kind === 'bypassed' ? 0.35 : 0.55}
                  strokeWidth={seg.kind === 'detour' ? 1.5 : 1.2}
                  strokeLinecap="round"
                />
                <path
                  d={seg.d}
                  fill="none"
                  stroke={stroke}
                  strokeOpacity={seg.kind === 'bypassed' ? 0.65 : 0.95}
                  strokeWidth={seg.kind === 'detour' ? 0.95 : 0.72}
                  strokeDasharray={seg.kind === 'bypassed' ? '1.4 1.6' : '2.2 1.4'}
                  strokeLinecap="round"
                  filter={seg.kind === 'bypassed' ? undefined : 'url(#goldTrailGlow)'}
                >
                  {seg.kind !== 'bypassed' && (
                    <animate
                      attributeName="stroke-dashoffset"
                      from="14.4"
                      to="0"
                      dur="3.6s"
                      repeatCount="indefinite"
                    />
                  )}
                </path>
              </g>
            );
          })}
        </svg>

        {/* Clean Numbered HTML/CSS Pins — Zero Permanent Text Overlap */}
        {coords.map(({ stop, x, y }, idx) => {
          const isCompleted = stop.status === 'completed';
          const isCurrent = stop.status === 'current';
          const isDetour = Boolean(highlightedStopId && stop.stopId === highlightedStopId);
          const isDeferred = Boolean(deferredStopId && stop.stopId === deferredStopId);
          const isFocused = focusedId === stop.stopId;
          const crowd = stop.stop.simulatedCrowdLevel;

          return (
            <div
              key={stop.stopId}
              style={{ left: `${x}%`, top: `${y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
            >
              {/* Floating Glass Label ONLY for the Currently Focused / Hovered Pin */}
              {isFocused && (
                <div
                  data-testid={`blueprint-pin-label-${stop.stopId}`}
                  className={cn(
                    'pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold shadow-xl border backdrop-blur-md z-30',
                    y < 24 ? 'top-full mt-2' : 'bottom-full mb-2',
                    isDetour
                      ? 'bg-emerald-950/92 text-emerald-100 border-emerald-400/60'
                      : isDeferred
                        ? 'bg-amber-950/92 text-amber-100 border-amber-400/60'
                        : 'bg-[#101726]/92 text-[hsl(42_60%_97%)] border-[hsl(39_80%_60%/0.6)]'
                  )}
                >
                  <span>{isAr ? stop.stop.arabicName : stop.stop.name}</span>
                  <span className="ms-1.5 font-mono text-[10px] opacity-75">~{stop.estimatedMinutes}m</span>
                </div>
              )}

              {/* Soft Pulse Ring on Active or Detour Pin */}
              {(isCurrent || isDetour) && (
                <span
                  className={cn(
                    'pointer-events-none absolute inset-0 -m-2 rounded-full animate-ping opacity-40',
                    isDetour ? 'bg-emerald-400' : 'bg-[hsl(39_85%_62%)]'
                  )}
                />
              )}

              {/* Optional Crowd Halo when Simulated Crowds Toggle is Active */}
              {showTraffic && (
                <span
                  className={cn(
                    'pointer-events-none absolute inset-0 -m-2.5 rounded-full border-2 opacity-60',
                    crowd === 'busy'
                      ? 'bg-red-500/25 border-red-400'
                      : crowd === 'moderate'
                        ? 'bg-amber-500/25 border-amber-400'
                        : 'bg-emerald-500/25 border-emerald-400'
                  )}
                />
              )}

              <button
                type="button"
                onClick={() => onSelectStop(stop.stopId)}
                onMouseEnter={() => setHoveredId(stop.stopId)}
                onMouseLeave={() => setHoveredId(null)}
                aria-label={`${idx + 1}. ${isAr ? stop.stop.arabicName : stop.stop.name}`}
                data-testid={`blueprint-pin-${stop.stopId}`}
                className={cn(
                  'relative grid place-items-center rounded-full font-mono font-bold transition-all shadow-lg border-2',
                  isCurrent || isDetour
                    ? 'h-9 w-9 text-xs scale-110'
                    : isFocused
                      ? 'h-8 w-8 text-xs scale-105'
                      : 'h-7 w-7 text-[11px]',
                  isDetour
                    ? 'bg-emerald-500 text-white border-white shadow-emerald-500/40'
                    : isDeferred
                      ? 'bg-amber-500 text-[#101726] border-white'
                      : isCurrent
                        ? 'bg-[hsl(39_85%_60%)] text-[#101726] border-white shadow-[0_0_18px_rgba(230,184,92,0.7)]'
                        : isCompleted
                          ? 'bg-[hsl(39_45%_42%)] text-white/90 border-[hsl(39_70%_75%)]'
                          : 'bg-[#172136] text-[hsl(42_60%_95%)] border-[hsl(39_75%_62%)] hover:bg-[#21304d]'
                )}
              >
                {isCompleted ? '✓' : idx + 1}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
