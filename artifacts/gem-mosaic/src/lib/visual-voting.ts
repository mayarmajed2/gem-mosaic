import type { DnaDimensionKey, DnaVector, GroupMemberInput } from '@workspace/api-client-react';

export type VotingAgeGroup = 'adult' | 'teen' | 'child';

export interface VotingAvatarSpec {
  id: string;
  bg: string;
  ring: string;
  text: string;
  symbol: string;
}

export const VOTING_AVATARS: VotingAvatarSpec[] = [
  { id: 'gold', bg: '#C8A25A', ring: '#F5DC9B', text: '#12100E', symbol: '☀' },
  { id: 'nile', bg: '#2B5B84', ring: '#7CC0F5', text: '#F7F4EE', symbol: '◈' },
  { id: 'terracotta', bg: '#C65D3B', ring: '#FFA889', text: '#FFF8F3', symbol: '✦' },
  { id: 'oasis', bg: '#2F7D6D', ring: '#7CE0CA', text: '#F2FBF8', symbol: '❖' },
  { id: 'lotus', bg: '#7B4E8A', ring: '#D5A6E8', text: '#FAF4FC', symbol: '✧' },
  { id: 'amber', bg: '#B57B2C', ring: '#F3C77E', text: '#16120D', symbol: '△' },
];

export interface VotingMember {
  id: string;
  name: string;
  ageGroup: VotingAgeGroup;
  avatarId: string;
}

export interface VisualVotingCard {
  id: string;
  dimension: DnaDimensionKey;
  titleEn: string;
  titleAr: string;
  questionEn: string;
  questionAr: string;
  image: string;
  imageAltEn: string;
  imageAltAr: string;
  vector: DnaVector;
}

export const DNA_DIM_ORDER: DnaDimensionKey[] = [
  'monumentality',
  'artisticDetail',
  'mystery',
  'humanStories',
  'powerRoyalty',
  'engineeringInnovation',
];

/**
 * Six curiosity-driven artifact cards aligned 1-to-1 with GEM Mosaic's
 * 6 Visual DNA dimensions and real GEM gallery imagery.
 */
export const VISUAL_VOTING_CARDS: VisualVotingCard[] = [
  {
    id: 'vote-khufu-boat',
    dimension: 'engineeringInnovation',
    titleEn: "Khufu's Solar Boat",
    titleAr: 'مركب خوفو الشمسي',
    questionEn: 'How did ancient Egyptians build a 43-meter ship without a single nail?',
    questionAr: 'كيف بنى المصريون القدماء سفينة بطول ٤٣ متراً دون مسمار واحد؟',
    image: 'images/stop-khufu-boat.png',
    imageAltEn: '4,600-year-old cedarwood solar boat of King Khufu',
    imageAltAr: 'مركب الملك خوفو المصنوع من خشب الأرز منذ ٤٦٠٠ عام',
    vector: {
      monumentality: 0.72,
      artisticDetail: 0.42,
      mystery: 0.55,
      humanStories: 0.38,
      powerRoyalty: 0.4,
      engineeringInnovation: 0.96,
    },
  },
  {
    id: 'vote-tutankhamun-gold',
    dimension: 'artisticDetail',
    titleEn: 'Royal Gold & Jewelry',
    titleAr: 'الذهب والمجوهرات الملكية',
    questionEn: 'What secrets hide inside millimeter-fine gold and lapis inlays?',
    questionAr: 'ما الأسرار المخفية في نقوش الذهب واللازورد الدقيقة؟',
    image: 'images/stop-tutankhamun.png',
    imageAltEn: 'Golden funerary artistry inlaid with lapis lazuli and carnelian',
    imageAltAr: 'حُلي وكنوز ذهبية مطعّمة باللازورد والعقيق',
    vector: {
      monumentality: 0.32,
      artisticDetail: 0.96,
      mystery: 0.58,
      humanStories: 0.42,
      powerRoyalty: 0.86,
      engineeringInnovation: 0.38,
    },
  },
  {
    id: 'vote-senet-mystery',
    dimension: 'mystery',
    titleEn: 'Afterlife Mysteries & Senet',
    titleAr: 'أسرار العالم الآخر ولعبة السنت',
    questionEn: 'Why did pharaohs play a sacred board game to unlock the afterlife?',
    questionAr: 'لماذا لعب الفراعنة لعبة مقدّسة لفك رموز العالم الآخر؟',
    image: 'images/stop-senet-mystery.png',
    imageAltEn: 'Carved ivory Senet board game and glowing turquoise amulets',
    imageAltAr: 'لوح لعبة السنت العاجي بجانب تمائم الفيروز',
    vector: {
      monumentality: 0.22,
      artisticDetail: 0.7,
      mystery: 0.96,
      humanStories: 0.58,
      powerRoyalty: 0.36,
      engineeringInnovation: 0.32,
    },
  },
  {
    id: 'vote-ramses-colossus',
    dimension: 'monumentality',
    titleEn: 'Ramses II in the Grand Hall',
    titleAr: 'رمسيس الثاني في البهو العظيم',
    questionEn: 'What does it feel like to stand beneath an 11-meter granite pharaoh?',
    questionAr: 'ما شعور الوقوف أسفل تمثال جرانيتي شاهق لرمسيس الثاني؟',
    image: 'images/stop-grand-hall-ramses.png',
    imageAltEn: 'Colossal 11-meter granite statue of Ramses II in the sunlit Grand Hall',
    imageAltAr: 'تمثال رمسيس الثاني الجرانيتي العملاق في البهو العظيم',
    vector: {
      monumentality: 0.96,
      artisticDetail: 0.35,
      mystery: 0.3,
      humanStories: 0.26,
      powerRoyalty: 0.88,
      engineeringInnovation: 0.52,
    },
  },
  {
    id: 'vote-daily-life',
    dimension: 'humanStories',
    titleEn: 'Everyday Letters & Sketches',
    titleAr: 'رسائل ورسومات الحياة اليومية',
    questionEn: 'What jokes, letters, and dreams did ordinary Egyptian families leave behind?',
    questionAr: 'ما الرسائل والرسومات التي تركتها العائلات المصرية القديمة؟',
    image: 'images/stop-daily-life.png',
    imageAltEn: 'Painted limestone sketches, scribe palettes, and everyday household objects',
    imageAltAr: 'رسومات الحرفيين ولوحات الكتابة من الحياة اليومية القديمة',
    vector: {
      monumentality: 0.16,
      artisticDetail: 0.72,
      mystery: 0.42,
      humanStories: 0.96,
      powerRoyalty: 0.18,
      engineeringInnovation: 0.36,
    },
  },
  {
    id: 'vote-royal-regalia',
    dimension: 'powerRoyalty',
    titleEn: 'Royal Regalia & Diplomacy',
    titleAr: 'القلائد الملكية وهيبة الملوك',
    questionEn: 'How did ceremonial gold and alabaster treasures shape ancient diplomacy?',
    questionAr: 'كيف صنعت القلائد الذهبية وكنوز الألباستر هيبة مصر القديمة؟',
    image: 'images/stop-royal-regalia.png',
    imageAltEn: 'Ceremonial Egyptian gold collar and translucent alabaster vessels',
    imageAltAr: 'قلادة ملكية ذهبية وأواني ألباستر شفافة',
    vector: {
      monumentality: 0.44,
      artisticDetail: 0.88,
      mystery: 0.48,
      humanStories: 0.4,
      powerRoyalty: 0.96,
      engineeringInnovation: 0.46,
    },
  },
];

/** Map of cardId -> array of memberIds who voted for that card */
export type VisualVoteMap = Record<string, string[]>;

export interface IndividualVotingProfile {
  memberId: string;
  name: string;
  ageGroup: VotingAgeGroup;
  avatarId: string;
  vector: DnaVector;
  votedCardIds: string[];
  topDimension: DnaDimensionKey;
  titleEn: string;
  titleAr: string;
  openToDiscovery: boolean;
}

export interface GroupVotingAnalysis {
  profiles: IndividualVotingProfile[];
  sharedCardIds: string[];
  allVotedCardIds: string[];
  uniqueCardIdsByMember: Record<string, string[]>;
  estimatedHarmony: number;
}

const ARCHETYPE_BY_DIM: Record<DnaDimensionKey, { en: string; ar: string }> = {
  monumentality: { en: 'Witness of Monumental Scale', ar: 'شاهد العظمة المعمارية' },
  artisticDetail: { en: 'Observer of Timeless Details', ar: 'متأمل التفاصيل الخالدة' },
  mystery: { en: 'Seeker of Ancient Mysteries', ar: 'باحث عن الأسرار القديمة' },
  humanStories: { en: 'Discoverer of Human Stories', ar: 'مكتشف القصص الإنسانية' },
  powerRoyalty: { en: 'Guardian of Royal Legacies', ar: 'حارس الإرث الملكي' },
  engineeringInnovation: { en: 'Explorer of Silent Engineering', ar: 'مستكشف عبقرية الهندسة' },
};

const OPEN_TO_DISCOVERY_VECTOR: DnaVector = {
  monumentality: 0.55,
  artisticDetail: 0.55,
  mystery: 0.55,
  humanStories: 0.55,
  powerRoyalty: 0.55,
  engineeringInnovation: 0.55,
};

function clampScore(n: number): number {
  return Math.max(0.12, Math.min(0.96, Number(n.toFixed(3))));
}

export function getAvatarSpec(avatarId: string, fallbackIdx = 0): VotingAvatarSpec {
  return (
    VOTING_AVATARS.find((a) => a.id === avatarId) ??
    VOTING_AVATARS[fallbackIdx % VOTING_AVATARS.length]
  );
}

export function toggleMemberVote(
  votes: VisualVoteMap,
  cardId: string,
  memberId: string,
): VisualVoteMap {
  const existing = votes[cardId] ?? [];
  const hasVoted = existing.includes(memberId);
  const nextForCard = hasVoted
    ? existing.filter((id) => id !== memberId)
    : [...existing, memberId];
  return {
    ...votes,
    [cardId]: nextForCard,
  };
}

export function removeMemberFromVotes(votes: VisualVoteMap, memberId: string): VisualVoteMap {
  const next: VisualVoteMap = {};
  for (const [cardId, voters] of Object.entries(votes)) {
    next[cardId] = voters.filter((id) => id !== memberId);
  }
  return next;
}

export function computeIndividualVector(
  memberId: string,
  votes: VisualVoteMap,
  skippedCardIds: string[] = [],
  cards: VisualVotingCard[] = VISUAL_VOTING_CARDS,
): { vector: DnaVector; votedCardIds: string[]; openToDiscovery: boolean; topDimension: DnaDimensionKey } {
  const skippedSet = new Set(skippedCardIds);
  const votedCards = cards.filter((c) => !skippedSet.has(c.id) && (votes[c.id] ?? []).includes(memberId));

  if (votedCards.length === 0) {
    return {
      vector: { ...OPEN_TO_DISCOVERY_VECTOR },
      votedCardIds: [],
      openToDiscovery: true,
      topDimension: 'humanStories',
    };
  }

  const vector: DnaVector = {
    monumentality: 0.5,
    artisticDetail: 0.5,
    mystery: 0.5,
    humanStories: 0.5,
    powerRoyalty: 0.5,
    engineeringInnovation: 0.5,
  };

  for (const card of cards) {
    if (skippedSet.has(card.id)) continue;
    const voted = (votes[card.id] ?? []).includes(memberId);
    if (voted) {
      // Strong positive signal on the card's primary dimension + soft blend on secondary dimensions
      vector[card.dimension] = clampScore(vector[card.dimension] + 0.34);
      for (const dim of DNA_DIM_ORDER) {
        if (dim === card.dimension) continue;
        const delta = (card.vector[dim] - 0.5) * 0.2;
        vector[dim] = clampScore(vector[dim] + delta);
      }
    } else {
      // Gentle negative contrast when member intentionally passed on a non-skipped card
      vector[card.dimension] = clampScore(vector[card.dimension] - 0.06);
    }
  }

  // Pick top dimension (preferring voted cards' primary dimensions on ties)
  const votedDims = new Set(votedCards.map((c) => c.dimension));
  let topDimension: DnaDimensionKey = votedCards[0].dimension;
  let bestVal = -1;
  for (const dim of DNA_DIM_ORDER) {
    const score = vector[dim] + (votedDims.has(dim) ? 0.001 : 0);
    if (score > bestVal) {
      bestVal = score;
      topDimension = dim;
    }
  }

  return {
    vector,
    votedCardIds: votedCards.map((c) => c.id),
    openToDiscovery: false,
    topDimension,
  };
}

export function analyzeGroupVoting(
  members: VotingMember[],
  votes: VisualVoteMap,
  skippedCardIds: string[] = [],
  cards: VisualVotingCard[] = VISUAL_VOTING_CARDS,
): GroupVotingAnalysis {
  const skippedSet = new Set(skippedCardIds);
  const memberIdSet = new Set(members.map((m) => m.id));

  const profiles: IndividualVotingProfile[] = members.map((m, idx) => {
    const { vector, votedCardIds, openToDiscovery, topDimension } = computeIndividualVector(
      m.id,
      votes,
      skippedCardIds,
      cards,
    );
    const arch = openToDiscovery
      ? { en: 'Open Explorer', ar: 'مستكشف منفتح' }
      : ARCHETYPE_BY_DIM[topDimension];
    return {
      memberId: m.id,
      name: m.name.trim() || `Guest ${idx + 1}`,
      ageGroup: m.ageGroup,
      avatarId: m.avatarId,
      vector,
      votedCardIds,
      topDimension,
      titleEn: arch.en,
      titleAr: arch.ar,
      openToDiscovery,
    };
  });

  const sharedCardIds: string[] = [];
  const allVotedCardIds: string[] = [];
  const uniqueCardIdsByMember: Record<string, string[]> = {};
  for (const m of members) uniqueCardIdsByMember[m.id] = [];

  for (const card of cards) {
    if (skippedSet.has(card.id)) continue;
    const activeVoters = (votes[card.id] ?? []).filter((id) => memberIdSet.has(id));
    if (activeVoters.length >= 2) {
      sharedCardIds.push(card.id);
    }
    if (members.length > 0 && activeVoters.length === members.length) {
      allVotedCardIds.push(card.id);
    }
    if (activeVoters.length === 1) {
      uniqueCardIdsByMember[activeVoters[0]].push(card.id);
    }
  }

  // Harmony estimate rewards shared discoveries while respecting individual picks
  const votingParticipation =
    members.length > 0
      ? profiles.filter((p) => !p.openToDiscovery).length / members.length
      : 0;
  const overlapBonus = Math.min(8, sharedCardIds.length * 2.5 + allVotedCardIds.length * 2);
  const estimatedHarmony = Math.min(98, Math.round(86 + votingParticipation * 4 + overlapBonus));

  return {
    profiles,
    sharedCardIds,
    allVotedCardIds,
    uniqueCardIdsByMember,
    estimatedHarmony,
  };
}

export function buildGroupMemberInputs(
  members: VotingMember[],
  votes: VisualVoteMap,
  isAr: boolean,
  skippedCardIds: string[] = [],
): GroupMemberInput[] {
  const analysis = analyzeGroupVoting(members, votes, skippedCardIds);
  return analysis.profiles.map((p, idx) => ({
    name: members[idx]?.name.trim() || (isAr ? `زائر ${idx + 1}` : `Guest ${idx + 1}`),
    ageGroup: p.ageGroup,
    profileId: null,
    vector: p.vector,
    title: isAr ? p.titleAr : p.titleEn,
  }));
}

const VOTING_STORAGE_KEY = 'gem-mosaic-visual-voting-v1';

export interface PersistedVotingState {
  members: VotingMember[];
  votes: VisualVoteMap;
  skippedCardIds: string[];
  cardIdx: number;
}

export function loadPersistedVoting(): PersistedVotingState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(VOTING_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedVotingState>;
    if (!Array.isArray(parsed.members) || parsed.members.length === 0) return null;
    return {
      members: parsed.members,
      votes: parsed.votes && typeof parsed.votes === 'object' ? parsed.votes : {},
      skippedCardIds: Array.isArray(parsed.skippedCardIds) ? parsed.skippedCardIds : [],
      cardIdx: typeof parsed.cardIdx === 'number' ? parsed.cardIdx : 0,
    };
  } catch {
    return null;
  }
}

export function savePersistedVoting(state: PersistedVotingState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VOTING_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function clearPersistedVoting(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(VOTING_STORAGE_KEY);
  } catch {
    // ignore
  }
}
