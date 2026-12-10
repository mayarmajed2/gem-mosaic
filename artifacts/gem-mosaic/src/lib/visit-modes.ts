import type {
  VisitMode,
  ContentDepthLevel,
  WalkingPace,
  RestPreference,
  VisitorContextCompanionType,
  AccessibilityPreferences,
} from '@workspace/api-client-react';
import {
  Sparkles,
  Zap,
  BookOpen,
  Baby,
  Armchair,
  GraduationCap,
  Camera,
  Gem,
  RotateCcw,
  Leaf,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface VisitModeMeta {
  id: VisitMode;
  icon: LucideIcon;
  defaultMinutes: number;
  suggestedDepth: ContentDepthLevel;
  accentClass: string;
}

export const VISIT_MODES: VisitModeMeta[] = [
  {
    id: 'first_time_highlights',
    icon: Sparkles,
    defaultMinutes: 150,
    suggestedDepth: 'explore',
    accentClass: 'text-gold bg-gold/12 border-gold/30',
  },
  {
    id: 'quick_express',
    icon: Zap,
    defaultMinutes: 60,
    suggestedDepth: 'quick_story',
    accentClass: 'text-terracotta bg-terracotta/12 border-terracotta/30',
  },
  {
    id: 'deep_cultural',
    icon: BookOpen,
    defaultMinutes: 210,
    suggestedDepth: 'deep_dive',
    accentClass: 'text-primary bg-primary/10 border-primary/30',
  },
  {
    id: 'family_kids',
    icon: Baby,
    defaultMinutes: 120,
    suggestedDepth: 'young_explorer',
    accentClass: 'text-nile bg-nile/12 border-nile/30',
  },
  {
    id: 'senior_comfort',
    icon: Armchair,
    defaultMinutes: 120,
    suggestedDepth: 'explore',
    accentClass: 'text-nile bg-nile/12 border-nile/30',
  },
  {
    id: 'academic_study',
    icon: GraduationCap,
    defaultMinutes: 240,
    suggestedDepth: 'deep_dive',
    accentClass: 'text-primary bg-primary/10 border-primary/30',
  },
  {
    id: 'photography_architecture',
    icon: Camera,
    defaultMinutes: 150,
    suggestedDepth: 'explore',
    accentClass: 'text-gold bg-gold/12 border-gold/30',
  },
  {
    id: 'hidden_gems',
    icon: Gem,
    defaultMinutes: 150,
    suggestedDepth: 'explore',
    accentClass: 'text-terracotta bg-terracotta/12 border-terracotta/30',
  },
  {
    id: 'returning_visitor',
    icon: RotateCcw,
    defaultMinutes: 150,
    suggestedDepth: 'deep_dive',
    accentClass: 'text-primary bg-primary/10 border-primary/30',
  },
  {
    id: 'quiet_mindful',
    icon: Leaf,
    defaultMinutes: 120,
    suggestedDepth: 'explore',
    accentClass: 'text-nile bg-nile/12 border-nile/30',
  },
  {
    id: 'social_group_harmony',
    icon: Users,
    defaultMinutes: 150,
    suggestedDepth: 'explore',
    accentClass: 'text-terracotta bg-terracotta/12 border-terracotta/30',
  },
];

export const VISIT_MODE_BY_ID = new Map<VisitMode, VisitModeMeta>(
  VISIT_MODES.map((m) => [m.id, m]),
);

export const DURATION_PRESETS: { minutes: number; key: string }[] = [
  { minutes: 30, key: '30m' },
  { minutes: 60, key: '1h' },
  { minutes: 120, key: '2h' },
  { minutes: 180, key: '3h' },
  { minutes: 240, key: '4h' },
  { minutes: 360, key: 'fullday' },
];

export const CONTENT_DEPTHS: ContentDepthLevel[] = [
  'quick_story',
  'explore',
  'deep_dive',
  'young_explorer',
  'accessible_alternative',
];

export const WALKING_PACES: WalkingPace[] = ['gentle', 'moderate', 'brisk'];

export const REST_PREFERENCES: RestPreference[] = [
  'minimal',
  'regular',
  'frequent',
  'essential',
];

export type OnboardingGroupOption =
  | 'solo'
  | 'couple'
  | 'family'
  | 'friends'
  | 'educational'
  | 'other';

export function groupOptionToCompanionType(
  option: OnboardingGroupOption,
): VisitorContextCompanionType {
  switch (option) {
    case 'solo':
      return 'solo';
    case 'couple':
      return 'couple';
    case 'family':
      return 'family_with_kids';
    case 'friends':
      return 'friends';
    case 'educational':
      return 'school_or_study_group';
    case 'other':
      return 'tour_group';
  }
}

export function groupOptionIsMultiMember(option: OnboardingGroupOption): boolean {
  return option !== 'solo';
}

/**
 * Returns the top 4 context-adapted Visit Modes for onboarding Step 3,
 * while keeping all 11 modes accessible via the expandable picker.
 */
export function getRecommendedVisitModes(opts: {
  groupOption?: OnboardingGroupOption | null;
  availableMinutes: number;
  isReturning?: boolean;
  accessibility?: Partial<AccessibilityPreferences>;
}): VisitModeMeta[] {
  const scored: { mode: VisitModeMeta; score: number }[] = VISIT_MODES.map((mode, idx) => {
    let score = 10 - idx * 0.1;

    if (opts.availableMinutes <= 60) {
      if (mode.id === 'quick_express') score += 40;
      if (mode.id === 'first_time_highlights') score += 15;
    } else if (opts.availableMinutes >= 240) {
      if (mode.id === 'deep_cultural') score += 20;
      if (mode.id === 'academic_study') score += 12;
      if (mode.id === 'photography_architecture') score += 10;
    }

    if (opts.groupOption === 'family') {
      if (mode.id === 'family_kids') score += 45;
      if (mode.id === 'social_group_harmony') score += 25;
      if (mode.id === 'first_time_highlights') score += 18;
    } else if (opts.groupOption === 'couple' || opts.groupOption === 'friends') {
      if (mode.id === 'social_group_harmony') score += 35;
      if (mode.id === 'photography_architecture') score += 22;
      if (mode.id === 'hidden_gems') score += 18;
    } else if (opts.groupOption === 'educational') {
      if (mode.id === 'academic_study') score += 45;
      if (mode.id === 'deep_cultural') score += 30;
      if (mode.id === 'first_time_highlights') score += 15;
    } else if (opts.groupOption === 'solo') {
      if (mode.id === 'first_time_highlights') score += 25;
      if (mode.id === 'deep_cultural') score += 18;
      if (mode.id === 'hidden_gems') score += 16;
      if (mode.id === 'quiet_mindful') score += 14;
    }

    if (opts.isReturning) {
      if (mode.id === 'returning_visitor') score += 50;
      if (mode.id === 'hidden_gems') score += 30;
      if (mode.id === 'deep_cultural') score += 20;
    }

    if (
      opts.accessibility?.wheelchairFriendly ||
      opts.accessibility?.avoidStairs ||
      opts.accessibility?.reducedWalking ||
      opts.accessibility?.walkingPace === 'gentle'
    ) {
      if (mode.id === 'senior_comfort') score += 32;
      if (mode.id === 'quiet_mindful') score += 18;
    }

    if (opts.accessibility?.sensoryFriendly || opts.accessibility?.lowStimulation) {
      if (mode.id === 'quiet_mindful') score += 38;
    }

    if (opts.accessibility?.childFriendly) {
      if (mode.id === 'family_kids') score += 35;
    }

    return { mode, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 4).map((s) => s.mode);
}
