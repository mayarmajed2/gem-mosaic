import crypto from "node:crypto";
import { Router, type IRouter } from "express";
import { db, dnaProfilesTable } from "@workspace/db";
import {
  GetNextDnaPairBody,
  GetNextDnaPairResponse,
  ComputeDnaProfileBody,
  ComputeDnaProfileResponse,
} from "@workspace/api-zod";
import { estimatePosterior, selectNextPair, deriveArchetype } from "../lib/dnaEngine";
import type { DnaVector } from "../lib/gemData";

const router: IRouter = Router();

router.post("/dna/next-pair", (req, res): void => {
  const parsed = GetNextDnaPairBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid DNA next-pair request");
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const result = selectNextPair(parsed.data.history, parsed.data.maxRounds ?? 4);
  res.json(GetNextDnaPairResponse.parse(result));
});

router.post("/dna/profile", async (req, res): Promise<void> => {
  const parsed = ComputeDnaProfileBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid DNA profile request");
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const skipped = parsed.data.skipped ?? false;
  const visitorName = parsed.data.visitorName?.trim() || "Explorer";

  let vector: DnaVector;
  if (parsed.data.manualVector) {
    vector = parsed.data.manualVector;
  } else if (skipped) {
    vector = {
      monumentality: 0.55,
      artisticDetail: 0.55,
      mystery: 0.55,
      humanStories: 0.55,
      powerRoyalty: 0.55,
      engineeringInnovation: 0.55,
    };
  } else {
    vector = estimatePosterior(parsed.data.history ?? []).vector;
  }

  const archetype = deriveArchetype(vector, skipped);
  const id = `dna_${crypto.randomBytes(6).toString("hex")}`;

  await db.insert(dnaProfilesTable).values({
    id,
    visitorName,
    title: archetype.title,
    arabicTitle: archetype.arabicTitle,
    description: archetype.description,
    topDimensions: archetype.topDimensions,
    vector,
    isInitialEstimate: true,
    skipped,
  });

  const payload = {
    id,
    visitorName,
    title: archetype.title,
    arabicTitle: archetype.arabicTitle,
    description: archetype.description,
    topDimensions: archetype.topDimensions,
    vector,
    isInitialEstimate: true,
    skipped,
  };

  res.status(201).json(ComputeDnaProfileResponse.parse(payload));
});

export default router;
