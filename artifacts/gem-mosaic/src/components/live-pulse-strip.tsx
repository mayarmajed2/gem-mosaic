import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Baby,
  Check,
  Clock,
  Coffee,
  Loader2,
  MapPin,
  Plus,
  Minus,
  ShieldCheck,
  Shuffle,
  Waves,
  X,
} from 'lucide-react';
import {
  useListStops,
  usePreviewReplanJourney,
  useReplanJourney,
} from '@workspace/api-client-react';
import type {
  Journey,
  JourneyReplanInput,
  ReplanPreviewResponse,
} from '@workspace/api-client-react';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface LivePulseStripProps {
  journey: Journey;
  onCrowdDetourRequested: () => void;
  onWanderedHere: (stopId: string, stopName: string) => void;
  onJourneyUpdated: (journey: Journey, reason: string) => void;
}

export function LivePulseStrip({
  journey,
  onCrowdDetourRequested,
  onWanderedHere,
  onJourneyUpdated,
}: LivePulseStripProps) {
  const { t, lang } = useI18n();
  const isAr = lang === 'ar';

  const [sheetMode, setSheetMode] = useState<'none' | 'wandered' | 'replan'>('none');
  const [pendingPayload, setPendingPayload] = useState<JourneyReplanInput | null>(null);
  const [previewData, setPreviewData] = useState<ReplanPreviewResponse | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const allStopsQuery = useListStops();
  const previewMutation = usePreviewReplanJourney();
  const commitMutation = useReplanJourney();

  const hasChild =
    journey.members.some((m) => m.ageGroup === 'child' || m.preferredContentDepth === 'young_explorer') ||
    Boolean(journey.accessibility?.childFriendly) ||
    Boolean(journey.visitorContext?.withChildren) ||
    journey.visitMode === 'family_kids';

  const openReplanSheet = (payload: JourneyReplanInput) => {
    setSheetMode('replan');
    setPendingPayload(payload);
    setPreviewData(null);
    setPreviewError(null);
    previewMutation.mutate(
      { id: journey.id, data: { ...payload, preview: true } },
      {
        onSuccess: (res) => setPreviewData(res),
        onError: () =>
          setPreviewError(
            isAr ? 'تعذر معاينة التعديل الآن.' : 'Could not compute route preview right now.'
          ),
      }
    );
  };

  const confirmReplan = () => {
    if (!pendingPayload) return;
    commitMutation.mutate(
      { id: journey.id, data: { ...pendingPayload, preview: false } },
      {
        onSuccess: (updated) => {
          onJourneyUpdated(
            updated,
            updated.lastReplanReason ?? previewData?.preview.summary ?? 'Route updated.'
          );
          setSheetMode('none');
          setPendingPayload(null);
          setPreviewData(null);
        },
      }
    );
  };

  const stopNameById = (stopId: string) => {
    const found =
      previewData?.proposedJourney.stops.find((s) => s.stopId === stopId)?.stop ??
      journey.stops.find((s) => s.stopId === stopId)?.stop;
    if (!found) return stopId.replace(/-/g, ' ');
    return isAr ? found.arabicName : found.name;
  };

  return (
    <>
      <section
        data-testid="live-pulse-strip"
        className="mt-4 rounded-2xl luxury-glass p-3.5 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="eyebrow text-[#F2D06B]">{t('lm.adaptLiveTitle')}</span>
          <span className="text-[10px] font-mono text-[#F7F3EA]/55">
            {isAr ? 'تعديل فوري بنقرة واحدة' : '1-Tap Live Adaptation'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* 1. Smart Detour Deal (Highlighted with live emerald pulse badge) */}
          <button
            type="button"
            onClick={onCrowdDetourRequested}
            data-testid="pulse-smart-detour"
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/50 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition-all active:scale-95"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <Waves className="h-3.5 w-3.5" />
            <span>{t('lm.detourTitle')}</span>
          </button>

          {/* 2. I Wandered Here */}
          <button
            type="button"
            onClick={() => setSheetMode('wandered')}
            data-testid="pulse-wandered-here"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/45 px-3.5 py-2 text-xs font-semibold text-[#F2D06B] transition-all active:scale-95"
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>{t('lm.wanderedHere')}</span>
          </button>

          {/* 3. Less Time */}
          <button
            type="button"
            onClick={() =>
              openReplanSheet({
                trigger: 'less_time',
                newAvailableMinutes: Math.max(25, journey.availableMinutes - 30),
              })
            }
            data-testid="pulse-less-time"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.11] border border-amber-200/18 px-3.5 py-2 text-xs font-medium text-[#F7F3EA] transition-all active:scale-95"
          >
            <Clock className="h-3.5 w-3.5 text-[#F2D06B]" />
            <span>{isAr ? 'وقتي أقل' : 'Less Time'}</span>
          </button>

          {/* 4. Need a Break / Tired */}
          <button
            type="button"
            onClick={() => openReplanSheet({ trigger: 'need_break' })}
            data-testid="pulse-need-break"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.11] border border-amber-200/18 px-3.5 py-2 text-xs font-medium text-[#F7F3EA] transition-all active:scale-95"
          >
            <Coffee className="h-3.5 w-3.5 text-[#F2D06B]" />
            <span>{isAr ? 'أحتاج استراحة' : 'Need a Break / Tired'}</span>
          </button>

          {/* 5. Child Tired (ONLY when a child is in the group) */}
          {hasChild && (
            <button
              type="button"
              onClick={() => openReplanSheet({ trigger: 'child_tired' })}
              data-testid="pulse-child-tired"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 px-3.5 py-2 text-xs font-medium text-amber-200 transition-all active:scale-95"
            >
              <Baby className="h-3.5 w-3.5" />
              <span>{isAr ? 'الطفل متعب' : 'Child Tired'}</span>
            </button>
          )}

          {/* 6. Surprise Me */}
          <button
            type="button"
            onClick={() => openReplanSheet({ trigger: 'surprise_me' })}
            data-testid="pulse-surprise-me"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.11] border border-amber-200/18 px-3.5 py-2 text-xs font-medium text-[#F7F3EA] transition-all active:scale-95"
          >
            <Shuffle className="h-3.5 w-3.5 text-[#F2D06B]" />
            <span>{isAr ? 'فاجئني بمحطة' : 'Surprise Me'}</span>
          </button>
        </div>
      </section>

      {/* SILKY SLIDE-UP OBSIDIAN GLASS BOTTOM SHEET */}
      <AnimatePresence>
        {sheetMode !== 'none' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSheetMode('none')}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end justify-center"
            data-testid="slide-up-live-sheet"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 280, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-t-3xl bg-[#0D111C]/96 backdrop-blur-2xl border-t border-x border-[#D4AF37]/35 shadow-[0_-20px_60px_rgba(0,0,0,0.8)] p-5 pb-8 max-h-[82dvh] overflow-y-auto dark-scroll text-[#F7F3EA] space-y-4"
            >
              <div className="w-10 h-1 rounded-full bg-white/20 mx-auto" />

              {sheetMode === 'wandered' && (
                <div className="space-y-3" data-testid="sheet-wandered-here">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="eyebrow text-[#F2D06B]">{t('lm.wanderedHereTitle')}</div>
                      <p className="text-xs text-[#F7F3EA]/70 mt-1">{t('lm.wanderedHereHint')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSheetMode('none')}
                      aria-label="Close"
                      className="p-1.5 rounded-full bg-white/5 hover:bg-white/15"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {(allStopsQuery.data ?? []).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        data-testid={`sheet-wandered-stop-${st.id}`}
                        onClick={() => {
                          setSheetMode('none');
                          onWanderedHere(st.id, isAr ? st.arabicName : st.name);
                        }}
                        className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.04] hover:bg-[#D4AF37]/15 border border-amber-200/15 hover:border-[#D4AF37]/50 px-3.5 py-2.5 text-start transition-all"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#F7F3EA] truncate">
                            {isAr ? st.arabicName : st.name}
                          </div>
                          <div className="text-[10px] text-[#F7F3EA]/55 truncate">{st.zone}</div>
                        </div>
                        <MapPin className="h-3.5 w-3.5 text-[#F2D06B] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {sheetMode === 'replan' && (
                <div className="space-y-3.5" data-testid="sheet-replan-preview">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="eyebrow text-[#F2D06B]">
                        {isAr ? 'معاينة تعديل المسار الحي' : 'Live Route Adaptation Preview'}
                      </div>
                      <p className="text-sm font-medium text-[#F7F3EA] mt-1">
                        {previewData?.preview.summary ??
                          (isAr ? 'جاري حساب أفضل مسار متبقٍ...' : 'Calculating your adapted GEM route...')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSheetMode('none')}
                      aria-label="Close"
                      className="p-1.5 rounded-full bg-white/5 hover:bg-white/15"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {previewMutation.isPending && (
                    <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#F2D06B]">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{isAr ? 'جاري التحديث...' : 'Optimizing remaining stops...'}</span>
                    </div>
                  )}

                  {previewError && (
                    <div className="rounded-xl bg-red-500/15 border border-red-400/35 p-3 text-xs text-red-200">
                      {previewError}
                    </div>
                  )}

                  {previewData && !previewMutation.isPending && (
                    <>
                      <div className="flex flex-wrap gap-1.5 text-xs">
                        {previewData.preview.addedStopIds.map((sid) => (
                          <span
                            key={`add-${sid}`}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-500/18 border border-emerald-400/40 px-2.5 py-1 text-emerald-200"
                          >
                            <Plus className="h-3 w-3" /> {stopNameById(sid)}
                          </span>
                        ))}
                        {previewData.preview.removedStopIds.map((sid) => (
                          <span
                            key={`rem-${sid}`}
                            className="inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-400/35 px-2.5 py-1 text-red-200 line-through"
                          >
                            <Minus className="h-3 w-3" /> {stopNameById(sid)}
                          </span>
                        ))}
                      </div>

                      {previewData.preview.activeHardConstraints.length > 0 && (
                        <div className="flex flex-wrap gap-2 text-[11px] text-[#F7F3EA]/70">
                          {previewData.preview.activeHardConstraints.map((c) => (
                            <span key={c} className="inline-flex items-center gap-1">
                              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> {c}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-2">
                        <button
                          type="button"
                          disabled={commitMutation.isPending}
                          onClick={confirmReplan}
                          data-testid="button-sheet-apply-replan"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F2D06B] text-[#090B10] px-5 py-2.5 text-xs font-bold hover:brightness-105 active:scale-95 transition-all"
                        >
                          {commitMutation.isPending ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          {isAr ? 'تطبيق التعديل الآن' : 'Apply Adaptation'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSheetMode('none')}
                          className="rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-medium"
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
