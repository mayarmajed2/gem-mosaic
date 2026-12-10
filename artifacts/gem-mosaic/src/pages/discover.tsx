import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Eye, Type, SkipForward, Equal, ArrowRight, ArrowLeft,
  UserPlus, Check, RotateCcw, SlidersHorizontal, Zap, Loader2, X,
  Accessibility, Utensils, History, Clock,
} from 'lucide-react';
import {
  useGetNextDnaPair,
  useComputeDnaProfile,
  useGenerateJourney,
  useListGates,
} from '@workspace/api-client-react';
import type {
  DnaComparisonAnswer,
  DnaNextPairResponse,
  DnaProfile,
  DnaVector,
  GroupMemberInput,
  GroupMemberInputAgeGroup,
  DnaComparisonCard,
} from '@workspace/api-client-react';
import { DIMS, MEMBER_COLORS, NEUTRAL, cacheJourney, getSession, setSession } from '@/lib/gem';
import { loadVisitorHistory } from '@/lib/returning-visitor';
import { useI18n } from '@/lib/i18n';
import { useComfort } from '@/lib/comfort';
import { DnaRadar, StopImage, ErrorPanel } from '@/components/gem-ui';
import { cn } from '@/lib/utils';

type StepId = 'dna' | 'setup';
type DnaSubPhase = 'member_setup' | 'compare' | 'reveal';

const AGES: GroupMemberInputAgeGroup[] = ['adult', 'teen', 'child', 'senior'];
const TIME_OPTIONS = [
  { minutes: 60, en: '1 hr', ar: 'ساعة' },
  { minutes: 120, en: '2 hrs', ar: 'ساعتين' },
  { minutes: 180, en: '3 hrs', ar: '٣ ساعات' },
  { minutes: 240, en: 'Half day', ar: 'نصف يوم' },
];

export default function Discover() {
  const [, nav] = useLocation();
  const { t, dimLabel, lang } = useI18n();
  const isAr = lang === 'ar';
  const { prefs, accessibilityPayload } = useComfort();

  const [session, setSess] = useState(() => {
    const base = getSession();
    if (typeof window !== 'undefined') {
      const ch2 = new URLSearchParams(window.location.search).get('chapter2');
      if (ch2 && ch2.trim()) {
        const merged = { ...base, chapterCode: ch2.trim().toUpperCase(), previousVisits: Math.max(1, base.previousVisits ?? 0) };
        setSession(merged);
        return merged;
      }
    }
    return base;
  });
  const isGroup = session.mode === 'group';

  const [step, setStep] = useState<StepId>('dna');
  const [dnaSubPhase, setDnaSubPhase] = useState<DnaSubPhase>(
    isGroup ? 'member_setup' : 'compare'
  );

  // Simple Step 2 choices (just Time + 3 essentials)
  const [availableMinutes, setAvailableMinutes] = useState<number>(session.availableMinutes ?? 120);
  const [stepFree, setStepFree] = useState<boolean>(
    Boolean(accessibilityPayload.wheelchairFriendly || accessibilityPayload.avoidStairs)
  );
  const [includeDining, setIncludeDining] = useState<boolean>(session.includeDining ?? true);
  const [isReturning, setIsReturning] = useState<boolean>(
    Boolean(session.chapterCode || (session.previousVisits ?? 0) > 0)
  );

  // Group member lightweight input
  const [memberNickname, setMemberNickname] = useState('');
  const [memberAge, setMemberAge] = useState<GroupMemberInputAgeGroup>('adult');

  // Visual DNA comparison state
  const [history, setHistory] = useState<DnaComparisonAnswer[]>([]);
  const [pair, setPair] = useState<DnaNextPairResponse | null>(null);
  const [textMode, setTextMode] = useState<boolean>(prefs.visualImpairmentSupport);
  const [focus, setFocus] = useState<0 | 1>(0);
  const [profile, setProfile] = useState<DnaProfile | null>(null);
  const [vec, setVec] = useState<DnaVector>(NEUTRAL);
  const [adjusting, setAdjusting] = useState(false);

  const next = useGetNextDnaPair();
  const compute = useComputeDnaProfile();
  const generateJourney = useGenerateJourney();
  const gates = useListGates();

  const nextRef = useRef(next.mutate);
  nextRef.current = next.mutate;
  const computeRef = useRef(compute.mutate);
  computeRef.current = compute.mutate;

  const chosenGate = session.entryGate || gates.data?.gates[0]?.gateNumber || '1';

  const resolvedMemberName = useMemo(() => {
    const trimmed = memberNickname.trim();
    if (trimmed) return trimmed;
    if (!isGroup) return t('disc.youLabel');
    const num = session.members.length + 1;
    return memberAge === 'child'
      ? t('disc.youngExplorerLabel', { n: num })
      : t('disc.explorerLabel', { n: num });
  }, [memberNickname, isGroup, session.members.length, memberAge, t]);

  const syncSession = useCallback((patch: Partial<typeof session>) => {
    setSess((prev) => {
      const merged = { ...prev, ...patch };
      setSession(merged);
      return merged;
    });
  }, []);

  const fetchNext = useCallback(
    (h: DnaComparisonAnswer[]) => {
      nextRef.current(
        { data: { history: h, maxRounds: 4 } },
        {
          onSuccess: (res) => {
            setPair(res);
            if (res.isComplete || !res.pair) {
              computeRef.current(
                { data: { visitorName: resolvedMemberName, history: h } },
                {
                  onSuccess: (p) => {
                    setProfile(p);
                    setVec(p.vector);
                    if (!isGroup) {
                      const m: GroupMemberInput = {
                        name: p.visitorName || resolvedMemberName,
                        ageGroup: memberAge,
                        profileId: p.id,
                        vector: p.vector,
                        title: p.title,
                        preferredContentDepth: prefs.defaultContentDepth,
                        walkingPace: prefs.walkingPace,
                        restPreference: prefs.restPreference,
                        accessibility: accessibilityPayload,
                      };
                      syncSession({ mode: 'solo', members: [m] });
                      setStep('setup');
                    } else {
                      setDnaSubPhase('reveal');
                    }
                  },
                }
              );
            }
          },
        }
      );
    },
    [resolvedMemberName, isGroup, memberAge, prefs, accessibilityPayload, syncSession]
  );

  useEffect(() => {
    if (step === 'dna' && dnaSubPhase === 'compare' && history.length === 0 && !pair) {
      fetchNext([]);
    }
  }, [step, dnaSubPhase, history.length, pair, fetchNext]);

  const answer = useCallback(
    (choice: 'left' | 'right' | 'neutral' | 'skip') => {
      if (!pair?.pair || next.isPending) return;
      const h = [...history, { leftId: pair.pair.left.id, rightId: pair.pair.right.id, choice }];
      setHistory(h);
      setFocus(0);
      fetchNext(h);
    },
    [pair, history, fetchNext, next.isPending]
  );

  useEffect(() => {
    if (step !== 'dna' || dnaSubPhase !== 'compare') return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); setFocus(isAr ? 1 : 0); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); setFocus(isAr ? 0 : 1); }
      else if (e.key === '1') { e.preventDefault(); answer('left'); }
      else if (e.key === '2') { e.preventDefault(); answer('right'); }
      else if (e.key === 'Enter') { e.preventDefault(); answer(focus === 0 ? 'left' : 'right'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, dnaSubPhase, focus, answer, isAr]);

  const saveMember = (p: DnaProfile, v: DnaVector) => {
    const m: GroupMemberInput = {
      name: p.visitorName || resolvedMemberName,
      ageGroup: memberAge,
      profileId: p.id,
      vector: v,
      title: p.title,
      preferredContentDepth: memberAge === 'child' ? 'young_explorer' : prefs.defaultContentDepth,
      walkingPace: prefs.walkingPace,
      restPreference: prefs.restPreference,
      accessibility: { ...accessibilityPayload, childFriendly: memberAge === 'child' },
    };
    const nextMembers = isGroup ? [...session.members, m] : [m];
    syncSession({
      mode: isGroup && nextMembers.length > 1 ? 'group' : 'solo',
      members: nextMembers,
    });
  };

  const resetForNextMember = () => {
    setMemberNickname('');
    setMemberAge('adult');
    setHistory([]);
    setPair(null);
    setProfile(null);
    setVec(NEUTRAL);
    setAdjusting(false);
    setDnaSubPhase('member_setup');
  };

  const confirmGroupMember = (addAnother: boolean) => {
    if (!profile) return;
    saveMember(profile, vec);
    if (addAnother) {
      resetForNextMember();
    } else {
      setStep('setup');
    }
  };

  const skipDna = () => {
    compute.mutate(
      { data: { visitorName: resolvedMemberName, skipped: true } },
      {
        onSuccess: (p) => {
          setProfile(p);
          setVec(p.vector);
          saveMember(p, p.vector);
          setStep('setup');
        },
      }
    );
  };

  const startJourney = () => {
    if (generateJourney.isPending) return;
    const finalMembers: GroupMemberInput[] =
      session.members.length > 0
        ? session.members.map((m, idx) =>
            idx === 0 && !isGroup && adjusting ? { ...m, vector: vec } : m
          )
        : [
            {
              name: t('disc.youLabel'),
              ageGroup: 'adult',
              profileId: profile?.id ?? null,
              vector: vec,
              title: profile?.title ?? 'Balanced Explorer',
              preferredContentDepth: prefs.defaultContentDepth,
              walkingPace: prefs.walkingPace,
              restPreference: prefs.restPreference,
              accessibility: accessibilityPayload,
            },
          ];

    const mode = finalMembers.length > 1 ? 'group' : 'solo';
    const visitMode = isReturning
      ? 'returning_visitor'
      : availableMinutes <= 75
        ? 'quick_express'
        : mode === 'group'
          ? 'social_group_harmony'
          : 'first_time_highlights';

    const mergedAcc = {
      ...accessibilityPayload,
      wheelchairFriendly: accessibilityPayload.wheelchairFriendly || stepFree,
      avoidStairs: accessibilityPayload.avoidStairs || stepFree,
      stepFreeRequired: accessibilityPayload.stepFreeRequired || stepFree,
      childFriendly:
        accessibilityPayload.childFriendly || finalMembers.some((m) => m.ageGroup === 'child'),
    };

    syncSession({
      mode,
      members: finalMembers,
      availableMinutes,
      visitMode,
      includeDining,
      entryGate: chosenGate,
      previousVisits: isReturning ? 1 : 0,
    });

    generateJourney.mutate(
      {
        data: {
          mode,
          members: finalMembers,
          availableMinutes,
          entryGate: chosenGate,
          previousVisits: isReturning ? 1 : 0,
          accessibility: mergedAcc,
          includeDining,
          chapterTwoFromCode: session.chapterCode ?? null,
          visitMode,
          preferredContentDepth: prefs.defaultContentDepth,
          completedStopIds: isReturning
            ? Array.from(
                new Set([
                  ...(session.completedStopIds ?? []),
                  ...(loadVisitorHistory()?.completedStopIds ?? []),
                ])
              )
            : [],
          visitorContext: {
            origin: 'unspecified',
            familiarity: isReturning ? 'returning' : 'first_time',
            companionType: mode === 'group' ? 'friends' : 'solo',
            language: lang,
            withChildren: mergedAcc.childFriendly,
            withSeniors: finalMembers.some((m) => m.ageGroup === 'senior'),
            isReturningVisitor: isReturning,
          },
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

  const learning = pair?.currentVector ?? NEUTRAL;
  const activeColor = MEMBER_COLORS[session.members.length % MEMBER_COLORS.length];
  const primaryMember = session.members[0];
  const previewVector = primaryMember?.vector && !adjusting ? primaryMember.vector : vec;

  return (
    <div className="mx-auto max-w-4xl px-5 py-6 md:py-10">
      {/* Clean 2-Step Header */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {step === 'setup' && (
            <button
              type="button"
              onClick={() => {
                setHistory([]);
                setPair(null);
                setDnaSubPhase(isGroup ? 'member_setup' : 'compare');
                setStep('dna');
              }}
              data-testid="button-onb-back"
              className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-secondary"
            >
              <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
              {t('onb.back')}
            </button>
          )}
          <div className="inline-flex items-center gap-2 text-xs font-medium">
            <span className={cn('rounded-full px-2.5 py-1', step === 'dna' ? 'bg-primary text-primary-foreground' : 'bg-gold/20 text-foreground')}>
              1. {isAr ? 'الاختيار البصري' : 'Visual DNA'}
            </span>
            <span className="text-muted-foreground">→</span>
            <span className={cn('rounded-full px-2.5 py-1', step === 'setup' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
              2. {isAr ? 'ابدأ رحلتك' : 'Start Visit'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => (step === 'dna' ? skipDna() : startJourney())}
          disabled={generateJourney.isPending || compute.isPending}
          data-testid="button-onb-quick-start"
          className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 border border-gold/50 px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-gold/30 transition-colors disabled:opacity-50"
        >
          <Zap className="h-3.5 w-3.5 text-gold" />
          {isAr ? 'ابدأ فوراً' : 'Quick Start'}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {/* STEP 1: VISUAL DNA */}
        {step === 'dna' && (
          <motion.div
            key="step-dna"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            {/* Group Members Strip */}
            {isGroup && session.members.length > 0 && (
              <div className="mb-5 flex flex-wrap gap-2 items-center">
                {session.members.map((m, i) => (
                  <span key={i} className="inline-flex items-center gap-2 rounded-full bg-card border border-card-border ps-1.5 pe-2.5 py-1 text-xs">
                    <span className="h-5 w-5 rounded-full text-[10px] grid place-items-center text-white" style={{ background: MEMBER_COLORS[i % MEMBER_COLORS.length] }}>
                      {m.name[0]}
                    </span>
                    <span className="font-medium">{m.name}</span>
                    <button
                      type="button"
                      onClick={() => syncSession({ members: session.members.filter((_, idx) => idx !== i) })}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Lightweight Group Member Input */}
            {dnaSubPhase === 'member_setup' && (
              <div className="max-w-lg mx-auto rounded-3xl bg-card border border-card-border p-6 shadow-xs space-y-5">
                <div>
                  <div className="eyebrow text-gold">
                    {session.members.length > 0 ? t('disc.passPhone') : t('home.groupTitle')}
                  </div>
                  <h1 className="text-3xl font-display mt-1">
                    {session.members.length > 0 ? t('disc.whoNext') : t('disc.whoHolding')}
                  </h1>
                </div>

                <input
                  value={memberNickname}
                  onChange={(e) => setMemberNickname(e.target.value)}
                  placeholder={t('disc.namePlaceholder')}
                  data-testid="input-member-name"
                  className="w-full rounded-2xl border border-input bg-background px-4 py-3 text-base font-display focus:outline-none focus:ring-2 focus:ring-ring"
                />

                <div className="grid grid-cols-4 gap-2">
                  {AGES.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setMemberAge(a)}
                      data-testid={`button-age-${a}`}
                      className={cn(
                        'rounded-xl py-2 text-xs font-medium border transition-colors',
                        memberAge === a
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background border-border hover:border-gold/60'
                      )}
                    >
                      {t(`age.${a}`)}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setHistory([]);
                      setPair(null);
                      setDnaSubPhase('compare');
                    }}
                    data-testid="button-begin-compare"
                    className="flex-1 rounded-full bg-primary text-primary-foreground py-3 px-5 text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    {t('home.begin')} <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                  </button>
                  {session.members.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setStep('setup')}
                      data-testid="button-group-done"
                      className="rounded-full border border-primary text-primary px-4 py-3 text-sm font-semibold"
                    >
                      {t('disc.everyoneIn')}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 3-Round Visual DNA Pairwise Picker */}
            {dnaSubPhase === 'compare' && (
              <div>
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="eyebrow text-gold">
                      {t('disc.round', {
                        r: Math.min(pair?.round ?? 1, pair?.totalRounds ?? 3),
                        t: pair?.totalRounds ?? 3,
                      })}
                    </div>
                    <h1 className="text-3xl md:text-4xl font-display mt-1">{t('disc.question')}</h1>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTextMode((tm) => !tm)}
                    data-testid="button-toggle-text-mode"
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium hover:bg-secondary"
                  >
                    {textMode ? <Eye className="h-3.5 w-3.5" /> : <Type className="h-3.5 w-3.5" />}
                    {textMode ? t('disc.images') : t('disc.textOnly')}
                  </button>
                </div>

                <div className="mt-3 flex gap-1.5">
                  {Array.from({ length: pair?.totalRounds ?? 3 }).map((_, i) => (
                    <div key={i} className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
                      <motion.div
                        className="h-full bg-gold origin-left rtl:origin-right"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: i < history.length ? 1 : 0 }}
                      />
                    </div>
                  ))}
                </div>

                {next.isError && <ErrorPanel title={t('err.comparisonStalled')} onRetry={() => fetchNext(history)} />}

                <div className="mt-5 grid lg:grid-cols-[1fr_200px] gap-5 items-start">
                  <div>
                    <div className="grid grid-cols-2 gap-3 md:gap-5" role="radiogroup" aria-label={t('disc.question')}>
                      {!pair?.pair || next.isPending || compute.isPending ? (
                        [0, 1].map((i) => <div key={i} className={cn('skeleton rounded-2xl', textMode ? 'h-48' : 'aspect-[3/4]')} />)
                      ) : (
                        (['left', 'right'] as const).map((side, i) => (
                          <PairCard
                            key={pair.pair![side].id + side}
                            card={pair.pair![side]}
                            textMode={textMode}
                            focused={focus === i}
                            index={i}
                            onPick={() => answer(side)}
                            onFocus={() => setFocus(i as 0 | 1)}
                          />
                        ))
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap justify-center items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => answer('neutral')}
                        disabled={next.isPending}
                        data-testid="button-neutral"
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium hover:bg-secondary disabled:opacity-40"
                      >
                        <Equal className="h-3.5 w-3.5" /> {t('disc.bothNeither')}
                      </button>
                      <button
                        type="button"
                        onClick={() => answer('skip')}
                        disabled={next.isPending}
                        data-testid="button-skip-pair"
                        className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs text-muted-foreground hover:text-foreground disabled:opacity-40"
                      >
                        <SkipForward className="h-3.5 w-3.5" /> {t('disc.skip')}
                      </button>
                    </div>
                  </div>

                  {/* Subtle live DNA radar on desktop */}
                  <aside className="hidden lg:block rounded-2xl bg-card/75 border border-card-border p-3.5">
                    <div className="eyebrow text-muted-foreground mb-1">{t('disc.learning')}</div>
                    <DnaRadar size={170} labels={false} layers={[{ v: learning, color: activeColor }]} />
                  </aside>
                </div>
              </div>
            )}

            {/* Group Member Reveal */}
            {dnaSubPhase === 'reveal' && profile && (
              <div className="rounded-3xl bg-card border border-card-border p-6 grid md:grid-cols-2 gap-6 items-center">
                <div className="max-w-xs mx-auto w-full">
                  <DnaRadar layers={[{ v: vec, color: activeColor, fill: 0.28 }]} size={240} />
                </div>
                <div>
                  <div className="eyebrow text-gold">{t('disc.dnaOf', { name: profile.visitorName })}</div>
                  <h2 className="text-3xl font-display mt-1" data-testid="text-explorer-title">
                    {isAr ? profile.arabicTitle : profile.title}
                  </h2>
                  <p className="mt-2 text-sm text-muted-foreground">{profile.description}</p>
                  <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={() => confirmGroupMember(false)}
                      data-testid="button-confirm-dna"
                      className="flex-1 rounded-full bg-primary text-primary-foreground py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <Check className="h-4 w-4" /> {t('disc.donePlan')}
                    </button>
                    <button
                      type="button"
                      onClick={() => confirmGroupMember(true)}
                      data-testid="button-add-explorer"
                      className="flex-1 rounded-full border border-primary text-primary py-3 text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <UserPlus className="h-4 w-4" /> {t('disc.addExplorer')}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* STEP 2: SIMPLE ONE-SCREEN VISIT SETUP & START */}
        {step === 'setup' && (
          <motion.div
            key="step-setup"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            data-testid="step-onboarding-preview"
            className="grid md:grid-cols-[1fr_1fr] gap-5 items-start"
          >
            {/* Left: Your Visual DNA Result */}
            <div className="rounded-3xl bg-card border border-card-border p-6 shadow-xs">
              <div className="eyebrow text-gold">
                {primaryMember ? t('disc.dnaOf', { name: primaryMember.name }) : t('disc.dnaOf', { name: t('disc.youLabel') })}
              </div>
              <h2 className="text-3xl font-display mt-1" data-testid="text-preview-explorer-title">
                {profile
                  ? isAr
                    ? profile.arabicTitle
                    : profile.title
                  : primaryMember?.title ?? 'Balanced Explorer'}
              </h2>
              {profile?.description && (
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{profile.description}</p>
              )}

              <div className="mt-3 max-w-[230px] mx-auto">
                <DnaRadar
                  layers={
                    session.members.length > 1
                      ? session.members.map((m, i) => ({
                          v: m.vector,
                          color: MEMBER_COLORS[i % MEMBER_COLORS.length],
                          fill: 0.16,
                        }))
                      : [{ v: previewVector, color: MEMBER_COLORS[0], fill: 0.28 }]
                  }
                  size={230}
                />
              </div>

              <button
                type="button"
                onClick={() => setAdjusting((a) => !a)}
                data-testid="button-adjust-dna"
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {adjusting ? t('disc.adjustHide') : t('disc.adjustShow')}
              </button>

              {adjusting && (
                <div className="mt-3 space-y-2 pt-3 border-t border-border">
                  {DIMS.map((d) => (
                    <label key={d.key} className="block text-xs">
                      <div className="flex justify-between">
                        <span>{dimLabel(d.key)}</span>
                        <span className="font-mono">{Math.round(vec[d.key] * 100)}</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round(vec[d.key] * 100)}
                        onChange={(e) => setVec((v) => ({ ...v, [d.key]: Number(e.target.value) / 100 }))}
                        className="w-full accent-[hsl(var(--gold))]"
                      />
                    </label>
                  ))}
                  {profile && (
                    <button
                      type="button"
                      onClick={() => setVec(profile.vector)}
                      className="text-[11px] inline-flex items-center gap-1 text-muted-foreground"
                    >
                      <RotateCcw className="h-3 w-3" /> {t('disc.reset')}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Right: Just Time + 3 Simple Toggles + Start */}
            <div className="rounded-3xl bg-card border border-card-border p-6 shadow-xs space-y-5">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-2.5">
                  <Clock className="h-3.5 w-3.5 text-gold" />
                  {isAr ? 'معاك وقت قد إيه؟' : 'How much time do you have?'}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {TIME_OPTIONS.map((opt) => (
                    <button
                      key={opt.minutes}
                      type="button"
                      onClick={() => setAvailableMinutes(opt.minutes)}
                      className={cn(
                        'rounded-2xl py-2.5 px-3 text-sm font-medium border transition-all',
                        availableMinutes === opt.minutes
                          ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                          : 'bg-background border-border hover:border-gold/60'
                      )}
                    >
                      {isAr ? opt.ar : opt.en}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-muted-foreground mb-2.5">
                  {isAr ? 'تفضيلات سريعة (اختياري)' : 'Quick preferences (optional)'}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setStepFree((v) => !v)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors',
                      stepFree
                        ? 'bg-nile text-white border-nile'
                        : 'bg-background border-border hover:border-gold/60'
                    )}
                  >
                    <Accessibility className="h-3.5 w-3.5" />
                    {isAr ? 'مسار بدون سلالم (مصاعد)' : 'Step-free elevators'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIncludeDining((v) => !v)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors',
                      includeDining
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background border-border hover:border-gold/60'
                    )}
                  >
                    <Utensils className="h-3.5 w-3.5" />
                    {isAr ? 'استراحة مطعم / كافيه' : 'Include dining stop'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsReturning((v) => !v)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors',
                      isReturning
                        ? 'bg-gold/25 border-gold text-foreground'
                        : 'bg-background border-border hover:border-gold/60'
                    )}
                  >
                    <History className="h-3.5 w-3.5" />
                    {isAr ? 'زرت المتحف قبل كده' : 'Returning visitor'}
                  </button>
                </div>
              </div>

              <div className="pt-2 space-y-2.5">
                <button
                  type="button"
                  onClick={startJourney}
                  disabled={generateJourney.isPending}
                  data-testid="button-start-my-journey"
                  className="w-full rounded-full bg-primary text-primary-foreground py-3.5 px-6 text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {generateJourney.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t('plan.weaving')}
                    </>
                  ) : (
                    <>
                      {t('onb.startMyJourney')}
                      <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                    </>
                  )}
                </button>

                <Link
                  href="/plan"
                  onClick={() =>
                    syncSession({
                      mode: isGroup ? 'group' : 'solo',
                      availableMinutes,
                      includeDining,
                      entryGate: chosenGate,
                      previousVisits: isReturning ? 1 : 0,
                    })
                  }
                  data-testid="link-fine-tune-plan"
                  className="block text-center text-xs text-muted-foreground hover:text-primary underline underline-offset-4"
                >
                  {isAr ? 'خيارات إضافية (البوابة، تفاصيل أكثر)' : 'More options (entry gate & advanced plan)'}
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PairCard({
  card,
  textMode,
  focused,
  onPick,
  onFocus,
  index,
}: {
  card: DnaComparisonCard;
  textMode: boolean;
  focused: boolean;
  onPick: () => void;
  onFocus: () => void;
  index: number;
}) {
  return (
    <motion.button
      type="button"
      role="radio"
      aria-checked={focused}
      aria-label={`${card.title}. ${card.textAlternative}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      whileTap={{ scale: 0.97 }}
      onClick={onPick}
      onFocus={onFocus}
      data-testid={`button-pick-${index === 0 ? 'left' : 'right'}`}
      className={cn(
        'text-start rounded-2xl overflow-hidden bg-card border-2 transition-colors focus:outline-none',
        focused ? 'border-gold shadow-lg ring-2 ring-gold/40' : 'border-card-border hover:border-gold/50'
      )}
    >
      {!textMode && <StopImage src={card.imageUrl} alt={card.imageAlt} className="aspect-[3/4]" />}
      <div className="p-3 md:p-4">
        <div className="font-display text-base md:text-lg leading-tight">{card.title}</div>
        <div className="text-xs text-muted-foreground mt-0.5">{card.subtitle}</div>
        {textMode && <p className="mt-3 text-sm leading-relaxed">{card.textAlternative}</p>}
      </div>
    </motion.button>
  );
}
