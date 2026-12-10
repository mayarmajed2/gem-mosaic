import type { DnaDimensionKey, Journey, JourneyStop } from '@workspace/api-client-react';

export type VisitorJourneyPhase =
  | 'walking'
  | 'arrival'
  | 'discovery'
  | 'completion'
  | 'comfort'
  | 'replanning';

export interface JourneyContextInput {
  currentStop: JourneyStop | null;
  manualPhase: 'walking' | 'arrival' | 'discovery';
  justCompletedStop: JourneyStop | null;
  comfortActive: boolean;
  replanNotice: string | null;
  hasDetourOffer: boolean;
}

/**
 * Resolves the active visitor-facing UI phase from real application state.
 * Priority order ensures urgent/contextual moments (replanning, comfort, completion)
 * take focus cleanly without stacking multiple dashboard banners simultaneously.
 */
export function resolveVisitorPhase(input: JourneyContextInput): VisitorJourneyPhase {
  if (input.replanNotice || input.hasDetourOffer) return 'replanning';
  if (input.comfortActive) return 'comfort';
  if (input.justCompletedStop) return 'completion';
  if (!input.currentStop) return 'completion';
  if (input.currentStop.lookUpDone && input.manualPhase === 'walking') return 'discovery';
  return input.manualPhase;
}

const DIM_PHRASES: Record<DnaDimensionKey, { en: string; ar: string }> = {
  monumentality: { en: 'monumental architecture', ar: 'العمارة المهيبة' },
  artisticDetail: { en: 'intricate artistry', ar: 'التفاصيل الفنية الدقيقة' },
  mystery: { en: 'ancient mysteries', ar: 'الأسرار والرموز القديمة' },
  humanStories: { en: 'everyday human stories', ar: 'قصص الإنسان اليومية' },
  powerRoyalty: { en: 'royal legacies', ar: 'الإرث الملكي' },
  engineeringInnovation: { en: 'ancient engineering', ar: 'عبقرية الهندسة القديمة' },
};

/**
 * Produces a warm, human-readable personalization explanation without raw
 * algorithmic percentages or jargon.
 */
export function buildHumanRecommendation(
  stop: JourneyStop,
  journey: Journey,
  isAr: boolean,
): string {
  const isGroup = journey.mode === 'group' && journey.members.length > 1;
  if (isGroup) {
    if (stop.role === 'crossroads' || stop.role === 'shared_discovery') {
      return isAr
        ? 'محطة مشتركة تجمع شغف العائلة كلها في لحظة واحدة.'
        : 'A shared discovery that brings everyone’s interests together.';
    }
    if (stop.role === 'your_moment' && stop.assignedToMember) {
      return isAr
        ? `لحظة خاصة مختارة لشغف ${stop.assignedToMember} — مع قصة ممتعة للجميع.`
        : `A spotlight chosen for ${stop.assignedToMember}’s curiosity, with something for everyone.`;
    }
    if (stop.role === 'break') {
      return isAr
        ? 'استراحة هادئة لتجديد طاقة العائلة قبل المحطة القادمة.'
        : 'A calm pause to recharge together before your next gallery.';
    }
  }

  if (stop.whyRecommended && stop.whyRecommended.trim().length > 0 && !isAr) {
    return stop.whyRecommended;
  }

  const firstPerspective = stop.memberPerspectives?.[0];
  const dim = (firstPerspective?.dimension as DnaDimensionKey | undefined) ?? 'humanStories';
  const phrase = DIM_PHRASES[dim] ?? DIM_PHRASES.humanStories;

  return isAr
    ? `اخترناها لأنك تميل إلى ${phrase.ar}.`
    : `Selected because you’re drawn to ${phrase.en}.`;
}

/**
 * Produces a natural-language Living DNA evolution whisper when the visitor's
 * interactions shift their profile.
 */
export function buildLivingDnaWhisper(
  dimensionLabelEn: string,
  dimensionLabelAr: string,
  upgradedStopNameEn: string | null,
  upgradedStopNameAr: string | null,
  isGroup: boolean,
  isAr: boolean,
): string {
  const subjectEn = isGroup ? 'Your family seems' : 'You seem';
  const subjectAr = isGroup ? 'يبدو أن عائلتك مهتمة بـ' : 'يبدو أنك شغوف بـ';

  if (upgradedStopNameEn) {
    return isAr
      ? `${subjectAr}${dimensionLabelAr} — أضفنا «${upgradedStopNameAr || upgradedStopNameEn}» لمساركم القادم.`
      : `${subjectEn} curious about ${dimensionLabelEn.toLowerCase()}. We’ve added ${upgradedStopNameEn} to your route.`;
  }

  return isAr
    ? `${subjectAr}${dimensionLabelAr} — خصّصنا القصص القادمة لهذا الشغف.`
    : `${subjectEn} curious about ${dimensionLabelEn.toLowerCase()}. We’ve tuned your upcoming discoveries.`;
}

/**
 * Parses URL search parameters to detect ticket-based entry cleanly.
 */
export interface TicketEntryContext {
  fromTicket: boolean;
  ticketType: 'physical' | 'digital' | null;
  suggestedMode: 'solo' | 'group' | null;
  gateHint: string | null;
}

export function parseTicketEntryParams(search: string): TicketEntryContext {
  const params = new URLSearchParams(search);
  const ticketParam = (params.get('ticket') || params.get('entry') || '').toLowerCase();
  const modeParam = (params.get('mode') || '').toLowerCase();
  const gateParam = params.get('gate') || null;

  const fromTicket =
    ticketParam === 'qr' ||
    ticketParam === 'physical' ||
    ticketParam === 'digital' ||
    ticketParam === 'eticket' ||
    params.has('ticket');

  const ticketType: 'physical' | 'digital' | null = !fromTicket
    ? null
    : ticketParam === 'digital' || ticketParam === 'eticket'
      ? 'digital'
      : 'physical';

  const suggestedMode: 'solo' | 'group' | null =
    modeParam === 'group' || modeParam === 'family'
      ? 'group'
      : modeParam === 'solo'
        ? 'solo'
        : null;

  return {
    fromTicket,
    ticketType,
    suggestedMode,
    gateHint: gateParam,
  };
}

/**
 * Parses an optional gallery plaque QR check-in param (?stop=<stopId> or ?checkin=<stopId>)
 * so visitors who scan a sign in a gallery jump straight into Discovery with zero manual taps.
 */
export function parseStopCheckInParam(search: string): string | null {
  const params = new URLSearchParams(search);
  const raw = (params.get('stop') || params.get('checkin') || '').trim();
  return raw.length > 0 ? raw : null;
}
