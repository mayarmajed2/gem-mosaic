import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DNA_DIMENSIONS, MUSEUM_STOPS } from "../lib/gemData";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const GEM_MOSAIC_PUBLIC_DIR = path.resolve(__dirname, "../../../gem-mosaic/public");
const ARABIC_SCRIPT_RE = /[\u0600-\u06FF]/;

function assertNonEmptyString(value: unknown, label: string): void {
  assert.equal(typeof value, "string", `${label} must be a string`);
  assert.ok((value as string).trim().length > 0, `${label} must be non-empty`);
}

describe("MUSEUM_STOPS catalog integrity & static image assets", () => {
  it("resolves every stop imageUrl to an existing non-empty file in artifacts/gem-mosaic/public", () => {
    assert.ok(MUSEUM_STOPS.length > 0, "MUSEUM_STOPS must not be empty");
    assert.ok(
      fs.existsSync(GEM_MOSAIC_PUBLIC_DIR) && fs.statSync(GEM_MOSAIC_PUBLIC_DIR).isDirectory(),
      `Expected public directory to exist at ${GEM_MOSAIC_PUBLIC_DIR}`
    );

    const normalizedPublicRoot = `${path.resolve(GEM_MOSAIC_PUBLIC_DIR)}${path.sep}`;

    for (const stop of MUSEUM_STOPS) {
      assertNonEmptyString(stop.imageUrl, `${stop.id}.imageUrl`);
      assertNonEmptyString(stop.imageAlt, `${stop.id}.imageAlt`);
      assert.ok(
        stop.imageUrl.startsWith("/images/"),
        `${stop.id}.imageUrl must start with "/images/", got "${stop.imageUrl}"`
      );

      const relativeAssetPath = stop.imageUrl.replace(/^\/+/, "");
      const resolvedAssetPath = path.resolve(GEM_MOSAIC_PUBLIC_DIR, relativeAssetPath);

      assert.ok(
        resolvedAssetPath.startsWith(normalizedPublicRoot),
        `${stop.id}.imageUrl ("${stop.imageUrl}") must stay within artifacts/gem-mosaic/public`
      );
      assert.ok(
        fs.existsSync(resolvedAssetPath),
        `Missing image file for stop "${stop.id}": expected ${resolvedAssetPath} (from imageUrl "${stop.imageUrl}")`
      );

      const stat = fs.statSync(resolvedAssetPath);
      assert.ok(
        stat.isFile() && stat.size > 0,
        `Image asset for stop "${stop.id}" at ${resolvedAssetPath} must be a non-empty file`
      );
    }
  });

  it("provides unique IDs, non-empty English and Arabic names, valid coordinates, and core details for every stop", () => {
    const seenIds = new Set<string>();

    for (const stop of MUSEUM_STOPS) {
      assertNonEmptyString(stop.id, "stop.id");
      assert.ok(!seenIds.has(stop.id), `Duplicate stop ID "${stop.id}" in MUSEUM_STOPS`);
      seenIds.add(stop.id);

      assertNonEmptyString(stop.name, `${stop.id}.name`);
      assertNonEmptyString(stop.arabicName, `${stop.id}.arabicName`);
      assert.ok(
        ARABIC_SCRIPT_RE.test(stop.arabicName),
        `${stop.id}.arabicName must contain Arabic script, got "${stop.arabicName}"`
      );

      assert.ok(
        Number.isFinite(stop.mapX) && stop.mapX >= 0 && stop.mapX <= 100,
        `${stop.id}.mapX must be a finite coordinate in [0, 100], got ${stop.mapX}`
      );
      assert.ok(
        Number.isFinite(stop.mapY) && stop.mapY >= 0 && stop.mapY <= 100,
        `${stop.id}.mapY must be a finite coordinate in [0, 100], got ${stop.mapY}`
      );
      assert.ok(
        Number.isFinite(stop.estimatedMinutes) && stop.estimatedMinutes > 0,
        `${stop.id}.estimatedMinutes must be a positive finite number, got ${stop.estimatedMinutes}`
      );

      assertNonEmptyString(stop.zone, `${stop.id}.zone`);
      assertNonEmptyString(stop.floorLevel, `${stop.id}.floorLevel`);
      assertNonEmptyString(stop.shortDescription, `${stop.id}.shortDescription`);
      assertNonEmptyString(stop.childFriendlyStory, `${stop.id}.childFriendlyStory`);
      assertNonEmptyString(stop.wayfindingLandmark, `${stop.id}.wayfindingLandmark`);
    }
  });

  it("populates all 6 DNA dimension lenses, DNA vector weights, and Look-Up prompts for every stop", () => {
    for (const stop of MUSEUM_STOPS) {
      for (const dimension of DNA_DIMENSIONS) {
        const weight = stop.vector[dimension];
        assert.ok(
          Number.isFinite(weight) && weight >= 0 && weight <= 1,
          `${stop.id}.vector.${dimension} must be in [0, 1], got ${weight}`
        );
      }

      assert.equal(
        stop.lenses.length,
        DNA_DIMENSIONS.length,
        `${stop.id} must define all ${DNA_DIMENSIONS.length} DNA perspective lenses`
      );

      const lensByDimension = new Map(stop.lenses.map((lens) => [lens.dimension, lens]));
      assert.equal(
        lensByDimension.size,
        DNA_DIMENSIONS.length,
        `${stop.id} contains duplicate DNA lens dimensions`
      );

      for (const dimension of DNA_DIMENSIONS) {
        const lens = lensByDimension.get(dimension);
        assert.ok(lens, `${stop.id} is missing perspective lens for "${dimension}"`);
        assertNonEmptyString(lens.angleTitle, `${stop.id}.lenses.${dimension}.angleTitle`);
        assertNonEmptyString(lens.story, `${stop.id}.lenses.${dimension}.story`);
        assertNonEmptyString(lens.deepDive, `${stop.id}.lenses.${dimension}.deepDive`);
        assertNonEmptyString(lens.audioScript, `${stop.id}.lenses.${dimension}.audioScript`);
      }

      assertNonEmptyString(stop.lookUp?.soloQuestion, `${stop.id}.lookUp.soloQuestion`);
      assertNonEmptyString(stop.lookUp?.groupQuestion, `${stop.id}.lookUp.groupQuestion`);
      assertNonEmptyString(stop.lookUp?.visualDetailHint, `${stop.id}.lookUp.visualDetailHint`);
    }
  });
});
