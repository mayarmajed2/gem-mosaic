import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DICT,
  DIM_LABELS,
  ROLE_LABELS,
  LANGUAGES,
  getMissingTranslationKeys,
} from './i18n-dict.ts';

const ALL_11_VISIT_MODES = [
  'first_time_highlights',
  'quick_express',
  'deep_cultural',
  'family_kids',
  'senior_comfort',
  'academic_study',
  'photography_architecture',
  'hidden_gems',
  'returning_visitor',
  'quiet_mindful',
  'social_group_harmony',
] as const;

const ALL_5_CONTENT_DEPTHS = [
  'quick_story',
  'explore',
  'deep_dive',
  'young_explorer',
  'accessible_alternative',
] as const;

const ALL_3_WALKING_PACES = ['gentle', 'moderate', 'brisk'] as const;
const ALL_4_REST_PREFS = ['minimal', 'regular', 'frequent', 'essential'] as const;

describe('EN/AR Localization Completeness & Validation', () => {
  it('exposes only fully validated languages (EN and AR) with proper text direction', () => {
    const codes = LANGUAGES.map((l) => l.code);
    assert.deepEqual(codes, ['en', 'ar']);
    assert.equal(LANGUAGES.find((l) => l.code === 'ar')?.dir, 'rtl');
    assert.equal(LANGUAGES.find((l) => l.code === 'en')?.dir, 'ltr');
  });

  it('has 100% key parity between English and Arabic with no empty translations', () => {
    assert.deepEqual(getMissingTranslationKeys('en'), []);
    assert.deepEqual(getMissingTranslationKeys('ar'), []);

    const enKeys = Object.keys(DICT.en);
    const arKeys = Object.keys(DICT.ar);
    assert.ok(arKeys.length >= enKeys.length, 'Arabic dictionary must cover every English key');

    for (const key of enKeys) {
      assert.ok(DICT.en[key]?.trim().length > 0, `EN key "${key}" is empty`);
      assert.ok(DICT.ar[key]?.trim().length > 0, `AR key "${key}" is empty`);
    }
  });

  it('has complete EN & AR labels and descriptions for all 11 Visit Modes', () => {
    for (const mode of ALL_11_VISIT_MODES) {
      assert.ok(DICT.en[`vmode.${mode}`], `Missing EN label for visit mode ${mode}`);
      assert.ok(DICT.en[`vmode.${mode}Desc`], `Missing EN description for visit mode ${mode}`);
      assert.ok(DICT.ar[`vmode.${mode}`], `Missing AR label for visit mode ${mode}`);
      assert.ok(DICT.ar[`vmode.${mode}Desc`], `Missing AR description for visit mode ${mode}`);
    }
  });

  it('has complete EN & AR labels for all content depths, paces, rest prefs, DNA dims, and stop roles', () => {
    for (const depth of ALL_5_CONTENT_DEPTHS) {
      assert.ok(DICT.en[`depth.${depth}`], `Missing EN label for depth ${depth}`);
      assert.ok(DICT.ar[`depth.${depth}`], `Missing AR label for depth ${depth}`);
    }
    for (const pace of ALL_3_WALKING_PACES) {
      assert.ok(DICT.en[`pace.${pace}`], `Missing EN label for pace ${pace}`);
      assert.ok(DICT.ar[`pace.${pace}`], `Missing AR label for pace ${pace}`);
    }
    for (const rest of ALL_4_REST_PREFS) {
      assert.ok(DICT.en[`rest.${rest}`], `Missing EN label for rest ${rest}`);
      assert.ok(DICT.ar[`rest.${rest}`], `Missing AR label for rest ${rest}`);
    }
    assert.deepEqual(Object.keys(DIM_LABELS.en), Object.keys(DIM_LABELS.ar));
    assert.deepEqual(Object.keys(ROLE_LABELS.en), Object.keys(ROLE_LABELS.ar));
  });
});
