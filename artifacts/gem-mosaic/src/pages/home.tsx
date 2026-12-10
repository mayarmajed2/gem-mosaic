import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import {
  ArrowRight, User, Users, KeyRound, Compass, ShieldCheck,
  Sparkles, Eye, RotateCcw, Trash2,
} from 'lucide-react';
import { setSession } from '@/lib/gem';
import { useI18n } from '@/lib/i18n';
import { fadeUp } from '@/components/gem-ui';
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

  const continueCode = () => {
    if (!code.trim()) return;
    setSession({ mode: 'solo', members: [], chapterCode: code.trim().toUpperCase(), visitorSegmentId: null });
    nav('/discover');
  };

  const pillars = isAr
    ? [
        {
          icon: Sparkles,
          title: 'رحلة مرنة تتكيّف لحظياً',
          desc: 'تأخرت عند توت عنخ آمون أو انخفضت طاقتك؟ مسارك يتكيّف فوراً بوضوح تام دون أن يفوتك وقت الخروج.',
        },
        {
          icon: Users,
          title: 'تناغم عادل للعائلة والأصدقاء',
          desc: 'جهاز واحد يوازن اهتمامات الجميع ويحفظ حق كل فرد مع ضمان مسارات بدون سلالم عند الحاجة.',
        },
        {
          icon: Eye,
          title: 'بصمة بصرية سريعة بدون تسجيل',
          desc: '٤ اختيارات بصرية سريعة تصمم مسارك الخاص مع خريطة واضحة وإرشاد صوتي يبقي عينك على الأثر.',
        },
      ]
    : [
        {
          icon: Sparkles,
          title: 'Living Elastic Journey',
          desc: 'Lingered +20m at Tutankhamun, hit a crowd, or feeling tired? Your remaining route reflows live with transparent trade-offs.',
        },
        {
          icon: Users,
          title: 'Fair Group & Step-Free Guarantees',
          desc: 'One shared phone balances every age and locks verified step-free elevator access across every ripple.',
        },
        {
          icon: Eye,
          title: '15-Second Visual DNA · Zero Login',
          desc: 'Pick what catches your eye in 4 taps—get an offline-resilient GEM plan with audio stories and a real Chapter 2 QR.',
        },
      ];

  return (
    <div className="pb-12">
      {/* Focused Architectural Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={`${import.meta.env.BASE_URL}images/gem-aerial-hero.png`}
            alt="Aerial view of the Grand Egyptian Museum facing the Pyramids of Giza"
            className="h-full w-full object-cover scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[hsl(226_64%_10%/0.76)] via-[hsl(226_58%_14%/0.56)] to-background" />
          <div className="absolute inset-0 prism-pattern opacity-35 pointer-events-none" />
        </div>

        <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-24 md:pt-28 md:pb-32 text-[hsl(42_60%_97%)]">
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

            {/* Direct Solo / Group / Resume Actions */}
            <motion.div variants={fadeUp} custom={3} className="mt-8 flex flex-wrap items-center gap-3">
              <button
                onClick={() => start('solo')}
                data-testid="button-start-solo"
                className="group inline-flex items-center gap-2 rounded-full bg-[hsl(39_80%_60%)] hover:bg-[hsl(39_85%_65%)] text-[hsl(226_55%_12%)] px-6 py-3.5 text-sm font-semibold shadow-lg active:scale-[0.98] transition-all"
              >
                <User className="h-4 w-4" />
                {t('home.soloTitle')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:rotate-180" />
              </button>
              <button
                onClick={() => start('group')}
                data-testid="button-start-group"
                className="group inline-flex items-center gap-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/30 text-white px-6 py-3.5 text-sm font-semibold active:scale-[0.98] transition-all"
              >
                <Users className="h-4 w-4" />
                {t('home.groupTitle')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:rotate-180" />
              </button>
              {last && (
                <Link
                  href={`/journey/${last}`}
                  data-testid="link-resume-journey"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[hsl(226_55%_14%/0.65)] hover:bg-[hsl(226_55%_14%/0.85)] backdrop-blur-md border border-[hsl(39_80%_68%/0.45)] text-[hsl(39_85%_75%)] px-4 py-3.5 text-xs font-semibold transition-all"
                >
                  <Compass className="h-3.5 w-3.5" /> {t('home.resume')}
                </Link>
              )}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* 3 Calm Value Pillars — Zero Clutter */}
      <section className="relative -mt-10 mx-auto max-w-6xl px-5">
        <div className="grid md:grid-cols-3 gap-4">
          {pillars.map((p, i) => {
            const Icon = p.icon;
            return (
              <motion.div
                key={p.title}
                initial="hidden"
                animate="show"
                variants={fadeUp}
                custom={i * 0.15}
                className="rounded-3xl bg-card border border-card-border p-5 shadow-sm flex items-start gap-3.5"
              >
                <span className="h-10 w-10 rounded-2xl bg-primary/8 text-primary grid place-items-center shrink-0">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-display text-lg leading-snug">{p.title}</h2>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{p.desc}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Returning Visitor Banner (only shown if previous local visit exists) */}
      {localHistory && localHistory.completedStopIds.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 mt-6">
          <div className="rounded-3xl bg-gold/10 border border-gold/40 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <RotateCcw className="h-4 w-4 text-gold shrink-0" />
              <div className="text-xs">
                <span className="font-semibold text-foreground">
                  {isAr ? 'أهلاً بعودتك إلى المتحف المصري الكبير' : 'Welcome back to GEM'}
                </span>
                <span className="text-muted-foreground ms-2">
                  {isAr
                    ? `استكشفت ${localHistory.completedStopIds.length} محطات سابقاً — نجهز لك محطات جديدة.`
                    : `${localHistory.completedStopIds.length} stops explored previously — ready for Chapter 2.`}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={restoreReturningVisitor}
                className="rounded-full bg-primary text-primary-foreground px-4 py-1.5 text-xs font-semibold"
              >
                {isAr ? 'ابدأ الفصل الثاني' : 'Start Chapter 2'}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearVisitorHistory();
                  setLocalHistory(null);
                }}
                aria-label="Clear local history"
                className="p-1.5 rounded-full text-muted-foreground hover:bg-secondary"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Compact Privacy & Chapter 2 Code Strip */}
      <section className="mx-auto max-w-6xl px-5 mt-6">
        <div className="rounded-3xl bg-card border border-card-border p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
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
      </section>
    </div>
  );
}
