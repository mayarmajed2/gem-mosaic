import { useState, type ReactNode } from 'react';
import { useLocation, Link } from 'wouter';
import { motion } from 'framer-motion';
import { Accessibility, Footprints, Headphones, Ear, Baby, Coffee, ArrowRight, Loader2 } from 'lucide-react';
import { useListGates, useGenerateJourney } from '@workspace/api-client-react';
import type { AccessibilityPreferences } from '@workspace/api-client-react';
import { getSession, NEUTRAL, MEMBER_COLORS, cacheJourney } from '@/lib/gem';
import { useI18n } from '@/lib/i18n';
import { fadeUp } from '@/components/gem-ui';
import { cn } from '@/lib/utils';

const ACC: { key: keyof AccessibilityPreferences; icon: typeof Accessibility }[] = [
  { key: 'wheelchairFriendly', icon: Accessibility },
  { key: 'avoidStairs', icon: Footprints },
  { key: 'audioFirst', icon: Headphones },
  { key: 'sensoryFriendly', icon: Ear },
  { key: 'childFriendly', icon: Baby },
];

export default function Plan() {
  const [, nav] = useLocation();
  const { t } = useI18n();
  const session = getSession();
  const members = session.members.length ? session.members : [{ name: 'You', ageGroup: 'adult' as const, profileId: null, vector: NEUTRAL, title: 'Open-Minded Wanderer' }];
  const gates = useListGates();
  const gen = useGenerateJourney();
  const [minutes, setMinutes] = useState(150);
  const [gate, setGate] = useState('');
  const [visits, setVisits] = useState(session.chapterCode ? 1 : 0);
  const [acc, setAcc] = useState<AccessibilityPreferences>({ wheelchairFriendly: false, avoidStairs: false, audioFirst: false, sensoryFriendly: false, childFriendly: members.some((m) => m.ageGroup === 'child') });
  const [dining, setDining] = useState(true);
  const chosenGate = gate || gates.data?.gates[0]?.gateNumber || '1';

  const submit = () => {
    gen.mutate({ data: { mode: session.mode === 'group' && members.length > 1 ? 'group' : 'solo', members, availableMinutes: minutes, entryGate: chosenGate, previousVisits: visits, accessibility: acc, includeDining: dining, chapterTwoFromCode: session.chapterCode ?? null } }, {
      onSuccess: (j) => { cacheJourney(j); nav(`/journey/${j.id}`); },
    });
  };

  const h = Math.floor(minutes / 60), m = minutes % 60;

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <motion.div initial="hidden" animate="show">
        <motion.div variants={fadeUp} className="eyebrow text-gold">{t('plan.eyebrow')}</motion.div>
        <motion.h1 variants={fadeUp} custom={1} className="text-4xl md:text-5xl font-display mt-2">{t('plan.title')}</motion.h1>
        <motion.div variants={fadeUp} custom={2} className="mt-4 flex flex-wrap gap-2">
          {members.map((mb, i) => (
            <span key={i} className="inline-flex items-center gap-2 rounded-full bg-card border border-card-border ps-1 pe-3 py-1 text-sm" data-testid={`chip-member-${i}`}>
              <span className="h-6 w-6 rounded-full text-[11px] grid place-items-center text-white" style={{ background: MEMBER_COLORS[i % MEMBER_COLORS.length] }}>{mb.name[0]}</span>{mb.name} · <span className="text-muted-foreground">{mb.title}</span>
            </span>
          ))}
          {!session.members.length && <Link href="/discover" className="text-sm text-primary underline underline-offset-4" data-testid="link-do-dna">{t('plan.buildDnaFirst')}</Link>}
          {session.chapterCode && <span className="rounded-full bg-gold/15 text-sm px-3 py-1 font-mono">{t('home.ch2')} · {session.chapterCode}</span>}
        </motion.div>
      </motion.div>

      <div className="mt-10 space-y-8">
        <Block n="01" title={t('plan.q1')}>
          <div className="font-display text-5xl text-primary" data-testid="text-minutes">{h}h{m ? ` ${m}m` : ''}</div>
          <input type="range" min={60} max={360} step={15} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} data-testid="slider-minutes" className="mt-4 w-full accent-[hsl(var(--lapis))]" />
          <div className="flex justify-between text-xs font-mono text-muted-foreground"><span>1h</span><span>6h</span></div>
        </Block>

        <Block n="02" title={t('plan.q2')}>
          {gates.isLoading ? <div className="skeleton h-28" /> : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {gates.data?.gates.map((g) => (
                <button key={g.gateNumber} onClick={() => setGate(g.gateNumber)} data-testid={`button-gate-${g.gateNumber}`}
                  className={cn('text-start rounded-xl border p-3 transition-all active:scale-95', chosenGate === g.gateNumber ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-card-border bg-card')}>
                  <div className="font-display text-lg">{g.gateNumber}</div>
                  <div className="text-xs text-muted-foreground line-clamp-2">{g.label}</div>
                </button>
              ))}
            </div>
          )}
        </Block>

        <Block n="03" title={t('plan.q3')}>
          <div className="grid grid-cols-2 gap-2">
            {[[t('plan.firstTime'), 0], [t('plan.returning'), Math.max(1, visits)]].map(([l, v]) => (
              <button key={l as string} onClick={() => setVisits(v as number)} data-testid={`button-visit-${v === 0 ? 'first' : 'returning'}`}
                className={cn('rounded-xl border py-3.5 font-medium transition-all', (visits === 0) === (v === 0) ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-card-border')}>{l}</button>
            ))}
          </div>
        </Block>

        <Block n="04" title={t('plan.q4')}>
          <div className="grid sm:grid-cols-2 gap-2">
            {ACC.map((a) => (
              <button key={a.key} aria-pressed={acc[a.key]} onClick={() => setAcc((s) => ({ ...s, [a.key]: !s[a.key] }))} data-testid={`toggle-${a.key}`}
                className={cn('flex items-center gap-3 rounded-xl border p-3.5 text-start transition-all active:scale-[0.98]', acc[a.key] ? 'bg-nile text-primary-foreground border-nile' : 'bg-card border-card-border')}>
                <a.icon className="h-5 w-5 shrink-0" />{t(`acc.${a.key}`)}
              </button>
            ))}
          </div>
        </Block>

        <Block n="05" title={t('plan.q5')}>
          <button aria-pressed={dining} onClick={() => setDining((d) => !d)} data-testid="toggle-dining"
            className={cn('flex items-center gap-3 rounded-xl border p-4 w-full transition-all', dining ? 'bg-gold/15 border-gold' : 'bg-card border-card-border')}>
            <Coffee className="h-5 w-5 text-terracotta shrink-0" /><span className="flex-1 text-start">{dining ? t('plan.diningYes') : t('plan.diningNo')}</span>
            <span className={cn('h-6 w-11 rounded-full p-0.5 transition-colors', dining ? 'bg-gold' : 'bg-muted')}><span className={cn('block h-5 w-5 rounded-full bg-card transition-transform', dining && 'translate-x-5 rtl:-translate-x-5')} /></span>
          </button>
        </Block>
      </div>

      {gen.isError && <p className="mt-6 text-sm text-destructive">We couldn't draw that route. Please try again.</p>}
      <button onClick={submit} disabled={gen.isPending} data-testid="button-generate-journey"
        className="mt-10 w-full rounded-full lapis-panel py-5 text-lg font-display inline-flex items-center justify-center gap-3 shadow-xl active:scale-[0.99] transition-transform disabled:opacity-70">
        {gen.isPending ? <><Loader2 className="h-5 w-5 animate-spin" /> {t('plan.weaving')}</> : <>{t('plan.draw')} <ArrowRight className="h-5 w-5 rtl:rotate-180" /></>}
      </button>
    </div>
  );
}

function Block({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <motion.section initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp} className="rounded-3xl bg-card/70 border border-card-border p-5 md:p-6">
      <div className="flex items-baseline gap-3 mb-4"><span className="font-mono text-xs text-gold">{n}</span><h2 className="text-xl font-display">{title}</h2></div>
      {children}
    </motion.section>
  );
}
