import { useMemo, useState } from 'react';
import type { DnaVector, JourneyStop } from '@workspace/api-client-react';
import {
  NODE_TRAFFIC,
  type ComputedSpatialRoute,
  type FloorFilter,
} from '@/lib/museumGraph3D';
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
  dnaVector?: DnaVector | null;
  cameraCommand?: CameraCommand | null;
  isEmergencyRoute?: boolean;
  showTraffic?: boolean;
  highlightedStopId?: string | null;
  deferredStopId?: string | null;
  onSelectArtifact: (stopId: string) => void;
  onWebGLError?: () => void;
}

/** Real museum photography mapped to every GEM monument/gallery stopId */
export const STOP_PHOTO_MAP: Record<string, string> = {
  'hanging-obelisk': 'images/stop-hanging-obelisk.png',
  'grand-hall-ramses': 'images/stop-grand-hall-ramses.png',
  'grand-staircase': 'images/stop-grand-staircase.png',
  'giza-panoramic-window': 'images/stop-giza-window.png',
  'tutankhamun-galleries': 'images/stop-royal-regalia.png',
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
 * Curated, generously spaced architectural coordinates (0..100) within GEM's iconic zones
 * so no two pins ever overlap on mobile (390px) or desktop (1280px).
 */
export const CONSTELLATION_COORDS: Record<
  string,
  { x: number; y: number; floor: 'L1' | 'L2'; zoneEn: string; zoneAr: string }
> = {
  // Top-Left Giza Horizon & Main Galleries (L2)
  'giza-panoramic-window': { x: 24, y: 24, floor: 'L2', zoneEn: 'Giza Panorama', zoneAr: 'إطلالة الجيزة' },
  'tutankhamun-galleries': { x: 42, y: 28, floor: 'L2', zoneEn: 'Tutankhamun Wing', zoneAr: 'قاعات توت عنخ آمون' },
  'royal-regalia-treasury': { x: 58, y: 24, floor: 'L2', zoneEn: 'Main Galleries', zoneAr: 'القاعات الرئيسية' },
  'senet-afterlife-mysteries': { x: 30, y: 40, floor: 'L2', zoneEn: 'Main Galleries', zoneAr: 'القاعات الرئيسية' },
  'daily-life-ostraca': { x: 46, y: 44, floor: 'L2', zoneEn: 'Main Galleries', zoneAr: 'القاعات الرئيسية' },
  'conservation-center-overlook': { x: 18, y: 48, floor: 'L2', zoneEn: 'Conservation', zoneAr: 'مركز الترميم' },
  'khufu-boats-museum': { x: 22, y: 66, floor: 'L1', zoneEn: 'Khufu Pavilion', zoneAr: 'متحف مراكب خوفو' },

  // Diagonal Grand Staircase Spine
  'grand-staircase': { x: 56, y: 46, floor: 'L2', zoneEn: 'Grand Staircase', zoneAr: 'الدرج العظيم' },

  // Grand Hall Atrium & Commercial Wing (L1)
  'grand-hall-ramses': { x: 66, y: 62, floor: 'L1', zoneEn: 'Grand Hall', zoneAr: 'البهو العظيم' },
  'hololens-immersion': { x: 76, y: 42, floor: 'L1', zoneEn: 'Immersion Zone', zoneAr: 'منطقة الواقع المختلط' },
  'glass-court-bazaar': { x: 80, y: 58, floor: 'L1', zoneEn: 'Glass Court', zoneAr: 'الساحة الزجاجية' },
  'fine-dining-terrace': { x: 38, y: 68, floor: 'L1', zoneEn: 'Dining Terrace', zoneAr: 'شرفة المطاعم' },

  // Outer Plaza & Family Gardens (L1)
  'hanging-obelisk': { x: 74, y: 80, floor: 'L1', zoneEn: 'Outer Plaza', zoneAr: 'الساحة الخارجية' },
  'children-museum': { x: 52, y: 80, floor: 'L1', zoneEn: 'Family Wing', zoneAr: 'متحف الطفل' },
  'land-of-egypt-gardens': { x: 34, y: 82, floor: 'L1', zoneEn: 'Outdoor Gardens', zoneAr: 'حدائق أرض مصر' },
};

export function GemScene3D({
  floorFilter,
  cameraMode,
  selectedStopId,
  journeyStops = [],
  showTraffic = false,
  highlightedStopId = null,
  deferredStopId = null,
  onSelectArtifact,
}: GemScene3DProps) {
  const { lang } = useI18n();
  const isAr = lang === 'ar';
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const isIsometric = cameraMode !== '2d';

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
          x: Math.max(14, Math.min(86, s.stop.mapX)),
          y: Math.max(20, Math.min(84, s.stop.mapY)),
          floor: s.stop.floorId,
          zoneEn: s.stop.zone,
          zoneAr: s.stop.zone,
        };
        return { stop: s, ...c };
      }),
    [ordered]
  );

  // Smooth cubic Bezier path segments connecting ordered journey stops
  const segments = useMemo(() => {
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
      const c1x = a.x + dx * 0.35 - dy * 0.12;
      const c1y = a.y + dy * 0.35 + dx * 0.12;
      const c2x = a.x + dx * 0.68 - dy * 0.12;
      const c2y = a.y + dy * 0.68 + dx * 0.12;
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
    return out;
  }, [points, highlightedStopId, deferredStopId]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isIsometric) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({ rx: -ny * 5, ry: nx * 6 });
  };

  return (
    <div
      data-testid="gem-spatial-constellation"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      className="relative w-full h-full bg-[#0A0D14] overflow-hidden select-none flex items-center justify-center"
    >
      {/* Radial Warm-Gold Center Ambient Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(55% 52% at 50% 48%, rgba(212,175,55,0.13) 0%, rgba(10,13,20,0) 76%)',
        }}
      />

      {/* Ultra-Faint Architectural Dot Grid (opacity: 0.08) */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage: 'radial-gradient(#D4AF37 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      {/* 2.5D Isometric Perspective Stage OR Crisp Flat 2D Blueprint */}
      <div
        className="relative w-full h-full max-w-[820px] transition-transform duration-500 ease-out"
        style={{
          transform: isIsometric
            ? `perspective(1100px) rotateX(${(26 + tilt.rx).toFixed(1)}deg) rotateZ(${(-6 + tilt.ry * 0.4).toFixed(1)}deg) scale(0.95)`
            : 'perspective(1100px) rotateX(0deg) rotateZ(0deg) scale(1)',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Minimalist Vector Museum Silhouette + Giza Pyramids Horizon + Animated Route Path */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <filter id="constellationGoldGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="0.7" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <radialGradient id="heatCrimson" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.45" />
              <stop offset="65%" stopColor="#f59e0b" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="heatAmber" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* GIZA PANORAMA EDGE: 3 Minimalist Golden Wireframe Pyramids (Top-Left Horizon) */}
          <g opacity="0.65" filter="url(#constellationGoldGlow)">
            {/* Great Pyramid of Khufu */}
            <polygon points="10,14 16,4 22,14" fill="rgba(212,175,55,0.06)" stroke="#D4AF37" strokeWidth="0.32" />
            <line x1="16" y1="4" x2="17.5" y2="14" stroke="#D4AF37" strokeOpacity="0.45" strokeWidth="0.2" />
            {/* Pyramid of Khafre */}
            <polygon points="21,14 26,6 31,14" fill="rgba(212,175,55,0.05)" stroke="#D4AF37" strokeWidth="0.28" />
            <line x1="26" y1="6" x2="27.2" y2="14" stroke="#D4AF37" strokeOpacity="0.4" strokeWidth="0.18" />
            {/* Pyramid of Menkaure */}
            <polygon points="31,14 34.5,9 38,14" fill="rgba(212,175,55,0.04)" stroke="#D4AF37" strokeWidth="0.24" />
            <line x1="6" y1="14.5" x2="46" y2="14.5" stroke="#D4AF37" strokeOpacity="0.22" strokeWidth="0.2" strokeDasharray="1.2 1.2" />
          </g>

          {/* MAIN GALLERIES WING (Upper L2 Architectural Polygon) */}
          <polygon
            points="12,19 66,17 62,54 14,56"
            fill="rgba(255,255,255,0.028)"
            stroke="rgba(212,175,55,0.24)"
            strokeWidth="0.35"
          />

          {/* GRAND STAIRCASE SPINE (Clean Stepped Diagonal Architectural Lines) */}
          <g stroke="rgba(212,175,55,0.34)" strokeWidth="0.28">
            <polygon points="48,38 64,38 68,54 52,54" fill="rgba(212,175,55,0.05)" />
            <line x1="50" y1="41" x2="64.5" y2="41" />
            <line x1="51" y1="44" x2="65.5" y2="44" />
            <line x1="52" y1="47" x2="66.5" y2="47" />
            <line x1="53" y1="50" x2="67.5" y2="50" />
          </g>

          {/* GRAND HALL / ATRIUM (Iconic Triangular GEM Entrance Hall) */}
          <polygon
            points="54,55 86,52 78,74 52,72"
            fill="rgba(255,255,255,0.032)"
            stroke="rgba(212,175,55,0.28)"
            strokeWidth="0.38"
          />

          {/* KHUFU PAVILION & DINING TERRACE */}
          <rect
            x="14"
            y="59"
            width="32"
            height="14"
            rx="2"
            fill="rgba(255,255,255,0.024)"
            stroke="rgba(212,175,55,0.2)"
            strokeWidth="0.3"
          />

          {/* OUTER PLAZA & GARDENS */}
          <polygon
            points="24,75 86,75 82,90 22,90"
            fill="rgba(255,255,255,0.02)"
            stroke="rgba(212,175,55,0.2)"
            strokeWidth="0.3"
            strokeDasharray="1.5 1.2"
          />

          {/* Soft Organic Crowd Heat Halos (ONLY when Simulated Crowds is enabled) */}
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

          {/* Glowing Animated Journey Path & Live Detour Arcs */}
          {segments.map((seg) => {
            const stroke =
              seg.kind === 'detour'
                ? '#10B981'
                : seg.kind === 'bypassed'
                  ? '#EF4444'
                  : '#D4AF37';
            return (
              <g key={seg.key}>
                <path
                  d={seg.d}
                  fill="none"
                  stroke={stroke}
                  strokeOpacity={seg.kind === 'bypassed' ? 0.38 : seg.kind === 'completed' ? 0.92 : 0.95}
                  strokeWidth={seg.kind === 'detour' ? 0.95 : 0.68}
                  strokeDasharray={
                    seg.kind === 'completed'
                      ? undefined
                      : seg.kind === 'bypassed'
                        ? '1.4 1.6'
                        : '2.2 1.3'
                  }
                  strokeLinecap="round"
                  filter={seg.kind === 'bypassed' ? undefined : 'url(#constellationGoldGlow)'}
                >
                  {seg.kind === 'upcoming' || seg.kind === 'detour' ? (
                    <animate
                      attributeName="stroke-dashoffset"
                      from="14"
                      to="0"
                      dur="3.4s"
                      repeatCount="indefinite"
                    />
                  ) : null}
                </path>
              </g>
            );
          })}
        </svg>

        {/* Ultra-Minimal Tracked Architectural Zone Labels (10px Muted Gold, Zero Collisions) */}
        <div className="pointer-events-none absolute top-[14.5%] left-[7%] text-[9px] font-mono uppercase tracking-[0.22em] text-[#D4AF37]/50">
          {isAr ? 'أفق أهرامات الجيزة' : 'GIZA PYRAMIDS'}
        </div>
        <div className="pointer-events-none absolute top-[18%] right-[35%] text-[9px] font-mono uppercase tracking-[0.2em] text-[#D4AF37]/42">
          {isAr ? 'القاعات الرئيسية · L2' : 'MAIN GALLERIES · L2'}
        </div>
        <div className="pointer-events-none absolute top-[56%] right-[16%] text-[9px] font-mono uppercase tracking-[0.2em] text-[#D4AF37]/42">
          {isAr ? 'البهو العظيم · L1' : 'GRAND HALL · L1'}
        </div>
        <div className="pointer-events-none absolute bottom-[10%] right-[18%] text-[9px] font-mono uppercase tracking-[0.2em] text-[#D4AF37]/42">
          {isAr ? 'الساحة الخارجية' : 'OUTER PLAZA'}
        </div>

        {/* Sleek Circular Interactive Stop Nodes */}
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
              {/* Single Floating Glass Pill Label ONLY for Focused/Hovered Stop */}
              {isFocused && !dimmed && (
                <div
                  data-testid={`blueprint-pin-label-${stop.stopId}`}
                  className={cn(
                    'pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold shadow-2xl border backdrop-blur-xl z-40',
                    y < 28 ? 'top-full mt-2.5' : 'bottom-full mb-2.5',
                    isDetour
                      ? 'bg-[#091A14]/92 text-emerald-100 border-emerald-400/60'
                      : isDeferred
                        ? 'bg-[#1F1408]/92 text-amber-100 border-amber-400/60'
                        : 'bg-[#0D111C]/92 text-[#F7F3EA] border-[#D4AF37]/60'
                  )}
                >
                  <span>{isAr ? stop.stop.arabicName : stop.stop.name}</span>
                  <span className="ms-1.5 font-mono text-[10px] text-[#F2D06B]">~{stop.estimatedMinutes}m</span>
                </div>
              )}

              {/* Breathing Radar Pulse for Current Active or Detour Stop */}
              {(isCurrent || isDetour) && !dimmed && (
                <span
                  className={cn(
                    'pointer-events-none absolute inset-0 -m-2.5 rounded-full animate-ping opacity-35',
                    isDetour ? 'bg-emerald-400' : 'bg-[#D4AF37]'
                  )}
                />
              )}

              {/* Active Current Stop: 48px Crisp Circular Stop Photo inside 2px Gold Ring */}
              {isCurrent && photoRel ? (
                <button
                  type="button"
                  onClick={() => onSelectArtifact(stop.stopId)}
                  onMouseEnter={() => setHoveredId(stop.stopId)}
                  onMouseLeave={() => setHoveredId(null)}
                  aria-label={`${idx + 1}. ${isAr ? stop.stop.arabicName : stop.stop.name}`}
                  data-testid={`blueprint-pin-${stop.stopId}`}
                  className={cn(
                    'relative h-12 w-12 rounded-full overflow-hidden border-2 shadow-[0_0_24px_rgba(212,175,55,0.65)] transition-transform hover:scale-110 active:scale-95',
                    isDetour ? 'border-emerald-400 shadow-emerald-500/50' : 'border-[#F2D06B]'
                  )}
                >
                  <img
                    src={`${import.meta.env.BASE_URL}${photoRel}`}
                    alt={stop.stop.name}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-0 inset-x-0 bg-[#090B10]/75 text-[9px] font-mono font-bold text-[#F2D06B] text-center leading-tight py-0.5">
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
                      ? 'h-9 w-9 text-xs bg-emerald-500/90 text-white border-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.55)]'
                      : isDeferred
                        ? 'h-8 w-8 text-[11px] bg-amber-500/90 text-[#090B10] border-amber-200'
                        : isCompleted
                          ? 'h-8 w-8 text-[11px] bg-[#18221D] text-emerald-300 border-emerald-400/60'
                          : isFocused
                            ? 'h-9 w-9 text-xs bg-[#D4AF37] text-[#090B10] border-[#F7F3EA]'
                            : 'h-8 w-8 text-[11px] bg-[#111623]/92 text-[#F7F3EA] border-[#D4AF37]/70 backdrop-blur-md'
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
