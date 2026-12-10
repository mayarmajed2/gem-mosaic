import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { eq } from "drizzle-orm";
import { db, journeysTable } from "@workspace/db";
import { MUSEUM_STOPS } from "../lib/gemData";
import app from "../app";

let server: Server;
let baseUrl = "";

before(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}/api`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

describe("GEM Mosaic API Integration — Universal Personalization & Replan Preview", () => {
  it("GET /api/stops returns enriched 5-level content depth and verification metadata", async () => {
    const res = await fetch(`${baseUrl}/stops`);
    assert.equal(res.status, 200);
    const stops = (await res.json()) as Array<Record<string, unknown>>;
    assert.ok(stops.length >= 15);
    assert.ok(stops[0].contentLevels);
    assert.ok(stops[0].verification);
    assert.ok(stops[0].restAndFatigue);
  });

  it("supports end-to-end journey generation, interaction, replan preview (non-mutating), replan commit, and keepsake", async () => {
    const createRes = await fetch(`${baseUrl}/journeys/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "group",
        visitMode: "social_group_harmony",
        visitorContext: {
          origin: "local_egyptian",
          familiarity: "first_time",
          companionType: "multigenerational",
          withSeniors: true,
        },
        preferredContentDepth: "explore",
        members: [
          {
            name: "Grandpa Adel",
            ageGroup: "senior",
            vector: {
              monumentality: 0.4,
              artisticDetail: 0.9,
              mystery: 0.85,
              humanStories: 0.9,
              powerRoyalty: 0.5,
              engineeringInnovation: 0.4,
            },
            title: "Storyteller",
            preferredContentDepth: "deep_dive",
            walkingPace: "gentle",
            restPreference: "essential",
            accessibility: {
              wheelchairFriendly: true,
              avoidStairs: true,
              audioFirst: false,
              sensoryFriendly: false,
              childFriendly: false,
              stepFreeRequired: true,
              essentialRests: true,
            },
          },
          {
            name: "Maya",
            ageGroup: "teen",
            vector: {
              monumentality: 0.9,
              artisticDetail: 0.5,
              mystery: 0.4,
              humanStories: 0.3,
              powerRoyalty: 0.7,
              engineeringInnovation: 0.95,
            },
            title: "Architect",
            preferredContentDepth: "quick_story",
            walkingPace: "brisk",
          },
        ],
        availableMinutes: 150,
        entryGate: "Gate 2",
        previousVisits: 0,
        accessibility: {
          wheelchairFriendly: false,
          avoidStairs: false,
          audioFirst: false,
          sensoryFriendly: false,
          childFriendly: false,
        },
        includeDining: false,
      }),
    });

    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as {
      id: string;
      replanCount: number;
      effectiveConstraints: { stepFreeRequired: boolean; essentialRests: boolean; walkingPace: string };
      stops: Array<{ stopId: string; status: string }>;
    };
    assert.ok(created.id.startsWith("jrn_"));
    assert.equal(created.effectiveConstraints.stepFreeRequired, true);
    assert.equal(created.effectiveConstraints.essentialRests, true);
    assert.equal(created.effectiveConstraints.walkingPace, "gentle");

    // Mark first stop completed
    const firstStopId = created.stops[0].stopId;
    const interactRes = await fetch(`${baseUrl}/journeys/${created.id}/stops/${firstStopId}/interact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "complete" }),
    });
    assert.equal(interactRes.status, 200);

    // 1. Preview via /replan/preview — must NOT mutate DB
    const previewEndpointRes = await fetch(`${baseUrl}/journeys/${created.id}/replan/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trigger: "learn_more" }),
    });
    assert.equal(previewEndpointRes.status, 200);
    const previewPayload = (await previewEndpointRes.json()) as {
      proposedJourney: { replanCount: number; preferredContentDepth: string };
      preview: { preservedCompletedStopIds: string[]; summary: string };
    };
    assert.deepEqual(previewPayload.preview.preservedCompletedStopIds, [firstStopId]);
    assert.equal(previewPayload.proposedJourney.preferredContentDepth, "deep_dive");

    // 2. Preview via /replan with preview=true — must NOT mutate DB
    const previewFlagRes = await fetch(`${baseUrl}/journeys/${created.id}/replan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trigger: "want_to_eat", preview: true }),
    });
    assert.equal(previewFlagRes.status, 200);
    const previewFlagBody = (await previewFlagRes.json()) as { replanPreview?: { trigger: string } };
    assert.equal(previewFlagBody.replanPreview?.trigger, "want_to_eat");

    // Verify DB was NOT mutated by either preview call
    const checkGetRes = await fetch(`${baseUrl}/journeys/${created.id}`);
    assert.equal(checkGetRes.status, 200);
    const fetched = (await checkGetRes.json()) as { replanCount: number };
    assert.equal(fetched.replanCount, 0, "Preview calls must not mutate persisted journey");

    // 3. Commit replan
    const commitRes = await fetch(`${baseUrl}/journeys/${created.id}/replan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trigger: "need_break", preview: false }),
    });
    assert.equal(commitRes.status, 200);
    const committed = (await commitRes.json()) as { replanCount: number; stops: Array<{ stopId: string; status: string }> };
    assert.equal(committed.replanCount, 1);
    assert.equal(committed.stops[0].stopId, firstStopId);
    assert.equal(committed.stops[0].status, "completed");

    // 4. Keepsake still works cleanly
    const keepsakeRes = await fetch(`${baseUrl}/journeys/${created.id}/keepsake`);
    assert.equal(keepsakeRes.status, 200);
    const keepsake = (await keepsakeRes.json()) as { journeyId: string; chapterTwoCode: string };
    assert.equal(keepsake.journeyId, created.id);
    assert.ok(keepsake.chapterTwoCode.startsWith("GEM-CH2-"));
  });

  it("accepts 15-minute express journeys via POST /api/journeys/generate", async () => {
    const res = await fetch(`${baseUrl}/journeys/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "solo",
        visitMode: "quick_express",
        members: [
          {
            name: "Samir",
            ageGroup: "adult",
            vector: {
              monumentality: 0.8,
              artisticDetail: 0.7,
              mystery: 0.6,
              humanStories: 0.5,
              powerRoyalty: 0.8,
              engineeringInnovation: 0.7,
            },
            title: "Express Visitor",
          },
        ],
        availableMinutes: 15,
        entryGate: "Gate 2",
        previousVisits: 0,
        accessibility: {
          wheelchairFriendly: false,
          avoidStairs: false,
          audioFirst: false,
          sensoryFriendly: false,
          childFriendly: false,
        },
        includeDining: false,
      }),
    });

    assert.equal(res.status, 201);
    const journey = (await res.json()) as { totalPlannedMinutes: number; availableMinutes: number };
    assert.equal(journey.availableMinutes, 15);
    assert.ok(journey.totalPlannedMinutes <= 15);
  });

  it("backfills floorId for legacy persisted journeys missing stop.floorId", async () => {
    const createRes = await fetch(`${baseUrl}/journeys/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "solo",
        visitMode: "first_time_highlights",
        members: [
          {
            name: "Legacy Visitor",
            ageGroup: "adult",
            vector: {
              monumentality: 0.8,
              artisticDetail: 0.7,
              mystery: 0.6,
              humanStories: 0.5,
              powerRoyalty: 0.8,
              engineeringInnovation: 0.7,
            },
            title: "Explorer",
          },
        ],
        availableMinutes: 90,
        entryGate: "Gate 2",
        previousVisits: 0,
        accessibility: {
          wheelchairFriendly: false,
          avoidStairs: false,
          audioFirst: false,
          sensoryFriendly: false,
          childFriendly: false,
        },
        includeDining: false,
      }),
    });

    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as { id: string };

    // Simulate a legacy row persisted before floorId existed
    if (!db) return;
    const [row] = await db
      .select()
      .from(journeysTable)
      .where(eq(journeysTable.id, created.id));
    assert.ok(row);

    const legacyStops = (row.stops as Array<Record<string, unknown>>).map((entry) => {
      const stop = { ...(entry.stop as Record<string, unknown>) };
      delete stop.floorId;
      return { ...entry, stop };
    });

    await db
      .update(journeysTable)
      .set({ stops: legacyStops })
      .where(eq(journeysTable.id, created.id));

    const getRes = await fetch(`${baseUrl}/journeys/${created.id}`);
    assert.equal(getRes.status, 200);
    const hydrated = (await getRes.json()) as {
      stops: Array<{ stopId: string; stop: { id: string; floorId: string } }>;
    };

    const expectedById = new Map(MUSEUM_STOPS.map((s) => [s.id, s.floorId]));
    for (const js of hydrated.stops) {
      assert.equal(js.stop.floorId, expectedById.get(js.stop.id));
    }

    const previewRes = await fetch(`${baseUrl}/journeys/${created.id}/replan/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trigger: "need_break" }),
    });
    assert.equal(previewRes.status, 200);
  });
});
