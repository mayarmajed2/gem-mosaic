import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Bus,
  Car,
  Check,
  Copy,
  Crown,
  Navigation,
  Utensils,
} from 'lucide-react';
import { resolveFrontendGate, type AccessGateId } from '@/lib/accessGates';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export type ArrivalTransportId = 'uber' | 'car' | 'bus' | 'dining' | 'vip';

export interface ArrivalOptionSpec {
  id: ArrivalTransportId;
  gateId: AccessGateId;
  labelEn: string;
  labelAr: string;
  noteEn: string;
  noteAr: string;
  driverEn?: string;
  driverAr?: string;
  /** SVG coordinates on simplified verified GEM campus diagram */
  gatePoint: { x: number; y: number };
  routePath: string;
  ambientImage: string;
}

export const ARRIVAL_OPTIONS: ArrivalOptionSpec[] = [
  {
    id: 'uber',
    gateId: 'gate-2',
    labelEn: 'Uber / Taxi',
    labelAr: 'أوبر / تاكسي',
    noteEn: 'Drop-off directly at Gate 2 · saves ~12 min walking',
    noteAr: 'نزول مباشر عند بوابة ٢ · يوفّر ~١٢ دقيقة مشياً',
    driverEn: 'Drop-off: Grand Egyptian Museum — Gate 2 (Uber & Visitor Drop-off)',
    driverAr: 'نقطة النزول: المتحف المصري الكبير — بوابة ٢ (أوبر وتوصيل الزوار)',
    gatePoint: { x: 118, y: 215 },
    routePath: 'M 42 252 Q 86 242 118 215 T 212 152',
    ambientImage: 'images/gem-aerial-hero.png',
  },
  {
    id: 'car',
    gateId: 'gate-3-4',
    labelEn: 'Private Car',
    labelAr: 'سيارة خاصة',
    noteEn: 'EGOTH 1 East Parking (P1) · direct shaded walkway',
    noteAr: 'موقف السيارات الشرقي (P1) · ممر مظلل مباشر',
    gatePoint: { x: 294, y: 222 },
    routePath: 'M 374 252 Q 332 246 294 222 T 212 152',
    ambientImage: 'images/stop-hanging-obelisk.png',
  },
  {
    id: 'bus',
    gateId: 'zone-10',
    labelEn: 'Tour Bus',
    labelAr: 'حافلة سياحية',
    noteEn: 'Zone 10 Coach Arrival · straight through The Village',
    noteAr: 'منطقة ١٠ للحافلات · دخول مباشر عبر القرية',
    gatePoint: { x: 84, y: 158 },
    routePath: 'M 28 164 Q 56 160 84 158 T 212 152',
    ambientImage: 'images/stop-grand-hall-ramses.png',
  },
  {
    id: 'dining',
    gateId: 'gate-7',
    labelEn: 'Dining / Evening',
    labelAr: 'المطاعم / المساء',
    noteEn: 'Gate 7 South Access · 2 min to Giza-view Fine Dining',
    noteAr: 'بوابة ٧ الجنوبية · دقيقتان إلى المطاعم المطلة على الأهرامات',
    gatePoint: { x: 324, y: 136 },
    routePath: 'M 384 134 Q 354 134 324 136 T 248 118',
    ambientImage: 'images/stop-fine-dining.png',
  },
  {
    id: 'vip',
    gateId: 'gate-9',
    labelEn: 'Event / VIP',
    labelAr: 'فعالية / VIP',
    noteEn: 'Gate 9 Events Access · Art Cairo, GEM Talks & RiseUp',
    noteAr: 'بوابة ٩ للفعاليات · آرت كايرو وحوارات المتحف',
    gatePoint: { x: 212, y: 242 },
    routePath: 'M 212 270 L 212 242 L 212 152',
    ambientImage: 'images/stop-giza-window.png',
  },
];

interface ArrivalMapStageProps {
  transportId: ArrivalTransportId;
  driverCopied: boolean;
  onSelectTransport: (id: ArrivalTransportId) => void;
  onCopyDriver: () => void;
  onContinue: () => void;
}

export function ArrivalMapStage({
  transportId,
  driverCopied,
  onSelectTransport,
  onCopyDriver,
  onContinue,
}: ArrivalMapStageProps) {
  const { lang, t } = useI18n();
  const isAr = lang === 'ar';
  const prefersReducedMotion = useReducedMotion();

  const selected = ARRIVAL_OPTIONS.find((o) => o.id === transportId) ?? ARRIVAL_OPTIONS[0];
  const gate = resolveFrontendGate(selected.gateId);

  return (
    <div
      className="w-full max-w-5xl mx-auto grid lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
      data-testid="arrival-map-stage"
    >
      {/* LEFT COLUMN: Expressive Transport Selection */}
      <div className="lg:col-span-5 flex flex-col justify-between gap-5">
        <div className="space-y-2">
          <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C9A45C]">
            {isAr ? '٠١ · وصولك للمتحف' : '01 · Your Arrival'}
          </div>
          <h2 className="font-display text-3xl sm:text-4xl text-[#E8DDC8] leading-[1.1]">
            {t('ux.howGettingHere')}
          </h2>
          <p className="text-sm text-[#B49A76] leading-relaxed">
            {isAr
              ? 'اختر وسيلة وصولك لنبرز أقرب بوابة رسمية ومسار الدخول على خريطة المتحف.'
              : 'Select how you arrive to illuminate your closest official GEM entrance and walking line.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
          {ARRIVAL_OPTIONS.map((opt) => {
            const active = opt.id === transportId;
            const Icon =
              opt.id === 'uber'
                ? Navigation
                : opt.id === 'car'
                  ? Car
                  : opt.id === 'bus'
                    ? Bus
                    : opt.id === 'dining'
                      ? Utensils
                      : Crown;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectTransport(opt.id)}
                data-testid={`transport-chip-${opt.id}`}
                className={cn(
                  'group flex items-center gap-3.5 rounded-2xl px-4 py-3.5 border text-start transition-all',
                  active
                    ? 'bg-[#C9A45C]/14 border-[#C9A45C] text-[#E8DDC8]'
                    : 'bg-[#141719]/85 border-white/10 text-[#B49A76] hover:border-[#C9A45C]/45 hover:text-[#E8DDC8]',
                )}
              >
                <span
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors',
                    active
                      ? 'bg-[#C9A45C] text-[#141719] border-[#C9A45C]'
                      : 'bg-white/[0.04] text-[#C9A45C] border-white/10 group-hover:border-[#C9A45C]/40',
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#E8DDC8]">
                    {isAr ? opt.labelAr : opt.labelEn}
                  </div>
                  <div className="text-[11px] text-[#B49A76] truncate">
                    {isAr ? opt.noteAr : opt.noteEn}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* RIGHT COLUMN: Interactive Simplified GEM Campus Arrival Map */}
      <div className="lg:col-span-7 flex flex-col justify-between gap-4 rounded-3xl bg-[#141719]/92 border border-[#C9A45C]/30 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#C9A45C]">
              {isAr ? 'خريطة بوابات المتحف الرسمية' : 'Verified GEM Perimeter Map'}
            </div>
            <div className="font-display text-xl sm:text-2xl text-[#E8DDC8] mt-0.5">
              {isAr ? gate.gateNumberAr : gate.gateNumberEn}
            </div>
          </div>
          <button
            type="button"
            onClick={onCopyDriver}
            data-testid="button-copy-driver-instructions"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A45C]/40 bg-[#C9A45C]/10 hover:bg-[#C9A45C]/20 px-3.5 py-2 text-xs font-semibold text-[#E8DDC8] transition-colors shrink-0"
          >
            {driverCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-[#C9A45C]" />}
            <span>{driverCopied ? (isAr ? 'تم النسخ' : 'Copied') : t('ux.copyForDriver')}</span>
          </button>
        </div>

        {/* Simplified Architectural SVG Campus Map with Animated Route */}
        <div className="relative rounded-2xl overflow-hidden bg-[#0F1214] border border-white/10">
          <svg
            viewBox="0 0 420 280"
            className="w-full h-56 sm:h-64 block"
            role="img"
            aria-label={isAr ? 'خريطة بوابات المتحف المصري الكبير' : 'Grand Egyptian Museum entrance map'}
          >
            {/* Subtle architectural grid */}
            <defs>
              <pattern id="gemGrid" width="28" height="28" patternUnits="userSpaceOnUse">
                <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(180,154,118,0.08)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="420" height="280" fill="url(#gemGrid)" />

            {/* Distant Pyramids silhouette at top horizon */}
            <polygon points="150,44 176,14 202,44" fill="#59432C" opacity="0.42" />
            <polygon points="196,44 218,20 240,44" fill="#59432C" opacity="0.34" />
            <polygon points="236,44 252,28 268,44" fill="#59432C" opacity="0.28" />
            <text x="210" y="56" textAnchor="middle" fill="#B49A76" fontSize="8" fontFamily="monospace" letterSpacing="2">
              {isAr ? 'أفق أهرامات الجيزة' : 'GIZA PYRAMIDS HORIZON'}
            </text>

            {/* Museum Main Building Footprint (Wedge Geometry) */}
            <polygon
              points="135,78 289,78 308,162 116,162"
              fill="#191D20"
              stroke="#59432C"
              strokeWidth="1.5"
            />
            {/* Grand Hall & Obelisk Plaza */}
            <rect x="184" y="102" width="56" height="44" rx="4" fill="#174A48" fillOpacity="0.35" stroke="#C9A45C" strokeOpacity="0.4" />
            <text x="212" y="127" textAnchor="middle" fill="#E8DDC8" fontSize="9" fontWeight="600">
              {isAr ? 'البهو العظيم' : 'Grand Hall'}
            </text>
            {/* Sierpinski Facade Line */}
            <line x1="116" y1="162" x2="308" y2="162" stroke="#C9A45C" strokeWidth="2.5" strokeDasharray="6 4" />
            <text x="212" y="176" textAnchor="middle" fill="#B49A76" fontSize="7.5" fontFamily="monospace">
              {isAr ? 'واجهة الألباستر' : 'ALABASTER FACADE'}
            </text>

            {/* Animated Golden Arrival Route */}
            <motion.path
              key={selected.id}
              d={selected.routePath}
              fill="none"
              stroke="#C9A45C"
              strokeWidth="3"
              strokeLinecap="round"
              initial={prefersReducedMotion ? undefined : { pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            />

            {/* All 5 Verified Gate Nodes */}
            {ARRIVAL_OPTIONS.map((opt) => {
              const isSelected = opt.id === selected.id;
              return (
                <g
                  key={opt.id}
                  onClick={() => onSelectTransport(opt.id)}
                  style={{ cursor: 'pointer' }}
                >
                  {isSelected && !prefersReducedMotion && (
                    <motion.circle
                      cx={opt.gatePoint.x}
                      cy={opt.gatePoint.y}
                      r="14"
                      fill="none"
                      stroke="#C9A45C"
                      strokeWidth="1.5"
                      initial={{ scale: 0.6, opacity: 0.9 }}
                      animate={{ scale: 1.5, opacity: 0 }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    />
                  )}
                  <circle
                    cx={opt.gatePoint.x}
                    cy={opt.gatePoint.y}
                    r={isSelected ? 7 : 4.5}
                    fill={isSelected ? '#C9A45C' : '#2D3236'}
                    stroke={isSelected ? '#E8DDC8' : '#B49A76'}
                    strokeWidth={isSelected ? 2 : 1}
                  />
                  <text
                    x={opt.gatePoint.x}
                    y={opt.gatePoint.y + (opt.id === 'vip' ? 18 : -11)}
                    textAnchor="middle"
                    fill={isSelected ? '#E8DDC8' : '#B49A76'}
                    fontSize={isSelected ? '9.5' : '8'}
                    fontWeight={isSelected ? '700' : '400'}
                  >
                    {isAr ? opt.labelAr : opt.labelEn}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Contextual Driver / Arrival Note + Primary Action */}
        <div
          data-testid="card-pre-arrival-gate-pass"
          className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1"
        >
          <p className="text-xs text-[#B49A76] leading-relaxed flex-1">
            <strong className="text-[#E8DDC8]">{isAr ? 'ملاحظة الوصول: ' : 'Arrival cue: '}</strong>
            {isAr ? selected.driverAr : selected.driverEn}
          </p>
          <button
            type="button"
            onClick={onContinue}
            data-testid="button-wizard-next-1"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C9A45C] text-[#141719] px-7 py-3.5 text-sm font-bold hover:bg-[#D8B46C] active:scale-[0.98] transition-all shrink-0"
          >
            <span>{isAr ? 'اختيار نمط الرحلة' : 'Choose Your Journey'}</span>
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </div>
  );
}
