import { useState } from 'react';
import { useLocation } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FlaskConical,
  Play,
  Loader2,
  X,
  CheckCircle2,
  Sparkles,
  Users,
  User,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { useGenerateJourney, useListGates } from '@workspace/api-client-react';
import type { Journey } from '@workspace/api-client-react';
import { JURY_SCENARIOS, type JuryScenarioDefinition } from '@/lib/jury-scenarios';
import { cacheJourney, setSession } from '@/lib/gem';
import { setActiveJuryScenario } from '@/lib/returning-visitor';
import { useI18n } from '@/lib/i18n';
import { useComfort } from '@/lib/comfort';
import { cn } from '@/lib/utils';

interface JuryDemoPanelProps {
  activeScenarioId?: string | null;
  onLaunched?: (journey: Journey, scenario: JuryScenarioDefinition) => void;
  compact?: boolean;
}

export function JuryDemoPanel({
  activeScenarioId,
  onLaunched,
  compact = false,
}: JuryDemoPanelProps) {
  const [, nav] = useLocation();
  const { t, lang } = useI18n();
  const isAr = lang === 'ar';
  const { updatePrefs } = useComfort();
  const gates = useListGates();
  const gen = useGenerateJourney();
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const entryGate = gates.data?.gates[0]?.gateNumber || '1';

  const launchScenario = (scenario: JuryScenarioDefinition) => {
    if (gen.isPending) return;
    setLaunchingId(scenario.id);
    setErrorMsg(null);

    const payload = scenario.buildPayload(entryGate, lang);

    // Sync comfort context to match the simulated visitor profile
    updatePrefs({
      wheelchairFriendly: Boolean(payload.accessibility.wheelchairFriendly),
      avoidStairs: Boolean(payload.accessibility.avoidStairs),
      stepFreeRequired: Boolean(
        payload.accessibility.stepFreeRequired || payload.accessibility.wheelchairFriendly,
      ),
      reducedWalking: Boolean(payload.accessibility.reducedWalking),
      audioFirst: Boolean(payload.accessibility.audioFirst),
      sensoryFriendly: Boolean(payload.accessibility.sensoryFriendly),
      lowStimulation: Boolean(payload.accessibility.sensoryFriendly),
      childFriendly: Boolean(payload.accessibility.childFriendly),
      walkingPace: scenario.walkingPace,
      restPreference: scenario.restPreference,
      defaultContentDepth: scenario.preferredContentDepth,
    });

    setSession({
      mode: payload.mode,
      members: payload.members,
      availableMinutes: payload.availableMinutes,
      entryGate: payload.entryGate,
      previousVisits: payload.previousVisits,
      visitMode: payload.visitMode,
      includeDining: payload.includeDining,
      completedStopIds: payload.completedStopIds ?? [],
      visitorContext: payload.visitorContext,
    });

    gen.mutate(
      { data: payload },
      {
        onSuccess: (journey) => {
          cacheJourney(journey);
          setActiveJuryScenario({
            scenarioId: scenario.id,
            journeyId: journey.id,
            titleEn: scenario.titleEn,
            titleAr: scenario.titleAr,
            launchedAt: new Date().toISOString(),
          });
          setLaunchingId(null);
          if (onLaunched) {
            onLaunched(journey, scenario);
          } else {
            nav(`/journey/${journey.id}`);
          }
        },
        onError: () => {
          setLaunchingId(null);
          setErrorMsg('Could not launch scenario through the live recommendation engine. Please retry.');
        },
      },
    );
  };

  const launchShowcaseStep = (scenarioId: string, demoStep?: 'tile' | 'mutate' | 'detour') => {
    const scenario = JURY_SCENARIOS.find((s) => s.id === scenarioId) ?? JURY_SCENARIOS[0];
    if (!scenario || gen.isPending) return;
    setLaunchingId(`showcase-${demoStep ?? 'tile'}`);
    setErrorMsg(null);
    const payload = scenario.buildPayload(entryGate, lang);
    setSession({
      mode: payload.mode,
      members: payload.members,
      availableMinutes: payload.availableMinutes,
      entryGate: payload.entryGate,
      previousVisits: payload.previousVisits,
      visitMode: payload.visitMode,
      includeDining: payload.includeDining,
      completedStopIds: payload.completedStopIds ?? [],
      visitorContext: payload.visitorContext,
    });
    gen.mutate(
      { data: payload },
      {
        onSuccess: (journey) => {
          cacheJourney(journey);
          setActiveJuryScenario({
            scenarioId: scenario.id,
            journeyId: journey.id,
            titleEn: scenario.titleEn,
            titleAr: scenario.titleAr,
            launchedAt: new Date().toISOString(),
          });
          setLaunchingId(null);
          const qs = demoStep && demoStep !== 'tile' ? `?demoStep=${demoStep}` : '';
          nav(`/journey/${journey.id}${qs}`);
        },
        onError: () => {
          setLaunchingId(null);
          setErrorMsg('Could not launch showcase step. Please retry.');
        },
      },
    );
  };

  return (
    <div className="space-y-4" data-testid="jury-demo-panel">
      {/* 60-Second Jury "Mic-Drop" Showcase Stepper */}
      <div
        className="rounded-2xl lapis-panel p-4 md:p-5 space-y-3 border border-[hsl(39_80%_60%/0.4)]"
        data-testid="panel-jury-60s-showcase"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="eyebrow text-[hsl(39_85%_72%)]">
              {isAr ? 'عرض لجنة التحكيم في ٦٠ ثانية' : 'Living Mosaic · 60-Second Jury Showcase'}
            </div>
            <h3 className="font-display text-xl text-white mt-0.5">
              {isAr ? '٤ خطوات فورية لإثبات القيمة المبتكرة' : '4 Instant Triggers to Prove Every Innovation Live'}
            </h3>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            disabled={gen.isPending}
            onClick={() => nav('/')}
            data-testid="button-showcase-step-1-gate"
            className="text-start rounded-xl bg-white/10 hover:bg-white/20 border border-[#E87722]/45 p-3 transition-colors"
          >
            <div className="text-[10px] font-mono text-[#FFB37A]">STEP 1 · PRE-ARRIVAL GATE</div>
            <div className="text-xs font-semibold text-white mt-0.5">
              {isAr ? 'بوابة ٢ (أوبر) + تصريح الوصول' : 'Uber → Gate 2 Arrival Pass & Map'}
            </div>
          </button>
          <button
            type="button"
            disabled={gen.isPending}
            onClick={() => launchShowcaseStep('egyptian-family-2h', 'tile')}
            data-testid="button-showcase-step-1-family"
            className="text-start rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 p-3 transition-colors"
          >
            <div className="text-[10px] font-mono text-[hsl(39_85%_72%)]">STEP 2 · TILE + BRIDGE</div>
            <div className="text-xs font-semibold text-white mt-0.5">
              {isAr ? 'قفل القطعة + جسر الحاضر (عائلة)' : 'Tile Lock + Past→Present Workshop'}
            </div>
          </button>
          <button
            type="button"
            disabled={gen.isPending}
            onClick={() => launchShowcaseStep('international-tourist-90m', 'detour')}
            data-testid="button-showcase-step-3-detour"
            className="text-start rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 p-3 transition-colors"
          >
            <div className="text-[10px] font-mono text-[hsl(39_85%_72%)]">STEP 3 · DNA + DETOUR</div>
            <div className="text-xs font-semibold text-white mt-0.5">
              {isAr ? 'تحوّل بصمة + مسار بديل للزحام' : 'Live DNA + Tutankhamun Detour'}
            </div>
          </button>
          <button
            type="button"
            disabled={gen.isPending}
            onClick={() => nav('/insights')}
            data-testid="button-showcase-step-4-ops"
            className="text-start rounded-xl bg-[#E87722]/25 hover:bg-[#E87722]/35 border border-[#E87722]/60 p-3 transition-colors"
          >
            <div className="text-[10px] font-mono text-[#F2D06B]">STEP 4 · PRISM & IMPACT</div>
            <div className="text-xs font-semibold text-white mt-0.5">
              {isAr ? 'المنشور الـ ١٢ وجهاً + أثر الحلقات الثلاث' : '12-Facet Prism & 3-Ring Uplift →'}
            </div>
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled={gen.isPending}
            onClick={() => launchShowcaseStep('international-tourist-90m', 'tile')}
            data-testid="button-showcase-step-1-solo"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white px-3.5 py-1.5 text-xs font-medium"
          >
            <User className="h-3.5 w-3.5 text-[#F2D06B]" />
            {isAr ? 'بدّل لتجربة الفردي (صدى توأم البصمة)' : 'Toggle Solo DNA-Twin Echo Demo'}
          </button>
          <button
            type="button"
            disabled={gen.isPending}
            onClick={() => launchShowcaseStep('international-tourist-90m', 'mutate')}
            data-testid="button-showcase-step-2-mutate"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37]/20 hover:bg-[#D4AF37]/30 border border-[#D4AF37]/45 text-[#F2D06B] px-3.5 py-1.5 text-xs font-semibold"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isAr ? 'إطلاق تحوّل البصمة الحي' : 'Trigger Live DNA Mutation'}
          </button>
        </div>
      </div>

      {/* Transparent Simulation Disclaimer */}
      <div
        className="rounded-2xl bg-terracotta/10 border border-terracotta/30 px-4 py-3 flex items-start gap-2.5 text-xs"
        data-testid="jury-simulation-disclaimer"
      >
        <FlaskConical className="h-4 w-4 text-terracotta shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <div className="font-semibold text-foreground">{t('jury.simBanner')}</div>
          <div className="text-muted-foreground">{t('jury.liveEngineNote')}</div>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-destructive/10 border border-destructive/30 p-3 text-xs text-destructive">
          {errorMsg}
        </div>
      )}

      <div className={cn('grid gap-3', compact ? 'grid-cols-1' : 'sm:grid-cols-2 lg:grid-cols-3')}>
        {JURY_SCENARIOS.map((sc) => {
          const isLaunching = launchingId === sc.id;
          const isActive = activeScenarioId === sc.id;
          const isGroup = sc.id === 'egyptian-family-2h' || sc.id === 'mixed-needs-group';
          return (
            <div
              key={sc.id}
              data-testid={`card-jury-scenario-${sc.id}`}
              className={cn(
                'rounded-2xl border p-4 flex flex-col justify-between gap-3 bg-card transition-all',
                isActive ? 'border-gold ring-1 ring-gold/40 shadow-md' : 'border-card-border hover:border-gold/60',
              )}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-mono font-semibold text-foreground">
                    #{sc.order} · {isGroup ? <Users className="h-3 w-3" /> : <User className="h-3 w-3" />}
                    {isAr ? sc.durationBadgeAr : sc.durationBadgeEn}
                  </span>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-nile">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Active
                    </span>
                  )}
                </div>

                <h3 className="font-display text-lg leading-snug">
                  {isAr ? sc.titleAr : sc.titleEn}
                </h3>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  {isAr ? sc.personaAr : sc.personaEn}
                </p>

                <ul className="space-y-1 pt-1">
                  {(isAr ? sc.expectedHighlightsAr : sc.expectedHighlightsEn).map((h) => (
                    <li key={h} className="text-[11px] text-foreground/85 flex items-start gap-1.5">
                      <Sparkles className="h-3 w-3 text-gold shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {t(`pace.${sc.walkingPace}`)}
                  </span>
                  <span>·</span>
                  <span>{t(`depth.${sc.preferredContentDepth}`)}</span>
                </div>
                <button
                  type="button"
                  disabled={gen.isPending}
                  onClick={() => launchScenario(sc)}
                  data-testid={`button-launch-jury-${sc.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-3.5 py-1.5 text-xs font-semibold hover:opacity-95 disabled:opacity-50 transition-opacity shrink-0"
                >
                  {isLaunching ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      {t('jury.launching')}
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 fill-current" />
                      {t('jury.launchBtn')}
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function JuryDemoModal({
  open,
  onClose,
  activeScenarioId,
}: {
  open: boolean;
  onClose: () => void;
  activeScenarioId?: string | null;
}) {
  const [, nav] = useLocation();
  const { t } = useI18n();

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-[hsl(226_50%_10%/0.5)] backdrop-blur-xs"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t('jury.title')}
            data-testid="modal-jury-demo"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed z-50 inset-x-4 top-6 bottom-6 mx-auto max-w-4xl rounded-3xl bg-background border border-card-border shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 bg-card/80">
              <div>
                <div className="eyebrow text-gold flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" /> {t('jury.eyebrow')}
                </div>
                <h2 className="font-display text-2xl leading-tight">{t('jury.title')}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                data-testid="button-close-jury-modal"
                className="p-2 rounded-full hover:bg-secondary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">
              <JuryDemoPanel
                activeScenarioId={activeScenarioId}
                onLaunched={(journey) => {
                  onClose();
                  nav(`/journey/${journey.id}`);
                }}
              />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
