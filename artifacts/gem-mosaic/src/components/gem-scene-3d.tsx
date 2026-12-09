import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { DnaVector } from '@workspace/api-client-react';
import {
  ASSET_REGISTRY_3D,
  computeArtifactDnaMatch,
  sampleRoute3D,
  type ArtifactAsset3D,
  type ComputedSpatialRoute,
  type FloorFilter,
  type Vec3,
} from '@/lib/museumGraph3D';

export type SceneCameraMode = '3d' | 'walk';

export interface CameraCommand {
  kind: 'recenter' | 'fitRoute' | 'northUp';
  seq: number;
}

interface GemScene3DProps {
  route: ComputedSpatialRoute;
  progress: number;
  floorFilter: FloorFilter;
  cameraMode: SceneCameraMode;
  selectedStopId: string | null;
  journeyStopIds: string[];
  dnaVector?: DnaVector | null;
  cameraCommand?: CameraCommand | null;
  onSelectArtifact: (stopId: string) => void;
  onWebGLError?: () => void;
}

/** Build a recognizable low-poly 3D sculptural reconstruction for each artifact archetype */
function createSculptureMesh(asset: ArtifactAsset3D): THREE.Group {
  const group = new THREE.Group();
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x8f7a67, roughness: 0.78, metalness: 0.08 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: 0xdccbb0, roughness: 0.85, metalness: 0.05 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4a438, roughness: 0.28, metalness: 0.72 });
  const cedarMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.7, metalness: 0.05 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x9bd0e8,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.55,
  });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x4b8059, roughness: 0.8 });

  switch (asset.archetype) {
    case 'colossus': {
      // Stepped plinth
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 2.2), limestoneMat);
      plinth.position.y = 0.45;
      plinth.castShadow = true;
      group.add(plinth);
      // Standing striding legs & kilt
      const legs = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.1, 0.85), graniteMat);
      legs.position.y = 1.95;
      legs.castShadow = true;
      group.add(legs);
      // Broad pharaonic torso
      const torso = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.78), graniteMat);
      torso.position.y = 3.75;
      torso.castShadow = true;
      group.add(torso);
      // Head + Nemes headdress
      const nemes = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 0.95, 6), graniteMat);
      nemes.position.y = 4.95;
      nemes.castShadow = true;
      group.add(nemes);
      // Double Crown (Pschent)
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 8), goldMat);
      crown.position.y = 5.75;
      group.add(crown);
      break;
    }

    case 'obelisk': {
      // Raised open courtyard portal base (so the obelisk visibly "hangs")
      const legGeo = new THREE.BoxGeometry(0.45, 1.3, 0.45);
      for (const [lx, lz] of [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]]) {
        const leg = new THREE.Mesh(legGeo, limestoneMat);
        leg.position.set(lx, 0.65, lz);
        group.add(leg);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 2.4), limestoneMat);
      bridge.position.y = 1.35;
      group.add(bridge);
      // Tapered red granite shaft suspended above
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.56, 4.4, 4), graniteMat);
      shaft.rotation.y = Math.PI / 4;
      shaft.position.y = 3.85;
      shaft.castShadow = true;
      group.add(shaft);
      // Gilded pyramidion tip
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.65, 4), goldMat);
      tip.rotation.y = Math.PI / 4;
      tip.position.y = 6.38;
      group.add(tip);
      break;
    }

    case 'solar_boat': {
      // Display cradles
      for (const cx of [-1.8, 0, 1.8]) {
        const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.9, 1.4), limestoneMat);
        cradle.position.set(cx, 0.45, 0);
        group.add(cradle);
      }
      // Curved cedar royal barque hull
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.45, 5.4, 10), cedarMat);
      hull.rotation.z = Math.PI / 2;
      hull.scale.set(0.65, 1, 1.15);
      hull.position.y = 1.35;
      hull.castShadow = true;
      group.add(hull);
      // Sweeping prow & stern lotus posts
      const prow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.5, 6), cedarMat);
      prow.position.set(-2.9, 2.15, 0);
      prow.rotation.z = 0.45;
      group.add(prow);
      const stern = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.5, 6), cedarMat);
      stern.position.set(2.9, 2.15, 0);
      stern.rotation.z = -0.45;
      group.add(stern);
      // Central deck cabin
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.85, 0.95), goldMat);
      cabin.position.y = 2.05;
      group.add(cabin);
      break;
    }

    case 'golden_shrine': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 2.4), limestoneMat);
      base.position.y = 0.25;
      group.add(base);
      const shrine = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.1, 1.75), goldMat);
      shrine.position.y = 1.55;
      shrine.castShadow = true;
      group.add(shrine);
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.28, 2.05), goldMat);
      cornice.position.y = 2.72;
      group.add(cornice);
      const glassCover = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.7, 2.35), glassMat);
      glassCover.position.y = 1.65;
      group.add(glassCover);
      break;
    }

    case 'staircase_statues': {
      for (const sz of [-1.4, 1.4]) {
        const ped = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 1.1), limestoneMat);
        ped.position.set(0, 0.35, sz);
        group.add(ped);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.7, 0.65), graniteMat);
        body.position.set(0, 1.55, sz);
        body.castShadow = true;
        group.add(body);
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 6), goldMat);
        head.position.set(0, 2.75, sz);
        group.add(head);
      }
      break;
    }

    case 'panoramic_portal': {
      const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.4, 0.35), limestoneMat);
      frameL.position.set(-1.6, 1.7, 0);
      group.add(frameL);
      const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.4, 0.35), limestoneMat);
      frameR.position.set(1.6, 1.7, 0);
      group.add(frameR);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.35, 0.45), goldMat);
      lintel.position.set(0, 3.45, 0);
      group.add(lintel);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.0, 0.12), glassMat);
      pane.position.set(0, 1.65, 0);
      group.add(pane);
      break;
    }

    case 'glass_pavilion': {
      const floor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 2.4), limestoneMat);
      floor.position.y = 0.125;
      group.add(floor);
      const cube = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 2.0), glassMat);
      cube.position.y = 1.25;
      group.add(cube);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 0.85, 4), goldMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 2.65;
      group.add(roof);
      break;
    }

    case 'gardens': {
      const planter = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.65, 0.45, 12), limestoneMat);
      planter.position.y = 0.225;
      group.add(planter);
      for (const [tx, tz, h] of [[-0.5, -0.3, 2.1], [0.55, 0.35, 1.7]]) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, h, 6), cedarMat);
        trunk.position.set(tx, 0.45 + h / 2, tz);
        group.add(trunk);
        const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.0, 7), foliageMat);
        canopy.position.set(tx, 0.45 + h + 0.35, tz);
        group.add(canopy);
      }
      break;
    }

    case 'dining_terrace': {
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.1, 0.35, 16), limestoneMat);
      deck.position.y = 0.175;
      group.add(deck);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.85, 0.7, 6), goldMat);
      canopy.position.y = 2.35;
      group.add(canopy);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.0, 8), graniteMat);
      pole.position.y = 1.2;
      group.add(pole);
      break;
    }

    default: {
      // Museum display pedestal + illuminated artifact vitrine
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.6), limestoneMat);
      ped.position.y = 0.55;
      group.add(ped);
      const relic = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), goldMat);
      relic.position.y = 1.65;
      group.add(relic);
      const vitrine = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.4, 1.5), glassMat);
      vitrine.position.y = 1.8;
      group.add(vitrine);
      break;
    }
  }

  group.scale.setScalar(asset.scale);
  group.rotation.y = asset.rotationY;
  group.position.set(asset.pos.x, asset.pos.y, asset.pos.z);
  group.userData.stopId = asset.stopId;
  group.traverse((child) => {
    child.userData.stopId = asset.stopId;
  });
  return group;
}

/** Build the warm-limestone architectural GEM campus (L1 + Grand Staircase + Elevators + L2 + Pyramids Horizon) */
function buildMuseumArchitecture(): { l1Group: THREE.Group; l2Group: THREE.Group; horizonGroup: THREE.Group } {
  const l1Group = new THREE.Group();
  const l2Group = new THREE.Group();
  const horizonGroup = new THREE.Group();

  const floorMat = new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.9, metalness: 0.02 });
  const courtyardMat = new THREE.MeshStandardMaterial({ color: 0xebe0cc, roughness: 0.92 });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xdccbb0,
    roughness: 0.82,
    transparent: true,
    opacity: 0.48,
  });
  const upperDeckMat = new THREE.MeshStandardMaterial({
    color: 0xf0e7d6,
    roughness: 0.88,
    transparent: true,
    opacity: 0.92,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb08a49, roughness: 0.4, metalness: 0.55 });
  const elevatorMat = new THREE.MeshStandardMaterial({
    color: 0x2b7a78,
    roughness: 0.2,
    metalness: 0.25,
    transparent: true,
    opacity: 0.58,
  });
  const gardenMat = new THREE.MeshStandardMaterial({ color: 0xd8e2cf, roughness: 0.95 });

  // Ground Level (L1) base slab
  const groundSlab = new THREE.Mesh(new THREE.BoxGeometry(62, 0.4, 52), courtyardMat);
  groundSlab.position.set(4, -0.22, 2);
  groundSlab.receiveShadow = true;
  l1Group.add(groundSlab);

  // Subtle architectural limestone floor grid on L1
  const grid = new THREE.GridHelper(60, 30, 0xcab89a, 0xe2d5be);
  grid.position.set(4, 0.01, 2);
  l1Group.add(grid);

  // Main Grand Hall & CCB interior floor pad
  const atriumFloor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.08, 30), floorMat);
  atriumFloor.position.set(9, 0.02, -5);
  atriumFloor.receiveShadow = true;
  l1Group.add(atriumFloor);

  // West Gardens & Children's Park soft green turf pad
  const gardenPad = new THREE.Mesh(new THREE.BoxGeometry(16, 0.06, 24), gardenMat);
  gardenPad.position.set(-16, 0.02, 10);
  l1Group.add(gardenPad);

  // Grand Hall Architectural Columns (instanced-style clean colonnade)
  const colGeo = new THREE.CylinderGeometry(0.45, 0.52, 6.2, 10);
  for (const [cx, cz] of [[16, -10], [16, 2], [6, -10], [6, 2], [-12, -18], [-12, -10]]) {
    const col = new THREE.Mesh(colGeo, wallMat);
    col.position.set(cx, 3.1, cz);
    l1Group.add(col);
  }

  // Cutaway perimeter walls for Khufu's Boats Pavilion & CCB (low height so route is never blocked)
  const khufuWallN = new THREE.Mesh(new THREE.BoxGeometry(11, 2.2, 0.35), wallMat);
  khufuWallN.position.set(-17, 1.1, -19.5);
  l1Group.add(khufuWallN);
  const khufuWallW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.2, 11), wallMat);
  khufuWallW.position.set(-22.5, 1.1, -14);
  l1Group.add(khufuWallW);

  const ccbWallN = new THREE.Mesh(new THREE.BoxGeometry(20, 2.0, 0.35), wallMat);
  ccbWallN.position.set(7, 1.0, -20.5);
  l1Group.add(ccbWallN);

  // Grand Staircase Stepped Ascending Spine (from x=3,y=0 to x=-4,y=6 at z=-2)
  const stepCount = 10;
  for (let i = 0; i < stepCount; i++) {
    const frac = (i + 0.5) / stepCount;
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 5.2), floorMat);
    step.position.set(3 - frac * 7, frac * 6 - 0.25, -2);
    step.receiveShadow = true;
    l1Group.add(step);
  }
  // Bronze handrails on Grand Staircase
  for (const rz of [-4.6, 0.6]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.16, 0.16), bronzeMat);
    rail.position.set(-0.5, 3.55, rz);
    rail.rotation.z = -Math.atan2(6, 7);
    l1Group.add(rail);
  }

  // Panoramic Step-Free Glass Elevator Shaft connecting L1 (4,0,4) <-> L2 (-3,6,4)
  const elevShaft = new THREE.Mesh(new THREE.BoxGeometry(2.4, 7.6, 2.4), elevatorMat);
  elevShaft.position.set(0.5, 3.8, 4);
  l1Group.add(elevShaft);
  const elevCap = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.25, 2.7), bronzeMat);
  elevCap.position.set(0.5, 7.65, 4);
  l1Group.add(elevCap);

  // Upper Gallery Level (L2, y = 6) — Museum Building [MU] elevated deck
  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(22, 0.35, 30), upperDeckMat);
  upperDeck.position.set(-11, 5.82, 2.5);
  upperDeck.receiveShadow = true;
  l2Group.add(upperDeck);

  // Cutaway Upper Gallery divider walls (semi-transparent low partitions so route & sculptures stay crisp)
  const l2Partitions: [number, number, number, number][] = [
    [-11, -12.3, 22, 0.3], // North edge
    [-21.8, 2.5, 0.3, 30], // West edge
    [-14, 1.5, 11, 0.25], // Society / Tutankhamun divider
    [-9, 10.5, 0.25, 12], // Kingship / Overlook divider
  ];
  for (const [px, pz, pw, pd] of l2Partitions) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(pw, 1.85, pd), wallMat);
    w.position.set(px, 6.92, pz);
    l2Group.add(w);
  }

  // GEM Signature Triangular Skylight Ribs overhead (delicate bronze lines, non-blocking)
  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 28), bronzeMat);
    rib.position.set(-20 + i * 6, 11.2, 2.5);
    l2Group.add(rib);
  }

  // Distant Giza Pyramids Silhouette on Southern Horizon (+Z)
  const pyramidMat = new THREE.MeshStandardMaterial({ color: 0xd9bf91, roughness: 0.95 });
  const pyramids: [number, number, number, number][] = [
    [-12, 11, 64, 14], // Great Pyramid of Khufu
    [8, 9.5, 70, 12.5], // Pyramid of Khafre
    [24, 6, 66, 8], // Pyramid of Menkaure
  ];
  for (const [px, py, pz, r] of pyramids) {
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(r, py * 2, 4), pyramidMat);
    pyr.rotation.y = Math.PI / 4;
    pyr.position.set(px, py - 0.5, pz);
    horizonGroup.add(pyr);
  }

  return { l1Group, l2Group, horizonGroup };
}

export function GemScene3D({
  route,
  progress,
  floorFilter,
  cameraMode,
  selectedStopId,
  journeyStopIds,
  dnaVector,
  cameraCommand,
  onSelectArtifact,
  onWebGLError,
}: GemScene3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    route,
    progress,
    cameraMode,
    selectedStopId,
    onSelectArtifact,
    onWebGLError,
  });
  stateRef.current = { route, progress, cameraMode, selectedStopId, onSelectArtifact, onWebGLError };

  // Refs to mutable Three.js objects updated when React props change
  const sceneObjectsRef = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    l1Group: THREE.Group;
    l2Group: THREE.Group;
    routeGroup: THREE.Group;
    puckGroup: THREE.Group;
    artifactMeshes: THREE.Object3D[];
    haloMap: Map<string, THREE.Mesh>;
  } | null>(null);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      stateRef.current.onWebGLError?.();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 420);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf3ece0);
    scene.fog = new THREE.Fog(0xf3ece0, 58, 128);

    const camera = new THREE.PerspectiveCamera(
      46,
      (container.clientWidth || 640) / (container.clientHeight || 420),
      0.5,
      200
    );
    camera.position.set(22, 26, 28);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2.22; // prevent clipping under floor
    controls.minPolarAngle = 0.18;
    controls.minDistance = 10;
    controls.maxDistance = 88;
    controls.target.set(0, 2, 0);
    controls.update();

    // Soft architectural museum lighting
    const hemi = new THREE.HemisphereLight(0xfff9ee, 0xcab89b, 0.95);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff3d8, 1.15);
    sun.position.set(26, 38, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 110;
    sun.shadow.camera.left = -36;
    sun.shadow.camera.right = 36;
    sun.shadow.camera.top = 36;
    sun.shadow.camera.bottom = -36;
    scene.add(sun);

    const { l1Group, l2Group, horizonGroup } = buildMuseumArchitecture();
    scene.add(l1Group, l2Group, horizonGroup);

    // Place all 3D sculptural artifacts in world space with Visual DNA & selection halos
    const artifactMeshes: THREE.Object3D[] = [];
    const haloMap = new Map<string, THREE.Mesh>();
    const ringGeo = new THREE.RingGeometry(1.55, 1.95, 28);
    ringGeo.rotateX(-Math.PI / 2);

    for (const asset of ASSET_REGISTRY_3D) {
      const sculpture = createSculptureMesh(asset);
      const parentGroup = asset.floor === 'L2' ? l2Group : l1Group;
      parentGroup.add(sculpture);
      artifactMeshes.push(sculpture);

      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xd4a438,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
      });
      const halo = new THREE.Mesh(ringGeo, haloMat);
      halo.position.set(asset.pos.x, asset.pos.y + 0.08, asset.pos.z);
      parentGroup.add(halo);
      haloMap.set(asset.stopId, halo);
    }

    // Dynamic 3D Route Ribbon Group
    const routeGroup = new THREE.Group();
    scene.add(routeGroup);

    // Visitor Blue Location Puck + Translucent Directional Heading Cone
    const puckGroup = new THREE.Group();
    const puckRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.16, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    puckRim.position.y = 0.24;
    const puckCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.72, 0.22, 24),
      new THREE.MeshBasicMaterial({ color: 0x2563eb })
    );
    puckCore.position.y = 0.28;
    const coneGeo = new THREE.ConeGeometry(1.35, 3.2, 16, 1, true);
    coneGeo.rotateX(Math.PI / 2);
    coneGeo.translate(0, 0.26, 1.85);
    const headingCone = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({
        color: 0x3b82f6,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    puckGroup.add(puckRim, puckCore, headingCone);
    scene.add(puckGroup);

    sceneObjectsRef.current = {
      camera,
      controls,
      l1Group,
      l2Group,
      routeGroup,
      puckGroup,
      artifactMeshes,
      haloMap,
    };

    // Raycasting click handler (ignores drag orbits)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(artifactMeshes, true);
      if (hits.length > 0) {
        const stopId = hits[0].object.userData.stopId as string | undefined;
        if (stopId) stateRef.current.onSelectArtifact(stopId);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Responsive ResizeObserver
    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Animation loop
    let rafId = 0;
    const tempTarget = new THREE.Vector3();
    const tempCamPos = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const { route: curRoute, progress: curProgress, cameraMode: curMode } = stateRef.current;

      // Update visitor puck along 3D route
      const sampled = sampleRoute3D(curRoute.points, curProgress);
      puckGroup.position.set(sampled.pos.x, sampled.pos.y, sampled.pos.z);
      puckGroup.rotation.y = sampled.headingRad;

      // Smooth Immersive Walk first-person / elevated corridor camera
      if (curMode === 'walk') {
        const lookAhead = sampleRoute3D(curRoute.points, Math.min(1, curProgress + 0.14));
        const backDist = 6.2;
        tempCamPos.set(
          sampled.pos.x - Math.sin(sampled.headingRad) * backDist,
          sampled.pos.y + 3.8,
          sampled.pos.z - Math.cos(sampled.headingRad) * backDist
        );
        tempTarget.set(lookAhead.pos.x, lookAhead.pos.y + 1.4, lookAhead.pos.z);
        camera.position.lerp(tempCamPos, 0.12);
        controls.target.lerp(tempTarget, 0.14);
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      renderer.dispose();
      sceneObjectsRef.current = null;
    };
  }, []);

  // Rebuild 3D Route TubeGeometry + Chevrons whenever active route changes
  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;
    const { routeGroup } = objs;

    // Dispose previous route meshes
    while (routeGroup.children.length > 0) {
      const child = routeGroup.children.pop()!;
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
      const mat = (child as THREE.Mesh).material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) mat.dispose();
    }

    if (route.points.length < 2) return;

    const curvePts = route.points.map((p: Vec3) => new THREE.Vector3(p.x, p.y + 0.22, p.z));
    const curve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.12);
    const segments = Math.max(24, route.points.length * 16);

    // Outer white casing ribbon for crisp Google Maps contrast
    const casingGeo = new THREE.TubeGeometry(curve, segments, 0.36, 8, false);
    const casingMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    routeGroup.add(new THREE.Mesh(casingGeo, casingMat));

    // Inner bright blue navigation tube
    const tubeGeo = new THREE.TubeGeometry(curve, segments, 0.24, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    routeGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

    // Directional 3D chevrons positioned along the route
    const chevronGeo = new THREE.ConeGeometry(0.42, 0.9, 4);
    chevronGeo.rotateX(Math.PI / 2);
    const chevronMat = new THREE.MeshBasicMaterial({ color: 0x93c5fd });
    const count = Math.min(10, Math.max(3, Math.floor(route.totalMeters / 16)));
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const pos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      const arrow = new THREE.Mesh(chevronGeo, chevronMat);
      arrow.position.set(pos.x, pos.y + 0.26, pos.z);
      arrow.lookAt(pos.x + tangent.x, pos.y + 0.26 + tangent.y, pos.z + tangent.z);
      routeGroup.add(arrow);
    }

    // Prominent destination beacon pin at final point
    const dest = curvePts[curvePts.length - 1];
    const pinMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.65, 1.8, 12),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1e40af, emissiveIntensity: 0.3 })
    );
    pinMesh.rotation.x = Math.PI;
    pinMesh.position.set(dest.x, dest.y + 1.6, dest.z);
    routeGroup.add(pinMesh);
  }, [route]);

  // Update Floor visibility filter (All / L1 / L2)
  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;
    objs.l1Group.visible = floorFilter === 'all' || floorFilter === 'L1';
    objs.l2Group.visible = floorFilter === 'all' || floorFilter === 'L2';
  }, [floorFilter]);

  // Update Artifact Visual DNA & Selection Halos
  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;
    const journeySet = new Set(journeyStopIds);
    for (const asset of ASSET_REGISTRY_3D) {
      const halo = objs.haloMap.get(asset.stopId);
      if (!halo) continue;
      const mat = halo.material as THREE.MeshBasicMaterial;
      const match = computeArtifactDnaMatch(asset, dnaVector);
      if (asset.stopId === selectedStopId) {
        mat.color.setHex(0x2563eb);
        mat.opacity = 0.9;
        halo.scale.setScalar(1.35);
      } else if (journeySet.has(asset.stopId)) {
        mat.color.setHex(0xd4a438);
        mat.opacity = 0.7;
        halo.scale.setScalar(1.1);
      } else if (match >= 0.72) {
        mat.color.setHex(0xc8963e);
        mat.opacity = 0.45;
        halo.scale.setScalar(1.0);
      } else {
        mat.color.setHex(0x94a3b8);
        mat.opacity = 0.18;
        halo.scale.setScalar(0.85);
      }
    }
  }, [selectedStopId, journeyStopIds, dnaVector]);

  // Handle imperative Google Maps camera commands (Recenter, Fit Route, North-Up)
  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs || !cameraCommand) return;
    const { camera, controls } = objs;
    const { route: curRoute, progress: curProgress } = stateRef.current;

    if (cameraCommand.kind === 'recenter') {
      const sampled = sampleRoute3D(curRoute.points, curProgress);
      controls.target.set(sampled.pos.x, sampled.pos.y + 1, sampled.pos.z);
      camera.position.set(sampled.pos.x + 14, sampled.pos.y + 18, sampled.pos.z + 18);
      controls.update();
    } else if (cameraCommand.kind === 'fitRoute') {
      if (curRoute.points.length === 0) return;
      let cx = 0;
      let cy = 0;
      let cz = 0;
      for (const p of curRoute.points) {
        cx += p.x;
        cy += p.y;
        cz += p.z;
      }
      cx /= curRoute.points.length;
      cy /= curRoute.points.length;
      cz /= curRoute.points.length;
      controls.target.set(cx, cy + 1, cz);
      camera.position.set(cx + 22, cy + 28, cz + 26);
      controls.update();
    } else if (cameraCommand.kind === 'northUp') {
      const t = controls.target;
      camera.position.set(t.x, t.y + 38, t.z + 14);
      controls.update();
    }
  }, [cameraCommand]);

  return (
    <div
      ref={containerRef}
      data-testid="gem-scene-3d-canvas"
      className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D Grand Egyptian Museum map"
    />
  );
}
