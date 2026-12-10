import { useState, type ReactNode } from 'react';
import { useLocation, Link } from 'wouter';
import { motion } from 'framer-motion';
import {
  Accessibility,
  Footprints,
  Headphones,
  Ear,
  Baby,
  Coffee,
  ArrowRight,
  Loader2,
  Armchair,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { useListGates, useGenerateJourney } from '@workspace/api-client-react';
import type { VisitMode } from '@workspace/api-client-react';
import { getSession, NEUTRAL, MEMBER_COLORS, cacheJourney, setSession } from '@/lib/gem';
import { resolveFrontendGate } from '@/lib/accessGates';
import { loadVisitorHistory } from '@/lib/returning-visitor';
import { VISITOR_SEGMENTS, VISITOR_SEGMENT_BY_ID, type VisitorSegment } from '@/lib/visitorSegments';
import { useI18n } from '@/lib/i18n';
import { useComfort } from '@/lib/comfort';
import { DURATION_PRESETS, VISIT_MODES, groupOptionToCompanionType } from '@/lib/visit-modes';
function formatDurationLabel(
  minutes: number,
  t: (k: string, vars?: Record<string, string | number>) => string,
) {
  if (minutes < 60) return t('onb.minutesShort', { m: minutes });
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? t('onb.hoursOnly', { h }) : t('onb.hoursMinutes', { h, m });
}
import { fadeUp } from '@/components/gem-ui';
import { cn } from '@/lib/utils';

export default function Plan() {
  const [, nav] = useLocation();
  const { t, lang } = useI18n();
  const isAr = lang === 'ar';
  const { prefs, updatePrefs, togglePref, accessibilityPayload, setDrawerOpen } = useComfort();
  const session = getSession();
  const initialSeg = session.visitorSegmentId
    ? VISITOR_SEGMENT_BY_ID.get(session.visitorSegmentId) ?? null
    : null;

  const [segmentId, setSegmentId] = useState<string | null>(initialSeg?.id ?? null);
  const activeSegment: VisitorSegment | null = segmentId
    ? VISITOR_SEGMENT_BY_ID.get(segmentId) ?? null
    : null;

  const members = session.members.length
    ? session.members
    : [
        {
          name: t('disc.youLabel'),
          ageGroup: 'adult' as const,
          profileId: null,
          vector: activeSegment?.starterVector ?? NEUTRAL,
          title: activeSegment?.starterTitle ?? 'Balanced Explorer',
        },
      ];
  const gates = useListGates();
  const gen = useGenerateJourney();
  const [minutes, setMinutes] = useState(
    session.availableMinutes ?? initialSeg?.recommendedMinutes ?? 150,
  );
  const [gate, setGate] = useState(session.entryGate ?? '');
  const [visits, setVisits] = useState(
    session.chapterCode ? 1 : (session.previousVisits ?? 0),
  );
  const [visitMode, setVisitMode] = useState<VisitMode>(
    session.visitMode ??
      initialSeg?.visitMode ??
      (session.chapterCode ? 'returning_visitor' : 'first_time_highlights'),
  );
  const [dining, setDining] = useState(
    session.includeDining ?? initialSeg?.includeDining ?? true,
  );
  const localHistory = loadVisitorHistory();
  const historyStopIds = Array.from(
    new Set([...(session.completedStopIds ?? []), ...(localHistory?.completedStopIds ?? [])]),
  );
  const [avoidCompleted, setAvoidCompleted] = useState(
    historyStopIds.length > 0 && (visits > 0 || Boolean(session.completedStopIds?.length)),
  );
  const chosenGate = gate || gates.data?.gates[0]?.gateNumber || '1';

  const applySegment = (seg: VisitorSegment) => {
    setSegmentId(seg.id);
    setMinutes(seg.recommendedMinutes);
    setVisitMode(seg.visitMode);
    setDining(seg.includeDining);
    updatePrefs({
      wheelchairFriendly: seg.accessibility.wheelchairFriendly,
      avoidStairs: seg.accessibility.avoidStairs,
      stepFreeRequired: seg.accessibility.wheelchairFriendly || seg.accessibility.avoidStairs,
      audioFirst: seg.accessibility.audioFirst,
      sensoryFriendly: seg.accessibility.sensoryFriendly,
      childFriendly: seg.accessibility.childFriendly,
      walkingPace: seg.walkingPace,
      restPreference: seg.restPreference,
      defaultContentDepth: seg.contentDepth,
    });
    setSession({
      ...session,
      visitorSegmentId: seg.id,
      availableMinutes: seg.recommendedMinutes,
      visitMode: seg.visitMode,
      includeDining: seg.includeDining,
    });
  };

  const submit = () => {
    const mode = session.mode === 'group' && members.length > 1 ? 'group' : 'solo';
    setSession({
      ...session,
      mode,
      members,
      availableMinutes: minutes,
      entryGate: chosenGate,
      previousVisits: visits,
      visitMode,
      includeDining: dining,
      visitorSegmentId: segmentId,
    });

    gen.mutate(
      {
        data: {
          mode,
          members,
          availableMinutes: minutes,
          entryGate: chosenGate,
          entryGateId: resolveFrontendGate(chosenGate).id,
          previousVisits: visits,
          accessibility: accessibilityPayload,
          includeDining: dining,
          chapterTwoFromCode: session.chapterCode ?? null,
          visitMode,
          preferredContentDepth: prefs.defaultContentDepth,
          completedStopIds: visits > 0 && avoidCompleted ? historyStopIds : [],
          visitorContext: {
            ...(activeSegment?.visitorContext ?? {}),
            ...session.visitorContext,
            familiarity: visits > 0 ? 'returning' : 'first_time',
            companionType: session.groupOption
              ? groupOptionToCompanionType(session.groupOption)
              : activeSegment?.visitorContext?.companionType ??
                (mode === 'group' ? 'friends' : 'solo'),
            language: lang,
            isReturningVisitor: visits > 0,
            withChildren:
              accessibilityPayload.childFriendly || members.some((m) => m.ageGroup === 'child'),
            withSeniors: members.some((m) => m.ageGroup === 'senior'),
          },
        },
      },
      {
        onSuccess: (j) => {
          cacheJourney(j);
          nav(`/journey/${j.id}`);
        },
      },
    );
  };

  const comfortToggles = [
    {
      key: 'wheelchairFriendly',
      icon: Accessibility,
      active: prefs.wheelchairFriendly || prefs.stepFreeRequired,
      onToggle: () => {
        const next = !(prefs.wheelchairFriendly || prefs.stepFreeRequired);
        updatePrefs({
          wheelchairFriendly: next,
          stepFreeRequired: next,
          avoidStairs: next ? true : prefs.avoidStairs,
        });
      },
    },
    {
      key: 'avoidStairs',
      icon: Footprints,
      active: prefs.avoidStairs,
      onToggle: () => togglePref('avoidStairs'),
    },
    {
      key: 'reducedWalking',
      icon: Armchair,
      active: prefs.reducedWalking,
      onToggle: () => togglePref('reducedWalking'),
    },
    {
      key: 'audioFirst',
      icon: Headphones,
      active: prefs.audioFirst,
      onToggle: () => togglePref('audioFirst'),
    },
    {
      key: 'sensoryFriendly',
      icon: Ear,
      active: prefs.sensoryFriendly,
      onToggle: () => {
        const next = !prefs.sensoryFriendly;
        updatePrefs({ sensoryFriendly: next, lowStimulation: next });
      },
    },
    {
      key: 'childFriendly',
      icon: Baby,
      active: prefs.childFriendly,
      onToggle: () => togglePref('childFriendly'),
    },
  ];

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <motion.div initial="hidden" animate="show">
        <motion.div variants={fadeUp} className="eyebrow text-gold">
          {t('plan.eyebrow')}
        </motion.div>
        <motion.h1 variants={fadeUp} custom={1} className="text-4xl md:text-5xl font-display mt-2">
          {t('plan.title')}
        </motion.h1>
        <motion.div variants={fadeUp} custom={2} className="mt-4 flex flex-wrap gap-2 items-center">
          {members.map((mb, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-2 rounded-full bg-card border border-card-border ps-1 pe-3 py-1 text-sm"
              data-testid={`chip-member-${i}`}
            >
              <span
                className="h-6 w-6 rounded-full text-[11px] grid place-items-center text-white"
                style={{ background: MEMBER_COLORS[i % MEMBER_COLORS.length] }}
              >
                {mb.name[0]}
              </span>
              {mb.name} · <span className="text-muted-foreground">{mb.title}</span>
            </span>
          ))}
          {!session.members.length && (
            <Link href="/discover" className="text-sm text-primary underline underline-offset-4" data-testid="link-do-dna">
              {t('plan.buildDnaFirst')}
            </Link>
          )}
          {session.chapterCode && (
            <span className="rounded-full bg-gold/15 text-sm px-3 py-1 font-mono">
              {t('home.ch2')} · {session.chapterCode}
            </span>
          )}
        </motion.div>
      </motion.div>

      <div className="mt-8 space-y-7">
        {/* Visitor Category Selector — auto-tunes pace, accessibility, rest, depth & route */}
        <Block n="00" title={isAr ? 'فئة الزائر (اختياري — يضبط المسار تلقائيًا)' : 'Visitor Category (auto-tunes your route)'}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" data-testid="plan-visitor-segments">
            {VISITOR_SEGMENTS.map((seg) => {
              const Icon = seg.icon;
              const selected = segmentId === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => applySegment(seg)}
                  data-testid={`button-segment-${seg.id}`}
                  className={cn(
                    'rounded-2xl border p-3 text-start transition-all active:scale-[0.98]',
                    selected
                      ? 'lapis-panel border-transparent shadow-md'
                      : 'bg-card border-card-border hover:border-gold/60',
                  )}
                >
                  <Icon className={cn('h-4 w-4 mb-1.5', selected ? 'text-[hsl(39_85%_70%)]' : 'text-gold')} />
                  <div className="text-xs font-semibold leading-snug">{isAr ? seg.labelAr : seg.labelEn}</div>
                  <div className={cn('text-[10px] mt-0.5 line-clamp-1', selected ? 'text-white/75' : 'text-muted-foreground')}>
                    {isAr ? seg.badgeAr : seg.badgeEn}
                  </div>
                </button>
              );
            })}
          </div>
          {activeSegment && (
            <div className="mt-3 rounded-xl bg-gold/12 border border-gold/35 px-3.5 py-2.5 text-xs flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-gold shrink-0" />
              <span>
                <strong>{isAr ? activeSegment.labelAr : activeSegment.labelEn}:</strong>{' '}
                {(isAr ? activeSegment.perksAr : activeSegment.perksEn).join(' · ')}
              </span>
            </div>
          )}
        </Block>

        <Block n="01" title={t('plan.q1')}>
          <div className="font-display text-5xl text-primary" data-testid="text-minutes">
            {formatDurationLabel(minutes, t)}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {DURATION_PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setMinutes(p.minutes)}
                data-testid={`plan-preset-${p.key}`}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  minutes === p.minutes
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background border-border hover:border-gold/60',
                )}
              >
                {t(`onb.dur.${p.key}`)}
              </button>
            ))}
          </div>
          <input
            type="range"
            min={15}
            max={360}
            step={15}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            data-testid="slider-minutes"
            className="mt-4 w-full accent-[hsl(var(--lapis))]"
          />
          <div className="flex justify-between text-xs font-mono text-muted-foreground">
            <span>15m</span>
            <span>6h</span>
          </div>
        </Block>

        <Block n="02" title={t('plan.qMode')}>
          <div className="grid sm:grid-cols-2 gap-2">
            {VISIT_MODES.map((m) => {
              const Icon = m.icon;
              const active = visitMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setVisitMode(m.id)}
                  data-testid={`plan-mode-${m.id}`}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border p-3 text-start transition-colors',
                    active
                      ? 'border-primary bg-primary/8 ring-1 ring-primary'
                      : 'border-card-border bg-card hover:border-gold/60',
                  )}
                >
                  <Icon className="h-4 w-4 text-gold shrink-0" />
                  <span className="text-sm font-medium">{t(`vmode.${m.id}`)}</span>
                </button>
              );
            })}
          </div>
        </Block>

        <Block n="03" title={t('plan.q2')}>
          {gates.isLoading ? (
            <div className="skeleton h-28" />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {gates.data?.gates.map((g) => (
                <button
                  key={g.gateNumber}
                  type="button"
                  onClick={() => setGate(g.gateNumber)}
                  data-testid={`button-gate-${g.gateNumber}`}
                  className={cn(
                    'text-start rounded-xl border p-3 transition-all active:scale-95',
                    chosenGate === g.gateNumber
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-card-border bg-card',
                  )}
                >
                  <div className="font-display text-lg">{g.gateNumber}</div>
                  <div className="text-xs text-muted-foreground line-clamp-2">{g.label}</div>
                </button>
              ))}
            </div>
          )}
        </Block>

        <Block n="04" title={t('plan.q3')}>
          <div className="grid grid-cols-2 gap-2">
            {[
              [t('plan.firstTime'), 0],
              [t('plan.returning'), Math.max(1, visits)],
            ].map(([l, v]) => (
              <button
                key={l as string}
                type="button"
                onClick={() => setVisits(v as number)}
                data-testid={`button-visit-${v === 0 ? 'first' : 'returning'}`}
                className={cn(
                  'rounded-xl border py-3.5 font-medium transition-all',
                  (visits === 0) === (v === 0)
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-card border-card-border',
                )}
              >
                {l}
              </button>
            ))}
          </div>
          {visits > 0 && historyStopIds.length > 0 && (
            <label
              className="mt-3 flex items-center gap-2.5 rounded-xl bg-nile/10 border border-nile/30 px-3.5 py-2.5 text-xs cursor-pointer"
              data-testid="toggle-avoid-completed-stops"
            >
              <input
                type="checkbox"
                checked={avoidCompleted}
                onChange={(e) => setAvoidCompleted(e.target.checked)}
                className="rounded border-border"
              />
              <span className="font-medium text-foreground">
                {t('ret.avoidRepeat', { n: historyStopIds.length })}
              </span>
            </label>
          )}
        </Block>

        <Block n="05" title={t('plan.q4')}>
          <div className="grid sm:grid-cols-2 gap-2">
            {comfortToggles.map((a) => (
              <button
                key={a.key}
                type="button"
                aria-pressed={a.active}
                onClick={a.onToggle}
                data-testid={`toggle-${a.key}`}
                className={cn(
                  'flex items-center gap-3 rounded-xl border p-3.5 text-start transition-all active:scale-[0.98]',
                  a.active
                    ? 'bg-nile text-primary-foreground border-nile'
                    : 'bg-card border-card-border',
                )}
              >
                <a.icon className="h-5 w-5 shrink-0" />
                {t(`acc.${a.key}`)}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {t('onb.openFullComfort')}
          </button>
        </Block>

        <Block n="06" title={t('plan.q5')}>
          <button
            type="button"
            role="switch"
            aria-checked={dining}
            onClick={() => setDining((d) => !d)}
            data-testid="toggle-dining"
            className={cn(
              'flex items-center gap-3 rounded-xl border p-4 w-full transition-all',
              dining ? 'bg-gold/15 border-gold' : 'bg-card border-card-border',
            )}
          >
            <Coffee className="h-5 w-5 text-terracotta shrink-0" />
            <span className="flex-1 text-start">{dining ? t('plan.diningYes') : t('plan.diningNo')}</span>
            <span className={cn('h-6 w-11 rounded-full p-0.5 transition-colors', dining ? 'bg-gold' : 'bg-muted')}>
              <span
                className={cn(
                  'block h-5 w-5 rounded-full bg-card transition-transform',
                  dining && 'translate-x-5 rtl:-translate-x-5',
                )}
              />
            </span>
          </button>
        </Block>
      </div>

      {gen.isError && <p className="mt-6 text-sm text-destructive">{t('plan.generateError')}</p>}
      <button
        type="button"
        onClick={submit}
        disabled={gen.isPending}
        data-testid="button-generate-journey"
        className="mt-10 w-full rounded-full lapis-panel py-5 text-lg font-display inline-flex items-center justify-center gap-3 shadow-xl active:scale-[0.99] transition-transform disabled:opacity-70"
      >
        {gen.isPending ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" /> {t('plan.weaving')}
          </>
        ) : (
          <>
            {t('plan.draw')} <ArrowRight className="h-5 w-5 rtl:rotate-180" />
          </>
        )}
      </button>
    </div>
  );
}

function Block({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <motion.section
      initial="hidden"
      animate="show"
      variants={fadeUp}
      className="rounded-3xl bg-card/80 border border-card-border p-5 md:p-6 shadow-xs"
    >
      <div className="flex items-baseline gap-3 mb-4">
        <span className="font-mono text-xs text-gold">{n}</span>
        <h2 className="text-xl font-display">{title}</h2>
      </div>
      {children}
    </motion.section>
  );
}
