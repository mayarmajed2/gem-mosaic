import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { ArrowRight, User, Users, KeyRound, DoorOpen, Clock, ShieldCheck } from 'lucide-react';
import { useListGates } from '@workspace/api-client-react';
import { setSession } from '@/lib/gem';
import { useI18n } from '@/lib/i18n';
import { fadeUp, Pill } from '@/components/gem-ui';

export default function Home() {
  const [, nav] = useLocation();
  const { t, lang } = useI18n();
  const [code, setCode] = useState('');
  const gates = useListGates();
  const last = typeof window !== 'undefined' ? localStorage.getItem('gem-last-journey') : null;

  const start = (mode: 'solo' | 'group') => {
    setSession({ mode, members: [], chapterCode: null });
    nav('/discover');
  };
  const continueCode = () => {
    if (!code.trim()) return;
    setSession({ mode: 'solo', members: [], chapterCode: code.trim().toUpperCase() });
    nav('/discover');
  };

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={`${import.meta.env.BASE_URL}images/gem-aerial-hero.png`} alt="Aerial view of the Grand Egyptian Museum facing the Pyramids of Giza" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-[hsl(226_60%_12%/0.55)] via-[hsl(226_60%_12%/0.35)] to-background" />
        </div>
        <div className="relative mx-auto max-w-6xl px-5 pt-20 pb-28 md:pt-32 md:pb-40 text-[hsl(42_60%_96%)]">
          <motion.div initial="hidden" animate="show" className="max-w-2xl">
            <motion.div variants={fadeUp} custom={0} className="eyebrow text-[hsl(39_80%_70%)]">{t('home.eyebrow')}</motion.div>
            <motion.h1 variants={fadeUp} custom={1} className="mt-4 text-5xl md:text-7xl font-display font-light leading-[0.95]">
              {t('home.hero1')}<br /><em className="font-semibold not-italic text-[hsl(39_80%_68%)]">{t('home.hero2')}</em> {t('home.hero3')}
            </motion.h1>
            {lang !== 'ar' && <motion.p variants={fadeUp} custom={2} className="font-ar text-2xl mt-4 opacity-90">متحف واحد. ملايين الرؤى.</motion.p>}
            <motion.p variants={fadeUp} custom={3} className="mt-5 text-lg opacity-90 max-w-lg">
              {t('home.lead')}
            </motion.p>
          </motion.div>
        </div>
      </section>

      <section className="relative -mt-20 md:-mt-28 mx-auto max-w-6xl px-5 grid md:grid-cols-[1.4fr_1fr] gap-4">
        <motion.button initial="hidden" animate="show" variants={fadeUp} custom={4} onClick={() => start('solo')} data-testid="button-start-solo"
          className="group text-start lapis-panel rounded-3xl p-7 md:p-9 shadow-xl active:scale-[0.99] transition-transform">
          <div className="flex items-center justify-between">
            <User className="h-7 w-7 text-[hsl(39_80%_68%)]" />
            <span className="eyebrow opacity-70">{t('home.soloTag')}</span>
          </div>
          <h2 className="mt-10 text-3xl md:text-4xl font-display">{t('home.soloTitle')}</h2>
          <p className="mt-2 opacity-80 max-w-sm">{t('home.soloDesc')}</p>
          <span className="mt-6 inline-flex items-center gap-2 text-[hsl(39_80%_68%)] font-medium">{t('home.begin')} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:rotate-180" /></span>
        </motion.button>
        <motion.button initial="hidden" animate="show" variants={fadeUp} custom={5} onClick={() => start('group')} data-testid="button-start-group"
          className="group text-start rounded-3xl p-7 md:p-9 bg-card border border-card-border shadow-lg active:scale-[0.99] transition-transform">
          <div className="flex items-center justify-between">
            <Users className="h-7 w-7 text-terracotta" />
            <span className="eyebrow text-muted-foreground">{t('home.groupTag')}</span>
          </div>
          <h2 className="mt-10 text-3xl font-display">{t('home.groupTitle')}</h2>
          <p className="mt-2 text-muted-foreground">{t('home.groupDesc')}</p>
          <span className="mt-6 inline-flex items-center gap-2 text-terracotta font-medium">{t('home.gatherGroup')} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:rotate-180" /></span>
        </motion.button>
      </section>

      <section className="mx-auto max-w-6xl px-5 mt-6 grid md:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-dashed border-gold/60 bg-card/70 p-6">
          <div className="flex items-center gap-2 eyebrow text-gold"><KeyRound className="h-3.5 w-3.5" /> {t('home.ch2')}</div>
          <p className="mt-2 font-display text-xl">{t('home.ch2Title')}</p>
          <p className="text-sm text-muted-foreground">{t('home.ch2Desc')}</p>
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); continueCode(); }}>
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="GEM-XXXX-XXXX" data-testid="input-chapter-code"
              className="flex-1 min-w-0 rounded-full border border-input bg-background px-4 py-2.5 font-mono text-sm uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-ring" />
            <button type="submit" disabled={!code.trim()} data-testid="button-continue-code" className="rounded-full bg-primary text-primary-foreground px-5 text-sm disabled:opacity-40">{t('home.continue')}</button>
          </form>
        </div>
        {last ? (
          <Link href={`/journey/${last}`} data-testid="link-resume-journey" className="rounded-3xl bg-secondary p-6 flex flex-col justify-between hover:bg-sand transition-colors">
            <div className="eyebrow text-muted-foreground">{t('home.savedDevice')}</div>
            <div className="mt-3 font-display text-2xl">{t('home.resume')}</div>
            <div className="mt-3 inline-flex items-center gap-2 text-primary font-medium">{t('home.openCompanion')} <ArrowRight className="h-4 w-4 rtl:rotate-180" /></div>
          </Link>
        ) : (
          <div className="rounded-3xl bg-secondary p-6">
            <div className="eyebrow text-muted-foreground">{t('home.privacy')}</div>
            <div className="mt-3 font-display text-2xl flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-nile" /> {t('home.zeroLogin')}</div>
            <p className="mt-2 text-sm text-muted-foreground">{t('home.privacyDesc')}</p>
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-5 mt-16 grid lg:grid-cols-[1.2fr_1fr] gap-10">
        <div>
          <div className="eyebrow text-gold">{t('home.verifiedAccess')}</div>
          <h2 className="text-3xl font-display mt-2">{t('home.whereWalkIn')}</h2>
          <div className="mt-6 grid sm:grid-cols-2 gap-3">
            {gates.isLoading && Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-24" />)}
            {gates.isError && <p className="text-sm text-muted-foreground">Gate list unavailable right now.</p>}
            {gates.data?.gates.slice(0, 4).map((g, i) => (
              <motion.div key={g.gateNumber} initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp} custom={i}
                className="rounded-2xl bg-card border border-card-border p-4" data-testid={`card-gate-${g.gateNumber}`}>
                <div className="flex items-center justify-between">
                  <span className="font-display text-2xl text-primary">{g.gateNumber}</span>
                  {g.sourceVerified && <Pill className="bg-nile/10 text-nile"><ShieldCheck className="h-3 w-3" /> {t('home.verified')}</Pill>}
                </div>
                <div className="text-sm font-medium mt-1">{g.label}</div>
                <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{g.purpose}</div>
              </motion.div>
            ))}
          </div>
          <Link href="/explore" className="mt-4 inline-flex items-center gap-1 text-sm text-primary" data-testid="link-all-gates"><DoorOpen className="h-4 w-4" /> {t('home.allGates')}</Link>
        </div>
        <div>
          <div className="eyebrow text-gold">{t('home.todayGem')}</div>
          <h2 className="text-3xl font-display mt-2">{t('home.highlights')}</h2>
          <ol className="mt-6 relative border-s border-gold/40 ms-2">
            {gates.isLoading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-14 ms-6 mb-3" />)}
            {gates.data?.dailyHighlights.map((h, i) => (
              <motion.li key={h.id} initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp} custom={i} className="ms-6 pb-5" data-testid={`item-highlight-${h.id}`}>
                <span className="absolute -start-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-gold" />
                <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground"><Clock className="h-3 w-3" />{h.timeWindow}{h.isSimulated && <Pill className="bg-terracotta/10 text-terracotta">{t('home.demo')}</Pill>}</div>
                <div className="font-medium mt-0.5">{h.title}</div>
                <div className="text-sm text-muted-foreground">{h.location}</div>
              </motion.li>
            ))}
          </ol>
          {gates.data && <p className="text-[11px] text-muted-foreground italic">{gates.data.dataDisclaimer}</p>}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 my-20">
        <div className="rounded-3xl overflow-hidden grid md:grid-cols-2 bg-card border border-card-border">
          <img src={`${import.meta.env.BASE_URL}images/gem-site-plan.png`} alt="GEM master site plan" className="w-full h-full object-cover min-h-64" />
          <div className="p-8 md:p-10 flex flex-col justify-center">
            <div className="eyebrow text-gold">{t('home.howItWorks')}</div>
            <ol className="mt-4 space-y-5">
              {[[t('home.step1Title'), t('home.step1Desc')], [t('home.step2Title'), t('home.step2Desc')], [t('home.step3Title'), t('home.step3Desc')], [t('home.step4Title'), t('home.step4Desc')]].map(([title, desc], i) => (
                <li key={title} className="flex gap-4"><span className="font-display text-3xl text-gold w-8">{i + 1}</span><div><div className="font-medium">{title}</div><div className="text-sm text-muted-foreground">{desc}</div></div></li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
}
