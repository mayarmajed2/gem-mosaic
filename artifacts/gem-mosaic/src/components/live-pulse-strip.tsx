import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Clock,
  Coffee,
  Loader2,
  MapPin,
  SlidersHorizontal,
  Users,
  X,
  Check,
  Sparkles,
} from 'lucide-react';
import type { Journey, JourneyStop } from '@workspace/api-client-react';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface LivePulseStripProps {
  journey: Journey;
  currentStop: JourneyStop | null;
  isOffline?: boolean;
  onJourneyUpdated: (updated: Journey, headline: string) => void;
  onTriggerCrowdDetour: () => void;
}

interface PreviewChangeSummary {
  headline: string;
  keptCount: number;
  droppedStopIds: string[];
  addedStopIds: string[];
}

export function LivePulseStrip({
  journey,
  currentStop,
  isOffline = false,
  onJourneyUpdated,
  onTriggerCrowdDetour,
}: LivePulseStripProps) {
  const { t, lang } = useI18n();
  const isAr = lang === 'ar';

  const [sheetMode, setSheetMode] = useState<'none' | 'menu' | 'wandered' | 'replan'>('none');
  const [pendingTrigger, setPendingTrigger] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewSummary, setPreviewSummary] = useState<PreviewChangeSummary | null>(null);
  const [proposedJourney, setProposedJourney] = useState<Journey | null>(null);
  const [selectedStopId, setSelectedStopId] = useState<string>(currentStop?.stopId ?? journey.stops[0]?.stopId ?? '');
  const [selectedTimeDelta, setSelectedTimeDelta] = useState<number>(-30);

  const openReplanSheet = async (opts: { trigger: string; timeDeltaMinutes?: number }) => {
    if (isOffline) {
      setErrorMsg(t('jrn.offlineEditNotice'));
      return;
    }
    setSheetMode('replan');
    setPendingTrigger(opts.trigger);
    setBusy(true);
    setErrorMsg(null);
    setPreviewSummary(null);
    setProposedJourney(null);

    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/replan/preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trigger: opts.trigger,
          timeDeltaMinutes: opts.timeDeltaMinutes ?? null,
        }),
      });
      if (!res.ok) throw new Error('preview failed');
      const data = (await res.json()) as {
        proposedJourney: Journey;
        summary: PreviewChangeSummary;
      };
      setProposedJourney(data.proposedJourney);
      setPreviewSummary(data.summary);
    } catch {
      setErrorMsg(isAr ? 'تعذر تحديث الخطة الآن — حاول مجدداً.' : 'Could not preview adjustment — please try again.');
    } finally {
      setBusy(false);
    }
  };

  const commitReplan = async () => {
    if (!pendingTrigger || isOffline) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/replan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trigger: pendingTrigger,
          timeDeltaMinutes: pendingTrigger === 'less_time' ? selectedTimeDelta : null,
        }),
      });
      if (!res.ok) throw new Error('commit failed');
      const updated = (await res.json()) as Journey;
      onJourneyUpdated(updated, previewSummary?.headline || (isAr ? 'تم تحديث مسارك.' : 'Your visit has been adjusted.'));
      setSheetMode('none');
    } catch {
      setErrorMsg(isAr ? 'تعذر تطبيق التعديل.' : 'Could not apply adjustment.');
    } finally {
      setBusy(false);
    }
  };

  const commitWanderedHere = async (stopId: string) => {
    if (isOffline) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(journey.id)}/replan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trigger: 'swap_stop',
          swapStopId: currentStop?.stopId ?? null,
          replacementStopId: stopId,
        }),
      });
      if (!res.ok) throw new Error('wander failed');
      const updated = (await res.json()) as Journey;
      const target = updated.stops.find((s) => s.stopId === stopId);
      onJourneyUpdated(
        updated,
        isAr
          ? `تم تحديث موقعك إلى ${target?.stop.arabicName ?? 'هذه القاعة'}.`
          : `Updated your spot to ${target?.stop.name ?? 'this gallery'}.`
      );
      setSheetMode('none');
    } catch {
      setErrorMsg(isAr ? 'تعذر تحديث الموقع الآن.' : 'Could not update your location.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {/* ONE CALM PILL BUTTON — ZERO PERMANENT MULTI-BUTTON CLUTTER */}
      <div className="mt-4 flex justify-center" data-testid="live-pulse-strip">
        <button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setSheetMode('menu');
          }}
          data-testid="button-need-to-adjust"
          className="inline-flex items-center gap-2 rounded-full bg-[#131826] hover:bg-[#1A2133] border border-[#D4AF37]/35 px-5 py-2.5 text-sm font-medium text-[#F6F1E7] shadow-lg transition-all active:scale-95"
        >
          <SlidersHorizontal className="h-4 w-4 text-[#E87722]" />
          <span>{t('ux.needToAdjust')}</span>
        </button>
      </div>

      {/* SPACIOUS DARK SLIDE-UP SHEET WITH 4 SIMPLE HUMAN CHOICES */}
      <AnimatePresence>
        {sheetMode !== 'none' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSheetMode('none')}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end justify-center"
            data-testid="slide-up-live-sheet"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 280, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-t-3xl bg-[#0E121B]/98 backdrop-blur-2xl border-t border-x border-[#D4AF37]/35 shadow-[0_-20px_60px_rgba(0,0,0,0.85)] p-6 pb-9 max-h-[82dvh] overflow-y-auto dark-scroll text-[#F6F1E7] space-y-4"
            >
              <div className="w-10 h-1 rounded-full bg-white/20 mx-auto" />

              {sheetMode === 'menu' && (
                <div className="space-y-3" data-testid="sheet-adjust-menu">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-2xl text-[#F6F1E7]">{t('ux.needToAdjust')}</h3>
                    <button
                      type="button"
                      onClick={() => setSheetMode('none')}
                      aria-label="Close"
                      className="p-2 rounded-full hover:bg-white/10"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSheetMode('none');
                        onTriggerCrowdDetour();
                      }}
                      data-testid="pulse-too-crowded"
                      className="w-full text-start rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] border border-[#D4AF37]/25 p-4 flex items-center gap-3.5 transition-all active:scale-[0.99]"
                    >
                      <span className="h-10 w-10 rounded-xl bg-[#E87722]/20 text-[#FFB37A] grid place-items-center shrink-0">
                        <Users className="h-5 w-5" />
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-[#F6F1E7]">{t('ux.optCrowded')}</div>
                        <div className="text-xs text-[#F6F1E7]/65 mt-0.5">
                          {isAr ? 'نقترح لك محطة هادئة قريبة بدلاً من الانتظار' : 'We will suggest a calm nearby highlight instead'}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => void openReplanSheet({ trigger: 'need_break' })}
                      data-testid="pulse-need-break"
                      className="w-full text-start rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] border border-[#D4AF37]/25 p-4 flex items-center gap-3.5 transition-all active:scale-[0.99]"
                    >
                      <span className="h-10 w-10 rounded-xl bg-[#D4AF37]/20 text-[#F2D06B] grid place-items-center shrink-0">
                        <Coffee className="h-5 w-5" />
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-[#F6F1E7]">{t('ux.optBreak')}</div>
                        <div className="text-xs text-[#F6F1E7]/65 mt-0.5">
                          {isAr ? 'نضيف لك استراحة أو مطعم هادئ بإطلالة جميلة' : 'Add a shaded rest spot, coffee, or Pyramid-view dining'}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => void openReplanSheet({ trigger: 'less_time', timeDeltaMinutes: -30 })}
                      data-testid="pulse-less-time"
                      className="w-full text-start rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] border border-[#D4AF37]/25 p-4 flex items-center gap-3.5 transition-all active:scale-[0.99]"
                    >
                      <span className="h-10 w-10 rounded-xl bg-emerald-500/20 text-emerald-300 grid place-items-center shrink-0">
                        <Clock className="h-5 w-5" />
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-[#F6F1E7]">{t('ux.optLessTime')}</div>
                        <div className="text-xs text-[#F6F1E7]/65 mt-0.5">
                          {isAr ? 'نختصر باقي الزيارة على أهم المحطات فقط' : 'Trim the remaining stops to the absolute highlights'}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setSheetMode('wandered');
                      }}
                      data-testid="pulse-wandered-here"
                      className="w-full text-start rounded-2xl bg-white/[0.04] hover:bg-white/[0.09] border border-[#D4AF37]/25 p-4 flex items-center gap-3.5 transition-all active:scale-[0.99]"
                    >
                      <span className="h-10 w-10 rounded-xl bg-white/10 text-[#F6F1E7] grid place-items-center shrink-0">
                        <MapPin className="h-5 w-5" />
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-[#F6F1E7]">{t('ux.optWalkedElsewhere')}</div>
                        <div className="text-xs text-[#F6F1E7]/65 mt-0.5">
                          {isAr ? 'اختر القاعة التي تقف فيها الآن لنكمل منها' : 'Tap the gallery you are in and we will guide from there'}
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {sheetMode === 'wandered' && (
                <div className="space-y-3" data-testid="sheet-wandered-here">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-xl text-[#F6F1E7]">{t('ux.optWalkedElsewhere')}</h3>
                      <p className="text-xs text-[#F6F1E7]/70 mt-1">
                        {isAr ? 'اختر القاعة الأقرب إليك الآن:' : 'Tap the gallery closest to you right now:'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSheetMode('none')}
                      aria-label="Close"
                      className="p-2 rounded-full hover:bg-white/10"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-2">
                    {journey.stops.map((js) => (
                      <button
                        key={js.stopId}
                        type="button"
                        onClick={() => setSelectedStopId(js.stopId)}
                        className={cn(
                          'text-start rounded-xl px-3.5 py-3 border text-xs transition-all',
                          selectedStopId === js.stopId
                            ? 'bg-[#D4AF37]/20 border-[#F2D06B] text-[#F6F1E7]'
                            : 'bg-white/[0.04] border-white/10 text-[#F6F1E7]/80 hover:bg-white/[0.08]'
                        )}
                      >
                        <div className="font-semibold">{isAr ? js.stop.arabicName : js.stop.name}</div>
                        <div className="text-[11px] text-[#F6F1E7]/60 mt-0.5">{js.stop.zone}</div>
                      </button>
                    ))}
                  </div>

                  {errorMsg && <p className="text-xs text-red-300">{errorMsg}</p>}

                  <button
                    type="button"
                    disabled={busy || !selectedStopId}
                    onClick={() => void commitWanderedHere(selectedStopId)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E87722] to-[#D4AF37] text-[#0B0D12] px-5 py-3 text-sm font-bold disabled:opacity-60"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    {isAr ? 'أكمل من هنا' : 'Continue From Here'}
                  </button>
                </div>
              )}

              {sheetMode === 'replan' && (
                <div className="space-y-4" data-testid="sheet-replan-preview">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-[#F2D06B]" />
                      <h3 className="font-display text-xl text-[#F6F1E7]">
                        {isAr ? 'تعديل خطتك' : 'Update Your Plan'}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSheetMode('none')}
                      aria-label="Close"
                      className="p-2 rounded-full hover:bg-white/10"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {pendingTrigger === 'less_time' && (
                    <div className="flex gap-2">
                      {[-20, -30, -45].map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          onClick={() => {
                            setSelectedTimeDelta(delta);
                            void openReplanSheet({ trigger: 'less_time', timeDeltaMinutes: delta });
                          }}
                          className={cn(
                            'flex-1 rounded-full py-2 text-xs font-mono font-semibold border transition-colors',
                            selectedTimeDelta === delta
                              ? 'bg-[#D4AF37] text-[#0B0D12] border-[#F2D06B]'
                              : 'bg-white/5 text-[#F6F1E7]/80 border-white/15'
                          )}
                        >
                          {delta} min
                        </button>
                      ))}
                    </div>
                  )}

                  {busy && (
                    <div className="flex items-center gap-2 text-sm text-[#F2D06B] py-4">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {isAr ? 'نعيد ترتيب محطاتك بسلاسة...' : 'Adjusting your stops smoothly...'}
                    </div>
                  )}

                  {errorMsg && <p className="text-xs text-red-300">{errorMsg}</p>}

                  {previewSummary && proposedJourney && !busy && (
                    <div className="rounded-2xl bg-white/[0.04] border border-[#D4AF37]/30 p-4 space-y-2">
                      <p className="text-sm font-medium text-[#F6F1E7]">{previewSummary.headline}</p>
                      <p className="text-xs text-[#F6F1E7]/65">
                        {isAr
                          ? `${proposedJourney.stops.length} محطات · حوالي ${proposedJourney.totalPlannedMinutes} دقيقة`
                          : `${proposedJourney.stops.length} stops · about ${proposedJourney.totalPlannedMinutes} min`}
                      </p>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSheetMode('none')}
                      className="flex-1 rounded-full border border-white/15 py-3 text-sm font-medium text-[#F6F1E7]/85 hover:bg-white/5"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      disabled={busy || !proposedJourney}
                      onClick={() => void commitReplan()}
                      data-testid="button-apply-replan"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#E87722] to-[#D4AF37] text-[#0B0D12] py-3 text-sm font-bold disabled:opacity-60"
                    >
                      <Check className="h-4 w-4" />
                      {isAr ? 'تطبيق التعديل' : 'Apply Change'}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
