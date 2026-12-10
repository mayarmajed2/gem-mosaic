import type {
  DnaVector,
  DnaDimensionKey,
  GroupMemberInput,
  Journey,
  VisitMode,
  VisitorContext,
} from '@workspace/api-client-react';
import type { OnboardingGroupOption } from './visit-modes';

export const DIMS: { key: DnaDimensionKey; label: string; short: string; ar: string }[] = [
  { key: 'monumentality', label: 'Monumentality', short: 'Scale', ar: 'العظمة' },
  { key: 'artisticDetail', label: 'Artistic Detail', short: 'Detail', ar: 'الفن' },
  { key: 'mystery', label: 'Mystery', short: 'Mystery', ar: 'الغموض' },
  { key: 'humanStories', label: 'Human Stories', short: 'People', ar: 'الإنسان' },
  { key: 'powerRoyalty', label: 'Power & Royalty', short: 'Royalty', ar: 'الملكية' },
  { key: 'engineeringInnovation', label: 'Engineering & Innovation', short: 'Craft', ar: 'الهندسة' },
];

export const dimLabel = (k: string) => DIMS.find((d) => d.key === k)?.label ?? k;

export const NEUTRAL: DnaVector = {
  monumentality: 0.5, artisticDetail: 0.5, mystery: 0.5, humanStories: 0.5, powerRoyalty: 0.5, engineeringInnovation: 0.5,
};

export function topDim(v: DnaVector): DnaDimensionKey {
  return DIMS.reduce((best, d) => (v[d.key] > v[best] ? d.key : best), DIMS[0].key as DnaDimensionKey);
}

export function img(url?: string) {
  if (!url) return '';
  if (/^https?:/.test(url)) return url;
  const file = url.replace(/^\/+/, '').replace(/^images\//, '');
  return `${import.meta.env.BASE_URL}images/${file}`;
}

export const MEMBER_COLORS = ['hsl(224 64% 32%)', 'hsl(14 60% 47%)', 'hsl(178 38% 32%)', 'hsl(39 74% 42%)', 'hsl(280 26% 42%)', 'hsl(340 40% 42%)'];

export type Session = {
  mode: 'solo' | 'group';
  members: GroupMemberInput[];
  chapterCode?: string | null;
  visitorSegmentId?: string | null;
  groupOption?: OnboardingGroupOption | null;
  availableMinutes?: number;
  visitMode?: VisitMode;
  includeDining?: boolean;
  entryGate?: string;
  previousVisits?: number;
  completedStopIds?: string[];
  visitorContext?: VisitorContext;
};

const KEY = 'gem-mosaic-session';
export function getSession(): Session {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return { mode: 'solo', members: [] };
}
export function setSession(s: Session) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch { /* ignore */ }
}

export function cacheJourney(j: Journey) {
  try { localStorage.setItem(`gem-journey-${j.id}`, JSON.stringify(j)); localStorage.setItem('gem-last-journey', j.id); } catch { /* ignore */ }
}
export function cachedJourney(id: string): Journey | null {
  try { const r = localStorage.getItem(`gem-journey-${id}`); return r ? JSON.parse(r) : null; } catch { return null; }
}

export const ROLE_META: Record<string, { label: string; color: string }> = {
  signature: { label: 'GEM Signature', color: 'bg-lapis text-primary-foreground' },
  match: { label: 'Personal Match', color: 'bg-gold text-accent-foreground' },
  hidden_gem: { label: 'Hidden Gem', color: 'bg-nile text-primary-foreground' },
  crossroads: { label: 'Crossroads', color: 'bg-terracotta text-primary-foreground' },
  your_moment: { label: 'Your Moment', color: 'bg-gold text-accent-foreground' },
  shared_discovery: { label: 'Shared Discovery', color: 'bg-nile text-primary-foreground' },
  break: { label: 'Pause', color: 'bg-secondary text-secondary-foreground' },
};

/** Contextual Legacy / GEM Learning Brief program or commercial pause near a zone */
export function nearbyGemTip(zone: string): { tag: string; text: string } {
  const z = zone.toLowerCase();
  if (z.includes('glass') || z.includes('ccb') || z.includes('commercial')) {
    return {
      tag: 'GEM Programming · CCB',
      text: 'Steps away: HoloLens Mixed-Reality experience & Bilingual Design contemporary Egyptian craft showcases.',
    };
  }
  if (z.includes('children') || z.includes('garden')) {
    return {
      tag: 'GEM Learning · Hands-On',
      text: 'Nearby workshops: Write Like an Ancient Egyptian (Clay Cartouche), Pigment Making & Assemble the Chariot.',
    };
  }
  if (z.includes('fine dining')) {
    return {
      tag: 'GEM Culinary · Giza View',
      text: 'Southern terrace overlooking the Giza Plateau — ideal for a curated Egyptian gastronomy pause.',
    };
  }
  if (z.includes('khufu') || z.includes('boat')) {
    return {
      tag: 'GEM Engineering Highlight',
      text: 'Pair with the GEM Discovery Challenge or Conservation Center overlook to see how 4,600-year-old cedar is preserved.',
    };
  }
  return {
    tag: 'GEM 12 Main Galleries',
    text: 'Organized across Society, Kingship & Beliefs · Galleries open 9 AM–6 PM daily (until 9 PM Wed & Sat).',
  };
}

export const JURY_PRESETS = [
  {
    id: 'family-3',
    label: 'Family of 3 · Child + Step-Free',
    mode: 'group' as const,
    availableMinutes: 150,
    entryGate: 'Gate 2 (Uber / Drop-off)',
    previousVisits: 0,
    includeDining: true,
    accessibility: {
      wheelchairFriendly: true,
      avoidStairs: true,
      audioFirst: false,
      sensoryFriendly: false,
      childFriendly: true,
    },
    members: [
      {
        name: 'Salma',
        ageGroup: 'adult' as const,
        title: 'Storyteller of Daily Life',
        vector: { monumentality: 0.45, artisticDetail: 0.85, mystery: 0.55, humanStories: 0.92, powerRoyalty: 0.4, engineeringInnovation: 0.5 },
      },
      {
        name: 'Karim',
        ageGroup: 'adult' as const,
        title: 'Master of Monumental Craft',
        vector: { monumentality: 0.9, artisticDetail: 0.45, mystery: 0.5, humanStories: 0.35, powerRoyalty: 0.72, engineeringInnovation: 0.94 },
      },
      {
        name: 'Zein (8)',
        ageGroup: 'child' as const,
        title: 'Seeker of Hidden Mysteries',
        vector: { monumentality: 0.8, artisticDetail: 0.6, mystery: 0.95, humanStories: 0.75, powerRoyalty: 0.85, engineeringInnovation: 0.65 },
      },
    ],
  },
  {
    id: 'solo-arch',
    label: 'Solo Architecture Fan · 90 min',
    mode: 'solo' as const,
    availableMinutes: 90,
    entryGate: 'Gate 2 (Uber / Drop-off)',
    previousVisits: 0,
    includeDining: false,
    accessibility: {
      wheelchairFriendly: false,
      avoidStairs: false,
      audioFirst: true,
      sensoryFriendly: false,
      childFriendly: false,
    },
    members: [
      {
        name: 'Nour',
        ageGroup: 'adult' as const,
        title: 'Architect of Eternity',
        vector: { monumentality: 0.93, artisticDetail: 0.72, mystery: 0.6, humanStories: 0.45, powerRoyalty: 0.58, engineeringInnovation: 0.96 },
      },
    ],
  },
];
