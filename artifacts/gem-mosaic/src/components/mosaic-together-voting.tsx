import { useEffect, useMemo, useState } from 'react';
import { Link } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Sparkles,
  Users,
  SkipForward,
  Loader2,
  UserCheck,
} from 'lucide-react';
import {
  VISUAL_VOTING_CARDS,
  analyzeGroupVoting,
  getAvatarSpec,
  toggleMemberVote,
  savePersistedVoting,
  type VotingMember,
  type VisualVoteMap,
} from '@/lib/visual-voting';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface MosaicTogetherVotingProps {
  members: VotingMember[];
  initialVotes?: VisualVoteMap;
  initialSkipped?: string[];
  initialCardIdx?: number;
  isSubmitting?: boolean;
  onBackToSetup: () => void;
  onComplete: (votes: VisualVoteMap, skippedCardIds: string[]) => void;
}

export function MosaicTogetherVoting({
  members,
  initialVotes = {},
  initialSkipped = [],
  initialCardIdx = 0,
  isSubmitting = false,
  onBackToSetup,
  onComplete,
}: MosaicTogetherVotingProps) {
  const { lang } = useI18n();
  const isAr = lang === 'ar';

  const [cardIdx, setCardIdx] = useState<number>(
    Math.max(0, Math.min(VISUAL_VOTING_CARDS.length, initialCardIdx)),
  );
  const [votes, setVotes] = useState<VisualVoteMap>(initialVotes);
  const [skippedCardIds, setSkippedCardIds] = useState<string[]>(initialSkipped);

  // Persist voting state across refreshes in the visitor session
  useEffect(() => {
    savePersistedVoting({ members, votes, skippedCardIds, cardIdx });
  }, [members, votes, skippedCardIds, cardIdx]);

  const isSummary = cardIdx >= VISUAL_VOTING_CARDS.length;
  const currentCard = VISUAL_VOTING_CARDS[Math.min(cardIdx, VISUAL_VOTING_CARDS.length - 1)];
  const currentVoters = votes[currentCard.id] ?? [];

  const analysis = useMemo(
    () => analyzeGroupVoting(members, votes, skippedCardIds),
    [members, votes, skippedCardIds],
  );

  const handleToggleVote = (memberId: string) => {
    // If user votes on a previously skipped card, un-skip it automatically
    if (skippedCardIds.includes(currentCard.id)) {
      setSkippedCardIds((prev) => prev.filter((id) => id !== currentCard.id));
    }
    setVotes((prev) => toggleMemberVote(prev, currentCard.id, memberId));
  };

  const handleSkipCard = () => {
    setSkippedCardIds((prev) =>
      prev.includes(currentCard.id) ? prev : [...prev, currentCard.id],
    );
    setCardIdx((i) => Math.min(VISUAL_VOTING_CARDS.length, i + 1));
  };

  const handleNext = () => {
    setCardIdx((i) => Math.min(VISUAL_VOTING_CARDS.length, i + 1));
  };

  const handlePrev = () => {
    if (cardIdx === 0) {
      onBackToSetup();
      return;
    }
    setCardIdx((i) => Math.max(0, i - 1));
  };

  if (isSubmitting) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-3 text-[#F2D06B]">
        <Loader2 className="h-8 w-8 animate-spin text-[#E87722]" />
        <p className="text-sm font-medium text-center">
          {isAr
            ? 'نجمع بصماتكم الفردية ونبني مساراً عادلاً للجميع...'
            : 'Weaving individual DNA profiles into one harmonious GEM route...'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="mosaic-together-voting">
      {/* Header & Progress */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37]/18 border border-[#D4AF37]/45 px-3 py-1 text-xs font-semibold text-[#F2D06B]">
            <Users className="h-3.5 w-3.5" />
            <span>{isAr ? 'فسيفساء معاً · تصويت بصري' : 'Mosaic Together · Visual Voting'}</span>
          </span>
          <span className="font-mono text-xs text-[#F2D06B]" dir="ltr">
            {isSummary
              ? `${VISUAL_VOTING_CARDS.length} / ${VISUAL_VOTING_CARDS.length}`
              : `${cardIdx + 1} / ${VISUAL_VOTING_CARDS.length}`}
          </span>
        </div>

        <p className="text-xs text-[#F6F1E7]/75">
          {isAr
            ? 'شاشة واحدة. شخصيات متعددة. مغامرة مشتركة.'
            : 'One screen. Multiple personalities. One shared adventure.'}
        </p>

        {/* Progress bars */}
        <div className="grid grid-cols-6 gap-1.5">
          {VISUAL_VOTING_CARDS.map((c, idx) => {
            const isSkipped = skippedCardIds.includes(c.id);
            const hasVotes = (votes[c.id]?.length ?? 0) > 0;
            const isCurrent = !isSummary && idx === cardIdx;
            const isDone = isSummary || idx < cardIdx;
            return (
              <button
                key={c.id}
                type="button"
                aria-label={`${idx + 1}: ${isAr ? c.titleAr : c.titleEn}`}
                onClick={() => setCardIdx(idx)}
                className={cn(
                  'h-1.5 rounded-full transition-all',
                  isCurrent
                    ? 'bg-[#F2D06B] shadow-[0_0_8px_rgba(242,208,107,0.7)]'
                    : isDone && !isSkipped && hasVotes
                      ? 'bg-[#D4AF37]'
                      : isDone
                        ? 'bg-white/30'
                        : 'bg-white/12',
                )}
              />
            );
          })}
        </div>
      </div>

      {/* Main Card or Summary */}
      <AnimatePresence mode="wait">
        {!isSummary ? (
          <motion.div
            key={currentCard.id}
            initial={{ opacity: 0, x: isAr ? -14 : 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: isAr ? 14 : -14 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            {/* Artifact Photo + Curiosity Question */}
            <div className="relative h-52 sm:h-60 rounded-2xl overflow-hidden border border-[#D4AF37]/40 bg-[#0B0D12]">
              <img
                src={`${import.meta.env.BASE_URL}${currentCard.image}`}
                alt={isAr ? currentCard.imageAltAr : currentCard.imageAltEn}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/45 to-transparent" />
              <div className="absolute top-3 start-3">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#0B0D12]/75 backdrop-blur-md border border-[#D4AF37]/40 px-2.5 py-1 text-[11px] font-medium text-[#F2D06B]">
                  <Sparkles className="h-3 w-3" />
                  {isAr ? currentCard.titleAr : currentCard.titleEn}
                </span>
              </div>
              <div className="absolute bottom-3.5 inset-x-4">
                <h2 className="font-display text-lg sm:text-2xl text-[#F6F1E7] leading-snug">
                  {isAr ? currentCard.questionAr : currentCard.questionEn}
                </h2>
              </div>
            </div>

            {/* Tap Avatars to Vote */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#F6F1E7]/75">
                <span>
                  {isAr
                    ? 'كل من يثير فضوله هذا الأثر يضغط على صورته:'
                    : 'Tap every avatar intrigued by this discovery:'}
                </span>
                {currentVoters.length > 0 && (
                  <span className="text-[#F2D06B] font-medium">
                    {isAr ? `${currentVoters.length} أصوات` : `${currentVoters.length} voted`}
                  </span>
                )}
              </div>

              <div
                className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
                data-testid="voting-avatars-grid"
              >
                {members.map((member, idx) => {
                  const selected = currentVoters.includes(member.id);
                  const av = getAvatarSpec(member.avatarId, idx);
                  const displayName =
                    member.name.trim() || (isAr ? `زائر ${idx + 1}` : `Guest ${idx + 1}`);
                  return (
                    <motion.button
                      key={member.id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleToggleVote(member.id)}
                      aria-pressed={selected}
                      data-testid={`vote-avatar-${member.id}`}
                      className={cn(
                        'relative flex items-center gap-2.5 rounded-2xl p-2.5 border text-start transition-all min-h-[56px]',
                        selected
                          ? 'bg-[#D4AF37]/20 border-[#F2D06B] shadow-[0_0_16px_rgba(212,175,55,0.28)]'
                          : 'bg-white/[0.04] border-white/15 hover:border-[#D4AF37]/45 hover:bg-white/[0.07]',
                      )}
                    >
                      <span
                        className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold shadow-inner"
                        style={{
                          backgroundColor: av.bg,
                          color: av.text,
                          boxShadow: selected ? `0 0 0 2px #F2D06B` : undefined,
                        }}
                      >
                        <span>{displayName.slice(0, 1).toUpperCase()}</span>
                        {selected && (
                          <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute -bottom-0.5 -end-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#F2D06B] text-[#0B0D12]"
                          >
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </motion.span>
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs sm:text-sm font-semibold text-[#F6F1E7]">
                          {displayName}
                        </div>
                        <div className="text-[10px] text-[#F6F1E7]/60">
                          {member.ageGroup === 'child'
                            ? isAr
                              ? 'طفل'
                              : 'Child'
                            : member.ageGroup === 'teen'
                              ? isAr
                                ? 'يافع'
                                : 'Teen'
                              : isAr
                                ? 'بالغ'
                                : 'Adult'}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Navigation Footer */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handlePrev}
                data-testid="button-vote-prev"
                className="inline-flex items-center justify-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-4 py-3 text-xs font-medium text-[#F6F1E7]/85 hover:bg-white/[0.1] transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
                <span>{isAr ? 'رجوع' : 'Back'}</span>
              </button>

              <button
                type="button"
                onClick={handleSkipCard}
                data-testid="button-vote-skip"
                className="inline-flex items-center justify-center gap-1 rounded-full border border-white/15 bg-transparent px-3.5 py-3 text-xs font-medium text-[#F6F1E7]/70 hover:text-[#F2D06B] hover:border-[#D4AF37]/40 transition-colors"
              >
                <SkipForward className="h-3.5 w-3.5" />
                <span>{isAr ? 'تخطي' : 'Skip'}</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                data-testid="button-vote-next"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E87722] to-[#D4AF37] text-[#0B0D12] py-3 px-4 text-sm font-bold hover:brightness-105 active:scale-[0.99] transition-all"
              >
                <span>
                  {cardIdx === VISUAL_VOTING_CARDS.length - 1
                    ? isAr
                      ? 'عرض بصمات العائلة'
                      : 'See Our Profiles'
                    : isAr
                      ? 'التالي'
                      : 'Next'}
                </span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="voting-summary"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
            data-testid="voting-summary-view"
          >
            <div className="rounded-2xl bg-[#0B0D12]/80 border border-[#D4AF37]/40 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#F2D06B]">
                    {isAr ? 'بصمات فردية · توافق جماعي' : 'Individual DNA · Group Harmony'}
                  </div>
                  <h3 className="font-display text-xl text-[#F6F1E7]">
                    {isAr
                      ? `توافق المجموعة ${analysis.estimatedHarmony}٪`
                      : `${analysis.estimatedHarmony}% Group Harmony Ready`}
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/45 px-2.5 py-1 text-xs font-semibold text-[#F2D06B]">
                  <UserCheck className="h-3.5 w-3.5" />
                  {isAr
                    ? `${analysis.sharedCardIds.length} اهتمامات مشتركة`
                    : `${analysis.sharedCardIds.length} shared`}
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-2">
                {analysis.profiles.map((p, idx) => {
                  const av = getAvatarSpec(p.avatarId, idx);
                  return (
                    <div
                      key={p.memberId}
                      className="flex items-center gap-2.5 rounded-xl bg-white/[0.04] border border-white/10 p-2.5"
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                        style={{ backgroundColor: av.bg, color: av.text }}
                      >
                        {p.name.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-[#F6F1E7]">
                          {p.name}
                        </div>
                        <div className="truncate text-[11px] text-[#F2D06B]">
                          {p.openToDiscovery
                            ? isAr
                              ? 'منفتح للاكتشاف'
                              : 'Open to Discovery'
                            : isAr
                              ? p.titleAr
                              : p.titleEn}
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-[#F6F1E7]/60 shrink-0">
                        {p.votedCardIds.length} {isAr ? 'صوت' : p.votedCardIds.length === 1 ? 'vote' : 'votes'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCardIdx(VISUAL_VOTING_CARDS.length - 1)}
                className="inline-flex items-center justify-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-4 py-3.5 text-xs font-medium text-[#F6F1E7]/85 hover:bg-white/[0.1]"
              >
                <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
                <span>{isAr ? 'تعديل' : 'Edit Votes'}</span>
              </button>

              <button
                type="button"
                onClick={() => onComplete(votes, skippedCardIds)}
                data-testid="button-launch-voted-journey"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E87722] to-[#D4AF37] text-[#0B0D12] py-3.5 px-5 text-sm font-bold hover:brightness-105 active:scale-[0.99] transition-all"
              >
                <Sparkles className="h-4 w-4" />
                <span>{isAr ? 'ابدأ رحلتنا المشتركة' : 'Start Our Shared Journey'}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Optional Individual Selection Mode */}
      <div className="pt-1 text-center">
        <Link
          href="/discover"
          className="text-xs text-[#F6F1E7]/60 hover:text-[#F2D06B] underline-offset-4 hover:underline transition-colors"
        >
          {isAr
            ? 'تفضّل الاختيار الفردي المستقل؟ انتقل إلى البصمة الفردية ←'
            : 'Prefer independent individual choices? Switch to Individual Mode →'}
        </Link>
      </div>
    </div>
  );
}
