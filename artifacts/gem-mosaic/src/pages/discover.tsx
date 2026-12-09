import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, Type, SkipForward, Equal, ArrowRight, UserPlus, Check, RotateCcw, SlidersHorizontal, Zap } from 'lucide-react';
import { useGetNextDnaPair, useComputeDnaProfile, useGenerateJourney } from '@workspace/api-client-react';
import type { DnaComparisonAnswer, DnaNextPairResponse, DnaProfile, DnaVector, GroupMemberInputAgeGroup, DnaComparisonCard } from '@workspace/api-client-react';
import { DIMS, MEMBER_COLORS, NEUTRAL, JURY_PRESETS, cacheJourney, getSession, setSession } from '@/lib/gem';
import { useI18n } from '@/lib/i18n';
import { DnaRadar, StopImage, ErrorPanel } from '@/components/gem-ui';
import { cn } from '@/lib/utils';

type Phase = 'name' | 'compare' | 'reveal';
const AGES: GroupMemberInputAgeGroup[] = ['child', 'teen', 'adult', 'senior'];

export default function Discover() {
  const [, nav] = useLocation();
  const { t, dimLabel, lang } = useI18n();
  const [session, setSess] = useState(getSession);
  const group = session.mode === 'group';
  const [phase, setPhase] = useState<Phase>(group ? 'name' : 'compare');
  const [name, setName] = useState('');
  const [age, setAge] = useState<GroupMemberInputAgeGroup>('adult');
  const [history, setHistory] = useState<DnaComparisonAnswer[]>([]);
  const [pair, setPair] = useState<DnaNextPairResponse | null>(null);
  const [textMode, setTextMode] = useState(false);
  const [focus, setFocus] = useState<0 | 1>(0);
  const [profile, setProfile] = useState<DnaProfile | null>(null);
  const [vec, setVec] = useState<DnaVector>(NEUTRAL);
  const [adjusting, setAdjusting] = useState(false);

  const next = useGetNextDnaPair();
  const compute = useComputeDnaProfile();
  const quickCreate = useGenerateJourney();
  const nextRef = useRef(next.mutate); nextRef.current = next.mutate;
  const computeRef = useRef(compute.mutate); computeRef.current = compute.mutate;

  const launchPreset = (presetId: string) => {
    const preset = JURY_PRESETS.find((p) => p.id === presetId);
    if (!preset || quickCreate.isPending) return;
    setSession({ mode: preset.mode, members: preset.members });
    quickCreate.mutate(
      {
        data: {
          mode: preset.mode,
          availableMinutes: preset.availableMinutes,
          entryGate: preset.entryGate,
          previousVisits: preset.previousVisits,
          includeDining: preset.includeDining,
          accessibility: preset.accessibility,
          members: preset.members,
        },
      },
      {
        onSuccess: (j) => {
          cacheJourney(j);
          nav(`/journey/${j.id}`);
        },
      }
    );
  };

  const visitorName = name.trim() || (group ? `Explorer ${session.members.length + 1}` : 'You');

  const fetchNext = useCallback((h: DnaComparisonAnswer[]) => {
    nextRef.current({ data: { history: h, maxRounds: 4 } }, {
      onSuccess: (res) => {
        setPair(res);
        if (res.isComplete || !res.pair) {
          computeRef.current({ data: { visitorName, history: h } }, {
            onSuccess: (p) => { setProfile(p); setVec(p.vector); setPhase('reveal'); },
          });
        }
      },
    });
  }, [visitorName]);

  useEffect(() => {
    if (phase === 'compare' && history.length === 0 && !pair) fetchNext([]);
  }, [phase, history.length, pair, fetchNext]);

  const answer = useCallback((choice: 'left' | 'right' | 'neutral' | 'skip') => {
    if (!pair?.pair || next.isPending) return;
    const h = [...history, { leftId: pair.pair.left.id, rightId: pair.pair.right.id, choice }];
    setHistory(h);
    setFocus(0);
    fetchNext(h);
  }, [pair, history, fetchNext, next.isPending]);

  useEffect(() => {
    if (phase !== 'compare') return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); setFocus(0); }
      if (e.key === 'ArrowRight') { e.preventDefault(); setFocus(1); }
      if (e.key === 'Enter') { e.preventDefault(); answer(focus === 0 ? 'left' : 'right'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, focus, answer]);

  const saveMember = (p: DnaProfile, v: DnaVector) => {
    const m = { name: p.visitorName || visitorName, ageGroup: age, profileId: p.id, vector: v, title: p.title };
    const s = { ...session, members: group ? [...session.members, m] : [m] };
    setSession(s); setSess(s);
    return s;
  };

  const confirm = (thenNext: boolean) => {
    if (!profile) return;
    const finish = (p: DnaProfile, v: DnaVector) => {
      saveMember(p, v);
      if (thenNext) resetForNext(); else nav('/plan');
    };
    if (adjusting) {
      compute.mutate({ data: { visitorName, manualVector: vec } }, { onSuccess: (p) => finish(p, vec) });
    } else finish(profile, vec);
  };

  const skipAll = () => {
    compute.mutate({ data: { visitorName, skipped: true } }, {
      onSuccess: (p) => { saveMember(p, p.vector); if (group) resetForNext(); else nav('/plan'); },
    });
  };

  const resetForNext = () => {
    setName(''); setAge('adult'); setHistory([]); setPair(null); setProfile(null); setVec(NEUTRAL); setAdjusting(false); setPhase('name');
  };

  const learning = pair?.currentVector ?? NEUTRAL;
  const color = MEMBER_COLORS[session.members.length % MEMBER_COLORS.length];

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 md:py-12">
      {group && session.members.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2 items-center" data-testid="list-group-members">
          <span className="eyebrow text-muted-foreground me-1">{t('disc.groupSoFar')}</span>
          {session.members.map((m, i) => (
            <span key={i} className="inline-flex items-center gap-2 rounded-full bg-card border border-card-border ps-1 pe-3 py-1 text-sm">
              <span className="h-6 w-6 rounded-full text-[11px] grid place-items-center text-white" style={{ background: MEMBER_COLORS[i % MEMBER_COLORS.length] }}>{m.name[0]}</span>
              {m.name} <span className="text-muted-foreground text-xs">· {m.title}</span>
            </span>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait">
        {phase === 'name' && (
          <motion.div key="name" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="max-w-lg mx-auto text-center py-8">
            <div className="eyebrow text-gold">{session.members.length ? t('disc.passPhone') : t('home.groupTitle')}</div>
            <h1 className="text-4xl md:text-5xl font-display mt-3">{session.members.length ? t('disc.whoNext') : t('disc.whoHolding')}</h1>
            <p className="text-muted-foreground mt-3">{t('disc.groupHint')}</p>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={t('disc.namePlaceholder')} data-testid="input-member-name"
              className="mt-8 w-full rounded-2xl border border-input bg-card px-5 py-4 text-lg text-center font-display focus:outline-none focus:ring-2 focus:ring-ring" />
            <div className="mt-4 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Age group">
              {AGES.map((a) => (
                <button key={a} role="radio" aria-checked={age === a} onClick={() => setAge(a)} data-testid={`button-age-${a}`}
                  className={cn('rounded-xl py-2.5 text-sm border transition-all active:scale-95', age === a ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-card-border')}>{t(`age.${a}`)}</button>
              ))}
            </div>
            <button onClick={() => setPhase('compare')} data-testid="button-begin-compare" className="mt-8 w-full rounded-full bg-primary text-primary-foreground py-4 font-medium inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform">
              {t('home.begin')} <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </button>
            {session.members.length > 0 && (
              <button onClick={() => nav('/plan')} data-testid="button-group-done" className="mt-3 w-full rounded-full border border-border py-3 text-sm">{t('disc.everyoneIn')}</button>
            )}
          </motion.div>
        )}

        {phase === 'compare' && (
          <motion.div key="compare" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="eyebrow text-gold">{t('disc.round', { r: Math.min((pair?.round ?? 0) + (pair?.isComplete ? 0 : 1), pair?.totalRounds ?? 4) || 1, t: pair?.totalRounds ?? 4 })}</div>
                <h1 className="text-3xl md:text-4xl font-display mt-1">{t('disc.question')}</h1>
              </div>
              <button onClick={() => setTextMode((tm) => !tm)} aria-pressed={textMode} data-testid="button-toggle-text-mode"
                className="shrink-0 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm">
                {textMode ? <Eye className="h-4 w-4" /> : <Type className="h-4 w-4" />}{textMode ? t('disc.images') : t('disc.textOnly')}
              </button>
            </div>
            <div className="mt-3 flex gap-1.5">
              {Array.from({ length: pair?.totalRounds ?? 4 }).map((_, i) => (
                <div key={i} className="h-1 flex-1 rounded-full bg-muted overflow-hidden"><motion.div className="h-full bg-gold origin-left" initial={{ scaleX: 0 }} animate={{ scaleX: i < history.length ? 1 : 0 }} /></div>
              ))}
            </div>

            {next.isError && <ErrorPanel title="The comparison stalled" onRetry={() => fetchNext(history)} />}

            <div className="mt-6 grid lg:grid-cols-[1fr_220px] gap-6">
              <div>
                <div className="grid grid-cols-2 gap-3 md:gap-5" role="radiogroup" aria-label={t('disc.question')}>
                  {(!pair?.pair || next.isPending || compute.isPending) ? (
                    [0, 1].map((i) => <div key={i} className={cn('skeleton', textMode ? 'h-48' : 'aspect-[3/4]')} />)
                  ) : (
                    (['left', 'right'] as const).map((side, i) => (
                      <PairCard key={pair.pair![side].id + side} card={pair.pair![side]} textMode={textMode} focused={focus === i} index={i}
                        onPick={() => answer(side)} onFocus={() => setFocus(i as 0 | 1)} />
                    ))
                  )}
                </div>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <button onClick={() => answer('neutral')} disabled={next.isPending} data-testid="button-neutral" className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm active:scale-95 transition-transform disabled:opacity-40"><Equal className="h-4 w-4" /> {t('disc.bothNeither')}</button>
                  <button onClick={() => answer('skip')} disabled={next.isPending} data-testid="button-skip-pair" className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm text-muted-foreground active:scale-95 transition-transform disabled:opacity-40"><SkipForward className="h-4 w-4" /> {t('disc.skip')}</button>
                  <button onClick={skipAll} data-testid="button-skip-personalization" className="text-xs underline underline-offset-4 text-muted-foreground px-3">{t('disc.skipAll')}</button>
                </div>
                {pair?.selectionRationale && <p className="mt-4 text-center text-xs text-muted-foreground italic">{pair.selectionRationale}</p>}
              </div>
              <aside className="rounded-2xl bg-card/70 border border-card-border p-4 h-fit" aria-live="polite">
                <div className="eyebrow text-muted-foreground mb-2">{t('disc.learning')}</div>
                <DnaRadar size={200} labels={false} layers={[{ v: learning, color }]} />
                <ul className="mt-2 space-y-1.5">
                  {DIMS.map((d) => (
                    <li key={d.key} className="text-xs">
                      <div className="flex justify-between"><span>{dimLabel(d.key)}</span><span className="font-mono text-muted-foreground">{Math.round(learning[d.key] * 100)}</span></div>
                      <div className="h-1 bg-muted rounded-full overflow-hidden"><motion.div className="h-full origin-left" style={{ background: color }} animate={{ scaleX: learning[d.key] }} /></div>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          </motion.div>
        )}

        {phase === 'reveal' && profile && (
          <motion.div key="reveal" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="grid md:grid-cols-2 gap-8 items-center">
            <motion.div initial={{ rotate: -30, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} className="max-w-sm mx-auto w-full">
              <DnaRadar layers={[{ v: vec, color, fill: 0.3 }]} size={300} />
            </motion.div>
            <div>
              <div className="eyebrow text-gold">{t('disc.dnaOf', { name: profile.visitorName })}</div>
              <h1 className="text-4xl md:text-5xl font-display mt-2" data-testid="text-explorer-title">{lang === 'ar' ? profile.arabicTitle : profile.title}</h1>
              {lang !== 'ar' && <p className="font-ar text-2xl text-primary mt-1">{profile.arabicTitle}</p>}
              <p className="mt-4 text-muted-foreground">{profile.description}</p>
              <p className="mt-3 text-xs rounded-xl bg-secondary px-3 py-2 inline-block">{t('disc.initialNote', { n: history.length })}</p>

              <button onClick={() => setAdjusting((a) => !a)} data-testid="button-adjust-dna" className="mt-5 inline-flex items-center gap-2 text-sm text-primary"><SlidersHorizontal className="h-4 w-4" />{adjusting ? t('disc.adjustHide') : t('disc.adjustShow')}</button>
              <AnimatePresence>
                {adjusting && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                    <div className="mt-3 space-y-3">
                      {DIMS.map((d) => (
                        <label key={d.key} className="block text-sm">
                          <div className="flex justify-between"><span>{dimLabel(d.key)}</span><span className="font-mono text-xs">{Math.round(vec[d.key] * 100)}</span></div>
                          <input type="range" min={0} max={100} value={Math.round(vec[d.key] * 100)} data-testid={`slider-${d.key}`}
                            onChange={(e) => setVec((v) => ({ ...v, [d.key]: Number(e.target.value) / 100 }))} className="w-full accent-[hsl(var(--gold))]" />
                        </label>
                      ))}
                      <button onClick={() => setVec(profile.vector)} className="text-xs inline-flex items-center gap-1 text-muted-foreground"><RotateCcw className="h-3 w-3" /> {t('disc.reset')}</button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-7 flex flex-col sm:flex-row gap-3">
                <button onClick={() => confirm(false)} disabled={compute.isPending} data-testid="button-confirm-dna" className="flex-1 rounded-full bg-primary text-primary-foreground py-3.5 font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50">
                  <Check className="h-4 w-4" />{group ? t('disc.donePlan') : t('disc.planJourney')}
                </button>
                {group && (
                  <button onClick={() => confirm(true)} disabled={compute.isPending} data-testid="button-add-explorer" className="flex-1 rounded-full border border-primary text-primary py-3.5 font-medium inline-flex items-center justify-center gap-2">
                    <UserPlus className="h-4 w-4" /> {t('disc.addExplorer')}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {phase === 'compare' && compute.isPending && <p className="text-center mt-6 font-display text-xl text-gold animate-pulse">{t('disc.reading')}</p>}

      {(phase === 'name' || phase === 'compare') && (
        <div className="mt-10 pt-5 border-t border-border/60 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 text-muted-foreground font-medium"><Zap className="h-3.5 w-3.5 text-gold" /> Instant demo:</span>
          {JURY_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={quickCreate.isPending}
              data-testid={`button-preset-${p.id}`}
              onClick={() => launchPreset(p.id)}
              className="rounded-full border border-card-border bg-card hover:border-gold px-3.5 py-1.5 text-foreground transition-colors disabled:opacity-50"
            >
              {p.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PairCard({ card, textMode, focused, onPick, onFocus, index }: { card: DnaComparisonCard; textMode: boolean; focused: boolean; onPick: () => void; onFocus: () => void; index: number }) {
  return (
    <motion.button role="radio" aria-checked={focused} aria-label={`${card.title}. ${card.textAlternative}`}
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }}
      whileTap={{ scale: 0.97 }} onClick={onPick} onFocus={onFocus} data-testid={`button-pick-${index === 0 ? 'left' : 'right'}`}
      className={cn('text-left rounded-2xl overflow-hidden bg-card border-2 transition-colors focus:outline-none', focused ? 'border-gold shadow-lg' : 'border-card-border')}>
      {!textMode && <StopImage src={card.imageUrl} alt={card.imageAlt} className="aspect-[3/4]" />}
      <div className="p-3 md:p-4">
        <div className="font-display text-base md:text-lg leading-tight">{card.title}</div>
        <div className="text-xs text-muted-foreground mt-0.5">{card.subtitle}</div>
        {textMode && <p className="mt-3 text-sm leading-relaxed">{card.textAlternative}</p>}
      </div>
    </motion.button>
  );
}
