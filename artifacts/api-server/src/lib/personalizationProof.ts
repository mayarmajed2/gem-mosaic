/**
 * Personalization Proof
 * ---------------------
 * Answers the jury's hardest question honestly: "Would a fixed themed tour do 80% of this?"
 *
 * The STANDARD HIGHLIGHTS TOUR is what a visitor gets without GEM Mosaic: the same number of
 * stops, chosen purely from GEM's signature landmarks in the building's natural walking order.
 * We compare a generated personalized route against that baseline using real stop IDs only —
 * no fabricated scores.
 *
 * Pure TypeScript (no Node APIs) so it runs both in Express and in the GitHub Pages static demo.
 */
import { MUSEUM_STOPS, type MuseumStopData } from "./gemData";

/** GEM's natural physical flow order (Grand Hall → Staircase → upper galleries → outer wings). */
export const GEM_PHYSICAL_FLOW_ORDER: readonly string[] = [
  "hanging-obelisk",
  "grand-hall-ramses",
  "grand-staircase",
  "giza-panoramic-window",
  "tutankhamun-galleries",
  "royal-regalia-treasury",
  "daily-life-ostraca",
  "senet-afterlife-mysteries",
  "khufu-boats-museum",
  "hololens-immersion",
  "children-museum",
  "conservation-center-overlook",
  "land-of-egypt-gardens",
  "fine-dining-terrace",
  "glass-court-bazaar",
];

const flowIndex = (id: string) => {
  const idx = GEM_PHYSICAL_FLOW_ORDER.indexOf(id);
  return idx === -1 ? GEM_PHYSICAL_FLOW_ORDER.length : idx;
};

/**
 * Builds the one-size-fits-all highlights tour with `stopCount` content stops:
 * signature landmarks first (in physical order), then the most popular non-signature galleries.
 */
export function buildStandardHighlightsTour(stopCount: number, stops: MuseumStopData[] = MUSEUM_STOPS): string[] {
  const content = stops.filter((s) => s.category !== "dining" && s.category !== "garden");
  const signature = content.filter((s) => s.isSignature).sort((a, b) => flowIndex(a.id) - flowIndex(b.id));
  const others = content
    .filter((s) => !s.isSignature && !s.isHiddenGem)
    .sort((a, b) => flowIndex(a.id) - flowIndex(b.id));
  return [...signature, ...others].slice(0, Math.max(0, stopCount)).map((s) => s.id);
}

export interface PersonalizationProof {
  /** Content stops in the personalized route (breaks/dining excluded). */
  personalStopIds: string[];
  /** Same-size standard highlights tour. */
  standardTourStopIds: string[];
  /** Personalized stops that a standard highlights tour would NOT have included. */
  uniqueToVisitorIds: string[];
  /** Stops shared with the standard tour. */
  sharedWithStandardIds: string[];
  /** 0..1 — fraction of the personalized route that differs from the standard tour. */
  differenceRatio: number;
}

const BREAK_ROLES = new Set(["break"]);

/** Compares a personalized route against a same-length standard highlights tour. */
export function compareWithStandardTour(
  route: { stopId: string; role?: string | null; stop?: { category?: string } | null }[],
): PersonalizationProof {
  const personalStopIds = route
    .filter((r) => !BREAK_ROLES.has(r.role ?? "") && r.stop?.category !== "dining" && r.stop?.category !== "garden")
    .map((r) => r.stopId);
  const standardTourStopIds = buildStandardHighlightsTour(personalStopIds.length);
  const standardSet = new Set(standardTourStopIds);
  const uniqueToVisitorIds = personalStopIds.filter((id) => !standardSet.has(id));
  const sharedWithStandardIds = personalStopIds.filter((id) => standardSet.has(id));
  return {
    personalStopIds,
    standardTourStopIds,
    uniqueToVisitorIds,
    sharedWithStandardIds,
    differenceRatio: personalStopIds.length === 0 ? 0 : uniqueToVisitorIds.length / personalStopIds.length,
  };
}

/**
 * Checks that a route never walks "against" GEM's physical flow more than `maxBacktracks` times.
 * Used to verify that personalization respects the building instead of zig-zagging visitors.
 */
export function countFlowBacktracks(stopIds: string[]): number {
  let backtracks = 0;
  for (let i = 1; i < stopIds.length; i++) {
    if (flowIndex(stopIds[i]) < flowIndex(stopIds[i - 1])) backtracks += 1;
  }
  return backtracks;
}
