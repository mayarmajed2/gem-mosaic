import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Zap,
  Compass,
  BookOpen,
  Baby,
  Accessibility,
  Play,
  Pause,
  Square,
  ShieldAlert,
  Sparkles,
  Volume2,
  Armchair,
  Ear,
  GraduationCap,
} from 'lucide-react';
import type {
  ContentDepthLevel,
  Journey,
  MuseumStop,
} from '@workspace/api-client-react';
import { useI18n } from '@/lib/i18n';
import { useComfort } from '@/lib/comfort';
import { cn } from '@/lib/utils';

const DEPTH_ITEMS: { id: ContentDepthLevel; icon: typeof Zap }[] = [
  { id: 'quick_story', icon: Zap },
  { id: 'explore', icon: Compass },
  { id: 'deep_dive', icon: BookOpen },
  { id: 'young_explorer', icon: Baby },
  { id: 'accessible_alternative', icon: Accessibility },
];

export function resolveInitialDepth(
  journey: Journey,
  memberName?: string | null,
  comfortDefault?: ContentDepthLevel,
): ContentDepthLevel {
  if (memberName) {
    const m = journey.members.find((x) => x.name === memberName);
    if (m?.preferredContentDepth) return m.preferredContentDepth;
  }
  if (journey.preferredContentDepth) return journey.preferredContentDepth;
  if (comfortDefault) return comfortDefault;
  return 'explore';
}

interface ContentDepthViewerProps {
  stop: MuseumStop;
  journey: Journey;
  activeMemberName?: string | null;
  compact?: boolean;
  onDepthChange?: (depth: ContentDepthLevel) => void;
}

export function ContentDepthViewer({
  stop,
  journey,
  activeMemberName,
  compact = false,
  onDepthChange,
}: ContentDepthViewerProps) {
  const { t, meta: langMeta } = useI18n();
  const { prefs } = useComfort();

  const [depth, setDepth] = useState<ContentDepthLevel>(() =>
    resolveInitialDepth(journey, activeMemberName, prefs.defaultContentDepth),
  );
  const [speechState, setSpeechState] = useState<'idle' | 'playing' | 'paused'>('idle');

  // Re-initialize depth when switching stop, member, or journey preferredContentDepth
  useEffect(() => {
    setDepth(resolveInitialDepth(journey, activeMemberName, prefs.defaultContentDepth));
  }, [stop.id, activeMemberName, journey.preferredContentDepth, prefs.defaultContentDepth]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [stop.id, depth]);

  const levels = stop.contentLevels;
  if (!levels) return null;

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const selectDepth = (next: ContentDepthLevel) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSpeechState('idle');
    }
    setDepth(next);
    onDepthChange?.(next);
  };

  const playAccessibleNarration = () => {
    if (!speechSupported) return;
    const synth = window.speechSynthesis;
    if (speechState === 'paused') {
      synth.resume();
      setSpeechState('playing');
      return;
    }
    synth.cancel();
    const acc = levels.accessible_alternative;
    const script = `${acc.title}. ${acc.plainLanguageSummary} ${acc.audioDescription} ${acc.seatedViewingTip}`;
    const u = new SpeechSynthesisUtterance(script);
    u.lang = langMeta.speechLang;
    u.rate = 0.94;
    u.onend = () => setSpeechState('idle');
    u.onerror = () => setSpeechState('idle');
    synth.speak(u);
    setSpeechState('playing');
  };

  return (
    <div
      className={cn(
        'rounded-2xl border border-card-border bg-secondary/35',
        compact ? 'p-3 space-y-2.5' : 'p-4 space-y-3',
      )}
      data-testid={compact ? 'content-depth-compact' : 'content-depth-full'}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="eyebrow text-gold">{t('depth.switchAnytime')}</span>
        {depth === 'quick_story' && (
          <span className="text-[11px] font-mono text-muted-foreground">
            {t('depth.readSec', { s: levels.quick_story.estimatedReadSeconds })}
          </span>
        )}
      </div>

      {/* 5-Level Unrestricted Depth Switcher */}
      <div
        role="tablist"
        aria-label={t('depth.switchAnytime')}
        className="flex flex-wrap gap-1.5"
      >
        {DEPTH_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = depth === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectDepth(item.id)}
              data-testid={`button-depth-${item.id}`}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium border transition-all',
                active
                  ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                  : 'bg-card border-card-border text-foreground hover:border-gold/70',
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{t(`depth.${item.id}`)}</span>
            </button>
          );
        })}
      </div>

      {/* Depth Content Panel */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${stop.id}-${depth}`}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16 }}
          className="space-y-2.5"
          data-testid={`panel-depth-${depth}`}
        >
          {depth === 'quick_story' && (
            <div className="space-y-1.5">
              <h4 className="font-display text-lg leading-snug">{levels.quick_story.title}</h4>
              <p className="text-sm leading-relaxed text-foreground/90">
                {levels.quick_story.body}
              </p>
            </div>
          )}

          {depth === 'explore' && (
            <div className="space-y-2">
              <h4 className="font-display text-lg leading-snug">{levels.explore.title}</h4>
              <p className="text-sm leading-relaxed text-foreground/90">
                {levels.explore.body}
              </p>
              <div className="rounded-xl bg-gold/12 border border-gold/30 p-2.5 text-xs flex items-start gap-2">
                <Sparkles className="h-3.5 w-3.5 text-gold shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-foreground">{t('depth.keyTakeaway')}: </span>
                  <span className="text-foreground/85">{levels.explore.keyTakeaway}</span>
                </div>
              </div>
            </div>
          )}

          {depth === 'deep_dive' && (
            <div className="space-y-2">
              <h4 className="font-display text-lg leading-snug">{levels.deep_dive.title}</h4>
              <p className="text-sm leading-relaxed text-foreground/90">
                {levels.deep_dive.body}
              </p>
              <div className="rounded-xl bg-primary/8 border border-primary/25 p-2.5 text-xs flex items-start gap-2">
                <GraduationCap className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-foreground">{t('depth.scholarlyContext')}: </span>
                  <span className="text-muted-foreground">{levels.deep_dive.scholarlyContext}</span>
                </div>
              </div>
            </div>
          )}

          {depth === 'young_explorer' && (
            <div className="space-y-2">
              <h4 className="font-display text-lg leading-snug">{levels.young_explorer.title}</h4>
              <p className="text-sm leading-relaxed text-foreground/90">
                {levels.young_explorer.story}
              </p>
              <div className="rounded-xl bg-nile/12 border border-nile/30 p-2.5 text-xs space-y-1">
                <div className="font-semibold text-nile flex items-center gap-1.5">
                  <Baby className="h-3.5 w-3.5" /> {t('depth.observationActivity')}
                </div>
                <p className="text-foreground/90 leading-relaxed">
                  {levels.young_explorer.observationActivity}
                </p>
              </div>
              <div
                className="rounded-xl bg-terracotta/10 border border-terracotta/25 px-2.5 py-2 text-[11px] flex items-start gap-2 text-foreground/85"
                data-testid="young-explorer-safety-note"
              >
                <ShieldAlert className="h-3.5 w-3.5 text-terracotta shrink-0 mt-0.5" />
                <span>
                  <strong className="text-terracotta">{t('depth.safetyNote')}: </strong>
                  {levels.young_explorer.safetyNote}
                </span>
              </div>
            </div>
          )}

          {depth === 'accessible_alternative' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-lg leading-snug">
                  {levels.accessible_alternative.title}
                </h4>
                {speechSupported && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (speechState === 'playing') {
                          window.speechSynthesis.pause();
                          setSpeechState('paused');
                        } else {
                          playAccessibleNarration();
                        }
                      }}
                      data-testid="button-accessible-audio"
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-3 py-1.5 text-xs font-medium"
                    >
                      {speechState === 'playing' ? (
                        <>
                          <Pause className="h-3.5 w-3.5" /> {t('depth.pauseAudio')}
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" /> {t('depth.playAudio')}
                        </>
                      )}
                    </button>
                    {speechState !== 'idle' && (
                      <button
                        type="button"
                        onClick={() => {
                          window.speechSynthesis.cancel();
                          setSpeechState('idle');
                        }}
                        aria-label={t('depth.stopAudio')}
                        className="p-1.5 rounded-full border border-border hover:bg-secondary"
                      >
                        <Square className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-card border border-card-border p-2.5 text-xs space-y-1">
                <div className="font-semibold text-foreground">{t('depth.plainLanguage')}</div>
                <p className="text-foreground/90 leading-relaxed">
                  {levels.accessible_alternative.plainLanguageSummary}
                </p>
              </div>

              <div className="rounded-xl bg-card border border-card-border p-2.5 text-xs space-y-1">
                <div className="font-semibold text-primary flex items-center gap-1.5">
                  <Volume2 className="h-3.5 w-3.5" /> {t('depth.audioTranscript')}
                </div>
                <p className="text-foreground/90 leading-relaxed">
                  {levels.accessible_alternative.audioDescription}
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-secondary/70 p-2.5 flex items-start gap-2">
                  <Ear className="h-3.5 w-3.5 text-nile shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block">{t('depth.sensoryNotes')}</span>
                    <span className="text-muted-foreground">{levels.accessible_alternative.sensoryNotes}</span>
                  </div>
                </div>
                <div className="rounded-xl bg-secondary/70 p-2.5 flex items-start gap-2">
                  <Armchair className="h-3.5 w-3.5 text-gold shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block">{t('depth.seatedTip')}</span>
                    <span className="text-muted-foreground">{levels.accessible_alternative.seatedViewingTip}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
