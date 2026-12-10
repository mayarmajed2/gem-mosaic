import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { JourneyStop } from '@workspace/api-client-react';
import {
  MUSEUM_STOPS,
} from '../../../api-server/src/lib/gemData.ts';
import {
  ASSET_BY_STOP,
  ASSET_REGISTRY_3D,
  NODE_MAP,
  SPATIAL_EDGES,
  SPATIAL_NODES,
  computeSpatialRoute,
  nodeIdForStop,
  sampleRoute3D,
  type ComputedSpatialRoute,
  type FloorId,
  type SpatialEdge,
} from './museumGraph3D.ts';

const SERVER_STOP_IDS = MUSEUM_STOPS.map((stop) => stop.id);

function expectedElevationForFloor(floor: FloorId): number {
  return floor === 'L2' ? 6 : 0;
}

function findEdge(fromId: string, toId: string): SpatialEdge | undefined {
  return SPATIAL_EDGES.find(
    (e) => (e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId)
  );
}

function assertValidConnectedRoute(route: ComputedSpatialRoute, fromId: string, toId: string) {
  assert.equal(route.nodeIds[0], fromId, `Route should start at ${fromId}`);
  assert.equal(route.nodeIds[route.nodeIds.length - 1], toId, `Route should end at ${toId}`);
  assert.equal(route.points.length, route.nodeIds.length, 'Route points should match nodeIds length');

  for (let i = 0; i < route.nodeIds.length - 1; i++) {
    const a = route.nodeIds[i];
    const b = route.nodeIds[i + 1];
    const edge = findEdge(a, b);
    assert.ok(edge, `Expected real graph edge between ${a} and ${b} (no disconnected fallback)`);
  }

  if (fromId !== toId) {
    assert.ok(route.totalMeters > 0, `Expected positive distance for ${fromId} -> ${toId}`);
    assert.ok(route.estimatedWalkMinutes >= 1, `Expected >= 1 walk minute for ${fromId} -> ${toId}`);
  }

  assert.ok(route.maneuvers.length >= 1, 'Route must have at least one maneuver');
  const lastManeuver = route.maneuvers[route.maneuvers.length - 1];
  assert.equal(lastManeuver.type, 'arrive', 'Final maneuver must be arrive');

  for (const m of route.maneuvers) {
    assert.ok(m.instruction.trim().length > 0, `Maneuver ${m.id} must have a non-empty instruction`);
    assert.ok(m.floor === 'L1' || m.floor === 'L2', `Maneuver ${m.id} must have a valid floor`);
    assert.ok(Number.isFinite(m.distanceMeters) && m.distanceMeters >= 0);
    if (m.type !== 'arrive') {
      assert.ok(m.distanceMeters > 0, `Non-arrive maneuver ${m.id} must have positive distance`);
    }
    assert.ok(
      m.progressStart >= 0 && m.progressStart <= 1 && m.progressEnd >= 0 && m.progressEnd <= 1,
      `Maneuver ${m.id} progress must be within [0, 1]`
    );
    assert.ok(m.progressStart <= m.progressEnd, `Maneuver ${m.id} progressStart <= progressEnd`);
  }
}

function assertNoStairsInRoute(route: ComputedSpatialRoute, fromId: string, toId: string) {
  assert.equal(route.usesStairs, false, `Step-free route ${fromId} -> ${toId} reported usesStairs=true`);

  for (let i = 0; i < route.nodeIds.length - 1; i++) {
    const a = route.nodeIds[i];
    const b = route.nodeIds[i + 1];
    const edge = findEdge(a, b);
    assert.ok(edge, `Missing edge between ${a} and ${b}`);
    assert.notEqual(
      edge.requiresStairs,
      true,
      `Step-free route ${fromId} -> ${toId} traversed stair edge ${a} -> ${b}`
    );
  }

  for (let i = 1; i < route.nodeIds.length - 1; i++) {
    const mid = NODE_MAP.get(route.nodeIds[i]);
    assert.ok(mid, `Unknown node ${route.nodeIds[i]}`);
    assert.equal(
      mid.accessible,
      true,
      `Step-free route ${fromId} -> ${toId} passed through inaccessible node ${mid.id}`
    );
    assert.notEqual(
      mid.kind,
      'stairs',
      `Step-free route ${fromId} -> ${toId} passed through stairs node ${mid.id}`
    );
  }

  for (const m of route.maneuvers) {
    assert.notEqual(m.type, 'stairs_up', `Step-free route ${fromId} -> ${toId} emitted stairs_up maneuver`);
    assert.notEqual(m.type, 'stairs_down', `Step-free route ${fromId} -> ${toId} emitted stairs_down maneuver`);
  }
}

describe('computeSpatialRoute step-free accessibility guarantees', () => {
  const stepFreeOptionSets = [
    { label: 'wheelchairFriendly', options: { wheelchairFriendly: true } },
    { label: 'avoidStairs', options: { avoidStairs: true } },
    { label: 'both flags', options: { wheelchairFriendly: true, avoidStairs: true } },
  ] as const;

  for (const { label, options } of stepFreeOptionSets) {
    it(`never returns stair edges across all node pairs when ${label} is enabled`, () => {
      for (const from of SPATIAL_NODES) {
        for (const to of SPATIAL_NODES) {
          const route = computeSpatialRoute(from.id, to.id, options);
          assertValidConnectedRoute(route, from.id, to.id);
          assertNoStairsInRoute(route, from.id, to.id);

          if (from.floor !== to.floor) {
            assert.equal(
              route.usesElevator,
              true,
              `Cross-floor step-free route ${from.id} (${from.floor}) -> ${to.id} (${to.floor}) must use elevator`
            );
            assert.ok(route.nodeIds.includes('elevator-l1'), 'Must pass through elevator-l1');
            assert.ok(route.nodeIds.includes('elevator-l2'), 'Must pass through elevator-l2');

            const expectedVertical = to.floor === 'L2' ? 'elevator_up' : 'elevator_down';
            assert.ok(
              route.maneuvers.some((m) => m.type === expectedVertical && m.targetFloor === to.floor),
              `Expected ${expectedVertical} maneuver targeting ${to.floor} for ${from.id} -> ${to.id}`
            );
          }
        }
      }
    });
  }

  it('switches Grand Hall -> Grand Staircase from stairs to panoramic elevators when step-free is enabled', () => {
    const standard = computeSpatialRoute('grand-hall-ramses', 'grand-staircase');
    assert.equal(standard.usesStairs, true);
    assert.ok(standard.maneuvers.some((m) => m.type === 'stairs_up'));

    const wheelchair = computeSpatialRoute('grand-hall-ramses', 'grand-staircase', {
      wheelchairFriendly: true,
    });
    assertNoStairsInRoute(wheelchair, 'grand-hall-ramses', 'grand-staircase');
    assert.equal(wheelchair.usesElevator, true);
    assert.ok(wheelchair.maneuvers.some((m) => m.type === 'elevator_up'));

    const avoidStairs = computeSpatialRoute('grand-hall-ramses', 'grand-staircase', {
      avoidStairs: true,
    });
    assertNoStairsInRoute(avoidStairs, 'grand-hall-ramses', 'grand-staircase');
    assert.equal(avoidStairs.usesElevator, true);
    assert.ok(avoidStairs.maneuvers.some((m) => m.type === 'elevator_up'));
  });
});

describe('Server catalog and 3D map parity (MUSEUM_STOPS <-> SPATIAL_NODES & ASSET_REGISTRY_3D)', () => {
  it('keeps stop IDs in strict 1-to-1 sync across MUSEUM_STOPS, SPATIAL_NODES, and ASSET_REGISTRY_3D', () => {
    assert.ok(MUSEUM_STOPS.length > 0, 'MUSEUM_STOPS must not be empty');

    const serverStopIds = new Set(SERVER_STOP_IDS);
    assert.equal(serverStopIds.size, MUSEUM_STOPS.length, 'MUSEUM_STOPS contains duplicate stop IDs');

    const spatialStopNodes = SPATIAL_NODES.filter((n) => n.kind === 'stop' || n.stopId !== undefined);
    const spatialStopIds = new Set(spatialStopNodes.map((n) => n.stopId ?? n.id));
    assert.equal(
      spatialStopIds.size,
      spatialStopNodes.length,
      'SPATIAL_NODES contains duplicate stop entries'
    );

    const assetStopIds = new Set(ASSET_REGISTRY_3D.map((a) => a.stopId));
    assert.equal(
      assetStopIds.size,
      ASSET_REGISTRY_3D.length,
      'ASSET_REGISTRY_3D contains duplicate stopId entries'
    );

    // Every server stop must exist in SPATIAL_NODES, NODE_MAP, and ASSET_REGISTRY_3D
    for (const stop of MUSEUM_STOPS) {
      const node = SPATIAL_NODES.find((n) => n.id === stop.id);
      assert.ok(node, `Server stop "${stop.id}" is missing from SPATIAL_NODES`);
      assert.equal(node.kind, 'stop', `SPATIAL_NODES entry "${stop.id}" must have kind="stop"`);
      assert.equal(
        node.stopId,
        stop.id,
        `SPATIAL_NODES entry "${stop.id}" must set stopId="${stop.id}"`
      );
      assert.ok(NODE_MAP.has(stop.id), `Server stop "${stop.id}" is missing from NODE_MAP`);

      const asset = ASSET_REGISTRY_3D.find((a) => a.stopId === stop.id);
      assert.ok(asset, `Server stop "${stop.id}" is missing from ASSET_REGISTRY_3D`);
      assert.equal(
        asset.nodeId,
        stop.id,
        `ASSET_REGISTRY_3D entry for "${stop.id}" must link to nodeId="${stop.id}"`
      );
      assert.equal(
        ASSET_BY_STOP.get(stop.id),
        asset,
        `ASSET_BY_STOP missing entry for "${stop.id}"`
      );

      assert.equal(
        nodeIdForStop({ stopId: stop.id } as JourneyStop),
        stop.id,
        `nodeIdForStop fell back instead of resolving server stop "${stop.id}"`
      );
    }

    // No orphaned stop nodes or 3D assets left behind when a server stop is renamed or removed
    for (const node of spatialStopNodes) {
      assert.ok(
        node.stopId && serverStopIds.has(node.stopId),
        `Orphaned 3D spatial stop node "${node.id}" (stopId="${node.stopId}") is not in MUSEUM_STOPS`
      );
    }
    for (const asset of ASSET_REGISTRY_3D) {
      assert.ok(
        serverStopIds.has(asset.stopId),
        `Orphaned 3D asset "${asset.stopId}" is not in MUSEUM_STOPS`
      );
      assert.ok(
        NODE_MAP.has(asset.nodeId),
        `3D asset "${asset.stopId}" references missing nodeId "${asset.nodeId}"`
      );
    }
  });

  it('keeps floor levels and 3D elevations consistent between MUSEUM_STOPS, SPATIAL_NODES, and ASSET_REGISTRY_3D', () => {
    for (const stop of MUSEUM_STOPS) {
      assert.ok(
        stop.floorId === 'L1' || stop.floorId === 'L2',
        `Server stop "${stop.id}" must define a structured floorId ('L1' | 'L2'), got "${stop.floorId}"`
      );
      const expectedY = expectedElevationForFloor(stop.floorId);
      const node = NODE_MAP.get(stop.id);
      const asset = ASSET_BY_STOP.get(stop.id);

      assert.ok(node, `Missing SPATIAL_NODES entry for "${stop.id}"`);
      assert.ok(asset, `Missing ASSET_REGISTRY_3D entry for "${stop.id}"`);

      assert.equal(
        node.floor,
        stop.floorId,
        `Floor mismatch for "${stop.id}": server floorId=${stop.floorId}, but SPATIAL_NODES has ${node.floor}`
      );
      assert.equal(
        asset.floor,
        stop.floorId,
        `Floor mismatch for "${stop.id}": server floorId=${stop.floorId}, but ASSET_REGISTRY_3D has ${asset.floor}`
      );
      assert.equal(
        asset.floor,
        node.floor,
        `Floor mismatch between SPATIAL_NODES (${node.floor}) and ASSET_REGISTRY_3D (${asset.floor}) for "${stop.id}"`
      );
      assert.equal(
        node.pos.y,
        expectedY,
        `Elevation mismatch for "${stop.id}": floor ${node.floor} expects y=${expectedY}, got y=${node.pos.y}`
      );
      assert.deepEqual(
        asset.pos,
        node.pos,
        `3D position mismatch between SPATIAL_NODES and ASSET_REGISTRY_3D for "${stop.id}"`
      );
    }
  });

  it('keeps accessibility metadata consistent between MUSEUM_STOPS and the 3D spatial graph', () => {
    for (const stop of MUSEUM_STOPS) {
      const node = NODE_MAP.get(stop.id);
      assert.ok(node, `Missing SPATIAL_NODES entry for "${stop.id}"`);

      const serverStepFreeAccessible =
        stop.accessibility.wheelchairFriendly && stop.accessibility.stepFree;
      assert.equal(
        node.accessible,
        serverStepFreeAccessible,
        `Accessibility mismatch for "${stop.id}": server wheelchairFriendly=${stop.accessibility.wheelchairFriendly}, stepFree=${stop.accessibility.stepFree}, but SPATIAL_NODES has accessible=${node.accessible}`
      );

      if (serverStepFreeAccessible) {
        const route = computeSpatialRoute('gate-entry', stop.id, {
          wheelchairFriendly: true,
          avoidStairs: true,
        });
        assertValidConnectedRoute(route, 'gate-entry', stop.id);
        assertNoStairsInRoute(route, 'gate-entry', stop.id);
      }
    }
  });

  it('computes valid routes with maneuvers and positive distances from gate-entry to every server stop', () => {
    for (const stopId of SERVER_STOP_IDS) {
      const normalRoute = computeSpatialRoute('gate-entry', stopId);
      assertValidConnectedRoute(normalRoute, 'gate-entry', stopId);

      const stepFreeRoute = computeSpatialRoute('gate-entry', stopId, {
        wheelchairFriendly: true,
      });
      assertValidConnectedRoute(stepFreeRoute, 'gate-entry', stopId);
      assertNoStairsInRoute(stepFreeRoute, 'gate-entry', stopId);
    }
  });

  it('connects all server stops pairwise in both standard and step-free modes', () => {
    for (const fromId of SERVER_STOP_IDS) {
      const selfRoute = computeSpatialRoute(fromId, fromId, { avoidStairs: true });
      assert.equal(selfRoute.totalMeters, 0);
      assert.equal(selfRoute.usesStairs, false);
      assert.equal(selfRoute.usesElevator, false);
      assert.equal(selfRoute.maneuvers.length, 1);
      assert.equal(selfRoute.maneuvers[0].type, 'arrive');

      for (const toId of SERVER_STOP_IDS) {
        if (fromId === toId) continue;
        const standard = computeSpatialRoute(fromId, toId);
        assertValidConnectedRoute(standard, fromId, toId);

        const stepFree = computeSpatialRoute(fromId, toId, { avoidStairs: true });
        assertValidConnectedRoute(stepFree, fromId, toId);
        assertNoStairsInRoute(stepFree, fromId, toId);
      }
    }
  });
});

describe('sampleRoute3D coordinate stability', () => {
  const sampleTs = [-0.5, 0, 0.1, 0.25, 0.5, 0.75, 0.9, 1, 1.5, Number.NaN, Number.POSITIVE_INFINITY];

  function assertFiniteSample(sample: { pos: { x: number; y: number; z: number }; headingRad: number }) {
    assert.ok(Number.isFinite(sample.pos.x), `pos.x must be finite, got ${sample.pos.x}`);
    assert.ok(Number.isFinite(sample.pos.y), `pos.y must be finite, got ${sample.pos.y}`);
    assert.ok(Number.isFinite(sample.pos.z), `pos.z must be finite, got ${sample.pos.z}`);
    assert.ok(Number.isFinite(sample.headingRad), `headingRad must be finite, got ${sample.headingRad}`);
  }

  it('handles empty and single-node paths without NaN coordinates', () => {
    for (const t of sampleTs) {
      assertFiniteSample(sampleRoute3D([], t));
    }

    const single = [{ x: 10, y: 0, z: -4 }];
    for (const t of sampleTs) {
      const sample = sampleRoute3D(single, t);
      assertFiniteSample(sample);
      assert.deepEqual(sample.pos, single[0]);
      assert.equal(sample.headingRad, 0);
    }

    const duplicate = [
      { x: 4, y: 0, z: 4 },
      { x: 4, y: 0, z: 4 },
    ];
    for (const t of sampleTs) {
      const sample = sampleRoute3D(duplicate, t);
      assertFiniteSample(sample);
      assert.deepEqual(sample.pos, duplicate[0]);
    }
  });

  it('handles multi-floor L1 <-> L2 paths smoothly without NaN coordinates', () => {
    const ascent = computeSpatialRoute('hanging-obelisk', 'tutankhamun-galleries', {
      wheelchairFriendly: true,
    });
    const descent = computeSpatialRoute('tutankhamun-galleries', 'khufu-boats-museum', {
      avoidStairs: true,
    });
    const staircaseAscent = computeSpatialRoute('grand-hall-ramses', 'grand-staircase');

    for (const route of [ascent, descent, staircaseAscent]) {
      for (const t of sampleTs) {
        assertFiniteSample(sampleRoute3D(route.points, t));
      }

      const startSample = sampleRoute3D(route.points, 0);
      const endSample = sampleRoute3D(route.points, 1);
      assert.deepEqual(startSample.pos, route.points[0]);
      assert.deepEqual(endSample.pos, route.points[route.points.length - 1]);
    }

    // Verify vertical interpolation spans L1 (y=0) to L2 (y=6)
    const ys = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => sampleRoute3D(ascent.points, t).pos.y);
    assert.equal(ys[0], 0);
    assert.equal(ys[ys.length - 1], 6);
    for (let i = 1; i < ys.length; i++) {
      assert.ok(ys[i] >= ys[i - 1], `Expected monotonic ascent y values, got ${ys.join(', ')}`);
    }
  });
});
