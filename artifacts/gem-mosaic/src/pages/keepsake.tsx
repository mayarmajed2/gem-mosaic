import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'wouter';
import { motion } from 'framer-motion';
import { Copy, Check, Printer, Heart, ArrowLeft } from 'lucide-react';
import QRCode from 'qrcode';
import { useGetJourneyKeepsake, getGetJourneyKeepsakeQueryKey } from '@workspace/api-client-react';
import { DnaRadar, StopImage, ErrorPanel } from '@/components/gem-ui';
import { DIMS } from '@/lib/gem';
import { recordCompletedStops } from '@/lib/returning-visitor';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

function QR({ text }: { text: string }) {
  const { size, modules } = useMemo(() => {
    const payload =
      typeof window !== 'undefined'
        ? `${window.location.origin}${import.meta.env.BASE_URL}discover?chapter2=${encodeURIComponent(text)}`
        : text;
    const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const bits: boolean[] = [];
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        bits.push(Boolean(qr.modules.get(x, y)));
      }
    }
    return { size: count, modules: bits };
  }, [text]);

  return (
    <svg
      viewBox={`-3 -3 ${size + 6} ${size + 6}`}
      className="w-full h-auto rounded-xl border border-card-border bg-[hsl(42_60%_97%)]"
      role="img"
      aria-label={`Scannable QR code for continuation code ${text}`}
    >
      <rect x="-3" y="-3" width={size + 6} height={size + 6} fill="hsl(42 60% 97%)" />
      {modules.map((on, i) => {
        if (!on) return null;
        const x = i % size;
        const y = Math.floor(i / size);
        return <rect key={i} x={x} y={y} width="1.02" height="1.02" fill="hsl(226 60% 16%)" />;
      })}
    </svg>
  );
}

export default function Keepsake() {
  const { id = '' } = useParams<{ id: string }>();
  const { t, dimLabel } = useI18n();
  const q = useGetJourneyKeepsake(id, { query: { enabled: !!id, queryKey: getGetJourneyKeepsakeQueryKey(id) } });
  const [copied, setCopied] = useState(false);
  const [livingMeta, setLivingMeta] = useState<{ lockedTileStopIds: string[]; passedEchoes: { stopId: string; moodTag: string }[] } | null>(null);

  useEffect(() => {
    if (!id) return;
    fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(id)}/living-mosaic`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setLivingMeta({ lockedTileStopIds: d.lockedTileStopIds ?? [], passedEchoes: d.passedEchoes ?? [] });
      })
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!q.data) return;
    recordCompletedStops(
      q.data.discoveredStops.map((s) => s.stopId),
      {
        vector: q.data.evolvedVector,
        title: q.data.visitorTitle,
        chapterTwoCode: q.data.chapterTwoCode,
      },
    );
  }, [q.data]);

  if (q.isLoading) return <div className="mx-auto max-w-4xl px-5 py-10 space-y-4"><div className="skeleton h-16 w-2/3" /><div className="skeleton h-96 rounded-3xl" /></div>;
  if (q.isError || !q.data) return <ErrorPanel title={t('keep.loadingError')} onRetry={() => q.refetch()} />;
  const k = q.data;
  const tiles = k.discoveredStops;
  const copy = () => { navigator.clipboard?.writeText(k.chapterTwoCode); setCopied(true); setTimeout(() => setCopied(false), 1800); };

  return (
    <div className="mx-auto max-w-4xl px-5 py-8">
      <div className="no-print flex justify-between items-center mb-6">
        <Link href={`/journey/${k.journeyId}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground" data-testid="link-back-journey"><ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t('keep.back')}</Link>
        <button onClick={() => window.print()} data-testid="button-print" className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-5 py-2.5 text-sm"><Printer className="h-4 w-4" /> {t('keep.print')}</button>
      </div>

      <motion.article initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] stone border border-card-border shadow-2xl overflow-hidden">
        <header className="lapis-panel p-8 md:p-12 relative overflow-hidden">
          <div className="absolute inset-0 prism-pattern opacity-60" />
          <div className="relative">
            <div className="eyebrow text-[hsl(39_80%_68%)]">{t('keep.eyebrow')}</div>
            <h1 className="text-4xl md:text-6xl font-display mt-3" data-testid="text-visitor-title">{k.visitorTitle}</h1>
            <p className="mt-2 font-display italic text-xl opacity-85">{k.narrativeTitle}</p>
            <p className="mt-4 font-mono text-xs opacity-70">
              {t('keep.stopsDiscovered', { c: k.completionCount, t: k.totalStops })} · {new Date(k.generatedAt).toLocaleDateString()}
              {livingMeta && (livingMeta.lockedTileStopIds.length > 0 || livingMeta.passedEchoes.length > 0)
                ? ` · ✨ ${livingMeta.lockedTileStopIds.length} Tiles Locked · 🔥 ${livingMeta.passedEchoes.length} Echoes Passed`
                : ''}
            </p>
          </div>
        </header>

        <section className="p-4 md:p-6">
          {tiles.length === 0 ? (
            <div className="text-center py-14 text-muted-foreground"><p className="font-display text-2xl text-foreground">{t('keep.openMosaicTitle')}</p><p className="text-sm mt-1">{t('keep.openMosaicSub')}</p></div>
          ) : (
            <div className="grid grid-cols-3 md:grid-cols-4 auto-rows-[110px] md:auto-rows-[140px] gap-2">
              {tiles.map((tl, i) => {
                const isIlluminated = Boolean(livingMeta?.lockedTileStopIds.includes(tl.stopId));
                return (
                <motion.div
                  key={tl.stopId}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ scale: 1.03, y: -3 }}
                  transition={{ delay: i * 0.06, type: 'spring', stiffness: 240, damping: 20 }}
                  className={cn(
                    'relative rounded-xl overflow-hidden cursor-pointer',
                    (i % 5 === 0) && 'col-span-2 row-span-2',
                    isIlluminated && 'shimmer-sweep ring-2 ring-[hsl(39_85%_60%)] shadow-[0_0_24px_hsl(39_85%_60%/0.4)]'
                  )}
                  data-testid={`tile-stop-${tl.stopId}`}
                >
                  <StopImage src={tl.imageUrl} alt={tl.name} className="absolute inset-0" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[hsl(226_60%_10%/0.8)] to-transparent" />
                  <div className="absolute bottom-0 p-2.5 text-[hsl(42_60%_96%)]">
                    <div className="text-sm font-display leading-tight">{tl.name}</div>
                    <div className="text-[10px] opacity-75">{tl.zone}</div>
                  </div>
                  {isIlluminated && (
                    <span className="absolute top-2 start-2 rounded-full bg-[hsl(39_85%_60%)] text-[hsl(226_55%_12%)] px-2 py-0.5 text-[9px] font-mono font-bold">
                      ✨ LOCKED
                    </span>
                  )}
                  {tl.fascinated && <Heart className="absolute top-2 end-2 h-4 w-4 text-[hsl(39_80%_65%)] fill-current" />}
                </motion.div>
                );
              })}
              {/* Atmospheric Unfinished Tile Teaser for Next Visit */}
              <div
                data-testid="tile-unfinished-teaser"
                className="relative rounded-xl border border-dashed border-[#D4AF37]/45 bg-[#101624]/80 p-3 flex flex-col items-center justify-center text-center gap-1"
              >
                <span className="text-lg">🔒</span>
                <div className="font-display text-xs text-[#F2D06B]">{t('lm.unfinishedTile')}</div>
                <div className="text-[10px] text-muted-foreground">{t('lm.unfinishedTileSub')}</div>
              </div>
            </div>
          )}
        </section>

        <section className="grid md:grid-cols-2 gap-6 p-6 md:p-10 border-t border-border">
          <div>
            <div className="eyebrow text-gold">{t('keep.beforeAfter')}</div>
            <div className="max-w-xs mx-auto mt-2"><DnaRadar layers={[{ v: k.initialVector, color: 'hsl(var(--muted-foreground))', dashed: true, fill: 0.05 }, { v: k.evolvedVector, color: 'hsl(var(--terracotta))', fill: 0.25 }]} /></div>
            <div className="flex justify-center gap-4 text-xs text-muted-foreground"><span>- - {t('keep.arrived')}</span><span className="text-terracotta">{t('keep.leftAs')}</span></div>
          </div>
          <div>
            <div className="eyebrow text-gold">{t('keep.sparked')}</div>
            <div className="mt-3 flex flex-wrap gap-2">{k.sparkedInterests.length ? k.sparkedInterests.map((s) => <span key={s} className="rounded-full bg-gold/15 border border-gold/40 px-3 py-1 text-sm">{s}</span>) : <span className="text-sm text-muted-foreground">{t('keep.steady')}</span>}</div>
            <ul className="mt-5 space-y-1 text-xs">
              {DIMS.map((d) => { const diff = Math.round((k.evolvedVector[d.key] - k.initialVector[d.key]) * 100); return <li key={d.key} className="flex justify-between"><span>{dimLabel(d.key)}</span><span className={cn('font-mono', diff > 0 ? 'text-nile' : diff < 0 ? 'text-terracotta' : 'text-muted-foreground')}>{diff > 0 ? '+' : ''}{diff}</span></li>; })}
            </ul>
          </div>
        </section>

        <section className="grid grid-cols-[120px_1fr] md:grid-cols-[160px_1fr] gap-6 items-center p-6 md:p-10 bg-secondary/60 border-t border-border">
          <QR text={k.chapterTwoCode} />
          <div>
            <div className="eyebrow text-gold">{t('keep.ch2Awaits')}</div>
            <p className="font-display text-lg md:text-xl mt-1">{k.chapterTwoTeaser}</p>
            <div className="mt-3 flex items-center gap-2">
              <code className="font-mono text-lg tracking-widest bg-card px-3 py-1.5 rounded-lg border border-card-border" data-testid="text-chapter-code">{k.chapterTwoCode}</code>
              <button onClick={copy} className="no-print p-2 rounded-full border border-border" aria-label={t('keep.copyCode')} data-testid="button-copy-code">{copied ? <Check className="h-4 w-4 text-nile" /> : <Copy className="h-4 w-4" />}</button>
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">{t('keep.privacyNote')}</p>
          </div>
        </section>
      </motion.article>
    </div>
  );
}
