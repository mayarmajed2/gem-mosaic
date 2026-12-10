import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'wouter';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Copy,
  Check,
  Printer,
  Heart,
  ArrowLeft,
  Sparkles,
  Lock,
  Share2,
  Calendar,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useGetJourneyKeepsake, getGetJourneyKeepsakeQueryKey } from '@workspace/api-client-react';
import type { DnaVector } from '@workspace/api-client-react';
import { DnaRadar, StopImage, ErrorPanel } from '@/components/gem-ui';
import { DIMS } from '@/lib/gem';
import { recordCompletedStops } from '@/lib/returning-visitor';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface PrismFacetDef {
  index: number;
  ringEn: string;
  ringAr: string;
  titleEn: string;
  titleAr: string;
  stopId: string;
  points: string;
  cx: number;
  cy: number;
}

/** 12 geometric triangular facets forming GEM's luminous 12-Facet Prism across all 3 Rings */
const TWELVE_FACETS: PrismFacetDef[] = [
  { index: 0, ringEn: 'Ring 1 · Heritage', ringAr: 'الحلقة ١ · التراث', titleEn: 'Hanging Obelisk', titleAr: 'المسلة المعلقة', stopId: 'hanging-obelisk', points: '150,12 204,58 150,82', cx: 168, cy: 54 },
  { index: 1, ringEn: 'Ring 1 · Heritage', ringAr: 'الحلقة ١ · التراث', titleEn: 'Grand Hall (Ramses II)', titleAr: 'البهو العظيم', stopId: 'grand-hall-ramses', points: '150,12 150,82 96,58', cx: 132, cy: 54 },
  { index: 2, ringEn: 'Ring 1 · Heritage', ringAr: 'الحلقة ١ · التراث', titleEn: 'Grand Staircase', titleAr: 'الدرج العظيم', stopId: 'grand-staircase', points: '204,58 258,108 182,118', cx: 215, cy: 96 },
  { index: 3, ringEn: 'Ring 1 · Heritage', ringAr: 'الحلقة ١ · التراث', titleEn: 'Tutankhamun Wing', titleAr: 'توت عنخ آمون', stopId: 'tutankhamun-galleries', points: '150,82 204,58 182,118', cx: 179, cy: 86 },
  { index: 4, ringEn: 'Ring 1 · Heritage', ringAr: 'الحلقة ١ · التراث', titleEn: "Khufu's Solar Boats", titleAr: 'مراكب خوفو', stopId: 'khufu-boats-museum', points: '150,82 182,118 118,118', cx: 150, cy: 106 },
  { index: 5, ringEn: 'Ring 1 · Heritage', ringAr: 'الحلقة ١ · التراث', titleEn: 'Royal Regalia', titleAr: 'الكنوز الملكية', stopId: 'royal-regalia-treasury', points: '96,58 150,82 118,118', cx: 121, cy: 86 },
  { index: 6, ringEn: 'Ring 1 · Heritage', ringAr: 'الحلقة ١ · التراث', titleEn: 'Giza Panorama', titleAr: 'إطلالة الجيزة', stopId: 'giza-panoramic-window', points: '42,108 96,58 118,118', cx: 85, cy: 96 },
  { index: 7, ringEn: 'Ring 2 · Workshops', ringAr: 'الحلقة ٢ · الورش', titleEn: 'Assemble the Chariot', titleAr: 'ركّب العربة الحربية', stopId: 'children-museum', points: '258,108 278,176 206,162', cx: 247, cy: 148 },
  { index: 8, ringEn: 'Ring 2 · Workshops', ringAr: 'الحلقة ٢ · الورش', titleEn: 'Conservation Labs', titleAr: 'مركز الترميم', stopId: 'conservation-center-overlook', points: '182,118 258,108 206,162', cx: 214, cy: 130 },
  { index: 9, ringEn: 'Ring 2 · Immersion', ringAr: 'الحلقة ٢ · الغمر', titleEn: 'HoloLens & GEM Talks', titleAr: 'هولولينز وحوارات المتحف', stopId: 'hololens-immersion', points: '118,118 182,118 150,176', cx: 150, cy: 140 },
  { index: 10, ringEn: 'Ring 3 · Culture', ringAr: 'الحلقة ٣ · الثقافة', titleEn: 'Art Cairo & CCB Craft', titleAr: 'آرت كايرو وحرف CCB', stopId: 'glass-court-bazaar', points: '42,108 118,118 94,162', cx: 86, cy: 130 },
  { index: 11, ringEn: 'Ring 3 · Dining', ringAr: 'الحلقة ٣ · المطاعم', titleEn: 'Fine Dining & Gardens', titleAr: 'المطاعم والحدائق', stopId: 'fine-dining-terrace', points: '42,108 94,162 22,176', cx: 53, cy: 148 },
];

interface UpcomingLegacyProgram {
  id: string;
  dimKey: keyof DnaVector;
  facetIndex: number;
  titleEn: string;
  titleAr: string;
  dateEn: string;
  dateAr: string;
  unlocksEn: string;
  unlocksAr: string;
  descEn: string;
  descAr: string;
}

const UPCOMING_LEGACY_PROGRAMS: UpcomingLegacyProgram[] = [
  {
    id: 'art-cairo',
    dimKey: 'artisticDetail',
    facetIndex: 10,
    titleEn: 'Art Cairo · Contemporary Egyptian Design',
    titleAr: 'آرت كايرو · التصميم المصري المعاصر',
    dateEn: 'Next Month · Cultural Commercial Building [CCB]',
    dateAr: 'الشهر القادم · المبنى الثقافي التجاري',
    unlocksEn: 'Unlocks Facet 11 · Contemporary Craft',
    unlocksAr: 'يفتح الوجه ١١ · الحرف المعاصرة',
    descEn: 'Bridges ancient royal aesthetics directly with Cairo’s leading contemporary sculptors and artisans.',
    descAr: 'يربط جماليات الفن الملكي القديم بأبرز النحاتين والفنانين المصريين المعاصرين.',
  },
  {
    id: 'gem-family-weekend',
    dimKey: 'humanStories',
    facetIndex: 7,
    titleEn: 'GEM Family Weekend · Assemble the Chariot & Clay Cartouche',
    titleAr: 'عطلة عائلات المتحف · ركّب العربة وخرطوش الطين',
    dateEn: 'Every Friday & Saturday · Learning Studios',
    dateAr: 'كل جمعة وسبت · استوديوهات التعلّم',
    unlocksEn: 'Unlocks Facet 8 · Hands-On Learning',
    unlocksAr: 'يفتح الوجه ٨ · التعلّم التفاعلي',
    descEn: 'Tactile woodworking, pigment making, and hieroglyphic clay workshops for ages 4–18.',
    descAr: 'ورش نجارة مصغّرة وصناعة ألوان ونقش بالهيروغليفية للأعمار من ٤ إلى ١٨ عاماً.',
  },
  {
    id: 'bilingual-design',
    dimKey: 'engineeringInnovation',
    facetIndex: 8,
    titleEn: 'Bilingual Design Showcase & Ancient Engineering Lab',
    titleAr: 'معرض التصميم ثنائي اللغة ومعمل الهندسة القديمة',
    dateEn: 'Upcoming Season · Conservation Overlook & CCB',
    dateAr: 'الموسم القادم · مركز الترميم والمبنى الثقافي',
    unlocksEn: 'Unlocks Facet 9 · Conservation & STEM',
    unlocksAr: 'يفتح الوجه ٩ · الترميم والهندسة',
    descEn: 'Explore how 4,600-year-old cedar joinery and structural geometry inspire modern architects.',
    descAr: 'اكتشف كيف تلهم تقنيات تعشيق الأرز والهندسة القديمة المعماريين المعاصرين.',
  },
  {
    id: 'gem-talks',
    dimKey: 'mystery',
    facetIndex: 9,
    titleEn: 'GEM Talks · Evening Lecture & HoloLens After-Hours',
    titleAr: 'حوارات المتحف · أمسية معرفية وعرض هولولينز',
    dateEn: 'Thursday Evenings · Gate 9 VIP & Grand Hall',
    dateAr: 'أمسيات الخميس · بوابة ٩ والبهو العظيم',
    unlocksEn: 'Unlocks Facet 10 · Immersion & Talks',
    unlocksAr: 'يفتح الوجه ١٠ · الغمر والحوارات',
    descEn: 'Curators unpack hidden funerary symbolism followed by 1:1 holographic tomb reconstructions.',
    descAr: 'أمناء المتحف يكشفون رموز العالم الآخر متبوعة بإعادة بناء ثلاثية الأبعاد.',
  },
  {
    id: 'student-art-exhibition',
    dimKey: 'monumentality',
    facetIndex: 11,
    titleEn: 'Student Art Exhibition & Giza Sunset Dining',
    titleAr: 'معرض فنون الطلاب وعشاء غروب الأهرامات',
    dateEn: 'Spring Showcase · Gate 7 Fine Dining Terrace',
    dateAr: 'عرض الربيع · شرفة المطاعم بوابة ٧',
    unlocksEn: 'Unlocks Facet 12 · Gastronomy & Views',
    unlocksAr: 'يفتح الوجه ١٢ · المطاعم والإطلالة',
    descEn: 'Emerging Egyptian student artists exhibit monumental sketches overlooking the illuminated Pyramids.',
    descAr: 'طلاب الفنون المصريون يعرضون أعمالهم أمام إطلالة الأهرامات المضاءة عند الغروب.',
  },
];

function QR({ text }: { text: string }) {
  const { size, modules } = useMemo(() => {
    const payload =
      typeof window !== 'undefined'
        ? `${window.location.origin}${import.meta.env.BASE_URL}discover?chapter2=${encodeURIComponent(text)}`
        : text;
    const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const bits: boolean[] = [];
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        bits.push(Boolean(qr.modules.get(x, y)));
      }
    }
    return { size: count, modules: bits };
  }, [text]);

  return (
    <svg
      viewBox={`-3 -3 ${size + 6} ${size + 6}`}
      className="w-full h-auto rounded-xl border border-card-border bg-[hsl(42_60%_97%)]"
      role="img"
      aria-label={`Scannable QR code for continuation code ${text}`}
    >
      <rect x="-3" y="-3" width={size + 6} height={size + 6} fill="hsl(42 60% 97%)" />
      {modules.map((on, i) => {
        if (!on) return null;
        const x = i % size;
        const y = Math.floor(i / size);
        return <rect key={i} x={x} y={y} width="1.02" height="1.02" fill="hsl(226 60% 16%)" />;
      })}
    </svg>
  );
}

export default function Keepsake() {
  const { id = '' } = useParams<{ id: string }>();
  const { t, lang, dimLabel } = useI18n();
  const isAr = lang === 'ar';
  const q = useGetJourneyKeepsake(id, { query: { enabled: !!id, queryKey: getGetJourneyKeepsakeQueryKey(id) } });
  const [copied, setCopied] = useState(false);
  const [selectedFacetIdx, setSelectedFacetIdx] = useState<number | null>(null);
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [challengeCopied, setChallengeCopied] = useState(false);
  const [livingMeta, setLivingMeta] = useState<{
    lockedTileStopIds: string[];
    passedEchoes: { stopId: string; moodTag: string }[];
  } | null>(null);

  useEffect(() => {
    if (!id) return;
    fetch(`${import.meta.env.BASE_URL}api/journeys/${encodeURIComponent(id)}/living-mosaic`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setLivingMeta({ lockedTileStopIds: d.lockedTileStopIds ?? [], passedEchoes: d.passedEchoes ?? [] });
      })
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!q.data) return;
    recordCompletedStops(
      q.data.discoveredStops.map((s) => s.stopId),
      {
        vector: q.data.evolvedVector,
        title: q.data.visitorTitle,
        chapterTwoCode: q.data.chapterTwoCode,
      },
    );
  }, [q.data]);

  if (q.isLoading)
    return (
      <div className="mx-auto max-w-4xl px-5 py-10 space-y-4">
        <div className="skeleton h-16 w-2/3" />
        <div className="skeleton h-96 rounded-3xl" />
      </div>
    );
  if (q.isError || !q.data) return <ErrorPanel title={t('keep.loadingError')} onRetry={() => q.refetch()} />;

  const k = q.data;
  const tiles = k.discoveredStops;
  const discoveredIds = new Set([
    ...tiles.map((s) => s.stopId),
    ...(livingMeta?.lockedTileStopIds ?? []),
    ...(livingMeta?.passedEchoes.map((e) => e.stopId) ?? []),
  ]);

  // Illuminate facets matching discovered/locked stops (minimum 1 if user completed stops)
  const unlockedFacetIndices = new Set<number>();
  TWELVE_FACETS.forEach((f) => {
    if (discoveredIds.has(f.stopId)) unlockedFacetIndices.add(f.index);
  });
  if (unlockedFacetIndices.size === 0 && tiles.length > 0) {
    tiles.slice(0, 4).forEach((_, i) => unlockedFacetIndices.add(i));
  }

  const unlockedCount = unlockedFacetIndices.size;
  const lockedRemaining = Math.max(0, 12 - unlockedCount);

  // Pick top 2 upcoming LEGACY cultural programs matched to visitor's mutated DNA vector
  const topPrograms = [...UPCOMING_LEGACY_PROGRAMS]
    .sort((a, b) => (k.evolvedVector[b.dimKey] ?? 0.5) - (k.evolvedVector[a.dimKey] ?? 0.5))
    .slice(0, 2);

  const selectedFacet = selectedFacetIdx !== null ? TWELVE_FACETS[selectedFacetIdx] : null;
  const selectedFacetStop = selectedFacet
    ? tiles.find((s) => s.stopId === selectedFacet.stopId) ?? null
    : null;

  const copy = () => {
    try {
      void navigator.clipboard?.writeText(k.chapterTwoCode);
    } catch {
      /* ignore */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${import.meta.env.BASE_URL}?challenge=${encodeURIComponent(k.chapterTwoCode)}`
      : `https://gem-mosaic.app/?challenge=${k.chapterTwoCode}`;

  const challengeMessage = isAr
    ? `فتحت ${unlockedCount} من ١٢ وجهاً في منشور المتحف المصري الكبير كـ «${k.visitorTitle}»! هل يمكنك فتح نفس قطع الموزاييك في زيارتك؟ رمز التحدي: ${k.chapterTwoCode} — ${shareUrl}`
    : `I unlocked ${unlockedCount} of 12 GEM Prism Facets as "${k.visitorTitle}"! Think you can unlock the same Mosaic Tiles on your visit? Code: ${k.chapterTwoCode} — ${shareUrl}`;

  const copyChallenge = () => {
    try {
      void navigator.clipboard?.writeText(challengeMessage);
    } catch {
      /* ignore */
    }
    setChallengeCopied(true);
    setTimeout(() => setChallengeCopied(false), 2200);
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 space-y-6">
      <div className="no-print flex flex-wrap justify-between items-center gap-3">
        <Link
          href={`/journey/${k.journeyId}`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          data-testid="link-back-journey"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t('keep.back')}
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setChallengeOpen(true)}
            data-testid="button-challenge-friend"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#E87722] to-[#D4AF37] text-[#0B0D12] px-4 py-2.5 text-xs sm:text-sm font-bold shadow-lg hover:brightness-105 active:scale-95 transition-all"
          >
            <Share2 className="h-4 w-4" /> {t('prism.challengeFriendBtn')}
          </button>
          <button
            onClick={() => window.print()}
            data-testid="button-print"
            className="inline-flex items-center gap-2 rounded-full bg-card border border-[#D4AF37]/35 text-foreground px-4 py-2.5 text-xs sm:text-sm hover:border-[#E87722]"
          >
            <Printer className="h-4 w-4" /> {t('keep.print')}
          </button>
        </div>
      </div>

      <motion.article
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[2rem] bg-[#111520] border border-[#D4AF37]/35 shadow-2xl overflow-hidden"
      >
        <header className="lapis-panel p-7 md:p-10 relative overflow-hidden">
          <div className="absolute inset-0 prism-pattern opacity-60" />
          <div className="relative">
            <div className="eyebrow text-[#F2D06B]">{t('keep.eyebrow')}</div>
            <h1 className="text-3xl md:text-5xl font-display mt-2 text-[#F6F1E7]" data-testid="text-visitor-title">
              {k.visitorTitle}
            </h1>
            <p className="mt-1.5 font-display italic text-lg md:text-xl text-[#F6F1E7]/85">{k.narrativeTitle}</p>
            <p className="mt-3 font-mono text-xs text-[#F2D06B]/85">
              {t('keep.stopsDiscovered', { c: k.completionCount, t: k.totalStops })} · {new Date(k.generatedAt).toLocaleDateString()}
              {livingMeta && (livingMeta.lockedTileStopIds.length > 0 || livingMeta.passedEchoes.length > 0)
                ? ` · ✨ ${livingMeta.lockedTileStopIds.length} Tiles · 🔥 ${livingMeta.passedEchoes.length} Echoes`
                : ''}
            </p>
          </div>
        </header>

        {/* INTERACTIVE 12-FACET GLOWING GEM PRISM */}
        <section
          className="p-6 md:p-8 border-b border-[#D4AF37]/20 bg-gradient-to-b from-[#0E121B] to-[#0B0D12]"
          data-testid="section-12-facet-prism"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <div className="eyebrow text-[#E87722]">{t('prism.unfinishedPrismEyebrow')}</div>
              <h2 className="font-display text-2xl text-[#F6F1E7] mt-0.5" data-testid="text-prism-facet-count">
                {t('prism.facetsProgress', { u: unlockedCount, r: lockedRemaining })}
              </h2>
            </div>
            <span className="rounded-full bg-[#E87722]/20 border border-[#E87722]/50 text-[#FFB37A] px-3 py-1 text-xs font-mono font-bold">
              {unlockedCount} / 12
            </span>
          </div>

          <div className="grid md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7">
              <svg
                viewBox="0 0 300 190"
                className="w-full max-w-md mx-auto drop-shadow-[0_0_24px_rgba(232,119,34,0.22)]"
                role="img"
                aria-label="12-Facet GEM Prism"
              >
                <defs>
                  <linearGradient id="facetGold" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#F2D06B" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="#E87722" stopOpacity="0.88" />
                  </linearGradient>
                  <linearGradient id="facetLocked" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#1B2130" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#0E121B" stopOpacity="0.95" />
                  </linearGradient>
                </defs>
                {TWELVE_FACETS.map((f) => {
                  const unlocked = unlockedFacetIndices.has(f.index);
                  const selected = selectedFacetIdx === f.index;
                  return (
                    <g
                      key={f.index}
                      onClick={() => setSelectedFacetIdx(f.index)}
                      data-testid={`prism-facet-${f.index}`}
                      className="cursor-pointer transition-opacity hover:opacity-95"
                    >
                      <polygon
                        points={f.points}
                        fill={unlocked ? 'url(#facetGold)' : 'url(#facetLocked)'}
                        stroke={selected ? '#FFFFFF' : unlocked ? '#F6F1E7' : '#D4AF37'}
                        strokeOpacity={selected ? 1 : unlocked ? 0.8 : 0.28}
                        strokeWidth={selected ? 2.2 : 1.1}
                      />
                      <text
                        x={f.cx}
                        y={f.cy + 3}
                        textAnchor="middle"
                        fontSize="9"
                        fontFamily="monospace"
                        fontWeight="bold"
                        fill={unlocked ? '#0B0D12' : '#D4AF37'}
                        fillOpacity={unlocked ? 0.95 : 0.45}
                      >
                        {unlocked ? f.index + 1 : '🔒'}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <p className="text-center text-[11px] text-[#F6F1E7]/60 mt-2">
                {isAr
                  ? 'اضغط على أي وجه مضيء أو مغلق لاستعراض قصته أو كيفية فتحه في زيارتك القادمة.'
                  : 'Tap any illuminated or locked facet to inspect its unlocked secret or how to unlock it next visit.'}
              </p>
            </div>

            <div className="md:col-span-5">
              {selectedFacet ? (
                <div
                  data-testid="card-selected-facet-detail"
                  className="rounded-2xl bg-[#141926] border border-[#D4AF37]/40 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase text-[#FFB37A]">
                      {isAr ? selectedFacet.ringAr : selectedFacet.ringEn}
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[9px] font-mono font-bold',
                        unlockedFacetIndices.has(selectedFacet.index)
                          ? 'bg-emerald-400 text-[#0B0D12]'
                          : 'bg-white/10 text-[#F2D06B]'
                      )}
                    >
                      {unlockedFacetIndices.has(selectedFacet.index)
                        ? isAr ? 'مفتوح اليوم' : 'UNLOCKED TODAY'
                        : isAr ? 'لزيارتك القادمة' : 'RETURN UNLOCK'}
                    </span>
                  </div>
                  <h3 className="font-display text-lg text-[#F6F1E7]">
                    {isAr ? selectedFacet.titleAr : selectedFacet.titleEn}
                  </h3>
                  {selectedFacetStop ? (
                    <div className="space-y-2">
                      <StopImage
                        src={selectedFacetStop.imageUrl}
                        alt={selectedFacetStop.name}
                        className="h-28 w-full rounded-xl object-cover"
                      />
                      <p className="text-xs text-[#F6F1E7]/80">
                        {selectedFacetStop.zone} · {isAr ? 'مُضاء في موزاييك اليوم.' : 'Illuminated in today’s Living Mosaic.'}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-[#F6F1E7]/75 flex items-start gap-2">
                      <Lock className="h-3.5 w-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                      <span>
                        {isAr
                          ? 'هذا الوجه من المنشور ينتظر عودتك إلى المتحف المصري الكبير في الفصل الثاني.'
                          : 'This Prism facet stays shadowed until you return for Chapter 2 with your private code.'}
                      </span>
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl bg-[#141926]/80 border border-[#D4AF37]/25 p-4 space-y-2 text-xs text-[#F6F1E7]/80">
                  <div className="inline-flex items-center gap-1.5 text-[#F2D06B] font-semibold">
                    <Sparkles className="h-4 w-4 text-[#E87722]" />
                    {isAr ? 'منشورك عبر الحلقات الثلاث' : 'Your Prism Across GEM’s 3 Rings'}
                  </div>
                  <p>
                    {isAr
                      ? 'كل زيارة تضيء أوجهاً جديدة عبر التراث، الورش التفاعلية، والمطاعم والثقافة المعاصرة.'
                      : 'Every visit illuminates new facets across Archaeology, Hands-On Workshops, and Contemporary Culture.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* DNA-MATCHED "NEXT VISIT UNLOCK" TEASER CARDS (LEGACY CULTURAL PROGRAMS) */}
        <section className="p-6 md:p-8 border-b border-[#D4AF37]/20 space-y-4" data-testid="section-next-visit-unlocks">
          <div>
            <div className="eyebrow text-[#F2D06B] inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#E87722]" />
              {t('prism.nextVisitEyebrow')}
            </div>
            <h2 className="font-display text-2xl text-[#F6F1E7] mt-0.5">{t('prism.nextVisitTitle')}</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {topPrograms.map((prog) => (
              <div
                key={prog.id}
                data-testid={`card-next-program-${prog.id}`}
                className="rounded-2xl bg-[#141926] border border-[#E87722]/35 p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="text-[#FFB37A] font-bold">{isAr ? prog.unlocksAr : prog.unlocksEn}</span>
                  <span className="text-[#F6F1E7]/60">{isAr ? prog.dateAr : prog.dateEn}</span>
                </div>
                <h3 className="font-display text-lg text-[#F6F1E7] leading-snug">
                  {isAr ? prog.titleAr : prog.titleEn}
                </h3>
                <p className="text-xs text-[#F6F1E7]/75 leading-relaxed">
                  {isAr ? prog.descAr : prog.descEn}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* DISCOVERED PHOTO MOSAIC GRID */}
        <section className="p-4 md:p-6">
          {tiles.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              <p className="font-display text-2xl text-foreground">{t('keep.openMosaicTitle')}</p>
              <p className="text-sm mt-1">{t('keep.openMosaicSub')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 md:grid-cols-4 auto-rows-[110px] md:auto-rows-[140px] gap-2">
              {tiles.map((tl, i) => {
                const isIlluminated = Boolean(livingMeta?.lockedTileStopIds.includes(tl.stopId));
                return (
                  <motion.div
                    key={tl.stopId}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    whileHover={{ scale: 1.03, y: -3 }}
                    transition={{ delay: i * 0.05, type: 'spring', stiffness: 240, damping: 20 }}
                    className={cn(
                      'relative rounded-xl overflow-hidden',
                      i % 5 === 0 && 'col-span-2 row-span-2',
                      isIlluminated && 'shimmer-sweep ring-2 ring-[#F2D06B] shadow-[0_0_24px_rgba(242,208,107,0.4)]'
                    )}
                    data-testid={`tile-stop-${tl.stopId}`}
                  >
                    <StopImage src={tl.imageUrl} alt={tl.name} className="absolute inset-0" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12]/85 to-transparent" />
                    <div className="absolute bottom-0 p-2.5 text-[#F6F1E7]">
                      <div className="text-sm font-display leading-tight">{tl.name}</div>
                      <div className="text-[10px] opacity-75">{tl.zone}</div>
                    </div>
                    {isIlluminated && (
                      <span className="absolute top-2 start-2 rounded-full bg-[#F2D06B] text-[#0B0D12] px-2 py-0.5 text-[9px] font-mono font-bold">
                        ✨ LOCKED
                      </span>
                    )}
                    {tl.fascinated && <Heart className="absolute top-2 end-2 h-4 w-4 text-[#F2D06B] fill-current" />}
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        <section className="grid md:grid-cols-2 gap-6 p-6 md:p-10 border-t border-border">
          <div>
            <div className="eyebrow text-gold">{t('keep.beforeAfter')}</div>
            <div className="max-w-xs mx-auto mt-2">
              <DnaRadar
                layers={[
                  { v: k.initialVector, color: 'hsl(var(--muted-foreground))', dashed: true, fill: 0.05 },
                  { v: k.evolvedVector, color: 'hsl(var(--terracotta))', fill: 0.25 },
                ]}
              />
            </div>
            <div className="flex justify-center gap-4 text-xs text-muted-foreground">
              <span>- - {t('keep.arrived')}</span>
              <span className="text-terracotta">{t('keep.leftAs')}</span>
            </div>
          </div>
          <div>
            <div className="eyebrow text-gold">{t('keep.sparked')}</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {k.sparkedInterests.length ? (
                k.sparkedInterests.map((s) => (
                  <span key={s} className="rounded-full bg-gold/15 border border-gold/40 px-3 py-1 text-sm">
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-sm text-muted-foreground">{t('keep.steady')}</span>
              )}
            </div>
            <ul className="mt-5 space-y-1 text-xs">
              {DIMS.map((d) => {
                const diff = Math.round((k.evolvedVector[d.key] - k.initialVector[d.key]) * 100);
                return (
                  <li key={d.key} className="flex justify-between">
                    <span>{dimLabel(d.key)}</span>
                    <span
                      className={cn(
                        'font-mono',
                        diff > 0 ? 'text-nile' : diff < 0 ? 'text-terracotta' : 'text-muted-foreground'
                      )}
                    >
                      {diff > 0 ? '+' : ''}
                      {diff}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section className="grid grid-cols-[120px_1fr] md:grid-cols-[160px_1fr] gap-6 items-center p-6 md:p-10 bg-secondary/60 border-t border-border">
          <QR text={k.chapterTwoCode} />
          <div>
            <div className="eyebrow text-gold">{t('keep.ch2Awaits')}</div>
            <p className="font-display text-lg md:text-xl mt-1">{k.chapterTwoTeaser}</p>
            <div className="mt-3 flex items-center gap-2">
              <code
                className="font-mono text-lg tracking-widest bg-card px-3 py-1.5 rounded-lg border border-card-border"
                data-testid="text-chapter-code"
              >
                {k.chapterTwoCode}
              </code>
              <button
                onClick={copy}
                className="no-print p-2 rounded-full border border-border"
                aria-label={t('keep.copyCode')}
                data-testid="button-copy-code"
              >
                {copied ? <Check className="h-4 w-4 text-nile" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">{t('keep.privacyNote')}</p>
          </div>
        </section>
      </motion.article>

      {/* SHAREABLE "CHALLENGE A FRIEND WITH YOUR TRAIL" MODAL */}
      <AnimatePresence>
        {challengeOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setChallengeOpen(false)}
            data-testid="modal-challenge-friend"
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl bg-[#111520] border border-[#D4AF37]/50 p-6 space-y-4 shadow-2xl text-[#F6F1E7]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="eyebrow text-[#E87722]">{t('prism.challengeModalEyebrow')}</div>
                  <h3 className="font-display text-2xl mt-0.5">{t('prism.challengeFriendBtn')}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setChallengeOpen(false)}
                  aria-label="Close"
                  className="p-1.5 rounded-full hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-[#0B0D12] border border-[#D4AF37]/30 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-[#F2D06B]">
                  <span>{k.visitorTitle}</span>
                  <span>{unlockedCount}/12 Prism</span>
                </div>
                <p className="text-xs text-[#F6F1E7]/85 leading-relaxed">{challengeMessage}</p>
              </div>

              <button
                type="button"
                onClick={copyChallenge}
                data-testid="button-copy-challenge-link"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#E87722] to-[#D4AF37] text-[#0B0D12] px-5 py-3 text-sm font-bold hover:brightness-105 active:scale-95 transition-all"
              >
                {challengeCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{challengeCopied ? t('prism.challengeCopied') : t('prism.copyChallengeBtn')}</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
