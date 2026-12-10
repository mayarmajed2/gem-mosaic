import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import { Compass, Map, Sparkles, BarChart3, ImageOff, Globe, Check, ChevronDown, SlidersHorizontal, FlaskConical } from 'lucide-react';
import type { DnaVector } from '@workspace/api-client-react';
import { DIMS, img } from '@/lib/gem';
import { LANGUAGES, useI18n } from '@/lib/i18n';
import { useComfort } from '@/lib/comfort';
import { ComfortDrawer } from '@/components/comfort-drawer';
import { cn } from '@/lib/utils';

export function Logo() {
  const { lang } = useI18n();
  const isAr = lang === 'ar';
  return (
    <Link href="/" className="flex items-center gap-2.5" data-testid="link-home">
      <svg width="30" height="30" viewBox="0 0 40 40" aria-hidden>
        <polygon points="20,3 37,36 3,36" fill="hsl(var(--lapis))" />
        <polygon points="20,3 28,19 12,19" fill="hsl(var(--gold))" />
        <polygon points="12,19 20,36 3,36" fill="hsl(var(--terracotta))" opacity=".9" />
        <polygon points="28,19 37,36 20,36" fill="hsl(var(--nile))" opacity=".9" />
      </svg>
      <span className="leading-none">
        <span className={cn('block text-lg font-semibold tracking-tight text-[#F7F3EA]', isAr ? 'font-ar' : 'font-display')}>
          {isAr ? 'موزاييك المتحف' : 'GEM Mosaic'}
        </span>
      </span>
    </Link>
  );
}

function LanguageSwitcher() {
  const { lang, meta, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={t('lang.title')}
        data-testid="button-language-switcher"
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/90 px-3 py-1.5 text-xs font-medium hover:bg-secondary transition-colors"
      >
        <Globe className="h-3.5 w-3.5 text-primary" />
        <span>{meta.nativeName}</span>
        <ChevronDown className={cn('h-3 w-3 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            data-testid="menu-language-options"
            className="absolute end-0 mt-2 w-64 rounded-2xl border border-card-border bg-card shadow-xl p-2 z-50"
          >
            <div className="px-2.5 py-1.5 border-b border-border/70 mb-1">
              <div className="eyebrow text-gold">{t('lang.title')}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">{t('lang.subtitle')}</div>
            </div>
            <div className="max-h-80 overflow-y-auto space-y-0.5">
              {LANGUAGES.map((l) => {
                const active = l.code === lang;
                return (
                  <button
                    key={l.code}
                    data-testid={`button-lang-${l.code}`}
                    onClick={() => { setLang(l.code); setOpen(false); }}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-start transition-colors',
                      active ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary'
                    )}
                  >
                    <div className="min-w-0">
                      <div className={cn('text-sm font-medium leading-tight', l.code === 'ar' && 'font-ar')}>{l.nativeName}</div>
                      <div className={cn('text-[10px] truncate', active ? 'opacity-80' : 'text-muted-foreground')}>{l.marketTag}</div>
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const NAV = [
  { href: '/', key: 'nav.arrive', id: 'arrive', icon: Compass },
  { href: '/discover', key: 'nav.discover', id: 'discover', icon: Sparkles },
];

export function Shell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  const { t, lang } = useI18n();
  const { setDrawerOpen, activeCount } = useComfort();
  return (
    <div className={cn('min-h-[100dvh] flex flex-col pb-20 md:pb-0', lang === 'ar' && 'font-ar')}>
      <a href="#main-content" className="skip-to-content">
        {t('a11y.skipToMain')}
      </a>
      <header className="sticky top-0 z-40 no-print border-b border-amber-200/15 bg-[#090B10]/82 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 md:px-5 h-16 flex items-center justify-between gap-2.5">
          <Logo />
          <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
            {NAV.map((n) => {
              const active = n.href === '/' ? loc === '/' : loc.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  data-testid={`link-nav-${n.id}`}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'px-4 py-2 rounded-full text-sm transition-all',
                    active
                      ? 'bg-[#D4AF37] text-[#090B10] font-semibold shadow-[0_0_16px_rgba(212,175,55,0.35)]'
                      : 'text-[#F7F3EA]/80 hover:text-[#F7F3EA] hover:bg-white/5',
                  )}
                >
                  {t(n.key)}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/jury"
              data-testid="link-header-jury-showcase"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/12 hover:bg-[#D4AF37]/22 px-3 py-1.5 text-xs font-semibold text-[#F2D06B] transition-all shadow-[0_0_14px_rgba(212,175,55,0.18)]"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>{t('lm.juryShowcasePill')}</span>
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t('comfort.buttonAria')}
              data-testid="button-open-comfort-drawer"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#F7F3EA] hover:bg-white/[0.09] transition-colors"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
              <span className="hidden sm:inline">{t('comfort.button')}</span>
              {activeCount > 0 && (
                <span
                  data-testid="badge-comfort-count"
                  className="inline-flex items-center justify-center min-w-[18px] h-[18px] rounded-full bg-nile text-primary-foreground text-[10px] font-mono px-1"
                >
                  {activeCount}
                </span>
              )}
            </button>
            <LanguageSwitcher />
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <footer className="no-print border-t border-border/60 bg-card/40 mt-10">
        <div className="mx-auto max-w-6xl px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>GEM Mosaic · The Living Mosaic</span>
          <div className="flex items-center gap-4">
            <Link href="/explore" data-testid="link-nav-explore" className="inline-flex items-center gap-1 hover:text-primary transition-colors">
              <Map className="h-3.5 w-3.5" /> {t('nav.explore')}
            </Link>
            <Link href="/jury" data-testid="link-nav-jury" className="inline-flex items-center gap-1 hover:text-primary transition-colors">
              <FlaskConical className="h-3.5 w-3.5" /> {t('jury.navLabel')}
            </Link>
            <Link href="/insights" data-testid="link-nav-insights" className="inline-flex items-center gap-1 hover:text-primary transition-colors">
              <BarChart3 className="h-3.5 w-3.5" /> {t('nav.insights')}
            </Link>
          </div>
        </div>
      </footer>
      <ComfortDrawer />
      {!loc.startsWith('/journey/') && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-3 inset-x-3 z-40 no-print rounded-2xl border border-amber-200/15 bg-[#0D111C]/95 backdrop-blur-xl shadow-lg grid grid-cols-2"
        >
          {NAV.map((n) => {
            const active = n.href === '/' ? loc === '/' : loc.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                data-testid={`link-tab-${n.id}`}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-1 py-2.5 text-[11px]',
                  active ? 'text-[#F2D06B] font-semibold' : 'text-[#F7F3EA]/70',
                )}
              >
                <n.icon className="h-5 w-5" />
                {t(n.key)}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

export function StopImage({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  const { t } = useI18n();
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState(false);
  return (
    <div className={cn('relative overflow-hidden bg-sand prism-pattern', className)}>
      {!loaded && !err && <div className="absolute inset-0 skeleton rounded-none" />}
      {err ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground gap-1">
          <ImageOff className="h-5 w-5" /><span className="eyebrow">{t('err.imageResting')}</span>
        </div>
      ) : (
        <img src={img(src)} alt={alt} loading="lazy" onLoad={() => setLoaded(true)} onError={() => setErr(true)}
          className={cn('h-full w-full object-cover transition-opacity duration-700', loaded ? 'opacity-100' : 'opacity-0')} />
      )}
    </div>
  );
}

export function DnaRadar({ layers, size = 260, labels = true }: { layers: { v: DnaVector; color: string; dashed?: boolean; fill?: number }[]; size?: number; labels?: boolean }) {
  const { dimShort } = useI18n();
  const c = size / 2;
  const r = size / 2 - (labels ? 44 : 8);
  const pt = (i: number, val: number) => {
    const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
    return [c + Math.cos(a) * r * val, c + Math.sin(a) * r * val];
  };
  const poly = (val: (i: number) => number) => DIMS.map((_, i) => pt(i, val(i)).join(',')).join(' ');
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-auto" role="img" aria-label="Visual DNA fingerprint">
      {[0.25, 0.5, 0.75, 1].map((g) => (
        <polygon key={g} points={poly(() => g)} fill="none" stroke="hsl(var(--gold))" strokeOpacity={g === 1 ? 0.6 : 0.22} strokeWidth={g === 1 ? 1.2 : 0.8} />
      ))}
      {DIMS.map((_, i) => { const [x, y] = pt(i, 1); return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="hsl(var(--gold))" strokeOpacity=".2" />; })}
      {layers.map((l, li) => (
        <motion.polygon key={li} initial={false} animate={{ points: poly((i) => Math.max(0.04, l.v[DIMS[i].key])) }}
          transition={{ type: 'spring', stiffness: 90, damping: 16 }}
          fill={l.color} fillOpacity={l.fill ?? 0.22} stroke={l.color} strokeWidth={2} strokeDasharray={l.dashed ? '5 4' : undefined} strokeLinejoin="round" />
      ))}
      {layers.slice(-1).map((l) => DIMS.map((d, i) => { const [x, y] = pt(i, Math.max(0.04, l.v[d.key])); return <circle key={d.key} cx={x} cy={y} r={3.2} fill={l.color} />; }))}
      {labels && DIMS.map((d, i) => {
        const [x, y] = pt(i, 1.2);
        return <text key={d.key} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="10" fontFamily="JetBrains Mono" letterSpacing="0.5" fill="hsl(var(--muted-foreground))">{dimShort(d.key).toUpperCase()}</text>;
      })}
    </svg>
  );
}

export function Pill({ children, className, testId }: { children: ReactNode; className?: string; testId?: string }) {
  return <span data-testid={testId} className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium', className)}>{children}</span>;
}

export function ErrorPanel({ title, onRetry }: { title: string; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-md text-center py-16 px-6">
      <svg width="64" height="64" viewBox="0 0 40 40" className="mx-auto mb-4 opacity-70"><polygon points="20,4 36,34 4,34" fill="none" stroke="hsl(var(--terracotta))" strokeWidth="1.5" /><line x1="20" y1="15" x2="20" y2="24" stroke="hsl(var(--terracotta))" strokeWidth="2" /><circle cx="20" cy="28.5" r="1.4" fill="hsl(var(--terracotta))" /></svg>
      <h2 className="text-2xl font-display">{title}</h2>
      <p className="text-muted-foreground mt-2 text-sm">{t('err.corridor')}</p>
      {onRetry && <button data-testid="button-retry" onClick={onRetry} className="mt-6 rounded-full bg-primary text-primary-foreground px-6 py-2.5 text-sm active:scale-95 transition-transform">{t('err.retry')}</button>}
    </div>
  );
}

export function SectionTitle({ eyebrow, title, sub }: { eyebrow: string; title: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-6">
      <div className="eyebrow text-gold mb-2">{eyebrow}</div>
      <h2 className="text-3xl md:text-4xl font-display leading-tight">{title}</h2>
      {sub && <p className="text-muted-foreground mt-2 max-w-xl">{sub}</p>}
    </div>
  );
}

export const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: (i: number = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.07, duration: 0.6, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] } }),
};
