import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  ArrowRight, User, Users, KeyRound, Compass, ShieldCheck,
  Sparkles, UsersRound,
  RotateCcw,
  Trash2,
  FlaskConical,
} from 'lucide-react';
import { setSession } from '@/lib/gem';
import { VISITOR_SEGMENTS, type VisitorSegment } from '@/lib/visitorSegments';
import { useI18n } from '@/lib/i18n';
import { fadeUp } from '@/components/gem-ui';
import { cn } from '@/lib/utils';

import { useListGates, useGenerateJourney } from '@workspace/api-client-react';
import { clearVisitorHistory, loadVisitorHistory, type LocalVisitorHistory } from '@/lib/returning-visitor';
import { useComfort } from '@/lib/comfort';

export default function Home() {
  const [, nav] = useLocation();
  const { t, lang } = useI18n();
  const { prefs, updatePrefs } = useComfort();
  const isAr = lang === 'ar';
  const [code, setCode] = useState('');
  const [localHistory, setLocalHistory] = useState<LocalVisitorHistory | null>(() => loadVisitorHistory());
  const last = typeof window !== 'undefined' ? localStorage.getItem('gem-last-journey') : null;

  const restoreReturningVisitor = () => {
    if (!localHistory) return;
    if (localHistory.lastPreferredDepth) {
      updatePrefs({ defaultContentDepth: localHistory.lastPreferredDepth });
    }
    setSession({
      mode: 'solo',
      groupOption: 'solo',
      members: localHistory.lastDnaVector
        ? [
            {
              name: isAr ? 'أنت' : 'You',
              ageGroup: 'adult',
              profileId: null,
              vector: localHistory.lastDnaVector,
              title: localHistory.lastDnaTitle ?? 'Returning Explorer',
              preferredContentDepth: localHistory.lastPreferredDepth ?? prefs.defaultContentDepth,
            },
          ]
        : [],
      chapterCode: localHistory.lastChapterTwoCode ?? null,
      visitorSegmentId: null,
      previousVisits: Math.max(1, localHistory.visitCount),
      completedStopIds: localHistory.completedStopIds,
      visitMode: 'returning_visitor',
      availableMinutes: 150,
      includeDining: true,
      visitorContext: {
        familiarity: 'returning',
        isReturningVisitor: true,
        companionType: 'solo',
        language: lang,
      },
    });
    nav('/plan');
  };

  const start = (mode: 'solo' | 'group') => {
    setSession({ mode, members: [], chapterCode: null, visitorSegmentId: null });
    nav('/discover');
  };

  const startWithSegment = (seg: VisitorSegment) => {
    const defaultMembers =
      seg.mode === 'group'
        ? [
            {
              name: seg.id === 'couples' ? (isAr ? 'الشريك ١' : 'Partner 1') : isAr ? 'الزائر ١' : 'Explorer 1',
              ageGroup: 'adult' as const,
              profileId: null,
              vector: seg.starterVector,
              title: seg.starterTitle,
            },
            {
              name:
                seg.id === 'families_kids'
                  ? isAr
                    ? 'طفل'
                    : 'Young Explorer'
                  : seg.id === 'couples'
                    ? isAr
                      ? 'الشريك ٢'
                      : 'Partner 2'
                    : isAr
                      ? 'الزائر ٢'
                      : 'Explorer 2',
              ageGroup: seg.id === 'families_kids' ? ('child' as const) : ('adult' as const),
              profileId: null,
              vector: {
                ...seg.starterVector,
                mystery: Math.min(0.95, seg.starterVector.mystery + 0.12),
                humanStories: Math.min(0.95, seg.starterVector.humanStories + 0.08),
              },
              title: seg.id === 'families_kids' ? 'Seeker of Hidden Mysteries' : seg.starterTitle,
            },
          ]
        : [
            {
              name: isAr ? 'أنت' : 'You',
              ageGroup: seg.visitorContext.ageBand === 'senior' ? ('senior' as const) : seg.visitorContext.ageBand === 'teen' ? ('teen' as const) : ('adult' as const),
              profileId: null,
              vector: seg.starterVector,
              title: seg.starterTitle,
            },
          ];

    setSession({
      mode: seg.mode,
      members: defaultMembers,
      chapterCode: null,
      visitorSegmentId: seg.id,
    });
    nav('/plan');
  };

  const continueCode = () => {
    if (!code.trim()) return;
    setSession({ mode: 'solo', members: [], chapterCode: code.trim().toUpperCase(), visitorSegmentId: null });
    nav('/discover');
  };

  return (
    <div className="pb-16">
      {/* Focused Architectural Hero with Direct Primary CTAs */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={`${import.meta.env.BASE_URL}images/gem-aerial-hero.png`}
            alt="Aerial view of the Grand Egyptian Museum facing the Pyramids of Giza"
            className="h-full w-full object-cover scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[hsl(226_64%_10%/0.74)] via-[hsl(226_58%_14%/0.52)] to-background" />
          <div className="absolute inset-0 prism-pattern opacity-35 pointer-events-none" />
        </div>

        <div className="relative mx-auto max-w-6xl px-5 pt-14 pb-20 md:pt-24 md:pb-28 text-[hsl(42_60%_97%)]">
          <motion.div initial="hidden" animate="show" className="max-w-2xl">
            <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 rounded-full border border-[hsl(39_80%_68%/0.45)] bg-[hsl(226_55%_14%/0.55)] backdrop-blur-md px-3.5 py-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[hsl(39_80%_68%)]" />
              <span className="eyebrow text-[hsl(39_80%_75%)]">{t('home.eyebrow')}</span>
            </motion.div>

            <motion.h1 variants={fadeUp} custom={1} className="mt-4 text-4xl sm:text-5xl md:text-7xl font-display font-light leading-[0.96] drop-shadow-sm">
              {t('home.hero1')}<br />
              <em className="font-semibold not-italic text-[hsl(39_85%_70%)]">{t('home.hero2')}</em>{' '}
              {t('home.hero3')}
            </motion.h1>

            {lang !== 'ar' && (
              <motion.p variants={fadeUp} custom={2} className="font-ar text-xl md:text-2xl mt-3 text-[hsl(42_70%_92%)]">
                متحف واحد. ملايين الرؤى.
              </motion.p>
            )}

            <motion.p variants={fadeUp} custom={2.5} className="mt-3 text-base text-white/90 max-w-xl leading-relaxed">
              {t('home.lead')}
            </motion.p>

            {/* Clean Direct Hero Actions — no duplicate Solo/Group card boxes below */}
            <motion.div variants={fadeUp} custom={3} className="mt-7 flex flex-wrap items-center gap-3">
              <button
                onClick={() => start('solo')}
                data-testid="button-start-solo"
                className="group inline-flex items-center gap-2 rounded-full bg-[hsl(39_80%_60%)] hover:bg-[hsl(39_85%_65%)] text-[hsl(226_55%_12%)] px-6 py-3 text-sm font-semibold shadow-lg active:scale-[0.98] transition-all"
              >
                <User className="h-4 w-4" />
                {t('home.soloTitle')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:rotate-180" />
              </button>
              <button
                onClick={() => start('group')}
                data-testid="button-start-group"
                className="group inline-flex items-center gap-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/30 text-white px-6 py-3 text-sm font-semibold active:scale-[0.98] transition-all"
              >
                <Users className="h-4 w-4" />
                {t('home.groupTitle')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:rotate-180" />
              </button>
              {last && (
                <Link
                  href={`/journey/${last}`}
                  data-testid="link-resume-journey"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(226_55%_14%/0.65)] hover:bg-[hsl(226_55%_14%/0.85)] backdrop-blur-md border border-[hsl(39_80%_68%/0.45)] text-[hsl(39_85%_75%)] px-4 py-3 text-xs font-semibold transition-all"
                >
                  <Compass className="h-3.5 w-3.5" /> {t('home.resume')}
                </Link>
              )}
              <Link
                href="/jury"
                data-testid="link-home-jury-demo"
                className="inline-flex items-center gap-2 rounded-full bg-terracotta/90 hover:bg-terracotta text-white px-4 py-3 text-xs font-semibold shadow-md transition-colors"
              >
                <FlaskConical className="h-3.5 w-3.5" />
                {t('jury.navLabel')}
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* VISITOR CATEGORIES — Tailored Journeys for GEM's Top Visitor Segments */}
      <section className="relative -mt-8 mx-auto max-w-6xl px-5" data-testid="section-home-categories">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 eyebrow text-gold">
              <UsersRound className="h-3.5 w-3.5" />
              {isAr ? 'فئات زوار المتحف المصري الكبير' : 'Tailored by Visitor Category'}
            </div>
            <h2 className="text-3xl md:text-4xl font-display mt-1">
              {isAr ? 'مين بيزور المتحف النهارده؟' : 'Who Is Visiting Today?'}
            </h2>
          </div>
          <Link
            href="/explore"
            data-testid="link-explore-all-categories"
            className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-card px-4 py-2 text-xs font-semibold text-primary hover:bg-gold/10 transition-colors"
          >
            {isAr ? 'القاعات والبوابات' : 'Galleries & Gates'}
            <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {VISITOR_SEGMENTS.map((seg, idx) => {
            const Icon = seg.icon;
            return (
              <motion.button
                key={seg.id}
                type="button"
                initial="hidden"
                animate="show"
                variants={fadeUp}
                custom={Math.min(idx * 0.12, 1)}
                onClick={() => startWithSegment(seg)}
                data-testid={`card-visitor-segment-${seg.id}`}
                className="group relative overflow-hidden rounded-3xl text-start h-60 shadow-md border border-gold/25 hover:border-gold hover:shadow-xl hover:-translate-y-0.5 transition-all active:scale-[0.99]"
              >
                <img
                  src={`${import.meta.env.BASE_URL}${seg.image}`}
                  alt={isAr ? seg.labelAr : seg.labelEn}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className={cn('absolute inset-0 bg-gradient-to-t', seg.accent)} />
                <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/75" />

                <div className="relative h-full p-4 flex flex-col justify-between text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="h-9 w-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 grid place-items-center shrink-0">
                      <Icon className="h-4 w-4 text-[hsl(39_85%_72%)]" />
                    </span>
                    <span className="rounded-full bg-black/50 backdrop-blur-md border border-white/20 px-2.5 py-0.5 text-[10px] font-medium text-white/95 truncate">
                      {isAr ? seg.badgeAr : seg.badgeEn}
                    </span>
                  </div>

                  <div>
                    <div className="font-display text-xl leading-tight drop-shadow-sm">
                      {isAr ? seg.labelAr : seg.labelEn}
                    </div>
                    {!isAr && <div className="font-ar text-sm text-[hsl(39_85%_78%)] mt-0.5">{seg.labelAr}</div>}
                    <div className="mt-2 flex items-center justify-between gap-1.5">
                      <div className="flex flex-wrap gap-1 min-w-0">
                        {(isAr ? seg.perksAr : seg.perksEn).slice(0, 2).map((perk) => (
                          <span
                            key={perk}
                            className="rounded-full bg-white/15 backdrop-blur-sm px-2 py-0.5 text-[9px] font-medium text-white/95"
                          >
                            {perk}
                          </span>
                        ))}
                      </div>
                      <span className="h-7 w-7 rounded-full bg-[hsl(39_80%_60%)] text-[hsl(226_55%_12%)] grid place-items-center shrink-0 group-hover:scale-110 transition-transform">
                        <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                      </span>
                    </div>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Single Compact Utility Footer Strip: Chapter 2 Code + Zero-Login Guarantee */}
      <section className="mx-auto max-w-6xl px-5 mt-12">
        <div className="rounded-3xl bg-card border border-card-border p-5 md:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-xs">
          <div className="flex items-start gap-3 max-w-md">
            <span className="h-10 w-10 rounded-2xl bg-nile/10 text-nile grid place-items-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <div className="font-display text-lg">{t('home.zeroLogin')}</div>
              <p className="text-xs text-muted-foreground mt-0.5">{t('home.privacyDesc')}</p>
            </div>
          </div>

          <form className="flex items-center gap-2 w-full md:w-auto" onSubmit={(e) => { e.preventDefault(); continueCode(); }}>
            <div className="relative flex-1 md:w-56">
              <KeyRound className="h-3.5 w-3.5 text-gold absolute start-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="GEM-XXXX-XXXX"
                data-testid="input-chapter-code"
                className="w-full rounded-full border border-input bg-background ps-9 pe-4 py-2 font-mono text-xs uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <button
              type="submit"
              disabled={!code.trim()}
              data-testid="button-continue-code"
              className="rounded-full bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold disabled:opacity-40 shrink-0"
            >
              {t('home.continue')}
            </button>
          </form>
        </div>

        {localHistory && (localHistory.completedStopIds.length > 0 || localHistory.lastDnaVector) && (
          <div
            className="mt-4 rounded-3xl border border-nile/40 bg-nile/8 p-5 md:p-6 shadow-sm flex flex-wrap items-center justify-between gap-4"
            data-testid="card-returning-visitor-history"
          >
            <div className="space-y-1 max-w-xl">
              <div className="inline-flex items-center gap-1.5 eyebrow text-nile">
                <ShieldCheck className="h-3.5 w-3.5" /> {t('ret.badge')}
              </div>
              <div className="font-display text-2xl">{t('ret.title')}</div>
              <p className="text-sm text-muted-foreground">
                {t('ret.desc', { n: localHistory.completedStopIds.length })}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={restoreReturningVisitor}
                data-testid="button-restore-returning-history"
                className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-5 py-2.5 text-sm font-semibold hover:opacity-95 transition-opacity"
              >
                <RotateCcw className="h-4 w-4" /> {t('ret.restoreBtn')}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearVisitorHistory();
                  setLocalHistory(null);
                }}
                data-testid="button-clear-returning-history"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" /> {t('ret.clearBtn')}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
