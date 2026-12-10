import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Journey } from '@workspace/api-client-react';
import {
  MAP_ASSET_PATHS,
  buildJourneyAssetUrls,
  syncJourneyToOfflineCache,
  warmJourneyOfflineCache,
} from './offline-sw.ts';

function makeMockJourney(id = 'jrn-offline-1'): Journey {
  return {
    id,
    stops: [
      {
        stopId: 'grand-hall-ramses',
        order: 1,
        stop: {
          id: 'grand-hall-ramses',
          imageUrl: '/images/stop-grand-hall-ramses.png',
        },
      },
      {
        stopId: 'tutankhamun-galleries',
        order: 2,
        stop: {
          id: 'tutankhamun-galleries',
          imageUrl: 'stop-tutankhamun.png',
        },
      },
    ],
  } as unknown as Journey;
}

describe('Offline Service Worker Asset & Journey Cache Helpers', () => {
  it('collects app shell, site plan, monument map textures, stop photos, and journey API URLs', () => {
    const journey = makeMockJourney('journey-42');
    const urls = buildJourneyAssetUrls(journey, '/');

    assert.ok(urls.includes('/'), 'includes app shell root');
    assert.ok(urls.includes('/journey/journey-42'), 'includes active journey route');
    assert.ok(urls.includes('/api/journeys/journey-42'), 'includes active journey API URL');
    assert.ok(urls.includes('/api/stops'), 'includes museum stops API URL');
    assert.ok(urls.includes('/images/gem-site-plan.png'), 'includes 2D/3D site plan image');
    assert.ok(urls.includes('/images/stop-tutankhamun.png'), 'includes stop photo normalized to /images/');
    assert.equal(urls.length, new Set(urls).size, 'deduplicates all URLs');
    assert.ok(MAP_ASSET_PATHS.includes('images/gem-site-plan.png'));
  });

  it('respects a custom base URL prefix when building asset URLs', () => {
    const journey = makeMockJourney('abc');
    const urls = buildJourneyAssetUrls(journey, '/gem-mosaic');

    assert.ok(urls.includes('/gem-mosaic/'));
    assert.ok(urls.includes('/gem-mosaic/journey/abc'));
    assert.ok(urls.includes('/gem-mosaic/images/gem-site-plan.png'));
    assert.ok(urls.includes('/api/journeys/abc'));
  });

  it('posts PUT_JOURNEY_CACHE and CACHE_JOURNEY_ASSETS messages to an active SW controller', async () => {
    const posted: Array<Record<string, unknown>> = [];
    const origNav = globalThis.navigator;
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        serviceWorker: {
          controller: {
            postMessage: (msg: Record<string, unknown>) => posted.push(msg),
          },
          ready: Promise.resolve(null),
        },
      },
    });

    try {
      const journey = makeMockJourney('jrn-sync-9');
      const ok = await warmJourneyOfflineCache(journey, '/');
      assert.equal(ok, true);
      assert.equal(posted.length, 2);
      assert.equal(posted[0]?.type, 'PUT_JOURNEY_CACHE');
      assert.equal(posted[0]?.url, '/api/journeys/jrn-sync-9');
      assert.equal(posted[1]?.type, 'CACHE_JOURNEY_ASSETS');
      assert.ok(Array.isArray(posted[1]?.urls));

      const synced = await syncJourneyToOfflineCache(journey);
      assert.equal(synced, true);
      assert.equal(posted.length, 3);
      assert.equal(posted[2]?.type, 'PUT_JOURNEY_CACHE');
    } finally {
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: origNav,
      });
    }
  });
});
