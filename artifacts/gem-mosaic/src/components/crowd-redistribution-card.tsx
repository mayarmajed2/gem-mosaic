import {
  Accessibility,
  ArrowRight,
  CheckCircle2,
  Clock,
  Coffee,
  Compass,
  Info,
  Sparkles,
  Users,
  AlertTriangle,
} from 'lucide-react';
import type {
  CrowdAlternativeOption,
  CrowdRedistributionAdvisory,
  PendingRewardCommitment,
  ReturnToGalleryPrompt,
} from '@api-lib/crowdRewardsEngine';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface CrowdRedistributionCardProps {
  advisory: CrowdRedistributionAdvisory | null;
  activePendingForCurrentStop: PendingRewardCommitment | null;
  returnPrompt: ReturnToGalleryPrompt | null;
  busy: boolean;
  onAcceptOption: (option: CrowdAlternativeOption) => void;
  onDecline: () => void;
  onVerifyCheckin: (stopId: string) => void;
  onReturnToGallery: (originalStopId: string) => void;
  onOpenRewards: () => void;
}

export function CrowdRedistributionCard({
  advisory,
  activePendingForCurrentStop,
  returnPrompt,
  busy,
  onAcceptOption,
  onDecline,
  onVerifyCheckin,
  onReturnToGallery,
  onOpenRewards,
}: CrowdRedistributionCardProps) {
  const { lang } = useI18n();
  const isAr = lang === 'ar';

  // 1. Active Pending Check-In Banner (Visitor accepted a detour; points awarded ONLY on verified completion)
  if (activePendingForCurrentStop) {
    return (
      <section
        aria-label={isAr ? 'تأكيد إتمام التجربة البديلة' : 'Verify reward check-in'}
        className="rounded-2xl border border-[#C9A45C]/40 bg-[#1B1814]/95 p-4 text-[#F3EDE2] shadow-lg"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C9A45C]">
              <Sparkles className="h-3.5 w-3.5" />
              {isAr ? 'مكافأة GEM بانتظار التأكيد' : 'GEM Reward · Pending Check-In'}
            </div>
            <h3 className="font-serif text-lg text-[#F5EFE6]">
              {isAr
                ? `أنت الآن في ${activePendingForCurrentStop.stopArabicName}`
                : `Enjoying ${activePendingForCurrentStop.stopName}`}
            </h3>
            <p className="text-xs leading-relaxed text-[#CFC5B4]">
              {isAr
                ? `تُضاف +${activePendingForCurrentStop.points} نقطة GEM فقط بعد تأكيد إتمام هذه المحطة (وليس بمجرد النقر).`
                : `+${activePendingForCurrentStop.points} GEM Points are awarded only after you verify completion here — never just for clicking.`}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => onVerifyCheckin(activePendingForCurrentStop.stopId)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#C9A45C] px-4 py-2.5 text-xs font-semibold text-[#14120F] transition hover:bg-[#D7B56F] disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            {isAr
              ? `تأكيد الإتمام (+${activePendingForCurrentStop.points} نقطة)`
              : `Verify Completion (+${activePendingForCurrentStop.points} pts)`}
          </button>
        </div>
      </section>
    );
  }

  // 2. Return-to-Original-Gallery Prompt (after break/gem completed AND simulated crowd cleared)
  if (returnPrompt) {
    return (
      <section
        aria-label={isAr ? 'عودة إلى القاعة الأصلية' : 'Return to original gallery'}
        className="rounded-2xl border border-emerald-500/35 bg-[#121D1A]/95 p-4 text-[#ECF4F0] shadow-lg"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isAr ? 'هدأ الازدحام · تحديث تجريبي' : 'Crowd Cleared · Simulated Feed'}
            </div>
            <p className="text-sm font-medium text-[#F3F8F5]">
              {isAr ? returnPrompt.messageAr : returnPrompt.messageEn}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onReturnToGallery(returnPrompt.originalStopId)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400/90 px-3.5 py-2 text-xs font-semibold text-[#0C1713] transition hover:bg-emerald-300 disabled:opacity-50"
            >
              {isAr ? 'العودة الآن' : 'Return Now'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenRewards}
              className="rounded-xl border border-[#C9A45C]/40 px-3 py-2 text-xs font-medium text-[#E5C98B] hover:bg-[#C9A45C]/10"
            >
              {isAr ? 'نقاط GEM' : 'View Points'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  // 3. Proactive Crowd Redistribution Card (only when upcoming destination is overcrowded)
  if (!advisory || advisory.status !== 'congested' || advisory.options.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={isAr ? 'توصية ذكية لتفادي الازدحام' : 'Smart crowd redistribution recommendation'}
      className="rounded-2xl border border-[#C9A45C]/35 bg-gradient-to-b from-[#1D1914] to-[#151310] p-4 sm:p-5 text-[#F4EFE6] shadow-xl"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-white/10">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C9A45C]">
            <span>{isAr ? 'توزيع ذكي للحشود · GEM Rewards' : 'Smart Crowd Flow · GEM Rewards'}</span>
            <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-normal normal-case tracking-normal text-[#CFC5B4]">
              {isAr
                ? advisory.crowd?.sourceLabelAr ?? 'بيانات ازدحام تجريبية'
                : advisory.crowd?.sourceLabelEn ?? 'Simulated Crowd Feed'}
            </span>
          </div>
          <h3 className="font-serif text-xl sm:text-2xl text-[#FAF5EC]">
            {isAr ? advisory.headlineAr : advisory.headlineEn}
          </h3>
          <p className="text-xs sm:text-sm text-[#CFC5B4] leading-relaxed">
            {isAr ? advisory.subheadAr : advisory.subheadEn}
          </p>
        </div>
      </div>

      {/* Time budget note (e.g., for Sameh's tight 90-min visit where long café break is skipped) */}
      {(advisory.timeBudgetNoteEn || advisory.timeBudgetNoteAr) && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#C9A45C]/25 bg-[#C9A45C]/8 px-3 py-2 text-xs text-[#E8D5AE]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C9A45C]" />
          <span>{isAr ? advisory.timeBudgetNoteAr : advisory.timeBudgetNoteEn}</span>
        </div>
      )}

      {/* Up to 3 calm, readable options */}
      <div className="mt-3.5 grid gap-2.5 sm:grid-cols-3">
        {advisory.options.map((opt) => {
          const isKeep = opt.kind === 'keep_plan';
          const Icon =
            opt.kind === 'cafe_break'
              ? Coffee
              : opt.kind === 'hidden_gem'
                ? Compass
                : Clock;

          return (
            <div
              key={`${opt.optionCode}-${opt.stopId ?? 'keep'}`}
              className={cn(
                'flex flex-col justify-between rounded-xl border p-3.5 transition',
                isKeep
                  ? 'border-white/10 bg-white/[0.03]'
                  : 'border-[#C9A45C]/30 bg-[#221D17]/80 hover:border-[#C9A45C]/60'
              )}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#B8A990]">
                    <Icon className="h-3.5 w-3.5 text-[#C9A45C]" />
                    {isAr ? `خيار ${opt.optionCode}` : `Option ${opt.optionCode}`}
                  </span>
                  {opt.pointsReward > 0 ? (
                    <span className="rounded-full bg-[#C9A45C]/20 border border-[#C9A45C]/40 px-2 py-0.5 text-[11px] font-semibold text-[#E8C97E]">
                      +{opt.pointsReward} {isAr ? 'نقطة' : 'GEM pts'}
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#9E9484]">
                      {isAr ? 'بدون خصم' : 'No penalty'}
                    </span>
                  )}
                </div>

                <h4 className="font-serif text-base leading-snug text-[#FAF5EC]">
                  {isAr ? opt.titleAr : opt.titleEn}
                </h4>

                <p className="text-[11px] text-[#C8BDA9]">
                  {isAr ? opt.subtitleAr : opt.subtitleEn}
                </p>

                <p className="text-xs leading-relaxed text-[#DDD3C3]">
                  {isAr ? opt.whyMatchAr : opt.whyMatchEn}
                </p>

                {/* Metadata row: accessibility + Group Harmony */}
                {!isKeep && (
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[#B8A990]">
                    {opt.wheelchairAccessible && (
                      <span className="inline-flex items-center gap-1">
                        <Accessibility className="h-3 w-3 text-[#C9A45C]" />
                        {isAr ? 'مسار ميسّر' : 'Step-free'}
                      </span>
                    )}
                    {opt.harmonyCompatibilityPercent !== null && (
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3 text-[#C9A45C]" />
                        {opt.harmonyCompatibilityPercent}% {isAr ? 'توافق' : 'match'}
                      </span>
                    )}
                  </div>
                )}

                {/* Transparent revisit warning BEFORE confirmation */}
                {(opt.revisitWarningEn || opt.revisitWarningAr) && (
                  <div className="flex items-start gap-1.5 rounded-lg bg-amber-500/10 border border-amber-400/25 px-2.5 py-1.5 text-[11px] text-amber-200">
                    <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                    <span>{isAr ? opt.revisitWarningAr : opt.revisitWarningEn}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => (isKeep ? onDecline() : onAcceptOption(opt))}
                className={cn(
                  'mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition disabled:opacity-50',
                  isKeep
                    ? 'border border-white/15 bg-transparent text-[#D6CCBC] hover:bg-white/5'
                    : 'bg-[#C9A45C] text-[#14120F] hover:bg-[#D8B66E]'
                )}
              >
                {isKeep
                  ? isAr
                    ? 'الاستمرار كما هو'
                    : 'Keep Original Plan'
                  : isAr
                    ? 'اختيار هذا البديل'
                    : 'Switch & Earn on Check-In'}
                {!isKeep && <ArrowRight className="h-3.5 w-3.5" />}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
