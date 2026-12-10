import { useState } from 'react';
import {
  CheckCircle2,
  Coffee,
  Gift,
  Info,
  Sparkles,
  Ticket,
  Utensils,
  X,
} from 'lucide-react';
import type {
  GemDemoRewardOffer,
  JourneyRewardsWallet,
} from '@api-lib/crowdRewardsEngine';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface GemRewardsDrawerProps {
  open: boolean;
  wallet: JourneyRewardsWallet | null;
  catalog: GemDemoRewardOffer[];
  busy: boolean;
  onClose: () => void;
  onRedeem: (offerId: string) => Promise<{ ok: boolean; voucherCode?: string | null; messageEn?: string; messageAr?: string }>;
}

export function GemRewardsDrawer({
  open,
  wallet,
  catalog,
  busy,
  onClose,
  onRedeem,
}: GemRewardsDrawerProps) {
  const { lang } = useI18n();
  const isAr = lang === 'ar';
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!open) return null;

  const balance = wallet?.balance ?? 0;
  const pending = wallet?.pendingCommitments.filter((c) => c.status === 'pending_checkin') ?? [];
  const transactions = wallet?.transactions ?? [];

  const handleRedeem = async (offer: GemDemoRewardOffer) => {
    setFeedback(null);
    const res = await onRedeem(offer.id);
    if (res.ok) {
      setFeedback(isAr ? res.messageAr ?? '' : res.messageEn ?? '');
    } else {
      setFeedback(isAr ? res.messageAr ?? 'تعذر استبدال النقاط' : res.messageEn ?? 'Unable to redeem');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'مكافآت نقاط GEM' : 'GEM Rewards'}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[86vh] overflow-y-auto rounded-2xl border border-[#C9A45C]/35 bg-[#171411] text-[#F4EFE6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#171411]/95 px-5 py-4 backdrop-blur">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C9A45C]">
              <Sparkles className="h-3.5 w-3.5" />
              {wallet?.isSharedFamilyBalance
                ? isAr
                  ? 'رصيد العائلة المشترك · بدون تسجيل حساب'
                  : 'Shared Family Balance · Anonymous Session'
                : isAr
                  ? 'رصيد الزيارة · بدون تسجيل حساب'
                  : 'Visit Balance · Anonymous Session'}
            </div>
            <h2 className="font-serif text-2xl text-[#FAF5EC]">
              {balance} <span className="text-base text-[#C9A45C]">{isAr ? 'نقطة GEM' : 'GEM Points'}</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="rounded-xl border border-white/10 p-2 text-[#CFC5B4] hover:bg-white/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Philosophy & Demo Disclaimer */}
          <div className="flex items-start gap-2.5 rounded-xl border border-[#C9A45C]/25 bg-[#C9A45C]/8 p-3 text-xs leading-relaxed text-[#E7D8B9]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C9A45C]" />
            <span>
              {isAr
                ? 'تكسب النقاط مجاناً دون أي شراء عند اختيار بدائل أقل ازدحاماً وإتمام زيارتها. العروض أدناه مقترحات تجريبية تتطلب اتفاقيات رسمية مع المتحف المصري الكبير وشركائه.'
                : 'Earn points with zero purchase by choosing calmer alternatives and verifying check-in. Offers below are proposed demonstration rewards requiring commercial agreements with GEM & partners — no real payments.'}
            </span>
          </div>

          {feedback && (
            <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
              {feedback}
            </div>
          )}

          {/* Pending Check-Ins */}
          {pending.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B8A990]">
                {isAr ? 'بانتظار تأكيد الإتمام' : 'Pending Check-In'}
              </h3>
              {pending.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-[#C9A45C]/30 bg-[#221D16] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-medium text-[#FAF5EC]">
                      {isAr ? p.stopArabicName : p.stopName}
                    </div>
                    <div className="text-[11px] text-[#BFB4A2]">
                      {isAr ? 'أكمل الزيارة لاستلام النقاط' : 'Verify completion at stop to claim'}
                    </div>
                  </div>
                  <span className="font-semibold text-[#E8C97E]">+{p.points} pts</span>
                </div>
              ))}
            </div>
          )}

          {/* Proposed Demo Redemption Catalog */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B8A990]">
              {isAr ? 'مكافآت مقترحة (عرض تجريبي)' : 'Proposed Museum Rewards (Demo)'}
            </h3>
            <div className="grid gap-2.5">
              {catalog.map((offer) => {
                const canAfford = balance >= offer.pointsCost;
                const Icon =
                  offer.category === 'beverage'
                    ? Coffee
                    : offer.category === 'restaurant'
                      ? Utensils
                      : offer.category === 'gift_shop'
                        ? Gift
                        : Ticket;
                return (
                  <div
                    key={offer.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 rounded-lg bg-[#C9A45C]/15 p-2 text-[#C9A45C]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#FAF5EC]">
                            {isAr ? offer.titleAr : offer.titleEn}
                          </span>
                          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-[#CFC5B4]">
                            {isAr ? 'تجريبي' : 'Demo'}
                          </span>
                        </div>
                        <p className="text-xs text-[#BFB4A2]">
                          {isAr ? offer.descriptionAr : offer.descriptionEn}
                        </p>
                        <p className="text-[11px] text-[#9E9484]">
                          {isAr ? offer.partnerVenueAr : offer.partnerVenueEn}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford || busy}
                      onClick={() => void handleRedeem(offer)}
                      className={cn(
                        'shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition',
                        canAfford
                          ? 'bg-[#C9A45C] text-[#14120F] hover:bg-[#D8B66E]'
                          : 'border border-white/10 bg-white/[0.03] text-[#8B8172] cursor-not-allowed'
                      )}
                    >
                      {offer.pointsCost} {isAr ? 'نقطة' : 'pts'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Activity Ledger */}
          {transactions.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B8A990]">
                {isAr ? 'سجل النقاط في هذه الزيارة' : 'Session Points Activity'}
              </h3>
              <div className="space-y-1.5">
                {transactions.slice(0, 6).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.02] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 text-[#D6CCBC]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#C9A45C]" />
                      <span>{isAr ? tx.reasonAr : tx.reasonEn}</span>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 font-semibold',
                        tx.pointsDelta >= 0 ? 'text-emerald-300' : 'text-[#E8C97E]'
                      )}
                    >
                      {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
