import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sparkles,
  Check,
  Flame,
  Eye,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Users,
  GitBranch,
  Accessibility,
  Baby,
  Heart,
} from 'lucide-react';
import type { Journey, JourneyStop } from '@workspace/api-client-react';
import { MEMBER_COLORS } from '@/lib/gem';
import { useI18n } from '@/lib/i18n';
import { useComfort } from '@/lib/comfort';
import { cn } from '@/lib/utils';

export interface AsymmetricTilePiece {
  roleKey: string;
  roleLabelEn: string;
  roleLabelAr: string;
  clueTextEn: string;
  clueTextAr: string;
  lookUpTargetEn: string;
  lookUpTargetAr: string;
  askPartnerPromptEn: string;
  askPartnerPromptAr: string;
}

export interface AsymmetricMosaicTileSet {
  stopId: string;
  tiles: AsymmetricTilePiece[];
  combinedReveal: {
    titleEn: string;
    titleAr: string;
    synthesizedStoryEn: string;
    synthesizedStoryAr: string;
    tileBadgeEn: string;
    tileBadgeAr: string;
  };
}

export interface CuratedDnaEcho {
  id: string;
  stopId: string;
  archetypeKey: string;
  archetypeLabelEn: string;
  archetypeLabelAr: string;
  matchPercent: number;
  minutesAgo: number;
  secretEn: string;
  secretAr: string;
  lookUpHintEn: string;
  lookUpHintAr: string;
}

export interface ElasticSplitOffer {
  id: string;
  durationMinutes: number;
  divergenceScore: number;
  branches: {
    memberName: string;
    stopId: string;
    stopName: string;
    stopArabicName: string;
    durationMinutes: number;
    hookEn: string;
    hookAr: string;
  }[];
  reunionStopId: string;
  reunionStopName: string;
  reunionStopArabicName: string;
  reunionCard: {
    promptEn: string;
    promptAr: string;
    connectionEn: string;
    connectionAr: string;
  };
}

export interface LivingMosaicPayload {
  journeyId: string;
  tilesByStop: Record<string, AsymmetricMosaicTileSet>;
  echoesByStop: Record<string, { primary: CuratedDnaEcho; alternatives: CuratedDnaEcho[] }>;
  moodTags: { id: string; en: string; ar: string }[];
  elasticSplitOffer: ElasticSplitOffer | null;
  lockedTileStopIds: string[];
  passedEchoes: { stopId: string; echoId: string; moodTag: string; passedAt: string }[];
  canUndoDnaShift: boolean;
}

interface LivingMosaicCardProps {
  journey: Journey;
  stop: JourneyStop;
  livingData: LivingMosaicPayload | null;
  onLockTile: (stopId: string) => void;
  onPassEcho: (stopId: string, echoId: string, moodTag: string) => void;
  onGoDeeperSignal: (stopId: string) => void;
  onAmazedSignal: (stopId: string) => void;
  onSpotDetail?: () => void;
  busy?: boolean;
}

export function LivingMosaicCard({
  journey,
  stop,
  livingData,
  onLockTile,
  onPassEcho,
  onGoDeeperSignal,
  onAmazedSignal,
  onSpotDetail,
  busy = false,
}: LivingMosaicCardProps) {
  const { t, lang } = useI18n();
  const isAr = lang === 'ar';
  const { prefs } = useComfort();

  const isGroup = journey.mode === 'group' && journey.members.length > 1;
  const tileSet = livingData?.tilesByStop?.[stop.stopId] ?? null;
  const echoBundle = livingData?.echoesByStop?.[stop.stopId] ?? null;
  const isLocked = Boolean(livingData?.lockedTileStopIds?.includes(stop.stopId) || stop.lookUpDone);
  const alreadyPassedEcho = livingData?.passedEchoes?.find((e) => e.stopId === stop.stopId) ?? null;
  const lockedCount = livingData?.lockedTileStopIds?.length ?? journey.stops.filter((s) => s.lookUpDone).length;
  const totalCount = journey.stops.length;

  const [activeTileIdx, setActiveTileIdx] = useState(0);
  const [revealedTileIdx, setRevealedTileIdx] = useState<number | null>(0);
  const [deeperOpen, setDeeperOpen] = useState(false);
  const [deeperTriggeredForStop, setDeeperTriggeredForStop] = useState<string | null>(null);
  const [torchPickerOpen, setTorchPickerOpen] = useState(false);
  const [selectedEchoId, setSelectedEchoId] = useState<string>('');
  const [selectedMood, setSelectedMood] = useState<string>('awestruck');
  const [splitOpen, setSplitOpen] = useState(false);

  useEffect(() => {
    setActiveTileIdx(0);
    setRevealedTileIdx(0);
    setDeeperOpen(false);
    setTorchPickerOpen(false);
    if (echoBundle?.primary) {
      setSelectedEchoId(echoBundle.primary.id);
    }
  }, [stop.stopId, echoBundle?.primary?.id]);

  // Silently auto-select accessible or child base note (zero 5-tab clutter!)
  const hasChildMember =
    journey.members.some((m) => m.ageGroup === 'child') || Boolean(journey.accessibility?.childFriendly);
  const wantsAccessible = Boolean(
    journey.accessibility?.audioFirst ||
      journey.accessibility?.visualImpairmentSupport ||
      prefs.audioFirst ||
      prefs.visualImpairmentSupport
  );

  const handleToggleDeeper = () => {
    const next = !deeperOpen;
    setDeeperOpen(next);
    if (next && deeperTriggeredForStop !== stop.stopId) {
      setDeeperTriggeredForStop(stop.stopId);
      onGoDeeperSignal(stop.stopId);
    }
  };

  const allEchoChoices = echoBundle ? [echoBundle.primary, ...echoBundle.alternatives] : [];
  const moodTags = livingData?.moodTags ?? [
    { id: 'awestruck', en: 'Awestruck', ar: 'منبهر' },
    { id: 'mind_blown', en: 'Mind-blown', ar: 'مندهش' },
    { id: 'peaceful', en: 'Peaceful', ar: 'هادئ' },
    { id: 'curious', en: 'Curious', ar: 'فضولي' },
  ];

  return (
    <div className="space-y-3" data-testid="living-mosaic-eyes-up-card">
      {/* GROUP MODE: Asymmetric Mosaic Tiles ("Your Missing Mosaic Tile") */}
      {isGroup && tileSet && (
        <div
          className="rounded-2xl lapis-panel p-4 space-y-3 border border-[hsl(39_80%_60%/0.35)]"
          data-testid="card-asymmetric-mosaic-tile"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 eyebrow text-[hsl(39_85%_72%)]">
              <Sparkles className="h-3.5 w-3.5" />
              {t('lm.yourMissingTile')}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-white/10 border border-[#D4AF37]/35 px-2.5 py-0.5 text-[10px] font-mono text-[#F2D06B]">
                ✨ {lockedCount}/{totalCount}
              </span>
              {isLocked && (
                <span
                  data-testid="badge-tile-locked"
                  className="inline-flex items-center gap-1 rounded-full bg-[hsl(39_80%_60%)] text-[hsl(226_55%_12%)] px-2.5 py-0.5 text-[10px] font-mono font-bold"
                >
                  <Check className="h-3 w-3" /> {isAr ? tileSet.combinedReveal.tileBadgeAr : tileSet.combinedReveal.tileBadgeEn}
                </span>
              )}
            </div>
          </div>

          {/* Role / Member Switcher on Shared Phone (Pass-and-Play Privacy Shield) */}
          <div className="flex flex-wrap gap-1.5">
            {tileSet.tiles.map((piece, idx) => {
              const member = journey.members[idx % journey.members.length];
              const active = idx === activeTileIdx;
              return (
                <button
                  key={piece.roleKey}
                  type="button"
                  onClick={() => {
                    if (idx !== activeTileIdx) {
                      setActiveTileIdx(idx);
                      setRevealedTileIdx(null); // Shield next member's clue until they tap to reveal!
                    }
                  }}
                  data-testid={`button-tile-role-${idx}`}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all',
                    active
                      ? 'bg-[hsl(39_80%_60%)] text-[hsl(226_55%_12%)] shadow-sm'
                      : 'bg-white/10 hover:bg-white/20 text-white/90 border border-white/15'
                  )}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: active ? 'hsl(226 55% 12%)' : MEMBER_COLORS[idx % 6] }}
                  />
                  {member ? `${member.name} · ` : ''}
                  {isAr ? piece.roleLabelAr : piece.roleLabelEn}
                </button>
              );
            })}
          </div>

          {/* Active Partial Clue OR Pass-and-Play 3D Flip Privacy Cover (Prevents Spoilers!) */}
          <div style={{ perspective: 1000 }}>
            {tileSet.tiles[activeTileIdx] && (
              revealedTileIdx === activeTileIdx || isLocked ? (
                <motion.div
                  key={`${stop.stopId}-${activeTileIdx}-open`}
                  initial={{ opacity: 0, rotateY: -75, scale: 0.96 }}
                  animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                  className="rounded-xl bg-white/10 border border-white/15 p-3 space-y-2"
                >
                  <p className="font-display text-base md:text-lg leading-snug text-white">
                    {isAr ? tileSet.tiles[activeTileIdx].clueTextAr : tileSet.tiles[activeTileIdx].clueTextEn}
                  </p>
                  <div className="text-xs text-[hsl(39_85%_78%)] flex items-start gap-1.5">
                    <Eye className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{isAr ? tileSet.tiles[activeTileIdx].lookUpTargetAr : tileSet.tiles[activeTileIdx].lookUpTargetEn}</span>
                  </div>
                  <div className="text-xs text-white/85 flex items-start gap-1.5 pt-1 border-t border-white/10">
                    <Users className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[hsl(39_85%_72%)]" />
                    <span>{isAr ? tileSet.tiles[activeTileIdx].askPartnerPromptAr : tileSet.tiles[activeTileIdx].askPartnerPromptEn}</span>
                  </div>
                </motion.div>
              ) : (
                <motion.button
                  key={`${stop.stopId}-${activeTileIdx}-shield`}
                  type="button"
                  initial={{ opacity: 0, rotateY: 60 }}
                  animate={{ opacity: 1, rotateY: 0 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                  onClick={() => setRevealedTileIdx(activeTileIdx)}
                  data-testid="button-reveal-privacy-tile"
                  className="w-full rounded-xl bg-white/10 hover:bg-white/15 border border-dashed border-[hsl(39_80%_60%/0.6)] p-5 text-center space-y-1.5 transition-colors"
                >
                  <Eye className="h-5 w-5 text-[hsl(39_85%_72%)] mx-auto" />
                  <div className="font-display text-base text-white">
                    {t('lm.tapRevealTile', {
                      name:
                        journey.members[activeTileIdx % journey.members.length]?.name ||
                        (isAr ? tileSet.tiles[activeTileIdx].roleLabelAr : tileSet.tiles[activeTileIdx].roleLabelEn),
                    })}
                  </div>
                  <div className="text-[11px] text-white/75">{t('lm.privacyShieldHint')}</div>
                </motion.button>
              )
            )}
          </div>

          {/* Snap-Together Combined Reveal with Spring + Golden Shimmer Wave */}
          <AnimatePresence>
            {isLocked && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                data-testid="card-combined-tile-reveal"
                className="relative overflow-hidden shimmer-sweep rounded-xl bg-[hsl(39_80%_60%/0.18)] border border-[hsl(39_80%_60%/0.55)] p-3 space-y-1"
              >
                <div className="text-xs font-semibold text-[hsl(39_85%_76%)]">
                  ✨ {isAr ? tileSet.combinedReveal.titleAr : tileSet.combinedReveal.titleEn}
                </div>
                <p className="text-xs text-white/95 leading-relaxed">
                  {isAr ? tileSet.combinedReveal.synthesizedStoryAr : tileSet.combinedReveal.synthesizedStoryEn}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isLocked || busy}
              onClick={() => onLockTile(stop.stopId)}
              data-testid="button-lock-mosaic-tile"
              className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(39_80%_60%)] text-[hsl(226_55%_12%)] px-4 py-2 text-xs font-semibold hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-75"
            >
              {isLocked ? <Check className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
              {isLocked ? t('lm.tileLocked') : t('lm.lockTile')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onAmazedSignal(stop.stopId)}
              data-testid="button-amazed-signal"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 text-white px-3.5 py-2 text-xs font-medium transition-colors"
            >
              <Heart className="h-3.5 w-3.5 text-[hsl(39_85%_72%)]" />
              {isAr ? 'أدهشنا هذا الأثر!' : 'We loved this!'}
            </button>
          </div>
        </div>
      )}

      {/* ADULT-ONLY 15-MIN ELASTIC SPLIT (Strictly absent when any child is in group) */}
      {isGroup && livingData?.elasticSplitOffer && (
        <div
          className="rounded-2xl bg-card border border-gold/45 p-3.5 space-y-2"
          data-testid="card-adult-elastic-split"
        >
          <button
            type="button"
            onClick={() => setSplitOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 text-start"
          >
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-gold shrink-0" />
              <div>
                <div className="text-xs font-semibold text-foreground">{t('lm.adultSplitTitle')}</div>
                <div className="text-[11px] text-muted-foreground">
                  {isAr
                    ? `اختلاف ذوق ${Math.round(livingData.elasticSplitOffer.divergenceScore * 100)}٪ — مساران متوازيان واللقاء عند ${livingData.elasticSplitOffer.reunionStopArabicName}`
                    : `${Math.round(livingData.elasticSplitOffer.divergenceScore * 100)}% DNA divergence — parallel 15m loop reuniting at ${livingData.elasticSplitOffer.reunionStopName}`}
                </div>
              </div>
            </div>
            {splitOpen ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
          </button>
          <AnimatePresence>
            {splitOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden pt-2 border-t border-border space-y-2.5 text-xs"
              >
                <div className="grid sm:grid-cols-2 gap-2">
                  {livingData.elasticSplitOffer.branches.map((b, idx) => (
                    <div key={b.memberName} className="rounded-xl bg-secondary/60 border border-border p-2.5">
                      <div className="font-semibold text-foreground flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full" style={{ background: MEMBER_COLORS[idx % 6] }} />
                        {b.memberName} → {isAr ? b.stopArabicName : b.stopName}
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">{isAr ? b.hookAr : b.hookEn}</p>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl bg-gold/12 border border-gold/35 p-2.5">
                  <div className="eyebrow text-gold">{t('lm.reunionCard')}</div>
                  <p className="text-xs font-medium text-foreground mt-0.5">
                    {isAr ? livingData.elasticSplitOffer.reunionCard.promptAr : livingData.elasticSplitOffer.reunionCard.promptEn}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {isAr ? livingData.elasticSplitOffer.reunionCard.connectionAr : livingData.elasticSplitOffer.reunionCard.connectionEn}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* SOLO MODE: DNA-Twin Echo + 1-Tap Pass the Torch */}
      {!isGroup && echoBundle?.primary && (
        <div
          className="rounded-2xl lapis-panel p-4 space-y-3 border border-[hsl(39_80%_60%/0.35)]"
          data-testid="card-solo-dna-echo"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 eyebrow text-[hsl(39_85%_72%)]">
              <Flame className="h-3.5 w-3.5" />
              {t('lm.dnaTwinEcho', { pct: echoBundle.primary.matchPercent })}
            </div>
            <span className="text-[10px] font-mono text-white/75">
              {isAr
                ? `${echoBundle.primary.archetypeLabelAr} · منذ ${echoBundle.primary.minutesAgo} د`
                : `${echoBundle.primary.archetypeLabelEn} · ${echoBundle.primary.minutesAgo}m ago`}
            </span>
          </div>

          <p className="font-display text-base md:text-lg leading-snug text-white">
            “{isAr ? echoBundle.primary.secretAr : echoBundle.primary.secretEn}”
          </p>

          {/* Single Interactive "I Spotted It" Micro-Checklist (Zero Duplicate Copy) */}
          <div className="rounded-xl bg-white/[0.06] border border-[#D4AF37]/30 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[hsl(39_85%_80%)] flex items-start gap-1.5 min-w-0 flex-1">
              <Eye className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span className="leading-snug">{isAr ? echoBundle.primary.lookUpHintAr : echoBundle.primary.lookUpHintEn}</span>
            </div>
            <button
              type="button"
              disabled={stop.lookUpDone || busy}
              onClick={() => onSpotDetail?.()}
              data-testid="button-spot-detail-pill"
              className={cn(
                'shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-all active:scale-95',
                stop.lookUpDone
                  ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200'
                  : 'bg-[#D4AF37]/20 hover:bg-[#D4AF37]/35 border border-[#D4AF37]/55 text-[#F2D06B]'
              )}
            >
              {stop.lookUpDone ? t('lm.spottedDone') : t('lm.spottedIt')}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {alreadyPassedEcho ? (
              <span
                data-testid="badge-torch-passed"
                className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(39_80%_60%)] text-[hsl(226_55%_12%)] px-4 py-2 text-xs font-semibold"
              >
                <Check className="h-3.5 w-3.5" /> {t('lm.torchPassed')}
              </span>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => setTorchPickerOpen((v) => !v)}
                data-testid="button-open-pass-torch"
                className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(39_80%_60%)] text-[hsl(226_55%_12%)] px-4 py-2 text-xs font-semibold hover:opacity-95 active:scale-[0.98] transition-all"
              >
                <Flame className="h-3.5 w-3.5" /> {t('lm.passTorch')}
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => onAmazedSignal(stop.stopId)}
              data-testid="button-amazed-signal"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 text-white px-3.5 py-2 text-xs font-medium transition-colors"
            >
              <Heart className="h-3.5 w-3.5 text-[hsl(39_85%_72%)]" />
              {isAr ? 'أبهرني هذا الأثر!' : 'This amazed me!'}
            </button>
          </div>

          {/* Curated 1-Tap Pass the Torch Picker (Zero free-text!) */}
          <AnimatePresence>
            {torchPickerOpen && !alreadyPassedEcho && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                data-testid="panel-pass-torch-picker"
                className="overflow-hidden rounded-xl bg-white/10 border border-white/15 p-3 space-y-2.5 text-xs"
              >
                <div className="font-medium text-white">
                  {isAr ? 'اختر السر الموثّق الذي أدهشك لتمريره لتوأم بصمتك القادم:' : 'Pick the verified secret to pass to the next matching DNA visitor:'}
                </div>
                <div className="space-y-1.5">
                  {allEchoChoices.map((ec) => (
                    <button
                      key={ec.id}
                      type="button"
                      onClick={() => setSelectedEchoId(ec.id)}
                      className={cn(
                        'w-full text-start rounded-lg px-2.5 py-2 border transition-colors',
                        selectedEchoId === ec.id
                          ? 'bg-[hsl(39_80%_60%/0.25)] border-[hsl(39_80%_60%)] text-white'
                          : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10'
                      )}
                    >
                      {isAr ? ec.secretAr : ec.secretEn}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {moodTags.map((mt) => (
                    <button
                      key={mt.id}
                      type="button"
                      onClick={() => setSelectedMood(mt.id)}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors',
                        selectedMood === mt.id
                          ? 'bg-[hsl(39_80%_60%)] text-[hsl(226_55%_12%)]'
                          : 'bg-white/10 text-white/85 hover:bg-white/20'
                      )}
                    >
                      {isAr ? mt.ar : mt.en}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    onPassEcho(stop.stopId, selectedEchoId || echoBundle.primary.id, selectedMood);
                    setTorchPickerOpen(false);
                  }}
                  data-testid="button-confirm-pass-torch"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white text-[hsl(226_55%_12%)] px-4 py-1.5 text-xs font-semibold"
                >
                  <Check className="h-3.5 w-3.5" /> {isAr ? 'تأكيد وإضاءة القطعة' : 'Pass Echo & Illuminate Tile'}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Silent Auto-Adapted Base Note (Accessible or Young Explorer) + Single "Go Deeper" Toggle */}
      {stop.stop.contentLevels && (
        <div className="rounded-xl bg-secondary/50 border border-border px-3.5 py-2.5 space-y-2">
          {wantsAccessible && stop.stop.contentLevels.accessible_alternative && (
            <div className="text-xs text-foreground/90 flex items-start gap-2">
              <Accessibility className="h-3.5 w-3.5 text-nile shrink-0 mt-0.5" />
              <span>{stop.stop.contentLevels.accessible_alternative.seatedViewingTip}</span>
            </div>
          )}
          {hasChildMember && !wantsAccessible && stop.stop.contentLevels.young_explorer && (
            <div className="text-xs text-foreground/90 flex items-start gap-2">
              <Baby className="h-3.5 w-3.5 text-gold shrink-0 mt-0.5" />
              <span>{stop.stop.contentLevels.young_explorer.observationActivity}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleToggleDeeper}
            data-testid="button-go-deeper"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <BookOpen className="h-3.5 w-3.5" />
            {deeperOpen ? t('lm.hideDeeper') : t('lm.goDeeper')}
            {deeperOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          <AnimatePresence>
            {deeperOpen && stop.stop.contentLevels.deep_dive && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                data-testid="panel-go-deeper-content"
                className="overflow-hidden pt-2 border-t border-border/70 space-y-1.5 text-xs text-foreground/90 leading-relaxed"
              >
                <div className="font-semibold text-foreground">{stop.stop.contentLevels.deep_dive.title}</div>
                <p>{stop.stop.contentLevels.deep_dive.body}</p>
                <p className="text-[11px] text-muted-foreground italic">
                  {stop.stop.contentLevels.deep_dive.scholarlyContext}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
