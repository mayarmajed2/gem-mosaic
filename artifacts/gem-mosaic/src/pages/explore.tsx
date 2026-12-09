import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, FlaskConical, Clock, FileText, X, Accessibility } from 'lucide-react';
import { useListStops, useListGates, useListSources } from '@workspace/api-client-react';
import type { MuseumStop } from '@workspace/api-client-react';
import { StopImage, ErrorPanel, Pill, SectionTitle, DnaRadar } from '@/components/gem-ui';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const TABS = [
  { id: 'Stops', key: 'exp.tabStops' },
  { id: 'Gates & schedule', key: 'exp.tabGates' },
  { id: 'Source registry', key: 'exp.tabSources' },
] as const;

export default function Explore() {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('Stops');
  const [cat, setCat] = useState('all');
  const [sel, setSel] = useState<MuseumStop | null>(null);
  const stops = useListStops();
  const gates = useListGates();
  const sources = useListSources();
  const cats = ['all', ...Array.from(new Set((stops.data ?? []).map((s) => s.category)))];
  const list = (stops.data ?? []).filter((s) => cat === 'all' || s.category === cat);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <SectionTitle eyebrow={t('exp.eyebrow')} title={t('exp.title')} sub={t('exp.sub')} />
      <div className="flex gap-1 rounded-full bg-secondary p-1 w-fit max-w-full overflow-x-auto no-scrollbar">
        {TABS.map((tb) => <button key={tb.id} onClick={() => setTab(tb.id)} data-testid={`tab-${tb.id.split(' ')[0].toLowerCase()}`} className={cn('shrink-0 px-4 py-2 rounded-full text-sm', tab === tb.id ? 'bg-card shadow-sm' : 'text-muted-foreground')}>{t(tb.key)}</button>)}
      </div>

      <div className="mt-8">
        {tab === 'Stops' && (
          <>
            <div className="flex gap-2 overflow-x-auto no-scrollbar mb-5">{cats.map((c) => <button key={c} onClick={() => setCat(c)} data-testid={`filter-${c}`} className={cn('shrink-0 capitalize rounded-full border px-3 py-1 text-sm', cat === c ? 'bg-primary text-primary-foreground border-primary' : 'border-border')}>{c}</button>)}</div>
            {stops.isError && <ErrorPanel title="Catalog unavailable" onRetry={() => stops.refetch()} />}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {stops.isLoading && Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-72" />)}
              {list.map((s, i) => (
                <motion.button key={s.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} onClick={() => setSel(s)} data-testid={`card-stop-${s.id}`}
                  className={cn('text-left rounded-2xl overflow-hidden bg-card border border-card-border hover:shadow-lg transition-shadow', i % 7 === 0 && 'lg:col-span-2')}>
                  <StopImage src={s.imageUrl} alt={s.imageAlt} className="aspect-[16/10]" />
                  <div className="p-4">
                    <div className="flex gap-1 flex-wrap mb-2">
                      {s.isSignature && <Pill className="bg-lapis text-primary-foreground">Signature</Pill>}
                      {s.isHiddenGem && <Pill className="bg-nile text-primary-foreground">Hidden gem</Pill>}
                      {s.dataStatus === 'verified_zone' ? <Pill className="bg-nile/10 text-nile">Verified zone</Pill> : <Pill className="bg-terracotta/10 text-terracotta">Demo content</Pill>}
                    </div>
                    <div className="font-display text-xl">{lang === 'ar' ? s.arabicName : s.name}</div>
                    {lang !== 'ar' && <div className="font-ar text-primary">{s.arabicName}</div>}
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{s.shortDescription}</p>
                  </div>
                </motion.button>
              ))}
            </div>
          </>
        )}

        {tab === 'Gates & schedule' && (
          <div className="grid lg:grid-cols-[1.5fr_1fr] gap-8">
            <div className="grid sm:grid-cols-2 gap-3">
              {gates.isLoading && Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-32" />)}
              {gates.data?.gates.map((g) => (
                <div key={g.gateNumber} className="rounded-2xl bg-card border border-card-border p-5" data-testid={`card-gate-detail-${g.gateNumber}`}>
                  <div className="flex justify-between items-start"><span className="font-display text-4xl text-primary">{g.gateNumber}</span>{g.sourceVerified ? <Pill className="bg-nile/10 text-nile"><ShieldCheck className="h-3 w-3" /> From official PDF</Pill> : <Pill className="bg-terracotta/10 text-terracotta">Unverified</Pill>}</div>
                  <div className="font-medium mt-2">{g.label}</div>
                  <p className="text-sm text-muted-foreground mt-1">{g.purpose}</p>
                  <p className="text-xs mt-2"><span className="text-gold">Best for:</span> {g.recommendedFor}</p>
                </div>
              ))}
            </div>
            <div>
              <h3 className="font-display text-2xl">Today's schedule</h3>
              <ul className="mt-4 space-y-3">
                {gates.data?.dailyHighlights.map((h) => (
                  <li key={h.id} className="rounded-xl bg-card border border-card-border p-4">
                    <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground"><Clock className="h-3 w-3" />{h.timeWindow} · {h.category}</div>
                    <div className="font-medium mt-1">{h.title}</div>
                    <div className="text-sm text-muted-foreground">{h.location}</div>
                    {h.isSimulated && <Pill className="mt-2 bg-terracotta/10 text-terracotta"><FlaskConical className="h-3 w-3" /> Demonstration schedule</Pill>}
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
            {sources.isError && <ErrorPanel title="Registry unavailable" onRetry={() => sources.refetch()} />}
            {sources.data?.map((s) => (
              <div key={s.id} className={cn('rounded-2xl border p-5 grid md:grid-cols-[220px_1fr] gap-4', s.verificationStatus === 'verified' ? 'bg-card border-card-border' : 'bg-terracotta/5 border-terracotta/30 border-dashed')} data-testid={`row-source-${s.id}`}>
                <div>
                  {s.verificationStatus === 'verified' ? <Pill className="bg-nile text-primary-foreground"><ShieldCheck className="h-3 w-3" /> Verified</Pill> : <Pill className="bg-terracotta text-primary-foreground"><FlaskConical className="h-3 w-3" /> Demonstration / simulated</Pill>}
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
              <div className="relative"><StopImage src={sel.imageUrl} alt={sel.imageAlt} className="aspect-[16/9]" /><button onClick={() => setSel(null)} aria-label="Close" data-testid="button-close-stop" className="absolute top-3 right-3 p-2 rounded-full bg-card/90"><X className="h-4 w-4" /></button></div>
              <div className="p-6 grid md:grid-cols-[1fr_180px] gap-6">
                <div>
                  <h2 className="text-3xl font-display">{sel.name}</h2>
                  <p className="font-ar text-xl text-primary">{sel.arabicName}</p>
                  <p className="text-xs text-muted-foreground mt-1">{sel.zone} · {sel.floorLevel} · ~{sel.estimatedMinutes} min</p>
                  <p className="mt-4">{sel.shortDescription}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5 text-xs">
                    {sel.accessibility.wheelchairFriendly && <Pill className="bg-secondary"><Accessibility className="h-3 w-3" /> Wheelchair</Pill>}
                    {sel.accessibility.stepFree && <Pill className="bg-secondary">Step-free</Pill>}
                    {sel.accessibility.seatingAvailable && <Pill className="bg-secondary">Seating</Pill>}
                    {sel.accessibility.quietZone && <Pill className="bg-secondary">Quiet zone</Pill>}
                    {sel.accessibility.audioAvailable && <Pill className="bg-secondary">Audio</Pill>}
                  </div>
                  <p className="mt-4 text-sm text-muted-foreground"><span className="text-gold">Landmark:</span> {sel.wayfindingLandmark}</p>
                </div>
                <div><div className="eyebrow text-muted-foreground mb-1">Stop DNA</div><DnaRadar size={180} layers={[{ v: sel.vector, color: 'hsl(var(--lapis))' }]} /></div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
