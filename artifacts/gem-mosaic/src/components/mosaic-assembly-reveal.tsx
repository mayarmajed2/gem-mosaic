import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { Journey } from '@workspace/api-client-react';
import { VOTING_AVATARS, getAvatarSpec } from '@/lib/visual-voting';
import { useI18n } from '@/lib/i18n';

interface MosaicAssemblyRevealProps {
  journey: Journey | null;
  onEnterJourney: () => void;
}

/**
 * Tangible personalization reveal: animates real visitor mosaic fragments
 * converging into a GEM prism and reveals the actual generated destinations
 * before entering the live companion.
 */
export function MosaicAssemblyReveal({ journey, onEnterJourney }: MosaicAssemblyRevealProps) {
  const { lang } = useI18n();
  const isAr = lang === 'ar';
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!journey) return;
    const timer = setTimeout(onEnterJourney, prefersReducedMotion ? 900 : 2400);
    return () => clearTimeout(timer);
  }, [journey, onEnterJourney, prefersReducedMotion]);

  const members = journey?.members ?? [];
  const previewStops = (journey?.stops ?? []).slice(0, 4);

  return (
    <div
      className="w-full max-w-2xl mx-auto text-center space-y-6 py-8"
      data-testid="mosaic-assembly-reveal"
    >
      {/* Converging Mosaic Prism Fragments */}
      <div className="relative mx-auto w-36 h-36 flex items-center justify-center">
        <svg width="144" height="144" viewBox="0 0 144 144" fill="none" aria-hidden="true">
          <motion.polygon
            points="72,10 132,124 12,124"
            stroke="#C9A45C"
            strokeWidth="1.5"
            fill="rgba(201,164,92,0.06)"
            initial={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          />
          <motion.polygon
            points="72,10 102,67 42,67"
            fill="#C9A45C"
            fillOpacity="0.68"
            stroke="#E8DDC8"
            strokeWidth="0.7"
            initial={prefersReducedMotion ? undefined : { y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.55, delay: 0.1 }}
          />
          <motion.polygon
            points="42,67 72,124 12,124"
            fill="#174A48"
            fillOpacity="0.82"
            stroke="#E8DDC8"
            strokeWidth="0.7"
            initial={prefersReducedMotion ? undefined : { x: -24, y: 16, opacity: 0 }}
            animate={{ x: 0, y: 0, opacity: 1 }}
            transition={{ duration: 0.55, delay: 0.2 }}
          />
          <motion.polygon
            points="102,67 132,124 72,124"
            fill="#59432C"
            fillOpacity="0.86"
            stroke="#E8DDC8"
            strokeWidth="0.7"
            initial={prefersReducedMotion ? undefined : { x: 24, y: 16, opacity: 0 }}
            animate={{ x: 0, y: 0, opacity: 1 }}
            transition={{ duration: 0.55, delay: 0.3 }}
          />
          <motion.polygon
            points="42,67 102,67 72,124"
            fill="#B49A76"
            fillOpacity="0.72"
            stroke="#E8DDC8"
            strokeWidth="0.7"
            initial={prefersReducedMotion ? undefined : { scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.42 }}
          />
        </svg>
      </div>

      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#C9A45C]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>
            {journey
              ? isAr
                ? 'تم تجميع فسيفساء رحلتك'
                : 'Your Museum Mosaic is Assembled'
              : isAr
                ? 'نشكّل رحلتك داخل المتحف...'
                : 'Assembling Your Living Journey…'}
          </span>
        </div>
        <h2 className="font-display text-3xl sm:text-4xl text-[#E8DDC8]">
          {journey
            ? journey.narrativeThread.title
            : isAr
              ? 'ننسج القاعات حول فضولك'
              : 'Weaving galleries around your curiosity'}
        </h2>
      </div>

      {/* Member Fragments (for Group Journeys) */}
      {members.length > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {members.map((m, idx) => {
            const av = getAvatarSpec(VOTING_AVATARS[idx % VOTING_AVATARS.length].id, idx);
            return (
              <motion.span
                key={m.name}
                initial={prefersReducedMotion ? undefined : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 + idx * 0.08 }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#141719] border border-[#C9A45C]/40 px-3 py-1 text-xs text-[#E8DDC8]"
              >
                <span
                  className="h-4 w-4 rounded-full inline-grid place-items-center text-[9px] font-bold"
                  style={{ backgroundColor: av.bg, color: av.text }}
                >
                  {m.name.slice(0, 1).toUpperCase()}
                </span>
                <span>{m.name}</span>
              </motion.span>
            );
          })}
        </div>
      )}

      {/* Gradually Revealed Real Museum Destinations */}
      {previewStops.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
          {previewStops.map((s, idx) => (
            <motion.div
              key={s.stopId}
              initial={prefersReducedMotion ? undefined : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 + idx * 0.12 }}
              className="rounded-2xl bg-[#141719]/90 border border-[#C9A45C]/25 p-3 text-start"
            >
              <div className="font-mono text-[10px] text-[#C9A45C]">0{idx + 1}</div>
              <div className="font-display text-sm text-[#E8DDC8] leading-snug mt-0.5 line-clamp-2">
                {isAr ? s.stop.arabicName || s.stop.name : s.stop.name}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {journey && (
        <div className="pt-2">
          <button
            type="button"
            onClick={onEnterJourney}
            data-testid="button-enter-assembled-journey"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C9A45C] text-[#141719] px-7 py-3.5 text-sm font-bold hover:bg-[#D8B46C] transition-colors"
          >
            <span>{isAr ? 'ادخل إلى رحلتك الآن' : 'Step Into Your Journey'}</span>
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </button>
        </div>
      )}
    </div>
  );
}
