import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  User,
  Users,
  Heart,
  Baby,
  GraduationCap,
  Compass,
  Clock,
  Coffee,
  ChevronDown,
  ChevronUp,
  Check,
  Accessibility,
  Footprints,
  Headphones,
  Ear,
  Type,
  Contrast,
  Sparkles,
  Armchair,
  SlidersHorizontal,
  Gauge,
  BookOpen,
} from 'lucide-react';
import type {
  VisitMode,
  VisitorContextOrigin,
} from '@workspace/api-client-react';
import {
  CONTENT_DEPTHS,
  DURATION_PRESETS,
  VISIT_MODES,
  WALKING_PACES,
  getRecommendedVisitModes,
  type OnboardingGroupOption,
} from '@/lib/visit-modes';
import { useComfort } from '@/lib/comfort';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const GROUP_OPTIONS: {
  id: OnboardingGroupOption;
  icon: typeof User;
  accent: string;
}[] = [
  { id: 'solo', icon: User, accent: 'text-primary bg-primary/10' },
  { id: 'couple', icon: Heart, accent: 'text-terracotta bg-terracotta/12' },
  { id: 'family', icon: Baby, accent: 'text-nile bg-nile/12' },
  { id: 'friends', icon: Users, accent: 'text-gold bg-gold/15' },
  { id: 'educational', icon: GraduationCap, accent: 'text-primary bg-primary/10' },
  { id: 'other', icon: Compass, accent: 'text-muted-foreground bg-secondary' },
];

export function formatDurationLabel(
  minutes: number,
  t: (k: string, vars?: Record<string, string | number>) => string,
) {
  if (minutes < 60) return t('onb.minutesShort', { m: minutes });
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? t('onb.hoursOnly', { h }) : t('onb.hoursMinutes', { h, m });
}

export function StepGroup({
  value,
  onSelect,
  isReturning,
  onReturningChange,
  origin,
  onOriginChange,
}: {
  value: OnboardingGroupOption | null;
  onSelect: (opt: OnboardingGroupOption) => void;
  isReturning: boolean;
  onReturningChange: (v: boolean) => void;
  origin: VisitorContextOrigin;
  onOriginChange: (v: VisitorContextOrigin) => void;
}) {
  const { t } = useI18n();
  return (
    <motion.div
      key="step-group"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      data-testid="step-onboarding-group"
    >
      <div className="eyebrow text-gold">{t('onb.groupEyebrow')}</div>
      <h1 className="text-3xl md:text-5xl font-display mt-2">{t('onb.groupTitle')}</h1>
      <p className="text-muted-foreground mt-2 max-w-2xl">{t('onb.groupSub')}</p>

      <div className="mt-6 grid grid-cols-2 md:grid-cols-3 gap-3" role="radiogroup" aria-label={t('onb.groupTitle')}>
        {GROUP_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelect(opt.id)}
              data-testid={`button-group-${opt.id}`}
              className={cn(
                'relative text-start rounded-2xl border p-4 md:p-5 transition-all active:scale-[0.98]',
                active
                  ? 'border-primary bg-primary/6 ring-2 ring-primary/40 shadow-md'
                  : 'border-card-border bg-card hover:border-gold/60',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={cn('h-10 w-10 rounded-xl grid place-items-center', opt.accent)}>
                  <Icon className="h-5 w-5" />
                </span>
                {active && (
                  <span className="h-6 w-6 rounded-full bg-primary text-primary-foreground grid place-items-center">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>
              <div className="font-display text-xl mt-3.5">{t(`onb.grp.${opt.id}`)}</div>
              <div className="text-xs text-muted-foreground mt-1 leading-relaxed">{t(`onb.grp.${opt.id}Desc`)}</div>
            </button>
          );
        })}
      </div>

      {/* Subtle optional context chips */}
      <div className="mt-6 grid sm:grid-cols-2 gap-4 rounded-2xl bg-card/70 border border-card-border p-4">
        <div>
          <div className="text-xs font-medium text-muted-foreground mb-2">{t('onb.familiarityLabel')}</div>
          <div className="flex gap-2">
            {[
              { label: t('plan.firstTime'), val: false, id: 'first' },
              { label: t('plan.returning'), val: true, id: 'returning' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={isReturning === item.val}
                onClick={() => onReturningChange(item.val)}
                data-testid={`button-onb-familiarity-${item.id}`}
                className={cn(
                  'flex-1 rounded-xl border py-2 px-3 text-xs font-medium transition-colors',
                  isReturning === item.val
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-background border-border hover:border-gold/60',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-muted-foreground mb-2">{t('onb.originLabel')}</div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['local_egyptian', 'onb.originLocal'],
                ['international', 'onb.originInternational'],
                ['diaspora', 'onb.originDiaspora'],
              ] as [VisitorContextOrigin, string][]
            ).map(([val, key]) => (
              <button
                key={val}
                type="button"
                aria-pressed={origin === val}
                onClick={() => onOriginChange(origin === val ? 'unspecified' : val)}
                data-testid={`button-onb-origin-${val}`}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                  origin === val
                    ? 'bg-gold/20 border-gold text-foreground'
                    : 'bg-background border-border text-muted-foreground hover:border-gold/60',
                )}
              >
                {t(key)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function StepTime({
  minutes,
  onMinutesChange,
  includeDining,
  onDiningChange,
}: {
  minutes: number;
  onMinutesChange: (m: number) => void;
  includeDining: boolean;
  onDiningChange: (v: boolean) => void;
}) {
  const { t } = useI18n();
  return (
    <motion.div
      key="step-time"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      data-testid="step-onboarding-time"
    >
      <div className="eyebrow text-gold">{t('onb.timeEyebrow')}</div>
      <h1 className="text-3xl md:text-5xl font-display mt-2">{t('onb.timeTitle')}</h1>
      <p className="text-muted-foreground mt-2 max-w-2xl">{t('onb.timeSub')}</p>

      <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3" role="radiogroup" aria-label={t('onb.timeTitle')}>
        {DURATION_PRESETS.map((preset) => {
          const active = minutes === preset.minutes;
          return (
            <button
              key={preset.key}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onMinutesChange(preset.minutes)}
              data-testid={`button-duration-${preset.key}`}
              className={cn(
                'rounded-2xl border p-4 text-start transition-all active:scale-[0.98] flex items-center justify-between gap-2',
                active
                  ? 'bg-primary text-primary-foreground border-primary shadow-md'
                  : 'bg-card border-card-border hover:border-gold/60',
              )}
            >
              <div>
                <div className="font-display text-2xl">{t(`onb.dur.${preset.key}`)}</div>
                <div className={cn('text-xs font-mono mt-0.5', active ? 'opacity-80' : 'text-muted-foreground')}>
                  {t('onb.minutesShort', { m: preset.minutes })}
                </div>
              </div>
              <Clock className={cn('h-5 w-5 shrink-0', active ? 'text-[hsl(39_85%_70%)]' : 'text-gold')} />
            </button>
          );
        })}
      </div>

      {/* Custom 15 - 360 min slider */}
      <div className="mt-6 rounded-2xl bg-card border border-card-border p-5">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="onb-custom-duration" className="text-sm font-medium">
            {t('onb.customDuration')}
          </label>
          <span className="font-display text-3xl text-primary" data-testid="text-onb-duration">
            {formatDurationLabel(minutes, t)}
          </span>
        </div>
        <input
          id="onb-custom-duration"
          type="range"
          min={15}
          max={360}
          step={15}
          value={minutes}
          onChange={(e) => onMinutesChange(Number(e.target.value))}
          data-testid="slider-onb-minutes"
          className="mt-4 w-full accent-[hsl(var(--primary))]"
        />
        <div className="flex justify-between text-xs font-mono text-muted-foreground mt-1">
          <span>15m</span>
          <span>2h</span>
          <span>4h</span>
          <span>6h</span>
        </div>
      </div>

      {/* Optional dining toggle */}
      <button
        type="button"
        role="switch"
        aria-checked={includeDining}
        onClick={() => onDiningChange(!includeDining)}
        data-testid="toggle-onb-dining"
        className={cn(
          'mt-4 w-full flex items-center gap-3 rounded-2xl border p-4 text-start transition-colors',
          includeDining ? 'bg-gold/12 border-gold' : 'bg-card border-card-border hover:border-gold/50',
        )}
      >
        <Coffee className="h-5 w-5 text-terracotta shrink-0" />
        <span className="flex-1 text-sm font-medium">{t('onb.includeDiningToggle')}</span>
        <span
          aria-hidden="true"
          className={cn('h-6 w-11 rounded-full p-0.5 transition-colors shrink-0', includeDining ? 'bg-gold' : 'bg-muted')}
        >
          <span
            className={cn(
              'block h-5 w-5 rounded-full bg-card transition-transform',
              includeDining && 'translate-x-5 rtl:-translate-x-5',
            )}
          />
        </span>
      </button>
    </motion.div>
  );
}

export function StepVisitMode({
  value,
  onSelect,
  groupOption,
  availableMinutes,
  isReturning,
}: {
  value: VisitMode;
  onSelect: (mode: VisitMode) => void;
  groupOption: OnboardingGroupOption | null;
  availableMinutes: number;
  isReturning: boolean;
}) {
  const { t } = useI18n();
  const { accessibilityPayload } = useComfort();
  const [showAll, setShowAll] = useState(false);

  const recommended = getRecommendedVisitModes({
    groupOption,
    availableMinutes,
    isReturning,
    accessibility: accessibilityPayload,
  });
  const recommendedIds = new Set(recommended.map((m) => m.id));

  const visibleModes = showAll
    ? [...recommended, ...VISIT_MODES.filter((m) => !recommendedIds.has(m.id))]
    : recommended;

  return (
    <motion.div
      key="step-mode"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      data-testid="step-onboarding-mode"
    >
      <div className="eyebrow text-gold">{t('onb.modeEyebrow')}</div>
      <h1 className="text-3xl md:text-5xl font-display mt-2">{t('onb.modeTitle')}</h1>
      <p className="text-muted-foreground mt-2 max-w-2xl">{t('onb.modeSub')}</p>

      <div className="mt-6 grid sm:grid-cols-2 gap-3" role="radiogroup" aria-label={t('onb.modeTitle')}>
        {visibleModes.map((mode) => {
          const Icon = mode.icon;
          const active = value === mode.id;
          const isRec = recommendedIds.has(mode.id);
          return (
            <button
              key={mode.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelect(mode.id)}
              data-testid={`button-visit-mode-${mode.id}`}
              className={cn(
                'text-start rounded-2xl border p-4 transition-all active:scale-[0.99] flex items-start gap-3.5',
                active
                  ? 'border-primary bg-primary/6 ring-2 ring-primary/40 shadow-md'
                  : 'border-card-border bg-card hover:border-gold/60',
              )}
            >
              <span className={cn('h-10 w-10 rounded-xl border grid place-items-center shrink-0', mode.accentClass)}>
                <Icon className="h-5 w-5" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg leading-snug">{t(`vmode.${mode.id}`)}</span>
                  {active ? (
                    <span className="h-5 w-5 rounded-full bg-primary text-primary-foreground grid place-items-center shrink-0">
                      <Check className="h-3 w-3" />
                    </span>
                  ) : (
                    isRec && (
                      <span className="rounded-full bg-gold/15 border border-gold/40 px-2 py-0.5 text-[10px] font-medium text-foreground shrink-0">
                        {t('onb.recommendedBadge')}
                      </span>
                    )
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{t(`vmode.${mode.id}Desc`)}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={() => setShowAll((s) => !s)}
          aria-expanded={showAll}
          data-testid="button-toggle-all-visit-modes"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium hover:bg-secondary transition-colors"
        >
          {showAll ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          {showAll ? t('onb.hideAllModes') : t('onb.showAllModes')}
        </button>
      </div>
    </motion.div>
  );
}

export function StepComfort() {
  const { t } = useI18n();
  const { prefs, updatePrefs, togglePref, setDrawerOpen } = useComfort();

  const toggleCards: {
    id: string;
    icon: typeof Accessibility;
    label: string;
    active: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'wheelchairFriendly',
      icon: Accessibility,
      label: t('acc.wheelchairFriendly'),
      active: prefs.wheelchairFriendly || prefs.stepFreeRequired,
      onClick: () => {
        const next = !(prefs.wheelchairFriendly || prefs.stepFreeRequired);
        updatePrefs({
          wheelchairFriendly: next,
          stepFreeRequired: next,
          avoidStairs: next ? true : prefs.avoidStairs,
        });
      },
    },
    {
      id: 'avoidStairs',
      icon: Footprints,
      label: t('acc.avoidStairs'),
      active: prefs.avoidStairs,
      onClick: () => togglePref('avoidStairs'),
    },
    {
      id: 'reducedWalking',
      icon: Armchair,
      label: t('acc.reducedWalking'),
      active: prefs.reducedWalking,
      onClick: () => togglePref('reducedWalking'),
    },
    {
      id: 'frequentRests',
      icon: Clock,
      label: t('acc.frequentRests'),
      active: prefs.restPreference === 'frequent' || prefs.restPreference === 'essential',
      onClick: () =>
        updatePrefs({
          restPreference:
            prefs.restPreference === 'frequent' || prefs.restPreference === 'essential'
              ? 'regular'
              : 'frequent',
        }),
    },
    {
      id: 'audioFirst',
      icon: Headphones,
      label: t('acc.audioFirst'),
      active: prefs.audioFirst,
      onClick: () => togglePref('audioFirst'),
    },
    {
      id: 'sensoryFriendly',
      icon: Ear,
      label: t('acc.sensoryFriendly'),
      active: prefs.sensoryFriendly,
      onClick: () => {
        const next = !prefs.sensoryFriendly;
        updatePrefs({ sensoryFriendly: next, lowStimulation: next });
      },
    },
    {
      id: 'largeText',
      icon: Type,
      label: t('acc.largeText'),
      active: prefs.textSize !== 'standard',
      onClick: () =>
        updatePrefs({ textSize: prefs.textSize === 'standard' ? 'large' : 'standard' }),
    },
    {
      id: 'highContrast',
      icon: Contrast,
      label: t('acc.highContrast'),
      active: prefs.highContrast,
      onClick: () => togglePref('highContrast'),
    },
    {
      id: 'reducedMotion',
      icon: Sparkles,
      label: t('acc.reducedMotion'),
      active: prefs.reducedMotion,
      onClick: () => togglePref('reducedMotion'),
    },
    {
      id: 'childFriendly',
      icon: Baby,
      label: t('acc.childFriendly'),
      active: prefs.childFriendly,
      onClick: () => togglePref('childFriendly'),
    },
  ];

  return (
    <motion.div
      key="step-comfort"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      data-testid="step-onboarding-comfort"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow text-gold">{t('onb.comfortEyebrow')}</div>
          <h1 className="text-3xl md:text-5xl font-display mt-2">{t('onb.comfortTitle')}</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl">{t('onb.comfortSub')}</p>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          data-testid="button-onb-open-comfort-drawer"
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium hover:bg-secondary transition-colors"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
          {t('onb.openFullComfort')}
        </button>
      </div>

      {/* Multi-select comfort cards */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {toggleCards.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.active}
              onClick={item.onClick}
              data-testid={`onb-comfort-${item.id}`}
              className={cn(
                'flex items-center gap-3 rounded-2xl border p-3.5 text-start transition-all active:scale-[0.99]',
                item.active
                  ? 'bg-nile text-primary-foreground border-nile shadow-sm'
                  : 'bg-card border-card-border hover:border-gold/60',
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="flex-1 text-sm font-medium">{item.label}</span>
              {item.active && <Check className="h-4 w-4 shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* Walking Pace & Content Depth */}
      <div className="mt-6 grid md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-card border border-card-border p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-2.5">
            <Gauge className="h-3.5 w-3.5 text-gold" />
            {t('comfort.walkingPace')}
          </div>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('comfort.walkingPace')}>
            {WALKING_PACES.map((pace) => {
              const active = prefs.walkingPace === pace;
              return (
                <button
                  key={pace}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => updatePrefs({ walkingPace: pace })}
                  data-testid={`onb-pace-${pace}`}
                  className={cn(
                    'rounded-xl border py-2.5 px-2 text-center text-xs font-medium transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background border-border hover:border-gold/60',
                  )}
                >
                  {t(`pace.${pace}`)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-card border border-card-border p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-2.5">
            <BookOpen className="h-3.5 w-3.5 text-gold" />
            {t('comfort.sectionDepth')}
          </div>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t('comfort.sectionDepth')}>
            {CONTENT_DEPTHS.map((depth) => {
              const active = prefs.defaultContentDepth === depth;
              return (
                <button
                  key={depth}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => updatePrefs({ defaultContentDepth: depth })}
                  data-testid={`onb-depth-${depth}`}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background border-border hover:border-gold/60',
                  )}
                >
                  {t(`depth.${depth}`)}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
