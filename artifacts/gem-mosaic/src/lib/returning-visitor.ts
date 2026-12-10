import type {
  ContentDepthLevel,
  DnaVector,
  Journey,
  VisitMode,
} from '@workspace/api-client-react';

const HISTORY_KEY = 'gem-mosaic-visitor-history-v1';
const JURY_ACTIVE_KEY = 'gem-mosaic-active-jury-scenario-v1';

export interface LocalVisitorHistory {
  completedStopIds: string[];
  lastDnaVector: DnaVector | null;
  lastDnaTitle: string | null;
  lastVisitMode: VisitMode | null;
  lastPreferredDepth: ContentDepthLevel | null;
  visitCount: number;
  lastUpdatedAt: string;
  lastChapterTwoCode?: string | null;
}

export interface ActiveJuryScenarioMeta {
  scenarioId: string;
  journeyId: string;
  titleEn: string;
  titleAr: string;
  launchedAt: string;
}

export function loadVisitorHistory(): LocalVisitorHistory | null {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalVisitorHistory>;
    if (!parsed || typeof parsed !== 'object') return null;
    const completedStopIds = Array.isArray(parsed.completedStopIds)
      ? Array.from(new Set(parsed.completedStopIds.filter((x): x is string => typeof x === 'string')))
      : [];
    return {
      completedStopIds,
      lastDnaVector: parsed.lastDnaVector ?? null,
      lastDnaTitle: parsed.lastDnaTitle ?? null,
      lastVisitMode: parsed.lastVisitMode ?? null,
      lastPreferredDepth: parsed.lastPreferredDepth ?? null,
      visitCount: typeof parsed.visitCount === 'number' && parsed.visitCount > 0 ? parsed.visitCount : 1,
      lastUpdatedAt: typeof parsed.lastUpdatedAt === 'string' ? parsed.lastUpdatedAt : new Date().toISOString(),
      lastChapterTwoCode: parsed.lastChapterTwoCode ?? null,
    };
  } catch {
    return null;
  }
}

function saveVisitorHistory(next: LocalVisitorHistory): LocalVisitorHistory {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore quota / privacy-mode errors
  }
  return next;
}

export function recordCompletedStops(
  stopIds: string[],
  meta?: {
    vector?: DnaVector | null;
    title?: string | null;
    visitMode?: VisitMode | null;
    preferredDepth?: ContentDepthLevel | null;
    chapterTwoCode?: string | null;
    incrementVisit?: boolean;
  },
): LocalVisitorHistory {
  const existing = loadVisitorHistory();
  const merged = Array.from(
    new Set([...(existing?.completedStopIds ?? []), ...stopIds.filter((s) => Boolean(s))]),
  );
  const next: LocalVisitorHistory = {
    completedStopIds: merged,
    lastDnaVector: meta?.vector ?? existing?.lastDnaVector ?? null,
    lastDnaTitle: meta?.title ?? existing?.lastDnaTitle ?? null,
    lastVisitMode: meta?.visitMode ?? existing?.lastVisitMode ?? null,
    lastPreferredDepth: meta?.preferredDepth ?? existing?.lastPreferredDepth ?? null,
    visitCount: existing
      ? existing.visitCount + (meta?.incrementVisit ? 1 : 0)
      : 1,
    lastUpdatedAt: new Date().toISOString(),
    lastChapterTwoCode: meta?.chapterTwoCode ?? existing?.lastChapterTwoCode ?? null,
  };
  return saveVisitorHistory(next);
}

export function recordJourneyPreferences(journey: Journey): LocalVisitorHistory {
  const completedIds = journey.stops
    .filter((s) => s.status === 'completed')
    .map((s) => s.stopId);
  const historyIds = journey.completedHistoryStopIds ?? [];
  const primaryMember = journey.members[0];
  return recordCompletedStops([...historyIds, ...completedIds], {
    vector: journey.evolvedVector,
    title: primaryMember?.title ?? null,
    visitMode: journey.visitMode ?? null,
    preferredDepth: journey.preferredContentDepth ?? null,
  });
}

export function clearVisitorHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
}

export function setActiveJuryScenario(meta: ActiveJuryScenarioMeta | null): void {
  try {
    if (!meta) {
      localStorage.removeItem(JURY_ACTIVE_KEY);
    } else {
      localStorage.setItem(JURY_ACTIVE_KEY, JSON.stringify(meta));
    }
  } catch {
    // ignore
  }
}

export function getActiveJuryScenario(journeyId?: string): ActiveJuryScenarioMeta | null {
  try {
    const raw = localStorage.getItem(JURY_ACTIVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveJuryScenarioMeta;
    if (journeyId && parsed.journeyId !== journeyId) return null;
    return parsed;
  } catch {
    return null;
  }
}
