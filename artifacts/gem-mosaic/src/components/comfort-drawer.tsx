import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  RotateCcw,
  Type,
  Contrast,
  Sparkles,
  Accessibility,
  Footprints,
  Headphones,
  Ear,
  Eye,
  Baby,
  Globe,
  BookOpen,
  Gauge,
  Armchair,
  Check,
} from 'lucide-react';
import { useComfort, type TextSizeScale } from '@/lib/comfort';
import { LANGUAGES, useI18n } from '@/lib/i18n';
import { CONTENT_DEPTHS, REST_PREFERENCES, WALKING_PACES } from '@/lib/visit-modes';
import { cn } from '@/lib/utils';

const TEXT_SIZES: { value: TextSizeScale; key: string; sampleClass: string }[] = [
  { value: 'standard', key: 'comfort.textStandard', sampleClass: 'text-xs' },
  { value: 'large', key: 'comfort.textLarge', sampleClass: 'text-sm' },
  { value: 'xlarge', key: 'comfort.textXlarge', sampleClass: 'text-base' },
];

export function ComfortDrawer() {
  const { prefs, updatePrefs, togglePref, resetPrefs, drawerOpen, setDrawerOpen, activeCount } = useComfort();
  const { t, lang, setLang } = useI18n();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen, setDrawerOpen]);

  return (
    <AnimatePresence>
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="comfort-drawer-title"
          data-testid="drawer-comfort"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: lang === 'ar' ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: lang === 'ar' ? '-100%' : '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 w-full max-w-md h-full bg-background border-s border-border shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-border bg-card/85">
              <div>
                <div className="flex items-center gap-2">
                  <h2 id="comfort-drawer-title" className="font-display text-2xl leading-tight">
                    {t('comfort.title')}
                  </h2>
                  {activeCount > 0 && (
                    <span className="rounded-full bg-gold/15 border border-gold/40 px-2 py-0.5 text-[11px] font-medium text-foreground">
                      {t('comfort.activeBadge', { n: activeCount })}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">{t('comfort.subtitle')}</p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={t('comfort.close')}
                data-testid="button-close-comfort-drawer"
                className="p-2 rounded-full border border-border bg-card hover:bg-secondary transition-colors shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
              {/* Language */}
              <section aria-labelledby="comfort-sec-lang">
                <div id="comfort-sec-lang" className="flex items-center gap-2 eyebrow text-gold mb-2.5">
                  <Globe className="h-3.5 w-3.5" />
                  {t('comfort.sectionLanguage')}
                </div>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('comfort.sectionLanguage')}>
                  {LANGUAGES.map((l) => {
                    const active = l.code === lang;
                    return (
                      <button
                        key={l.code}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setLang(l.code)}
                        data-testid={`comfort-lang-${l.code}`}
                        className={cn(
                          'flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-start transition-colors',
                          active
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-card border-card-border hover:border-gold/60',
                        )}
                      >
                        <span className={cn('text-sm font-medium', l.code === 'ar' && 'font-ar')}>
                          {l.nativeName}
                        </span>
                        {active && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Display & Readability */}
              <section aria-labelledby="comfort-sec-display">
                <div id="comfort-sec-display" className="flex items-center gap-2 eyebrow text-gold mb-2.5">
                  <Type className="h-3.5 w-3.5" />
                  {t('comfort.sectionDisplay')}
                </div>

                <div className="mb-3">
                  <div className="text-xs font-medium text-muted-foreground mb-1.5">{t('comfort.textSize')}</div>
                  <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('comfort.textSize')}>
                    {TEXT_SIZES.map((sz) => {
                      const active = prefs.textSize === sz.value;
                      return (
                        <button
                          key={sz.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => updatePrefs({ textSize: sz.value })}
                          data-testid={`comfort-text-${sz.value}`}
                          className={cn(
                            'rounded-xl border py-2.5 px-2 text-center font-medium transition-colors',
                            active
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-card border-card-border hover:border-gold/60',
                          )}
                        >
                          <span className={sz.sampleClass}>{t(sz.key)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <ComfortSwitchRow
                    icon={Contrast}
                    label={t('comfort.highContrast')}
                    desc={t('comfort.highContrastDesc')}
                    checked={prefs.highContrast}
                    onToggle={() => togglePref('highContrast')}
                    testId="comfort-toggle-highContrast"
                  />
                  <ComfortSwitchRow
                    icon={Sparkles}
                    label={t('comfort.reducedMotion')}
                    desc={t('comfort.reducedMotionDesc')}
                    checked={prefs.reducedMotion}
                    onToggle={() => togglePref('reducedMotion')}
                    testId="comfort-toggle-reducedMotion"
                  />
                </div>
              </section>

              {/* Content Depth */}
              <section aria-labelledby="comfort-sec-depth">
                <div id="comfort-sec-depth" className="flex items-center gap-2 eyebrow text-gold mb-2.5">
                  <BookOpen className="h-3.5 w-3.5" />
                  {t('comfort.sectionDepth')}
                </div>
                <div className="space-y-1.5" role="radiogroup" aria-label={t('comfort.sectionDepth')}>
                  {CONTENT_DEPTHS.map((depth) => {
                    const active = prefs.defaultContentDepth === depth;
                    return (
                      <button
                        key={depth}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => updatePrefs({ defaultContentDepth: depth })}
                        data-testid={`comfort-depth-${depth}`}
                        className={cn(
                          'w-full text-start rounded-xl border px-3.5 py-2.5 transition-colors flex items-center justify-between gap-3',
                          active
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-card border-card-border hover:border-gold/60',
                        )}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium">{t(`depth.${depth}`)}</div>
                          <div className={cn('text-xs mt-0.5', active ? 'opacity-85' : 'text-muted-foreground')}>
                            {t(`depth.${depth}Desc`)}
                          </div>
                        </div>
                        {active && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Walking Pace & Mobility */}
              <section aria-labelledby="comfort-sec-mobility">
                <div id="comfort-sec-mobility" className="flex items-center gap-2 eyebrow text-gold mb-2.5">
                  <Gauge className="h-3.5 w-3.5" />
                  {t('comfort.sectionMobility')}
                </div>

                <div className="mb-3">
                  <div className="text-xs font-medium text-muted-foreground mb-1.5">{t('comfort.walkingPace')}</div>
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
                          data-testid={`comfort-pace-${pace}`}
                          className={cn(
                            'rounded-xl border py-2 px-2 text-center text-xs font-medium transition-colors',
                            active
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-card border-card-border hover:border-gold/60',
                          )}
                        >
                          {t(`pace.${pace}`)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mb-3">
                  <div className="text-xs font-medium text-muted-foreground mb-1.5">{t('comfort.restFrequency')}</div>
                  <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label={t('comfort.restFrequency')}>
                    {REST_PREFERENCES.map((rest) => {
                      const active = prefs.restPreference === rest;
                      return (
                        <button
                          key={rest}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => updatePrefs({ restPreference: rest })}
                          data-testid={`comfort-rest-${rest}`}
                          className={cn(
                            'rounded-xl border py-2 px-1.5 text-center text-xs font-medium transition-colors',
                            active
                              ? 'bg-nile text-primary-foreground border-nile'
                              : 'bg-card border-card-border hover:border-gold/60',
                          )}
                        >
                          {t(`rest.${rest}`)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <ComfortSwitchRow
                    icon={Accessibility}
                    label={t('comfort.stepFree')}
                    desc={t('comfort.stepFreeDesc')}
                    checked={prefs.wheelchairFriendly || prefs.stepFreeRequired}
                    onToggle={() => {
                      const next = !(prefs.wheelchairFriendly || prefs.stepFreeRequired);
                      updatePrefs({
                        wheelchairFriendly: next,
                        stepFreeRequired: next,
                        avoidStairs: next ? true : prefs.avoidStairs,
                      });
                    }}
                    testId="comfort-toggle-stepFree"
                  />
                  <ComfortSwitchRow
                    icon={Footprints}
                    label={t('comfort.avoidStairs')}
                    desc={t('comfort.avoidStairsDesc')}
                    checked={prefs.avoidStairs}
                    onToggle={() => togglePref('avoidStairs')}
                    testId="comfort-toggle-avoidStairs"
                  />
                  <ComfortSwitchRow
                    icon={Armchair}
                    label={t('comfort.reducedWalking')}
                    desc={t('comfort.reducedWalkingDesc')}
                    checked={prefs.reducedWalking}
                    onToggle={() => togglePref('reducedWalking')}
                    testId="comfort-toggle-reducedWalking"
                  />
                </div>
              </section>

              {/* Sensory, Audio & Family */}
              <section aria-labelledby="comfort-sec-sensory">
                <div id="comfort-sec-sensory" className="flex items-center gap-2 eyebrow text-gold mb-2.5">
                  <Headphones className="h-3.5 w-3.5" />
                  {t('comfort.sectionSensory')}
                </div>
                <div className="space-y-2">
                  <ComfortSwitchRow
                    icon={Headphones}
                    label={t('comfort.audioFirst')}
                    desc={t('comfort.audioFirstDesc')}
                    checked={prefs.audioFirst}
                    onToggle={() => togglePref('audioFirst')}
                    testId="comfort-toggle-audioFirst"
                  />
                  <ComfortSwitchRow
                    icon={Ear}
                    label={t('comfort.sensoryFriendly')}
                    desc={t('comfort.sensoryFriendlyDesc')}
                    checked={prefs.sensoryFriendly}
                    onToggle={() => {
                      const next = !prefs.sensoryFriendly;
                      updatePrefs({ sensoryFriendly: next, lowStimulation: next });
                    }}
                    testId="comfort-toggle-sensoryFriendly"
                  />
                  <ComfortSwitchRow
                    icon={Eye}
                    label={t('comfort.visualSupport')}
                    desc={t('comfort.visualSupportDesc')}
                    checked={prefs.visualImpairmentSupport}
                    onToggle={() => togglePref('visualImpairmentSupport')}
                    testId="comfort-toggle-visualSupport"
                  />
                  <ComfortSwitchRow
                    icon={BookOpen}
                    label={t('comfort.hearingSupport')}
                    desc={t('comfort.hearingSupportDesc')}
                    checked={prefs.hearingImpairmentSupport}
                    onToggle={() => togglePref('hearingImpairmentSupport')}
                    testId="comfort-toggle-hearingSupport"
                  />
                  <ComfortSwitchRow
                    icon={Baby}
                    label={t('comfort.childFriendly')}
                    desc={t('comfort.childFriendlyDesc')}
                    checked={prefs.childFriendly}
                    onToggle={() => togglePref('childFriendly')}
                    testId="comfort-toggle-childFriendly"
                  />
                </div>
              </section>
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-border bg-card/85 flex items-center justify-between gap-3">
              <span className="text-[11px] text-muted-foreground">{t('comfort.alwaysEditable')}</span>
              <button
                type="button"
                onClick={resetPrefs}
                data-testid="button-reset-comfort"
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-medium hover:bg-secondary transition-colors shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t('comfort.reset')}
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

function ComfortSwitchRow({
  icon: Icon,
  label,
  desc,
  checked,
  onToggle,
  testId,
}: {
  icon: typeof Accessibility;
  label: string;
  desc: string;
  checked: boolean;
  onToggle: () => void;
  testId: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      data-testid={testId}
      className={cn(
        'w-full flex items-center gap-3 rounded-xl border p-3 text-start transition-colors',
        checked ? 'bg-nile/12 border-nile text-foreground' : 'bg-card border-card-border hover:border-gold/50',
      )}
    >
      <span
        className={cn(
          'h-9 w-9 rounded-lg grid place-items-center shrink-0',
          checked ? 'bg-nile text-primary-foreground' : 'bg-secondary text-primary',
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-medium leading-snug">{label}</span>
        <span className="block text-xs text-muted-foreground leading-snug mt-0.5">{desc}</span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'h-6 w-11 rounded-full p-0.5 transition-colors shrink-0',
          checked ? 'bg-nile' : 'bg-muted',
        )}
      >
        <span
          className={cn(
            'block h-5 w-5 rounded-full bg-card shadow-xs transition-transform',
            checked && 'translate-x-5 rtl:-translate-x-5',
          )}
        />
      </span>
    </button>
  );
}
