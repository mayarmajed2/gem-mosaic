import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Battery,
  Coffee,
  Clock,
  Baby,
  BookOpen,
  Utensils,
  Shuffle,
  Footprints,
  Type,
  Accessibility,
  Compass,
  Globe,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  X,
  Check,
  Loader2,
  ShieldCheck,
  AlertCircle,
  Plus,
  Minus,
  MapPin,
  Waves,
} from 'lucide-react';
import {
  usePreviewReplanJourney,
  useReplanJourney,
  useListStops,
} from '@workspace/api-client-react';
import type {
  Journey,
  JourneyReplanInput,
  ReplanPreviewResponse,
  VisitMode,
  WalkingPace,
} from '@workspace/api-client-react';
import { useI18n } from '@/lib/i18n';
import { useComfort, type TextSizeScale } from '@/lib/comfort';
import { VISIT_MODES, WALKING_PACES } from '@/lib/visit-modes';
import { cn } from '@/lib/utils';

interface LivingContextMenuProps {
  journey: Journey;
  onJourneyUpdated: (journey: Journey, reason: string) => void;
  onImmediateNote: (message: string) => void;
  onCrowdDetourRequested?: () => void;
  onWanderedHere?: (stopId: string, stopName: string) => void;
}

export function LivingContextMenu({
  journey,
  onJourneyUpdated,
  onImmediateNote,
  onCrowdDetourRequested,
  onWanderedHere,
}: LivingContextMenuProps) {
  const { t, lang, setLang } = useI18n();
  const { prefs, updatePrefs } = useComfort();
  const [open, setOpen] = useState(false);
  const [subPicker, setSubPicker] = useState<'none' | 'pace' | 'visit_mode' | 'wandered'>('none');
  const allStopsQuery = useListStops();
  const [pendingPayload, setPendingPayload] = useState<JourneyReplanInput | null>(null);
  const [previewData, setPreviewData] = useState<ReplanPreviewResponse | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const previewMutation = usePreviewReplanJourney();
  const commitMutation = useReplanJourney();

  const requestRoutePreview = (payload: JourneyReplanInput) => {
    setOpen(false);
    setSubPicker('none');
    setPreviewError(null);
    setPendingPayload(payload);
    setPreviewData(null);
    previewMutation.mutate(
      { id: journey.id, data: { ...payload, preview: true } },
      {
        onSuccess: (res) => {
          setPreviewData(res);
        },
        onError: () => {
          setPreviewError('Could not generate a preview right now. Please try again.');
        },
      },
    );
  };

  const confirmRouteUpdate = () => {
    if (!pendingPayload) return;
    commitMutation.mutate(
      { id: journey.id, data: { ...pendingPayload, preview: false } },
      {
        onSuccess: (updated) => {
          // Sync matching comfort preferences when confirmed
          if (pendingPayload.trigger === 'accessible_route') {
            updatePrefs({
              wheelchairFriendly: true,
              avoidStairs: true,
              stepFreeRequired: true,
            });
          } else if (pendingPayload.trigger === 'change_walking_pace' && pendingPayload.newWalkingPace) {
            updatePrefs({ walkingPace: pendingPayload.newWalkingPace });
          } else if (pendingPayload.trigger === 'learn_more') {
            updatePrefs({ defaultContentDepth: 'deep_dive' });
          }
          onJourneyUpdated(
            updated,
            updated.lastReplanReason ?? previewData?.preview.summary ?? 'Route updated.',
          );
          setPendingPayload(null);
          setPreviewData(null);
        },
      },
    );
  };

  const handleLargerText = () => {
    const order: TextSizeScale[] = ['standard', 'large', 'xlarge'];
    const nextIdx = (order.indexOf(prefs.textSize) + 1) % order.length;
    const nextSize = order[nextIdx];
    updatePrefs({ textSize: nextSize });
    setOpen(false);
    const labelKey =
      nextSize === 'xlarge'
        ? 'comfort.textXlarge'
        : nextSize === 'large'
          ? 'comfort.textLarge'
          : 'comfort.textStandard';
    onImmediateNote(t('ctx.textLargerApplied', { size: t(labelKey) }));
  };

  const handleToggleLanguage = () => {
    const nextLang = lang === 'ar' ? 'en' : 'ar';
    setLang(nextLang);
    setOpen(false);
    onImmediateNote(
      nextLang === 'ar' ? 'تم التبديل إلى اللغة العربية.' : 'Switched interface language to English.',
    );
  };

  const stopNameById = (stopId: string): string => {
    const inProposed = previewData?.proposedJourney.stops.find((s) => s.stopId === stopId)?.stop;
    const inCurrent = journey.stops.find((s) => s.stopId === stopId)?.stop;
    const stop = inProposed ?? inCurrent;
    if (!stop) return stopId.replace(/-/g, ' ');
    return lang === 'ar' ? stop.arabicName : stop.name;
  };

  return (
    <>
      <div className="relative no-print">
        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v);
            setSubPicker('none');
          }}
          data-testid="button-living-context-toggle"
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors',
            open
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-card border-card-border hover:border-gold',
          )}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{t('ctx.button')}</span>
          {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              data-testid="menu-living-context"
              className="absolute end-0 mt-2 z-40 w-72 sm:w-80 rounded-2xl bg-card border border-card-border shadow-2xl p-2.5 space-y-2 max-h-[75dvh] overflow-y-auto"
            >
              <div className="px-2 pt-1 pb-2 border-b border-border/70">
                <div className="font-display text-base leading-tight">{t('ctx.title')}</div>
                <p className="text-[11px] text-muted-foreground mt-0.5">{t('ctx.subtitle')}</p>
              </div>

              {subPicker === 'wandered' ? (
                <div className="space-y-1.5 p-1" data-testid="subpicker-wandered-here">
                  <div className="flex items-center justify-between mb-1">
                    <span className="eyebrow text-gold">{t('lm.wanderedHereTitle')}</span>
                    <button
                      type="button"
                      onClick={() => setSubPicker('none')}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-muted-foreground pb-1">{t('lm.wanderedHereHint')}</p>
                  <div className="max-h-56 overflow-y-auto space-y-1">
                    {(allStopsQuery.data ?? []).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        data-testid={`button-wandered-stop-${st.id}`}
                        onClick={() => {
                          setOpen(false);
                          setSubPicker('none');
                          onWanderedHere?.(st.id, lang === 'ar' ? st.arabicName : st.name);
                        }}
                        className="w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-start border border-border bg-background hover:bg-secondary transition-colors"
                      >
                        <span className="truncate">{lang === 'ar' ? st.arabicName : st.name}</span>
                        <span className="text-[10px] text-muted-foreground shrink-0">{st.zone}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : subPicker === 'pace' ? (
                <div className="space-y-1.5 p-1" data-testid="subpicker-walking-pace">
                  <div className="flex items-center justify-between">
                    <span className="eyebrow text-gold">{t('ctx.pickPace')}</span>
                    <button
                      type="button"
                      onClick={() => setSubPicker('none')}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {WALKING_PACES.map((pace: WalkingPace) => (
                    <button
                      key={pace}
                      type="button"
                      data-testid={`button-ctx-pace-${pace}`}
                      onClick={() =>
                        requestRoutePreview({
                          trigger: 'change_walking_pace',
                          newWalkingPace: pace,
                        })
                      }
                      className={cn(
                        'w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium border transition-colors',
                        prefs.walkingPace === pace
                          ? 'bg-primary/10 border-primary text-primary'
                          : 'bg-background border-border hover:bg-secondary',
                      )}
                    >
                      <span>{t(`pace.${pace}`)}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {t(`pace.${pace}Desc`)}
                      </span>
                    </button>
                  ))}
                </div>
              ) : subPicker === 'visit_mode' ? (
                <div className="space-y-1 p-1" data-testid="subpicker-visit-mode">
                  <div className="flex items-center justify-between mb-1">
                    <span className="eyebrow text-gold">{t('ctx.pickVisitMode')}</span>
                    <button
                      type="button"
                      onClick={() => setSubPicker('none')}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-1">
                    {VISIT_MODES.map((vm) => {
                      const Icon = vm.icon;
                      const active = journey.visitMode === vm.id;
                      return (
                        <button
                          key={vm.id}
                          type="button"
                          data-testid={`button-ctx-mode-${vm.id}`}
                          onClick={() =>
                            requestRoutePreview({
                              trigger: 'change_visit_mode',
                              newVisitMode: vm.id as VisitMode,
                            })
                          }
                          className={cn(
                            'w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-start border transition-colors',
                            active
                              ? 'bg-primary/10 border-primary text-primary'
                              : 'bg-background border-border hover:bg-secondary',
                          )}
                        >
                          <Icon className="h-3.5 w-3.5 text-gold shrink-0" />
                          <span className="truncate">{t(`vmode.${vm.id}`)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  {/* Living Mosaic Instant Triggers: I Wandered Here & Crowd Surge Smart Detour */}
                  <div className="space-y-1 pb-1.5 border-b border-border/70">
                    <div className="grid grid-cols-2 gap-1.5">
                      {onWanderedHere && (
                        <button
                          type="button"
                          onClick={() => setSubPicker('wandered')}
                          data-testid="button-ctx-wandered-here"
                          className="flex items-center gap-1.5 rounded-xl border border-gold/45 bg-gold/12 hover:bg-gold/20 px-2.5 py-2 text-xs font-semibold text-start text-foreground transition-colors"
                        >
                          <MapPin className="h-3.5 w-3.5 text-gold shrink-0" />
                          <span className="leading-tight">{t('lm.wanderedHere')}</span>
                        </button>
                      )}
                      {onCrowdDetourRequested && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            onCrowdDetourRequested();
                          }}
                          data-testid="button-ctx-smart-detour"
                          className="flex items-center gap-1.5 rounded-xl border border-terracotta/40 bg-terracotta/10 hover:bg-terracotta/20 px-2.5 py-2 text-xs font-semibold text-start text-foreground transition-colors"
                        >
                          <Waves className="h-3.5 w-3.5 text-terracotta shrink-0" />
                          <span className="leading-tight">{t('lm.detourTitle')}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Immediate UI & Language Actions */}
                  <div className="space-y-1">
                    <div className="px-2 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                      {t('ctx.sectionInstant')}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={handleLargerText}
                        data-testid="button-ctx-larger-text"
                        className="flex items-center gap-2 rounded-xl border border-border bg-secondary/50 hover:bg-secondary px-2.5 py-2 text-xs font-medium text-start transition-colors"
                      >
                        <Type className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="leading-tight">{t('ctx.larger_text')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleLanguage}
                        data-testid="button-ctx-change-language"
                        className="flex items-center gap-2 rounded-xl border border-border bg-secondary/50 hover:bg-secondary px-2.5 py-2 text-xs font-medium text-start transition-colors"
                      >
                        <Globe className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="leading-tight">
                          {lang === 'ar' ? 'English' : 'العربية'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Route & Pacing Actions (Preview & Confirm) */}
                  <div className="space-y-0.5 pt-1 border-t border-border/60">
                    <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                      {t('ctx.sectionRoute')}
                    </div>
                    {[
                      {
                        id: 'need_break',
                        icon: Coffee,
                        label: t('ctx.need_break'),
                        onClick: () => requestRoutePreview({ trigger: 'need_break' }),
                      },
                      {
                        id: 'getting_tired',
                        icon: Battery,
                        label: t('ctx.getting_tired'),
                        onClick: () => requestRoutePreview({ trigger: 'getting_tired' }),
                      },
                      {
                        id: 'less_time',
                        icon: Clock,
                        label: t('ctx.less_time'),
                        onClick: () =>
                          requestRoutePreview({
                            trigger: 'less_time',
                            newAvailableMinutes: Math.max(30, journey.availableMinutes - 30),
                          }),
                      },
                      {
                        id: 'child_tired',
                        icon: Baby,
                        label: t('ctx.child_tired'),
                        onClick: () => requestRoutePreview({ trigger: 'child_tired' }),
                      },
                      {
                        id: 'learn_more',
                        icon: BookOpen,
                        label: t('ctx.learn_more'),
                        onClick: () =>
                          requestRoutePreview({
                            trigger: 'learn_more',
                            newContentDepth: 'deep_dive',
                          }),
                      },
                      {
                        id: 'want_to_eat',
                        icon: Utensils,
                        label: t('ctx.want_to_eat'),
                        onClick: () => requestRoutePreview({ trigger: 'want_to_eat' }),
                      },
                      {
                        id: 'something_different',
                        icon: Shuffle,
                        label: t('ctx.something_different'),
                        onClick: () => requestRoutePreview({ trigger: 'something_different' }),
                      },
                      {
                        id: 'change_walking_pace',
                        icon: Footprints,
                        label: t('ctx.change_walking_pace'),
                        onClick: () => setSubPicker('pace'),
                      },
                      {
                        id: 'accessible_route',
                        icon: Accessibility,
                        label: t('ctx.accessible_route'),
                        onClick: () => requestRoutePreview({ trigger: 'accessible_route' }),
                      },
                      {
                        id: 'change_visit_mode',
                        icon: Compass,
                        label: t('ctx.change_visit_mode'),
                        onClick: () => setSubPicker('visit_mode'),
                      },
                    ].map((action) => (
                      <button
                        key={action.id}
                        type="button"
                        data-testid={`button-ctx-${action.id}`}
                        onClick={action.onClick}
                        className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-start hover:bg-secondary transition-colors"
                      >
                        <action.icon className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="flex-1">{action.label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Replan Preview & Confirmation Modal */}
      <AnimatePresence>
        {pendingPayload && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!commitMutation.isPending) {
                  setPendingPayload(null);
                  setPreviewData(null);
                }
              }}
              className="fixed inset-0 z-50 bg-[hsl(226_50%_10%/0.5)] backdrop-blur-xs"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t('ctx.previewTitle')}
              data-testid="modal-replan-preview"
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              className="fixed z-50 inset-x-4 top-1/2 -translate-y-1/2 mx-auto max-w-lg rounded-3xl bg-card border border-card-border shadow-2xl p-5 max-h-[85dvh] overflow-y-auto space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="eyebrow text-gold">{t('ctx.button')}</div>
                  <h3 className="font-display text-2xl leading-tight mt-0.5">
                    {t('ctx.previewTitle')}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">{t('ctx.previewSubtitle')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingPayload(null);
                    setPreviewData(null);
                  }}
                  aria-label="Close"
                  className="p-1.5 rounded-full hover:bg-secondary"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {previewMutation.isPending && (
                <div className="py-8 flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  <span>{t('ctx.previewLoading')}</span>
                </div>
              )}

              {previewError && (
                <div className="rounded-xl bg-destructive/10 border border-destructive/30 p-3 text-xs text-destructive">
                  {previewError}
                </div>
              )}

              {previewData && (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-gold/12 border border-gold/35 p-3.5 text-sm font-medium text-foreground">
                    {previewData.preview.summary}
                  </div>

                  <div className="text-xs font-mono text-muted-foreground flex items-center justify-between rounded-xl bg-secondary/60 px-3 py-2">
                    <span>
                      {t('ctx.beforeAfter', {
                        beforeStops: journey.stops.length,
                        afterStops: previewData.proposedJourney.stops.length,
                        beforeMin: journey.totalPlannedMinutes,
                        afterMin: previewData.proposedJourney.totalPlannedMinutes,
                      })}
                    </span>
                  </div>

                  {previewData.preview.addedStopIds.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-nile flex items-center gap-1">
                        <Plus className="h-3.5 w-3.5" /> {t('ctx.addedStops')}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {previewData.preview.addedStopIds.map((sid) => (
                          <span
                            key={sid}
                            className="rounded-full bg-nile/12 text-nile px-2.5 py-0.5 text-xs font-medium"
                          >
                            + {stopNameById(sid)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {previewData.preview.removedStopIds.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-terracotta flex items-center gap-1">
                        <Minus className="h-3.5 w-3.5" /> {t('ctx.removedStops')}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {previewData.preview.removedStopIds.map((sid) => (
                          <span
                            key={sid}
                            className="rounded-full bg-terracotta/12 text-terracotta px-2.5 py-0.5 text-xs font-medium"
                          >
                            − {stopNameById(sid)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {previewData.preview.preservedCompletedStopIds.length > 0 && (
                    <div className="rounded-xl bg-secondary/60 px-3 py-2 text-xs flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-nile shrink-0" />
                      <span>
                        <strong>{t('ctx.preservedCompleted')}:</strong>{' '}
                        {previewData.preview.preservedCompletedStopIds.length}
                      </span>
                    </div>
                  )}

                  {previewData.preview.activeHardConstraints.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-primary flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5" /> {t('ctx.hardConstraints')}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {previewData.preview.activeHardConstraints.map((c) => (
                          <span
                            key={c}
                            className="rounded-full bg-primary/10 text-primary px-2.5 py-0.5 text-[11px] font-medium"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {previewData.preview.feasibilityNotices.length > 0 && (
                    <div className="rounded-xl bg-secondary/70 border border-border p-3 space-y-1 text-xs">
                      <div className="font-semibold flex items-center gap-1.5">
                        <AlertCircle className="h-3.5 w-3.5 text-gold" />{' '}
                        {t('ctx.feasibilityNotices')}
                      </div>
                      {previewData.preview.feasibilityNotices.map((n, i) => (
                        <p key={i} className="text-muted-foreground leading-snug">
                          {n.message}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border/70">
                <button
                  type="button"
                  disabled={commitMutation.isPending}
                  onClick={() => {
                    setPendingPayload(null);
                    setPreviewData(null);
                  }}
                  data-testid="button-cancel-replan"
                  className="rounded-full border border-border px-4 py-2 text-xs font-medium hover:bg-secondary transition-colors"
                >
                  {t('ctx.keepCurrent')}
                </button>
                <button
                  type="button"
                  disabled={!previewData || commitMutation.isPending}
                  onClick={confirmRouteUpdate}
                  data-testid="button-confirm-replan"
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-5 py-2 text-xs font-semibold hover:opacity-95 disabled:opacity-50 transition-opacity"
                >
                  {commitMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  {t('ctx.confirmUpdate')}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
