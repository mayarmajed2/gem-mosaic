import { Router, type IRouter } from "express";
import {
  ListStopsResponse,
  GetStopParams,
  GetStopResponse,
  ListGatesResponse,
  ListSourcesResponse,
} from "@workspace/api-zod";
import {
  MUSEUM_STOPS,
  VERIFIED_ACCESS_GATES,
  DEMONSTRATION_DAILY_HIGHLIGHTS,
  SOURCE_REGISTRY,
  LEGACY_PROGRAM_ACTIVITIES,
} from "../lib/gemData";
import { GEM_ACCESS_GATES } from "../lib/accessGate";
import { GEM_DAILY_EVENTS, GEM_AMENITIES } from "../lib/gemExperiences";

const router: IRouter = Router();

router.get("/stops", (_req, res): void => {
  res.json(ListStopsResponse.parse(MUSEUM_STOPS));
});

router.get("/stops/:id", (req, res): void => {
  const params = GetStopParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const stop = MUSEUM_STOPS.find((s) => s.id === params.data.id);
  if (!stop) {
    res.status(404).json({ error: "Museum stop not found" });
    return;
  }

  res.json(GetStopResponse.parse(stop));
});

router.get("/gates", (_req, res): void => {
  res.json(
    ListGatesResponse.parse({
      gates: VERIFIED_ACCESS_GATES,
      dailyHighlights: DEMONSTRATION_DAILY_HIGHLIGHTS,
      dataDisclaimer:
        "Access gates (Gates 1–10) are verified from the official GEM Layout + Access PDF (Page 6). Daily highlight time windows are clearly labeled demonstration schedules until connected to live GEM operations.",
    })
  );
});

router.get("/access-gates", (_req, res): void => {
  res.json({
    gates: GEM_ACCESS_GATES,
    legacyPrograms: LEGACY_PROGRAM_ACTIVITIES,
  });
});

router.get("/sources", (_req, res): void => {
  res.json(ListSourcesResponse.parse(SOURCE_REGISTRY));
});

router.get("/events", (_req, res): void => {
  res.json({
    events: GEM_DAILY_EVENTS,
    dataDisclaimer:
      "Daily events, timings, availability, and pricing are clearly labeled demonstration schedules until connected to live GEM ticketing and programming APIs.",
  });
});

router.get("/amenities", (_req, res): void => {
  res.json({
    amenities: GEM_AMENITIES,
    dataDisclaimer:
      "Dining hours, price ranges, and facility notes are clearly labeled demonstration data grounded in verified GEM campus zones.",
  });
});

export default router;
