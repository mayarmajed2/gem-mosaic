import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Info } from 'lucide-react';
import { useGetAnalyticsSummary } from '@workspace/api-client-react';
import { useI18n } from '@/lib/i18n';
import { ErrorPanel, SectionTitle, fadeUp } from '@/components/gem-ui';

const PAL = ['hsl(224 64% 32%)', 'hsl(39 74% 47%)', 'hsl(14 60% 47%)', 'hsl(178 38% 34%)', 'hsl(280 26% 42%)', 'hsl(36 40% 60%)'];

export default function Insights() {
  const { t } = useI18n();
  const q = useGetAnalyticsSummary();
  if (q.isLoading) return <div className="mx-auto max-w-6xl px-5 py-10 grid md:grid-cols-4 gap-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-32" />)}</div>;
  if (q.isError || !q.data) return <ErrorPanel title={t('ins.unavailable')} onRetry={() => q.refetch()} />;
  const a = q.data as typeof q.data & {
    livingMosaicOps?: {
      peakQueueDeflectionPercent: number;
      detoursOffered: number;
      detoursAccepted: number;
      detourAcceptanceRate: number;
      avgMinutesSavedPerDetour: number;
      minutesSavedTotal: number;
      commercialRedirections: number;
      workshopsBridged?: number;
      diningCommercialBridged?: number;
      heritageToWorkshopsPct?: number;
      heritageToDiningCraftsPct?: number;
      queueHoursConverted?: number;
      tilesLocked: number;
      echoesPassed: number;
      dnaMutationsTriggered: number;
      eyesUpEngagementRate: number;
    };
  };
  const ops = a.livingMosaicOps;
  const harmony = a.avgFairnessHarmony <= 1 ? a.avgFairnessHarmony * 100 : a.avgFairnessHarmony;
  const soloPct = a.totalJourneys ? (a.soloCount / a.totalJourneys) * 100 : 0;
  const stats = [
    [t('ins.journeysWoven'), a.totalJourneys.toLocaleString()],
    [t('ins.solo'), a.soloCount.toLocaleString()],
    [t('ins.groups'), a.groupCount.toLocaleString()],
    [t('ins.avgHarmony'), harmony.toFixed(1)],
  ];
  const engagement = [...a.stopEngagement].sort((x, y) => y.fascinationRate - x.fascinationRate);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <SectionTitle eyebrow={t('ins.eyebrow')} title={t('ins.title')} sub={t('ins.sub')} />
      <div className="rounded-2xl bg-gold/10 border border-gold/40 p-4 flex gap-3 text-sm mb-8" data-testid="text-data-disclaimer"><Info className="h-4 w-4 text-gold shrink-0 mt-0.5" />{a.dataDisclaimer}</div>

      {ops && (
        <section className="mb-8 rounded-3xl lapis-panel p-6 space-y-4 border border-[hsl(39_80%_60%/0.35)]" data-testid="panel-living-mosaic-ops">
          <div className="eyebrow text-[hsl(39_85%_72%)]">{t('lm.opsTitle')}</div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
              <div className="text-[11px] text-white/75">Peak Queue Deflection</div>
              <div className="font-display text-3xl text-[hsl(39_85%_72%)] mt-1">{ops.peakQueueDeflectionPercent}%</div>
              <div className="text-[10px] text-white/65 mt-0.5">{ops.detoursAccepted}/{ops.detoursOffered} detours accepted</div>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
              <div className="text-[11px] text-white/75">Detour Acceptance & Saved</div>
              <div className="font-display text-3xl text-white mt-1">{ops.detourAcceptanceRate}%</div>
              <div className="text-[10px] text-white/65 mt-0.5">Avg {ops.avgMinutesSavedPerDetour} min saved/visitor</div>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
              <div className="text-[11px] text-white/75">Commercial & Amenity Uplift</div>
              <div className="font-display text-3xl text-white mt-1">+{ops.commercialRedirections}</div>
              <div className="text-[10px] text-white/65 mt-0.5">Cafés, Giza dining & HoloLens</div>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
              <div className="text-[11px] text-white/75">Eyes-Up Engagement</div>
              <div className="font-display text-3xl text-[hsl(39_85%_72%)] mt-1">{ops.eyesUpEngagementRate}%</div>
              <div className="text-[10px] text-white/65 mt-0.5">{ops.tilesLocked} tiles · {ops.echoesPassed} echoes</div>
            </div>
          </div>

          {/* 3-RING CULTURAL & COMMERCIAL UPLIFT (LEGACY SUSTAINABILITY KPIs) */}
          <div className="pt-3 border-t border-white/15 space-y-2.5" data-testid="panel-three-ring-uplift">
            <div className="eyebrow text-[#FFB37A]">{t('prism.threeRingUpliftTitle')}</div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="rounded-2xl bg-[#E87722]/15 border border-[#E87722]/40 p-4">
                <div className="text-[11px] text-[#F6F1E7]/80">{t('prism.upliftWorkshops')}</div>
                <div className="font-display text-3xl text-[#FFB37A] mt-1">{ops.heritageToWorkshopsPct ?? 39}%</div>
                <div className="text-[10px] text-[#F6F1E7]/65 mt-0.5">
                  {ops.workshopsBridged ?? 9} bridged to Learning Studios & STEM
                </div>
              </div>
              <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/40 p-4">
                <div className="text-[11px] text-[#F6F1E7]/80">{t('prism.upliftDiningCrafts')}</div>
                <div className="font-display text-3xl text-emerald-300 mt-1">{ops.heritageToDiningCraftsPct ?? 54}%</div>
                <div className="text-[10px] text-[#F6F1E7]/65 mt-0.5">
                  {ops.diningCommercialBridged ?? 7} bridged to Fine Dining, CCB & HoloLens
                </div>
              </div>
              <div className="rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 p-4">
                <div className="text-[11px] text-[#F6F1E7]/80">{t('prism.upliftQueueHours')}</div>
                <div className="font-display text-3xl text-[#F2D06B] mt-1">{ops.queueHoursConverted ?? 3.3}h</div>
                <div className="text-[10px] text-[#F6F1E7]/65 mt-0.5">
                  {ops.minutesSavedTotal} min converted from queues into active revenue
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map(([l, v], i) => (
          <motion.div key={l} initial="hidden" animate="show" variants={fadeUp} custom={i} className={i === 0 ? 'lapis-panel rounded-2xl p-5' : 'rounded-2xl bg-card border border-card-border p-5'} data-testid={`stat-${i}`}>
            <div className={i === 0 ? 'eyebrow opacity-70' : 'eyebrow text-muted-foreground'}>{l}</div>
            <div className="font-display text-4xl mt-2">{v}</div>
          </motion.div>
        ))}
      </div>

      <div className="mt-4 rounded-2xl bg-card border border-card-border p-5">
        <div className="flex justify-between text-sm"><span>{t('ins.solo')} {soloPct.toFixed(1)}%</span><span>{t('ins.groups')} {(100 - soloPct).toFixed(1)}%</span></div>
        <div className="mt-2 h-3 rounded-full bg-terracotta overflow-hidden"><motion.div className="h-full bg-lapis origin-left rtl:origin-right" initial={{ scaleX: 0 }} animate={{ scaleX: soloPct / 100 }} transition={{ duration: 1 }} /></div>
      </div>

      <div className="mt-6 grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-card border border-card-border p-5">
          <h3 className="font-display text-xl mb-4">{t('ins.topArchetypes')}</h3>
          {a.topArchetypes.length === 0 ? <p className="text-sm text-muted-foreground">{t('ins.noArchetypes')}</p> : (
            <ul className="space-y-3">
              {a.topArchetypes.map((at, i) => { const max = a.topArchetypes[0].count || 1; return (
                <li key={at.title}><div className="flex justify-between text-sm"><span>{at.title}</span><span className="font-mono">{at.count}</span></div>
                  <div className="h-2 bg-muted rounded-full mt-1 overflow-hidden"><motion.div className="h-full origin-left rtl:origin-right rounded-full" style={{ background: PAL[i % 6] }} initial={{ scaleX: 0 }} animate={{ scaleX: at.count / max }} /></div></li>
              ); })}
            </ul>
          )}
        </div>
        <div className="rounded-2xl bg-card border border-card-border p-5">
          <h3 className="font-display text-xl mb-4">{t('ins.whyReplan')}</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={a.replanTriggers.map((r) => ({ ...r, trigger: r.trigger.replace(/_/g, ' ') }))}>
                <XAxis dataKey="trigger" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={30} />
                <Tooltip cursor={{ fill: 'hsl(var(--secondary))' }} contentStyle={{ borderRadius: 12, border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))' }} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>{a.replanTriggers.map((_, i) => <Cell key={i} fill={PAL[i % 6]} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-2xl bg-card border border-card-border overflow-hidden">
        <h3 className="font-display text-xl p-5 pb-2">{t('ins.fascinationRates')}</h3>
        <table className="w-full text-sm">
          <thead><tr className="text-start eyebrow text-muted-foreground"><th className="p-3 ps-5 font-normal">{t('ins.colStop')}</th><th className="p-3 font-normal hidden sm:table-cell">{t('ins.colZone')}</th><th className="p-3 font-normal text-end">{t('ins.colVisits')}</th><th className="p-3 pe-5 font-normal w-40">{t('ins.colFascination')}</th></tr></thead>
          <tbody>
            {engagement.map((s) => { const r = s.fascinationRate <= 1 ? s.fascinationRate * 100 : s.fascinationRate; return (
              <tr key={s.stopId} className="border-t border-border" data-testid={`row-engagement-${s.stopId}`}>
                <td className="p-3 ps-5 font-medium">{s.name}</td><td className="p-3 text-muted-foreground hidden sm:table-cell">{s.zone}</td><td className="p-3 text-end font-mono">{s.visits}</td>
                <td className="p-3 pe-5"><div className="flex items-center gap-2"><div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden"><div className="h-full bg-gold" style={{ width: `${r}%` }} /></div><span className="font-mono text-xs w-10 text-end">{r.toFixed(1)}%</span></div></td>
              </tr>
            ); })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
