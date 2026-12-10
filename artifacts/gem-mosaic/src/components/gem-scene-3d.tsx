import { useMemo, useState } from 'react';
import type { DnaVector, JourneyStop } from '@workspace/api-client-react';
import {
  NODE_TRAFFIC,
  type ComputedSpatialRoute,
  type FloorFilter,
} from '@/lib/museumGraph3D';
import {
  GEM_GATES,
  resolveFrontendGate,
  type AccessGateId,
} from '@/lib/accessGates';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export type SceneCameraMode = '3d' | 'walk' | '2d';

export interface CameraCommand {
  kind: 'recenter' | 'fitRoute' | 'northUp';
  seq: number;
}

export interface MiniRouteStop {
  stopId: string;
  name: string;
  arabicName: string;
  floorId: 'L1' | 'L2';
  estimatedMinutes: number;
  simulatedCrowdLevel?: 'low' | 'moderate' | 'busy';
  status?: 'upcoming' | 'current' | 'completed' | 'skipped';
}

interface GemScene3DProps {
  route?: ComputedSpatialRoute;
  progress?: number;
  floorFilter: FloorFilter;
  cameraMode: SceneCameraMode;
  selectedStopId: string | null;
  journeyStopIds: string[];
  journeyStops?: JourneyStop[];
  miniStops?: MiniRouteStop[];
  entryGateId?: AccessGateId | string;
  onSelectGate?: (gateId: AccessGateId) => void;
  dnaVector?: DnaVector | null;
  cameraCommand?: CameraCommand | null;
  isEmergencyRoute?: boolean;
  showTraffic?: boolean;
  highlightedStopId?: string | null;
  deferredStopId?: string | null;
  compact?: boolean;
  onSelectArtifact: (stopId: string) => void;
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
  'glass-court-bazaar': 'images/gem-aerial-hero.png',
  'hololens-immersion': 'images/stop-hololens.png',
  'children-museum': 'images/stop-children-museum.png',
  'land-of-egypt-gardens': 'images/stop-gardens.png',
  'conservation-center-overlook': 'images/stop-conservation-window.png',
  'fine-dining-terrace': 'images/stop-fine-dining.png',
};

/**
 * Spatially accurate coordinates (0..100) inside GEM's real triangular campus wedge
 * matching GEM_Layout_+_Access PDF Page 5 & Page 6:
 * - Top-Left Horizon: Giza Pyramids (Khufu, Khafre, Menkaure)
 * - North Apex: Zone 10 Bus / The Village / Glass Court / CCB
 * - East Perimeter: Gate 2 (Uber), Ticketing & Entrance Courtyard, Events Park, Gates 3-4 (EGOTH 1), Gates 5-6 (EGOTH 2)
 * - Central Atrium: Grand Hall (Ramses II) -> Diagonal Grand Staircase -> Main Galleries [MU]
 * - West Wing: Khufu's Boats Museum, Children's Park & Land of Egypt Gardens
 * - South-West Edge: Fine Dining (Gate 7) & Conservation Center (Gate 7')
 */
export const CONSTELLATION_COORDS: Record<
  string,
  { x: number; y: number; floor: 'L1' | 'L2'; zoneEn: string; zoneAr: string }
> = {
  // North Apex: The Village, Glass Court & Cultural Commercial Building [CCB]
  'glass-court-bazaar': { x: 52, y: 27, floor: 'L1', zoneEn: 'Glass Court & CCB', zoneAr: 'الساحة الزجاجية' },
  'hololens-immersion': { x: 44, y: 34, floor: 'L1', zoneEn: 'CCB Immersion Hub', zoneAr: 'الواقع المختلط' },

  // East Arrival: Ticketing, Entrance Courtyard & Events Park
  'hanging-obelisk': { x: 70, y: 50, floor: 'L1', zoneEn: 'Entrance Courtyard', zoneAr: 'ساحة الدخول' },

  // Central Atrium & Diagonal Grand Staircase Spine
  'grand-hall-ramses': { x: 58, y: 45, floor: 'L1', zoneEn: 'Grand Hall (Ramses II)', zoneAr: 'البهو العظيم' },
  'grand-staircase': { x: 50, y: 53, floor: 'L2', zoneEn: 'Grand Staircase', zoneAr: 'الدرج العظيم' },

  // Main Galleries [MU] — Upper Level L2
  'giza-panoramic-window': { x: 40, y: 60, floor: 'L2', zoneEn: 'Giza Panorama', zoneAr: 'إطلالة الجيزة' },
  'tutankhamun-galleries': { x: 46, y: 66, floor: 'L2', zoneEn: 'Tutankhamun Wing [MU]', zoneAr: 'قاعات توت عنخ آمون' },
  'royal-regalia-treasury': { x: 58, y: 61, floor: 'L2', zoneEn: 'Main Galleries [MU]', zoneAr: 'القاعات الرئيسية' },
  'daily-life-ostraca': { x: 63, y: 69, floor: 'L2', zoneEn: 'Society Galleries [MU]', zoneAr: 'قاعات المجتمع' },
  'senet-afterlife-mysteries': { x: 53, y: 74, floor: 'L2', zoneEn: 'Beliefs Galleries [MU]', zoneAr: 'قاعات المعتقدات' },

  // West Wing: Khufu's Boats, Children's Park & Land of Egypt Gardens
  'khufu-boats-museum': { x: 31, y: 44, floor: 'L1', zoneEn: "Khufu's Boats Museum", zoneAr: 'متحف مراكب خوفو' },
  'children-museum': { x: 27, y: 57, floor: 'L1', zoneEn: "Children's Park & Museum", zoneAr: 'متحف وحديقة الطفل' },
  'land-of-egypt-gardens': { x: 23, y: 68, floor: 'L1', zoneEn: 'Land of Egypt Gardens', zoneAr: 'حدائق أرض مصر' },

  // South-West Edge: Fine Dining & Conservation Center
  'fine-dining-terrace': { x: 55, y: 82, floor: 'L1', zoneEn: 'Fine Dining Terrace', zoneAr: 'شرفة المطاعم الفاخرة' },
  'conservation-center-overlook': { x: 36, y: 78, floor: 'L2', zoneEn: 'Conservation Center', zoneAr: 'مركز الترميم' },
};

export function GemScene3D({
  floorFilter,
  cameraMode,
  selectedStopId,
  journeyStops = [],
  miniStops,
  entryGateId = 'gate-2',
  onSelectGate,
  showTraffic = false,
  highlightedStopId = null,
  deferredStopId = null,
  compact = false,
  onSelectArtifact,
}: GemScene3DProps) {
  const { lang } = useI18n();
  const isAr = lang === 'ar';
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const isIsometric = cameraMode !== '2d';
  const activeGate = useMemo(() => resolveFrontendGate(entryGateId), [entryGateId]);

  const normalizedStops = useMemo<MiniRouteStop[]>(() => {
    if (miniStops && miniStops.length > 0) return miniStops;
    return [...journeyStops]
      .sort((a, b) => a.order - b.order)
      .map((js) => ({
        stopId: js.stopId,
        name: js.stop.name,
        arabicName: js.stop.arabicName,
        floorId: js.stop.floorId,
        estimatedMinutes: js.estimatedMinutes,
        simulatedCrowdLevel: js.stop.simulatedCrowdLevel,
        status: js.status,
      }));
  }, [journeyStops, miniStops]);

  const activeStop =
    normalizedStops.find((s) => s.status === 'current') ?? normalizedStops[0] ?? null;
  const focusedId = hoveredId ?? selectedStopId ?? activeStop?.stopId ?? null;

  const points = useMemo(
    () =>
      normalizedStops.map((s) => {
        const c = CONSTELLATION_COORDS[s.stopId] ?? {
          x: 50,
          y: 50,
          floor: s.floorId,
          zoneEn: s.name,
          zoneAr: s.arabicName,
        };
        return { stop: s, ...c };
      }),
    [normalizedStops]
  );

  // First-leg curved Prism Beam from the active Entry Gate to Stop 1 + stop-to-stop segments
  const { entryLegPath, segments } = useMemo(() => {
    let entryLeg: string | null = null;
    if (points.length > 0) {
      const first = points[0];
      const dx = first.x - activeGate.x;
      const dy = first.y - activeGate.y;
      const c1x = activeGate.x + dx * 0.42 - dy * 0.14;
      const c1y = activeGate.y + dy * 0.42 + dx * 0.14;
      const c2x = activeGate.x + dx * 0.72 - dy * 0.08;
      const c2y = activeGate.y + dy * 0.72 + dx * 0.08;
      entryLeg = `M ${activeGate.x.toFixed(1)} ${activeGate.y.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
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
    return { entryLegPath: entryLeg, segments: out };
  }, [points, activeGate, highlightedStopId, deferredStopId]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isIsometric || compact) return;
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
      {/* Warm Prism Refraction Ambient Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 55% at 48% 48%, rgba(232,119,34,0.11) 0%, rgba(212,175,55,0.08) 38%, rgba(11,13,18,0) 78%)',
        }}
      />

      {/* 2.5D Isometric Architectural Stage OR Crisp Flat Blueprint */}
      <div
        className="relative w-full h-full max-w-[920px] transition-transform duration-500 ease-out"
        style={{
          transform: isIsometric
            ? `perspective(1200px) rotateX(${(21 + tilt.rx).toFixed(1)}deg) rotateZ(${(-4 + tilt.ry * 0.35).toFixed(1)}deg) scale(0.95)`
            : 'perspective(1200px) rotateX(0deg) rotateZ(0deg) scale(1)',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* TRUE GEM PRISM ARCHITECTURAL VECTOR LAYER */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <filter id="prismGoldGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="0.7" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id="prismRayGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F2D06B" stopOpacity="0.28" />
              <stop offset="55%" stopColor="#E87722" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="campusSlab" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#171C28" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#0E121B" stopOpacity="0.96" />
            </linearGradient>
            <linearGradient id="muBuildingSlab" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#262118" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#151824" stopOpacity="0.92" />
            </linearGradient>
            <radialGradient id="heatCrimson" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.48" />
              <stop offset="65%" stopColor="#E87722" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="heatAmber" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#E87722" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#E87722" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* HORIZONTAL TIMELINE STRATA LINES ("Parallel lines expressing the passage of time") */}
          <g stroke="#D4AF37" strokeOpacity="0.12" strokeWidth="0.18" strokeDasharray="1.2 1.4">
            <line x1="6" y1="30" x2="94" y2="30" />
            <line x1="6" y1="50" x2="94" y2="50" />
            <line x1="6" y1="70" x2="94" y2="70" />
          </g>

          {/* TOP-LEFT HORIZON (UNCLIPPED!): 3 LUMINOUS GOLDEN WIREFRAME PYRAMIDS OF GIZA */}
          <g data-testid="giza-pyramids-horizon" filter="url(#prismGoldGlow)">
            {/* Subtle translucent golden Prism Radial Sightlines fanning across GEM from the Pyramids */}
            <polygon points="10,9 92,38 86,58 10,9" fill="url(#prismRayGrad)" opacity="0.55" />
            <polygon points="18,11 82,88 52,92 18,11" fill="url(#prismRayGrad)" opacity="0.4" />
            <line x1="10" y1="9" x2="92" y2="56" stroke="#D4AF37" strokeOpacity="0.22" strokeWidth="0.22" />
            <line x1="18" y1="11" x2="72" y2="92" stroke="#E87722" strokeOpacity="0.2" strokeWidth="0.22" />
            <line x1="25" y1="13" x2="46" y2="94" stroke="#D4AF37" strokeOpacity="0.16" strokeWidth="0.18" />

            {/* Khufu (Great Pyramid) */}
            <polygon points="4,18 10,6 16,18" fill="rgba(212,175,55,0.12)" stroke="#F2D06B" strokeWidth="0.36" />
            <line x1="10" y1="6" x2="11.6" y2="18" stroke="#F2D06B" strokeOpacity="0.5" strokeWidth="0.22" />
            {/* Khafre */}
            <polygon points="14,18 19,8.5 24,18" fill="rgba(232,119,34,0.1)" stroke="#D4AF37" strokeWidth="0.32" />
            <line x1="19" y1="8.5" x2="20.4" y2="18" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="0.2" />
            {/* Menkaure */}
            <polygon points="23,18 26.5,12 30,18" fill="rgba(212,175,55,0.08)" stroke="#D4AF37" strokeWidth="0.28" />
            <line x1="3" y1="18.6" x2="34" y2="18.6" stroke="#D4AF37" strokeOpacity="0.32" strokeWidth="0.22" />
          </g>

          {/* OUTER TRIANGULAR GEM CAMPUS WEDGE FOOTPRINT (Modeled on GEM Layout PDF Page 5) */}
          <polygon
            points="44,12 64,15 88,54 83,82 56,93 26,86 16,66 31,20"
            fill="url(#campusSlab)"
            stroke="#D4AF37"
            strokeOpacity="0.34"
            strokeWidth="0.42"
          />

          {/* NORTH: THE VILLAGE & GLASS COURT */}
          <polygon
            points="44,15 62,18 66,32 39,30"
            fill="rgba(255,255,255,0.035)"
            stroke="#D4AF37"
            strokeOpacity="0.25"
            strokeWidth="0.3"
          />

          {/* NORTH-CENTER: CULTURAL COMMERCIAL BUILDING [CCB] */}
          <polygon
            points="39,31 61,32 58,41 37,40"
            fill="rgba(232,119,34,0.08)"
            stroke="#E87722"
            strokeOpacity="0.4"
            strokeWidth="0.32"
          />

          {/* EAST: TICKETING, ENTRANCE COURTYARD & EVENTS PARK */}
          <polygon
            points="63,36 79,44 76,63 62,56"
            fill="rgba(212,175,55,0.06)"
            stroke="#D4AF37"
            strokeOpacity="0.32"
            strokeWidth="0.3"
            strokeDasharray="1.4 1"
          />

          {/* CENTRAL ATRIUM: GRAND HALL (RAMSES II) */}
          <polygon
            points="51,41 64,41 63,51 49,50"
            fill="rgba(242,208,107,0.1)"
            stroke="#F2D06B"
            strokeOpacity="0.48"
            strokeWidth="0.36"
          />

          {/* DIAGONAL ASCENDING SPINE: GRAND STAIRCASE WITH STEPPED LIGHT BARS */}
          <g>
            <polygon
              points="46,48 56,49 53,60 42,58"
              fill="rgba(232,119,34,0.14)"
              stroke="#E87722"
              strokeOpacity="0.58"
              strokeWidth="0.34"
            />
            <line x1="45.5" y1="50.8" x2="55" y2="51.6" stroke="#F2D06B" strokeOpacity="0.7" strokeWidth="0.28" />
            <line x1="44.6" y1="53.2" x2="54.2" y2="54" stroke="#F2D06B" strokeOpacity="0.7" strokeWidth="0.28" />
            <line x1="43.8" y1="55.6" x2="53.4" y2="56.4" stroke="#F2D06B" strokeOpacity="0.7" strokeWidth="0.28" />
          </g>

          {/* MAIN GALLERIES [MU] — PLEATED TRIANGULAR PRISM ROOF */}
          <g>
            <polygon
              points="36,56 68,57 65,78 39,77"
              fill="url(#muBuildingSlab)"
              stroke="#D4AF37"
              strokeOpacity="0.48"
              strokeWidth="0.4"
            />
            {/* Signature pleated triangular roof ribs */}
            <line x1="44" y1="56.5" x2="41" y2="77" stroke="#D4AF37" strokeOpacity="0.18" strokeWidth="0.22" />
            <line x1="52" y1="56.8" x2="49" y2="77.2" stroke="#D4AF37" strokeOpacity="0.18" strokeWidth="0.22" />
            <line x1="60" y1="57" x2="57" y2="77.5" stroke="#D4AF37" strokeOpacity="0.18" strokeWidth="0.22" />
          </g>

          {/* WEST WING: KHUFU'S BOATS MUSEUM */}
          <polygon
            points="25,38 37,39 35,51 23,49"
            fill="rgba(212,175,55,0.07)"
            stroke="#D4AF37"
            strokeOpacity="0.35"
            strokeWidth="0.3"
          />

          {/* WEST-SOUTH: CHILDREN'S PARK & LAND OF EGYPT GARDENS */}
          <polygon
            points="19,53 35,54 33,74 18,68"
            fill="rgba(16,185,129,0.08)"
            stroke="#10B981"
            strokeOpacity="0.35"
            strokeWidth="0.3"
          />

          {/* SOUTH-WEST EDGE: FINE DINING & CONSERVATION CENTER */}
          <polygon
            points="44,79 65,79 61,88 45,87"
            fill="rgba(232,119,34,0.1)"
            stroke="#E87722"
            strokeOpacity="0.45"
            strokeWidth="0.3"
          />
          <polygon
            points="27,76 43,78 41,87 28,84"
            fill="rgba(99,102,241,0.09)"
            stroke="#818CF8"
            strokeOpacity="0.35"
            strokeWidth="0.28"
          />

          {/* Soft Crowd Heat Auras (ONLY when Live Crowds is toggled on) */}
          {showTraffic &&
            points.map((pt) => {
              const crowd = pt.stop.simulatedCrowdLevel;
              const nodeTraffic = NODE_TRAFFIC[pt.stop.stopId];
              const isBusy = crowd === 'busy' || nodeTraffic === 'high';
              const isMod = crowd === 'moderate' || nodeTraffic === 'moderate';
              if (!isBusy && !isMod) return null;
              return (
                <circle
                  key={`heat-${pt.stop.stopId}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={isBusy ? 9 : 6.5}
                  fill={isBusy ? 'url(#heatCrimson)' : 'url(#heatAmber)'}
                />
              );
            })}

          {/* ANIMATED ENTRY-GATE-TO-STOP-1 PRISM BEAM */}
          {entryLegPath && (
            <path
              d={entryLegPath}
              fill="none"
              stroke="#E87722"
              strokeWidth="0.95"
              strokeDasharray="2.4 1.3"
              strokeLinecap="round"
              filter="url(#prismGoldGlow)"
            >
              <animate
                attributeName="stroke-dashoffset"
                from="15"
                to="0"
                dur="2.4s"
                repeatCount="indefinite"
              />
            </path>
          )}

          {/* ANIMATED JOURNEY ROUTE SEGMENTS + EMERALD DETOUR ARCS */}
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
                strokeOpacity={seg.kind === 'bypassed' ? 0.35 : 0.95}
                strokeWidth={seg.kind === 'detour' ? 1.05 : 0.72}
                strokeDasharray={
                  seg.kind === 'completed'
                    ? undefined
                    : seg.kind === 'bypassed'
                      ? '1.4 1.6'
                      : '2.2 1.2'
                }
                strokeLinecap="round"
                filter={seg.kind === 'bypassed' ? undefined : 'url(#prismGoldGlow)'}
              >
                {seg.kind === 'upcoming' || seg.kind === 'detour' ? (
                  <animate
                    attributeName="stroke-dashoffset"
                    from="14"
                    to="0"
                    dur="3.2s"
                    repeatCount="indefinite"
                  />
                ) : null}
              </path>
            );
          })}
        </svg>

        {/* CRISP MICRO-LABELS FOR ARCHITECTURAL ZONES & TIMELINE STRATA */}
        <div className="pointer-events-none absolute top-[19%] left-[3%] text-[8px] sm:text-[9px] font-mono uppercase tracking-[0.2em] text-[#F2D06B]/75">
          {isAr ? 'أهرامات الجيزة' : 'GIZA PYRAMIDS'}
        </div>
        {!compact && (
          <>
            <div className="pointer-events-none absolute top-[28.5%] right-[3%] text-[7.5px] font-mono uppercase tracking-widest text-[#D4AF37]/40 hidden sm:block">
              {isAr ? 'الدولة القديمة' : 'OLD KINGDOM'}
            </div>
            <div className="pointer-events-none absolute top-[48.5%] right-[3%] text-[7.5px] font-mono uppercase tracking-widest text-[#D4AF37]/40 hidden sm:block">
              {isAr ? 'الدولة الحديثة' : 'NEW KINGDOM'}
            </div>
            <div className="pointer-events-none absolute top-[68.5%] right-[3%] text-[7.5px] font-mono uppercase tracking-widest text-[#D4AF37]/40 hidden sm:block">
              {isAr ? 'اليوناني والروماني' : 'GRAECO-ROMAN'}
            </div>
            <div className="pointer-events-none absolute top-[20%] left-[44%] text-[8px] font-mono uppercase tracking-[0.14em] text-[#F6F1E7]/45">
              {isAr ? 'القرية · الساحة الزجاجية' : 'VILLAGE · GLASS COURT'}
            </div>
            <div className="pointer-events-none absolute top-[35%] left-[41%] text-[8px] font-mono uppercase tracking-[0.14em] text-[#FFB37A]/55">
              CCB
            </div>
            <div className="pointer-events-none absolute top-[42%] left-[65%] text-[8px] font-mono uppercase tracking-[0.12em] text-[#D4AF37]/50">
              {isAr ? 'التذاكر' : 'TICKETING'}
            </div>
            <div className="pointer-events-none absolute top-[57%] left-[47%] text-[8px] font-mono uppercase tracking-[0.16em] text-[#F2D06B]/50">
              {isAr ? 'القاعات [MU]' : 'GALLERIES [MU]'}
            </div>
            <div className="pointer-events-none absolute top-[60%] left-[19%] text-[7.5px] font-mono uppercase tracking-[0.12em] text-emerald-300/50">
              {isAr ? 'الحدائق' : 'GARDENS'}
            </div>
          </>
        )}

        {/* CLICKABLE PERIMETER ACCESS GATE PINS */}
        {GEM_GATES.filter((g) => (compact ? g.featuredInToolbar : true)).map((gate) => {
          const isSelectedGate = gate.id === activeGate.id;
          return (
            <div
              key={gate.id}
              style={{ left: `${gate.x}%`, top: `${gate.y}%` }}
              className={cn(
                'absolute -translate-x-1/2 -translate-y-1/2',
                isSelectedGate ? 'z-30' : 'z-20'
              )}
            >
              {isSelectedGate && (
                <>
                  <span className="pointer-events-none absolute inset-0 -m-2.5 rounded-full bg-[#E87722] animate-ping opacity-45" />
                  <div
                    data-testid="beacon-entered-here"
                    className={cn(
                      'pointer-events-none absolute whitespace-nowrap rounded-full bg-[#E87722] text-[#0B0D12] px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider shadow-[0_0_16px_rgba(232,119,34,0.7)]',
                      gate.y > 82
                        ? 'left-full ms-2 top-1/2 -translate-y-1/2'
                        : gate.x > 75
                          ? 'right-full me-2 top-1/2 -translate-y-1/2'
                          : 'top-full mt-1.5 left-1/2 -translate-x-1/2'
                    )}
                  >
                    {isAr ? 'بوابة دخولك' : 'START HERE'}
                  </div>
                </>
              )}
              <button
                type="button"
                onClick={() => onSelectGate?.(gate.id)}
                data-testid={`map-gate-pin-${gate.id}`}
                title={isAr ? gate.pillAr : gate.pillEn}
                className={cn(
                  'relative h-6 min-w-[24px] px-1.5 rounded-full font-mono text-[9px] font-bold border transition-all hover:scale-110 active:scale-95 shadow-lg',
                  isSelectedGate
                    ? 'bg-emerald-400 text-[#0B0D12] border-white shadow-[0_0_20px_rgba(16,185,129,0.75)] scale-110'
                    : 'bg-[#121723]/92 text-[#F6F1E7]/85 border-[#D4AF37]/45 hover:border-[#E87722] hover:text-white'
                )}
              >
                {gate.badge}
              </button>
            </div>
          );
        })}

        {/* REAL CIRCULAR PHOTO STOP NODES */}
        {points.map((pt, idx) => {
          const { stop, x, y, floor } = pt;
          const isCompleted = stop.status === 'completed';
          const isCurrent = stop.status === 'current' || (compact && idx === 0);
          const isDetour = Boolean(highlightedStopId && stop.stopId === highlightedStopId);
          const isDeferred = Boolean(deferredStopId && stop.stopId === deferredStopId);
          const isFocused = focusedId === stop.stopId;
          const dimmed = floorFilter !== 'all' && floor !== floorFilter;
          const photoRel = STOP_PHOTO_MAP[stop.stopId] ?? 'images/stop-grand-hall-ramses.png';
          const showPhotoPin = isCurrent || isFocused || isDetour || !compact;

          return (
            <div
              key={stop.stopId}
              style={{ left: `${x}%`, top: `${y}%` }}
              className={cn(
                'absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300',
                dimmed ? 'opacity-20 z-10' : isFocused ? 'opacity-100 z-30' : 'opacity-95 z-20'
              )}
            >
              {/* Floating Glass Pill Label for Focused/Hovered Stop (smartly bounded inside viewport) */}
              {isFocused && !dimmed && !compact && (
                <div
                  data-testid={`blueprint-pin-label-${stop.stopId}`}
                  className={cn(
                    'pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] sm:text-[11px] font-semibold shadow-2xl border backdrop-blur-xl z-40',
                    y < 28 ? 'top-full mt-2' : 'bottom-full mb-2',
                    isDetour
                      ? 'bg-[#091A14]/95 text-emerald-100 border-emerald-400/60'
                      : isDeferred
                        ? 'bg-[#1F1408]/95 text-amber-100 border-amber-400/60'
                        : 'bg-[#0B0D12]/95 text-[#F6F1E7] border-[#D4AF37]/65'
                  )}
                >
                  <span>{isAr ? stop.arabicName : stop.name}</span>
                  <span className="ms-1.5 font-mono text-[10px] text-[#F2D06B]">
                    ~{stop.estimatedMinutes}m
                  </span>
                </div>
              )}

              {(isCurrent || isDetour) && !dimmed && (
                <span
                  className={cn(
                    'pointer-events-none absolute inset-0 -m-2 rounded-full animate-ping opacity-35',
                    isDetour ? 'bg-emerald-400' : 'bg-[#D4AF37]'
                  )}
                />
              )}

              {showPhotoPin ? (
                <button
                  type="button"
                  onClick={() => onSelectArtifact(stop.stopId)}
                  onMouseEnter={() => setHoveredId(stop.stopId)}
                  onMouseLeave={() => setHoveredId(null)}
                  aria-label={`${idx + 1}. ${isAr ? stop.arabicName : stop.name}`}
                  data-testid={`blueprint-pin-${stop.stopId}`}
                  className={cn(
                    'relative rounded-full overflow-hidden border-2 transition-transform hover:scale-110 active:scale-95',
                    isCurrent || isFocused
                      ? compact
                        ? 'h-9 w-9 border-[#F2D06B] shadow-[0_0_18px_rgba(232,119,34,0.65)]'
                        : 'h-11 w-11 sm:h-12 sm:w-12 border-[#F2D06B] shadow-[0_0_24px_rgba(232,119,34,0.65)]'
                      : isDetour
                        ? 'h-10 w-10 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.6)]'
                        : 'h-8 w-8 sm:h-9 sm:w-9 border-[#D4AF37]/75 shadow-lg'
                  )}
                >
                  <img
                    src={`${import.meta.env.BASE_URL}${photoRel}`}
                    alt={stop.name}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={cn(
                      'absolute bottom-0 inset-x-0 text-[9px] font-mono font-bold text-center leading-tight py-[1px]',
                      isCompleted
                        ? 'bg-emerald-950/85 text-emerald-300'
                        : isDetour
                          ? 'bg-emerald-500/90 text-[#0B0D12]'
                          : 'bg-[#0B0D12]/80 text-[#F2D06B]'
                    )}
                  >
                    {isCompleted ? '✓' : idx + 1}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectArtifact(stop.stopId)}
                  onMouseEnter={() => setHoveredId(stop.stopId)}
                  onMouseLeave={() => setHoveredId(null)}
                  aria-label={`${idx + 1}. ${isAr ? stop.arabicName : stop.name}`}
                  data-testid={`blueprint-pin-${stop.stopId}`}
                  className="relative h-7 w-7 rounded-full grid place-items-center font-mono text-[10px] font-bold bg-[#111623]/92 text-[#F6F1E7] border-2 border-[#D4AF37]/75 shadow-lg hover:scale-110 transition-transform"
                >
                  {idx + 1}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
