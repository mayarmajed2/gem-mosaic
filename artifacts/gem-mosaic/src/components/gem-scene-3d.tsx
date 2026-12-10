import { useMemo, useState } from 'react';
import type { DnaVector, JourneyStop } from '@workspace/api-client-react';
import {
  NODE_TRAFFIC,
  type ComputedSpatialRoute,
  type FloorFilter,
} from '@/lib/museumGraph3D';
import { GEM_GATES_CLIENT, resolveClientGate, type OfficialGateId } from '@/lib/gem-gates';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export type SceneCameraMode = '3d' | 'walk' | '2d';

export interface CameraCommand {
  kind: 'recenter' | 'fitRoute' | 'northUp';
  seq: number;
}

interface GemScene3DProps {
  route: ComputedSpatialRoute;
  progress: number;
  floorFilter: FloorFilter;
  cameraMode: SceneCameraMode;
  selectedStopId: string | null;
  journeyStopIds: string[];
  journeyStops?: JourneyStop[];
  entryGateId?: string | null;
  dnaVector?: DnaVector | null;
  cameraCommand?: CameraCommand | null;
  isEmergencyRoute?: boolean;
  showTraffic?: boolean;
  highlightedStopId?: string | null;
  deferredStopId?: string | null;
  onSelectArtifact: (stopId: string) => void;
  onSelectGate?: (gateId: OfficialGateId) => void;
  onWebGLError?: () => void;
}

/** Real museum photography mapped to every GEM monument/gallery stopId */
export const STOP_PHOTO_MAP: Record<string, string> = {
  'hanging-obelisk': 'images/stop-hanging-obelisk.png',
  'grand-hall-ramses': 'images/stop-grand-hall-ramses.png',
  'grand-staircase': 'images/stop-grand-staircase.png',
  'giza-panoramic-window': 'images/stop-giza-window.png',
  'tutankhamun-galleries': 'images/stop-tutankhamun.png',
  'khufu-boats-museum': 'images/stop-khufu-boat.png',
  'daily-life-ostraca': 'images/stop-daily-life.png',
  'senet-afterlife-mysteries': 'images/stop-senet-mystery.png',
  'royal-regalia-treasury': 'images/stop-royal-regalia.png',
  'glass-court-bazaar': 'images/stop-fine-dining.png',
  'hololens-immersion': 'images/stop-hololens.png',
  'children-museum': 'images/stop-children-museum.png',
  'land-of-egypt-gardens': 'images/stop-gardens.png',
  'conservation-center-overlook': 'images/stop-conservation-window.png',
  'fine-dining-terrace': 'images/stop-fine-dining.png',
};

/**
 * Spatially faithful coordinates (0..100) matching GEM's official triangular prism campus layout
 * (Pyramids top-left -> Main Galleries & Staircase -> Grand Hall -> Ticketing/Courtyard East -> Fine Dining/Conservation South-West).
 */
export const CONSTELLATION_COORDS: Record<
  string,
  { x: number; y: number; floor: 'L1' | 'L2' }
> = {
  'giza-panoramic-window': { x: 25, y: 28, floor: 'L2' },
  'tutankhamun-galleries': { x: 40, y: 31, floor: 'L2' },
  'royal-regalia-treasury': { x: 54, y: 29, floor: 'L2' },
  'senet-afterlife-mysteries': { x: 31, y: 43, floor: 'L2' },
  'daily-life-ostraca': { x: 45, y: 45, floor: 'L2' },
  'conservation-center-overlook': { x: 24, y: 74, floor: 'L1' },
  'khufu-boats-museum': { x: 22, y: 56, floor: 'L1' },
  'grand-staircase': { x: 53, y: 46, floor: 'L2' },
  'grand-hall-ramses': { x: 64, y: 55, floor: 'L1' },
  'hololens-immersion': { x: 66, y: 36, floor: 'L1' },
  'glass-court-bazaar': { x: 66, y: 26, floor: 'L1' },
  'fine-dining-terrace': { x: 48, y: 76, floor: 'L1' },
  'hanging-obelisk': { x: 75, y: 58, floor: 'L1' },
  'children-museum': { x: 36, y: 63, floor: 'L1' },
  'land-of-egypt-gardens': { x: 34, y: 76, floor: 'L1' },
};

export function GemScene3D({
  floorFilter,
  cameraMode,
  selectedStopId,
  journeyStops = [],
  entryGateId = 'gate-2',
  showTraffic = false,
  highlightedStopId = null,
  deferredStopId = null,
  onSelectArtifact,
  onSelectGate,
}: GemScene3DProps) {
  const { lang } = useI18n();
  const isAr = lang === 'ar';
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const isIsometric = cameraMode !== '2d';
  const activeGate = resolveClientGate(entryGateId);

  const ordered = useMemo(
    () => [...journeyStops].sort((a, b) => a.order - b.order),
    [journeyStops]
  );

  const activeStop = ordered.find((s) => s.status === 'current') ?? ordered[0] ?? null;
  const focusedId = hoveredId ?? selectedStopId ?? activeStop?.stopId ?? null;

  const points = useMemo(
    () =>
      ordered.map((s) => {
        const c = CONSTELLATION_COORDS[s.stopId] ?? {
          x: Math.max(16, Math.min(82, s.stop.mapX)),
          y: Math.max(24, Math.min(82, s.stop.mapY)),
          floor: s.stop.floorId,
        };
        return { stop: s, ...c };
      }),
    [ordered]
  );

  // Build Entry Gate -> Stop 1 -> Stop 2 ... luminous cubic Bezier path segments
  const { entryLegPath, segments } = useMemo(() => {
    let entryD: string | null = null;
    if (points.length > 0) {
      const first = points[0];
      const mx = (activeGate.x + first.x) / 2;
      const my = (activeGate.y + first.y) / 2 - 4;
      entryD = `M ${activeGate.x.toFixed(1)} ${activeGate.y.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
    }

    const out: {
      key: string;
      d: string;
      kind: 'completed' | 'upcoming' | 'detour' | 'bypassed';
    }[] = [];

    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const c1x = a.x + dx * 0.35 - dy * 0.1;
      const c1y = a.y + dy * 0.35 + dx * 0.1;
      const c2x = a.x + dx * 0.68 - dy * 0.1;
      const c2y = a.y + dy * 0.68 + dx * 0.1;
      const d = `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;

      const isDetour =
        Boolean(highlightedStopId) &&
        (a.stop.stopId === highlightedStopId || b.stop.stopId === highlightedStopId);
      const isBypassed =
        Boolean(deferredStopId) &&
        (a.stop.stopId === deferredStopId || b.stop.stopId === deferredStopId);
      const isCompleted = a.stop.status === 'completed' && b.stop.status === 'completed';

      out.push({
        key: `${a.stop.stopId}-${b.stop.stopId}`,
        d,
        kind: isDetour ? 'detour' : isBypassed ? 'bypassed' : isCompleted ? 'completed' : 'upcoming',
      });
    }
    return { entryLegPath: entryD, segments: out };
  }, [points, activeGate, highlightedStopId, deferredStopId]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isIsometric) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({ rx: -ny * 4, ry: nx * 5 });
  };

  return (
    <div
      data-testid="gem-spatial-constellation"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      className="relative w-full h-full bg-[#0B0D12] overflow-hidden select-none flex items-center justify-center"
    >
      {/* Warm LEGACY Terracotta-Gold Prism Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 55% at 18% 14%, rgba(232,119,34,0.16) 0%, rgba(212,175,55,0.08) 40%, rgba(11,13,18,0) 76%)',
        }}
      />

      {/* Ultra-Faint Architectural Dot Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'radial-gradient(#D4AF37 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* 2.5D Isometric Perspective Stage OR Crisp Flat Prism Blueprint */}
      <div
        className="relative w-full h-full max-w-[860px] transition-transform duration-500 ease-out"
        style={{
          transform: isIsometric
            ? `perspective(1200px) rotateX(${(22 + tilt.rx).toFixed(1)}deg) rotateZ(${(-4 + tilt.ry * 0.35).toFixed(1)}deg) scale(0.96)`
            : 'perspective(1200px) rotateX(0deg) rotateZ(0deg) scale(1)',
          transformStyle: 'preserve-3d',
        }}
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <filter id="prismGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="0.65" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id="gemWedgeFill" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.09" />
              <stop offset="50%" stopColor="#E87722" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
            </linearGradient>
            <radialGradient id="heatCrimson" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.45" />
              <stop offset="65%" stopColor="#E87722" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="heatAmber" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* 1. UNCLIPPED GIZA PYRAMIDS HORIZON (Top-Left Origin Point 0,0,0) */}
          <g opacity="0.88" filter="url(#prismGlow)">
            <polygon points="6,16 12,5 18,16" fill="rgba(212,175,55,0.12)" stroke="#F2D06B" strokeWidth="0.38" />
            <line x1="12" y1="5" x2="13.5" y2="16" stroke="#E87722" strokeOpacity="0.6" strokeWidth="0.22" />
            <polygon points="17,16 22,7 27,16" fill="rgba(212,175,55,0.09)" stroke="#D4AF37" strokeWidth="0.32" />
            <line x1="22" y1="7" x2="23.2" y2="16" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="0.2" />
            <polygon points="27,16 30.5,10 34,16" fill="rgba(212,175,55,0.07)" stroke="#D4AF37" strokeWidth="0.26" />
          </g>

          {/* 2. "THE GRID IS A PRISM": Radial Lines from the Pyramids + Parallel Lines of Time */}
          <g stroke="#D4AF37" strokeOpacity="0.14" strokeWidth="0.22">
            {/* Radial Sightlines emanating from Khufu & Khafre across GEM */}
            <line x1="12" y1="5" x2="88" y2="42" />
            <line x1="12" y1="5" x2="88" y2="68" />
            <line x1="12" y1="5" x2="64" y2="92" />
            <line x1="22" y1="7" x2="84" y2="24" />
            <line x1="22" y1="7" x2="36" y2="90" />
          </g>
          <g stroke="#F6F1E7" strokeOpacity="0.08" strokeWidth="0.2" strokeDasharray="1.4 1.8">
            {/* Parallel Timeline Strata (Old Kingdom -> New Kingdom -> Graeco-Roman) */}
            <line x1="14" y1="30" x2="82" y2="30" />
            <line x1="14" y1="48" x2="84" y2="48" />
            <line x1="14" y1="66" x2="84" y2="66" />
          </g>

          {/* 3. TRUE GEM TRIANGULAR CAMPUS WEDGE & ARCHITECTURAL ZONES */}
          {/* Outer Triangular Campus Perimeter */}
          <polygon
            points="52,16 74,16 88,58 84,76 60,90 22,86 16,52 24,22"
            fill="url(#gemWedgeFill)"
            stroke="rgba(212,175,55,0.28)"
            strokeWidth="0.38"
          />

          {/* Main Galleries Building [MU] (Upper L2) */}
          <polygon
            points="22,23 60,21 57,52 18,52"
            fill="rgba(255,255,255,0.032)"
            stroke="rgba(212,175,55,0.34)"
            strokeWidth="0.35"
          />

          {/* Cultural Commercial Building [CCB] & Glass Court (North) */}
          <polygon
            points="56,19 74,20 72,38 58,36"
            fill="rgba(232,119,34,0.06)"
            stroke="rgba(232,119,34,0.34)"
            strokeWidth="0.32"
          />

          {/* Grand Staircase Diagonal Ascending Spine */}
          <g stroke="rgba(242,208,107,0.45)" strokeWidth="0.3">
            <polygon points="48,40 59,40 62,53 50,53" fill="rgba(232,119,34,0.1)" />
            <line x1="49" y1="43" x2="59.8" y2="43" />
            <line x1="49.5" y1="46" x2="60.5" y2="46" />
            <line x1="50" y1="49" x2="61.2" y2="49" />
          </g>

          {/* Grand Hall (Ramses II) & Entrance Courtyard / Events Park (East) */}
          <polygon
            points="58,48 82,46 78,66 56,64"
            fill="rgba(255,255,255,0.036)"
            stroke="rgba(212,175,55,0.36)"
            strokeWidth="0.38"
          />

          {/* Khufu Boats & Children's Park & Land of Egypt Gardens (West-South) */}
          <polygon
            points="17,54 45,55 42,82 20,82"
            fill="rgba(16,185,129,0.045)"
            stroke="rgba(16,185,129,0.28)"
            strokeWidth="0.3"
          />

          {/* Fine Dining & Conservation South Wing */}
          <polygon
            points="44,69 66,70 62,86 43,84"
            fill="rgba(232,119,34,0.05)"
            stroke="rgba(232,119,34,0.3)"
            strokeWidth="0.3"
          />

          {/* 4. SOFT ORGANIC CROWD HEAT AURAS */}
          {showTraffic &&
            points.map((pt) => {
              const crowd = pt.stop.stop.simulatedCrowdLevel;
              const nodeTraffic = NODE_TRAFFIC[pt.stop.stopId];
              const isBusy = crowd === 'busy' || nodeTraffic === 'high';
              const isMod = crowd === 'moderate' || nodeTraffic === 'moderate';
              if (!isBusy && !isMod) return null;
              return (
                <circle
                  key={`heat-${pt.stop.stopId}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={isBusy ? 9.5 : 7}
                  fill={isBusy ? 'url(#heatCrimson)' : 'url(#heatAmber)'}
                />
              );
            })}

          {/* 5. ENTRY GATE -> FIRST STOP LUMINOUS APPROACH BEAM */}
          {entryLegPath && (
            <path
              d={entryLegPath}
              fill="none"
              stroke="#E87722"
              strokeWidth="0.88"
              strokeDasharray="2.2 1.2"
              strokeLinecap="round"
              filter="url(#prismGlow)"
            >
              <animate attributeName="stroke-dashoffset" from="13.6" to="0" dur="2.4s" repeatCount="indefinite" />
            </path>
          )}

          {/* 6. JOURNEY PATH & LIVE DETOUR ARCS */}
          {segments.map((seg) => {
            const stroke =
              seg.kind === 'detour'
                ? '#10B981'
                : seg.kind === 'bypassed'
                  ? '#EF4444'
                  : '#F2D06B';
            return (
              <path
                key={seg.key}
                d={seg.d}
                fill="none"
                stroke={stroke}
                strokeOpacity={seg.kind === 'bypassed' ? 0.4 : 0.95}
                strokeWidth={seg.kind === 'detour' ? 0.95 : 0.72}
                strokeDasharray={
                  seg.kind === 'completed'
                    ? undefined
                    : seg.kind === 'bypassed'
                      ? '1.4 1.6'
                      : '2.2 1.3'
                }
                strokeLinecap="round"
                filter={seg.kind === 'bypassed' ? undefined : 'url(#prismGlow)'}
              >
                {(seg.kind === 'upcoming' || seg.kind === 'detour') && (
                  <animate attributeName="stroke-dashoffset" from="14" to="0" dur="3.2s" repeatCount="indefinite" />
                )}
              </path>
            );
          })}
        </svg>

        {/* Crisp Unclipped Architectural Micro-Labels */}
        <div className="pointer-events-none absolute top-[17%] left-[6%] text-[9px] font-mono uppercase tracking-[0.2em] text-[#F2D06B]/70">
          {isAr ? 'أهرامات الجيزة' : 'GIZA PYRAMIDS'}
        </div>
        <div className="pointer-events-none absolute top-[21.5%] left-[34%] text-[8.5px] font-mono uppercase tracking-[0.18em] text-[#D4AF37]/48">
          {isAr ? 'القاعات الرئيسية [MU]' : 'MAIN GALLERIES [MU]'}
        </div>
        <div className="pointer-events-none absolute top-[20%] left-[60%] text-[8.5px] font-mono uppercase tracking-[0.16em] text-[#E87722]/65">
          {isAr ? 'القرية و[CCB]' : 'VILLAGE · CCB'}
        </div>
        <div className="pointer-events-none absolute top-[50%] left-[66%] text-[8.5px] font-mono uppercase tracking-[0.16em] text-[#D4AF37]/50">
          {isAr ? 'البهو والساحة' : 'GRAND HALL'}
        </div>
        <div className="pointer-events-none absolute bottom-[12%] left-[19%] text-[8.5px] font-mono uppercase tracking-[0.16em] text-emerald-300/50">
          {isAr ? 'خوفو والحدائق' : 'KHUFU · GARDENS'}
        </div>

        {/* CLICKABLE PERIMETER ACCESS GATE BEACONS (Gates 2-10) */}
        {GEM_GATES_CLIENT.map((g) => {
          const isActive = g.id === activeGate.id;
          return (
            <div
              key={g.id}
              style={{ left: `${g.x}%`, top: `${g.y}%` }}
              className={cn(
                'absolute -translate-x-1/2 -translate-y-1/2 transition-all',
                isActive ? 'z-30' : 'z-20'
              )}
            >
              {isActive && (
                <span className="pointer-events-none absolute inset-0 -m-2.5 rounded-full bg-[#E87722] animate-ping opacity-45" />
              )}
              <button
                type="button"
                onClick={() => onSelectGate?.(g.id)}
                data-testid={`map-gate-pin-${g.id}`}
                title={isAr ? g.labelAr : g.labelEn}
                className={cn(
                  'relative rounded-full px-2 py-0.5 text-[9px] font-mono font-bold border shadow-lg transition-all hover:scale-110',
                  isActive
                    ? 'bg-[#E87722] text-white border-[#F6F1E7] shadow-[0_0_18px_rgba(232,119,34,0.8)] scale-110'
                    : 'bg-[#121622]/90 text-[#F2D06B]/85 border-[#D4AF37]/45 hover:border-[#E87722]'
                )}
              >
                {g.code}
              </button>
              {isActive && (
                <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 whitespace-nowrap rounded-full bg-[#E87722] text-white px-2 py-0.5 text-[9px] font-bold shadow-md">
                  {isAr ? 'نقطة دخولك' : 'YOU ENTERED HERE'}
                </div>
              )}
            </div>
          );
        })}

        {/* REAL CIRCULAR PHOTO STOP NODES */}
        {points.map((pt, idx) => {
          const { stop, x, y, floor } = pt;
          const isCompleted = stop.status === 'completed';
          const isCurrent = stop.status === 'current';
          const isDetour = Boolean(highlightedStopId && stop.stopId === highlightedStopId);
          const isDeferred = Boolean(deferredStopId && stop.stopId === deferredStopId);
          const isFocused = focusedId === stop.stopId;
          const dimmed = floorFilter !== 'all' && floor !== floorFilter;
          const photoRel = STOP_PHOTO_MAP[stop.stopId];

          return (
            <div
              key={stop.stopId}
              style={{ left: `${x}%`, top: `${y}%` }}
              className={cn(
                'absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300',
                dimmed ? 'opacity-25 z-10' : isFocused ? 'opacity-100 z-30' : 'opacity-95 z-20'
              )}
            >
              {/* Floating Glass Label ONLY for Focused/Hovered Stop (Safe Bounds) */}
              {isFocused && !dimmed && (
                <div
                  data-testid={`blueprint-pin-label-${stop.stopId}`}
                  className={cn(
                    'pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold shadow-2xl border backdrop-blur-xl z-40',
                    y < 32 ? 'top-full mt-2' : 'bottom-full mb-2',
                    isDetour
                      ? 'bg-[#091A14]/94 text-emerald-100 border-emerald-400/60'
                      : isDeferred
                        ? 'bg-[#1F1408]/94 text-amber-100 border-amber-400/60'
                        : 'bg-[#0B0D12]/94 text-[#F6F1E7] border-[#E87722]/60'
                  )}
                >
                  <span>{isAr ? stop.stop.arabicName : stop.stop.name}</span>
                  <span className="ms-1.5 font-mono text-[10px] text-[#F2D06B]">~{stop.estimatedMinutes}m</span>
                </div>
              )}

              {(isCurrent || isDetour) && !dimmed && (
                <span
                  className={cn(
                    'pointer-events-none absolute inset-0 -m-2.5 rounded-full animate-ping opacity-35',
                    isDetour ? 'bg-emerald-400' : 'bg-[#E87722]'
                  )}
                />
              )}

              {(isCurrent || isFocused) && photoRel ? (
                <button
                  type="button"
                  onClick={() => onSelectArtifact(stop.stopId)}
                  onMouseEnter={() => setHoveredId(stop.stopId)}
                  onMouseLeave={() => setHoveredId(null)}
                  aria-label={`${idx + 1}. ${isAr ? stop.stop.arabicName : stop.stop.name}`}
                  data-testid={`blueprint-pin-${stop.stopId}`}
                  className={cn(
                    'relative h-12 w-12 rounded-full overflow-hidden border-2 shadow-[0_0_24px_rgba(232,119,34,0.6)] transition-transform hover:scale-110 active:scale-95',
                    isDetour ? 'border-emerald-400 shadow-emerald-500/50' : 'border-[#F2D06B]'
                  )}
                >
                  <img
                    src={`${import.meta.env.BASE_URL}${photoRel}`}
                    alt={stop.stop.name}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-0 inset-x-0 bg-[#0B0D12]/80 text-[9px] font-mono font-bold text-[#F2D06B] text-center leading-tight py-0.5">
                    {idx + 1}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectArtifact(stop.stopId)}
                  onMouseEnter={() => setHoveredId(stop.stopId)}
                  onMouseLeave={() => setHoveredId(null)}
                  aria-label={`${idx + 1}. ${isAr ? stop.stop.arabicName : stop.stop.name}`}
                  data-testid={`blueprint-pin-${stop.stopId}`}
                  className={cn(
                    'relative grid place-items-center rounded-full font-mono font-bold transition-all shadow-lg border-2 hover:scale-110 active:scale-95',
                    isDetour
                      ? 'h-9 w-9 text-xs bg-emerald-500/90 text-white border-emerald-200'
                      : isDeferred
                        ? 'h-8 w-8 text-[11px] bg-amber-500/90 text-[#0B0D12] border-amber-200'
                        : isCompleted
                          ? 'h-8 w-8 text-[11px] bg-[#18221D] text-emerald-300 border-emerald-400/60'
                          : 'h-8 w-8 text-[11px] bg-[#121622]/92 text-[#F6F1E7] border-[#D4AF37]/75 backdrop-blur-md'
                  )}
                >
                  {isCompleted ? '✓' : isDetour ? '✦' : idx + 1}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
