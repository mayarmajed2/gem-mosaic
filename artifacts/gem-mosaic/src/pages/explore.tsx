import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, FlaskConical, Clock, FileText, X, Accessibility, LayoutGrid } from 'lucide-react';
import { useListStops, useListGates, useListSources } from '@workspace/api-client-react';
import type { MuseumStop } from '@workspace/api-client-react';
import { StopImage, ErrorPanel, Pill, SectionTitle, DnaRadar } from '@/components/gem-ui';
import { CATEGORY_BY_ID, MUSEUM_CATEGORIES } from '@/lib/categories';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const TABS = [
  { id: 'Stops', key: 'exp.tabStops' },
  { id: 'Gates & schedule', key: 'exp.tabGates' },
  { id: 'Source registry', key: 'exp.tabSources' },
] as const;

export default function Explore() {
  const { t, lang } = useI18n();
  const isAr = lang === 'ar';
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('Stops');
  const [cat, setCat] = useState<string>(() => {
    if (typeof window === 'undefined') return 'all';
    const param = new URLSearchParams(window.location.search).get('cat');
    return param && CATEGORY_BY_ID.has(param as never) ? param : 'all';
  });
  const [sel, setSel] = useState<MuseumStop | null>(null);
  const stops = useListStops();
  const gates = useListGates();
  const sources = useListSources();

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of stops.data ?? []) {
      map.set(s.category, (map.get(s.category) ?? 0) + 1);
    }
    return map;
  }, [stops.data]);

  const list = (stops.data ?? []).filter((s) => cat === 'all' || s.category === cat);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <SectionTitle eyebrow={t('exp.eyebrow')} title={t('exp.title')} sub={t('exp.sub')} />
      <div className="flex gap-1 rounded-full bg-secondary p-1 w-fit max-w-full overflow-x-auto no-scrollbar border border-border/60">
        {TABS.map((tb) => (
          <button
            key={tb.id}
            onClick={() => setTab(tb.id)}
            data-testid={`tab-${tb.id.split(' ')[0].toLowerCase()}`}
            className={cn(
              'shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all',
              tab === tb.id ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {t(tb.key)}
          </button>
        ))}
      </div>

      <div className="mt-7">
        {tab === 'Stops' && (
          <>
            {/* Rich Categorization Filter Bar with Icons & Live Counts */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 mb-6" data-testid="explore-category-bar">
              <button
                onClick={() => setCat('all')}
                data-testid="filter-all"
                className={cn(
                  'shrink-0 inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs sm:text-sm font-medium transition-all',
                  cat === 'all'
                    ? 'lapis-panel border-transparent shadow-md'
                    : 'bg-card border-card-border hover:border-gold/60 text-foreground'
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5 text-gold" />
                <span>{isAr ? 'الكل' : 'All'}</span>
                <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-mono', cat === 'all' ? 'bg-white/15 text-white' : 'bg-secondary text-muted-foreground')}>
                  {stops.data?.length ?? 14}
                </span>
              </button>

              {MUSEUM_CATEGORIES.map((c) => {
                const Icon = c.icon;
                const n = counts.get(c.id) ?? 0;
                const active = cat === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setCat(c.id)}
                    data-testid={`filter-${c.id}`}
                    className={cn(
                      'shrink-0 inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs sm:text-sm font-medium transition-all',
                      active
                        ? 'lapis-panel border-transparent shadow-md'
                        : 'bg-card border-card-border hover:border-gold/60 text-foreground'
                    )}
                  >
                    <Icon className={cn('h-3.5 w-3.5', active ? 'text-[hsl(39_85%_70%)]' : 'text-gold')} />
                    <span>{isAr ? c.labelAr : c.labelEn}</span>
                    {n > 0 && (
                      <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-mono', active ? 'bg-white/15 text-white' : 'bg-secondary text-muted-foreground')}>
                        {n}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {stops.isError && <ErrorPanel title={t('exp.catalogUnavailable')} onRetry={() => stops.refetch()} />}

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {stops.isLoading && Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-72" />)}
              {list.map((s, i) => {
                const catMeta = CATEGORY_BY_ID.get(s.category as never);
                const CatIcon = catMeta?.icon;
                return (
                  <motion.button
                    key={s.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    onClick={() => setSel(s)}
                    data-testid={`card-stop-${s.id}`}
                    className={cn(
                      'group text-start rounded-3xl overflow-hidden bg-card border border-card-border hover:border-gold/60 hover:shadow-xl transition-all flex flex-col',
                      cat === 'all' && i % 7 === 0 && 'lg:col-span-2'
                    )}
                  >
                    <div className="relative overflow-hidden w-full">
                      <StopImage
                        src={s.imageUrl}
                        alt={s.imageAlt}
                        className="aspect-[16/10] transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
                      {catMeta && (
                        <span className="absolute top-3 start-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/20 px-2.5 py-1 text-[11px] font-medium text-white">
                          {CatIcon && <CatIcon className="h-3 w-3 text-[hsl(39_85%_72%)]" />}
                          {isAr ? catMeta.labelAr : catMeta.labelEn}
                        </span>
                      )}
                      <span className="absolute bottom-2.5 end-3 rounded-full bg-black/55 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-mono text-white/95">
                        {t('exp.minEst', { m: s.estimatedMinutes })}
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex gap-1.5 flex-wrap mb-2">
                        {s.isSignature && <Pill className="bg-lapis text-primary-foreground">{t('exp.signature')}</Pill>}
                        {s.isHiddenGem && <Pill className="bg-nile text-primary-foreground">{t('exp.hiddenGem')}</Pill>}
                        {s.dataStatus === 'verified_zone' ? (
                          <Pill className="bg-nile/10 text-nile">{t('exp.verifiedZone')}</Pill>
                        ) : (
                          <Pill className="bg-terracotta/10 text-terracotta">{t('exp.demoContent')}</Pill>
                        )}
                      </div>
                      <div className="font-display text-xl leading-snug">{isAr ? s.arabicName : s.name}</div>
                      {!isAr && <div className="font-ar text-primary text-base">{s.arabicName}</div>}
                      <p className="text-sm text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">{s.shortDescription}</p>
                      <div className="mt-auto pt-3 text-[11px] text-muted-foreground font-mono flex items-center justify-between">
                        <span className="truncate">{s.zone}</span>
                        <span className="shrink-0 ms-2">{s.floorLevel}</span>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </>
        )}

        {tab === 'Gates & schedule' && (
          <div className="grid lg:grid-cols-[1.5fr_1fr] gap-8">
            <div className="grid sm:grid-cols-2 gap-3">
              {gates.isLoading && Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-32" />)}
              {gates.data?.gates.map((g) => (
                <div key={g.gateNumber} className="rounded-2xl bg-card border border-card-border p-5" data-testid={`card-gate-detail-${g.gateNumber}`}>
                  <div className="flex justify-between items-start"><span className="font-display text-4xl text-primary">{g.gateNumber}</span>{g.sourceVerified ? <Pill className="bg-nile/10 text-nile"><ShieldCheck className="h-3 w-3" /> {t('exp.fromOfficialPdf')}</Pill> : <Pill className="bg-terracotta/10 text-terracotta">{t('exp.unverified')}</Pill>}</div>
                  <div className="font-medium mt-2">{g.label}</div>
                  <p className="text-sm text-muted-foreground mt-1">{g.purpose}</p>
                  <p className="text-xs mt-2"><span className="text-gold">{t('exp.bestFor')}</span> {g.recommendedFor}</p>
                </div>
              ))}
            </div>
            <div>
              <h3 className="font-display text-2xl">{t('exp.schedule')}</h3>
              <ul className="mt-4 space-y-3">
                {gates.data?.dailyHighlights.map((h) => (
                  <li key={h.id} className="rounded-xl bg-card border border-card-border p-4">
                    <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground"><Clock className="h-3 w-3" />{h.timeWindow} · {h.category}</div>
                    <div className="font-medium mt-1">{h.title}</div>
                    <div className="text-sm text-muted-foreground">{h.location}</div>
                    {h.isSimulated && <Pill className="mt-2 bg-terracotta/10 text-terracotta"><FlaskConical className="h-3 w-3" /> {t('exp.demoSchedule')}</Pill>}
                  </li>
                ))}
              </ul>
              {gates.data && <p className="mt-4 text-xs italic text-muted-foreground">{gates.data.dataDisclaimer}</p>}
            </div>
          </div>
        )}

        {tab === 'Source registry' && (
          <div className="space-y-3">
            {sources.isLoading && Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-24" />)}
            {sources.isError && <ErrorPanel title={t('exp.registryUnavailable')} onRetry={() => sources.refetch()} />}
            {sources.data?.map((s) => (
              <div key={s.id} className={cn('rounded-2xl border p-5 grid md:grid-cols-[220px_1fr] gap-4', s.verificationStatus === 'verified' ? 'bg-card border-card-border' : 'bg-terracotta/5 border-terracotta/30 border-dashed')} data-testid={`row-source-${s.id}`}>
                <div>
                  {s.verificationStatus === 'verified' ? <Pill className="bg-nile text-primary-foreground"><ShieldCheck className="h-3 w-3" /> {t('exp.verified')}</Pill> : <Pill className="bg-terracotta text-primary-foreground"><FlaskConical className="h-3 w-3" /> {t('exp.demoSim')}</Pill>}
                  <div className="mt-2 flex items-center gap-1.5 font-mono text-xs break-all"><FileText className="h-3 w-3 shrink-0" />{s.sourceFilename}</div>
                  <div className="text-xs text-muted-foreground mt-1">{s.section}</div>
                </div>
                <div>
                  <p className="text-sm">{s.extractedInfo}</p>
                  <div className="mt-2 flex flex-wrap gap-1">{s.dependentFeatures.map((f) => <span key={f} className="rounded-md bg-secondary px-2 py-0.5 text-[11px]">{f}</span>)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {sel && (
          <motion.div className="fixed inset-0 z-50 bg-[hsl(226_50%_10%/0.5)] grid place-items-end md:place-items-center p-0 md:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSel(null)}>
            <motion.div onClick={(e) => e.stopPropagation()} initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} className="bg-background w-full md:max-w-2xl max-h-[90dvh] overflow-y-auto rounded-t-3xl md:rounded-3xl">
              <div className="relative"><StopImage src={sel.imageUrl} alt={sel.imageAlt} className="aspect-[16/9]" /><button onClick={() => setSel(null)} aria-label={t('exp.close')} data-testid="button-close-stop" className="absolute top-3 end-3 p-2 rounded-full bg-card/90"><X className="h-4 w-4" /></button></div>
              <div className="p-6 grid md:grid-cols-[1fr_180px] gap-6">
                <div>
                  <h2 className="text-3xl font-display">{isAr ? sel.arabicName : sel.name}</h2>
                  {!isAr && <p className="font-ar text-xl text-primary">{sel.arabicName}</p>}
                  <p className="text-xs text-muted-foreground mt-1">{sel.zone} · {sel.floorLevel} · {t('exp.minEst', { m: sel.estimatedMinutes })}</p>
                  <p className="mt-4 leading-relaxed">{sel.shortDescription}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5 text-xs">
                    {sel.accessibility.wheelchairFriendly && <Pill className="bg-secondary"><Accessibility className="h-3 w-3" /> {t('exp.wheelchair')}</Pill>}
                    {sel.accessibility.stepFree && <Pill className="bg-secondary">{t('exp.stepFree')}</Pill>}
                    {sel.accessibility.seatingAvailable && <Pill className="bg-secondary">{t('exp.seating')}</Pill>}
                    {sel.accessibility.quietZone && <Pill className="bg-secondary">{t('exp.quietZone')}</Pill>}
                    {sel.accessibility.audioAvailable && <Pill className="bg-secondary">{t('exp.audio')}</Pill>}
                  </div>
                  <p className="mt-4 text-sm text-muted-foreground"><span className="text-gold">{t('exp.landmark')}</span> {sel.wayfindingLandmark}</p>
                </div>
                <div><div className="eyebrow text-muted-foreground mb-1">{t('exp.stopDna')}</div><DnaRadar size={180} layers={[{ v: sel.vector, color: 'hsl(var(--lapis))' }]} /></div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
