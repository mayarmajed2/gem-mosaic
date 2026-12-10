import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { DnaVector } from '@workspace/api-client-react';
import {
  ASSET_REGISTRY_3D,
  NODE_TRAFFIC,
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
  isEmergencyRoute?: boolean;
  showTraffic?: boolean;
  highlightedStopId?: string | null;
  deferredStopId?: string | null;
  onSelectArtifact: (stopId: string) => void;
  onWebGLError?: () => void;
}

/** Real museum photography mapped to every GEM monument/gallery stopId */
export const STOP_PHOTO_MAP: Record<string, string> = {
  'hanging-obelisk': 'images/stop-hanging-obelisk.png',
  'grand-hall-ramses': 'images/stop-grand-hall-ramses.png',
  'grand-staircase': 'images/stop-grand-staircase.png',
  'giza-panoramic-window': 'images/stop-giza-window.png',
  'tutankhamun-galleries': 'images/stop-royal-regalia.png',
  'khufu-boats-museum': 'images/stop-khufu-boat.png',
  'daily-life-ostraca': 'images/stop-daily-life.png',
  'senet-afterlife-mysteries': 'images/stop-senet-mystery.png',
  'royal-regalia-treasury': 'images/stop-royal-regalia.png',
  'glass-court-bazaar': 'images/stop-fine-dining.png',
  'hololens-immersion': 'images/stop-hololens.png',
  'children-museum': 'images/stop-children-museum.png',
  'land-of-egypt-gardens': 'images/stop-gardens.png',
  'conservation-center-overlook': 'images/stop-conservation-window.png',
  'fine-dining-terrace': 'images/stop-fine-dining.png',
};

/** Build a sleek museum-grade freestanding 3D photographic monument plinth (real GEM photography, zero cartoon shapes) */
function createPhotographicMonument(
  asset: ArtifactAsset3D,
  loader: THREE.TextureLoader,
  baseUrl: string
): { root: THREE.Group; panel: THREE.Group } {
  const root = new THREE.Group();
  const isSignature =
    asset.archetype === 'colossus' ||
    asset.archetype === 'obelisk' ||
    asset.archetype === 'solar_boat' ||
    asset.archetype === 'golden_shrine' ||
    asset.archetype === 'staircase_statues';

  const w = isSignature ? 4.4 : 3.4;
  const h = isSignature ? 3.2 : 2.5;

  // Refined museum limestone & brushed-bronze base plinth
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc9, roughness: 0.75, metalness: 0.08 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xc59a45, roughness: 0.32, metalness: 0.65 });
  const darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x1a2744, roughness: 0.45, metalness: 0.25 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.36, w * 0.42, 0.32, 24), plinthMat);
  base.position.y = 0.16;
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const trim = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.37, w * 0.37, 0.06, 24), bronzeMat);
  trim.position.y = 0.33;
  root.add(trim);

  // Subtle vertical stem connecting plinth to framed monument showcase
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.7, 12), bronzeMat);
  stem.position.y = 0.68;
  root.add(stem);

  // Pivoting architectural frame holding the real monument photograph (rotates gently toward camera)
  const panel = new THREE.Group();
  panel.position.y = 1.05 + h / 2;

  const frameBacking = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, h + 0.24, 0.16), darkSlateMat);
  frameBacking.castShadow = true;
  panel.add(frameBacking);

  const goldBezel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, h + 0.3, 0.1), bronzeMat);
  panel.add(goldBezel);

  // Load real high-resolution GEM monument photo onto both front and back faces
  const photoRel = STOP_PHOTO_MAP[asset.stopId] ?? 'images/stop-grand-hall-ramses.png';
  const photoMat = new THREE.MeshBasicMaterial({ color: 0x263452 });
  const tex = loader.load(
    `${baseUrl}${photoRel}`,
    (loadedTex) => {
      loadedTex.colorSpace = THREE.SRGBColorSpace;
      loadedTex.anisotropy = 8;
      photoMat.color.setHex(0xffffff);
      photoMat.map = loadedTex;
      photoMat.needsUpdate = true;
    },
    undefined,
    () => {
      // Offline/uncached texture fallback: keep clean slate backing without crashing
    }
  );
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const frontPhoto = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat);
  frontPhoto.position.z = 0.09;
  panel.add(frontPhoto);

  const backPhoto = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat);
  backPhoto.rotation.y = Math.PI;
  backPhoto.position.z = -0.09;
  panel.add(backPhoto);

  root.add(panel);

  root.position.set(asset.pos.x, asset.pos.y, asset.pos.z);
  root.userData.stopId = asset.stopId;
  root.traverse((child) => {
    child.userData.stopId = asset.stopId;
  });

  return { root, panel };
}

/** Build the warm-limestone architectural GEM campus with the real GEM masterplan on L1 */
function buildMuseumArchitecture(
  loader: THREE.TextureLoader,
  baseUrl: string
): { l1Group: THREE.Group; l2Group: THREE.Group; horizonGroup: THREE.Group } {
  const l1Group = new THREE.Group();
  const l2Group = new THREE.Group();
  const horizonGroup = new THREE.Group();

  const floorMat = new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.9, metalness: 0.02 });
  const courtyardMat = new THREE.MeshStandardMaterial({ color: 0xede3d2, roughness: 0.92 });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xdccbb0,
    roughness: 0.82,
    transparent: true,
    opacity: 0.35,
  });
  const upperDeckMat = new THREE.MeshStandardMaterial({
    color: 0xf5efe3,
    roughness: 0.85,
    transparent: true,
    opacity: 0.86,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb88f46, roughness: 0.35, metalness: 0.6 });
  const elevatorMat = new THREE.MeshStandardMaterial({
    color: 0x2b7a78,
    roughness: 0.2,
    metalness: 0.25,
    transparent: true,
    opacity: 0.45,
  });

  // Ground Level (L1) architectural limestone slab
  const groundSlab = new THREE.Mesh(new THREE.BoxGeometry(64, 0.4, 54), courtyardMat);
  groundSlab.position.set(4, -0.22, 2);
  groundSlab.receiveShadow = true;
  l1Group.add(groundSlab);

  // Official GEM Master Site Plan subtly etched onto the 3D limestone floor
  const planMat = new THREE.MeshStandardMaterial({
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.58,
    visible: false,
  });
  const planTex = loader.load(
    `${baseUrl}images/gem-site-plan.png`,
    (loadedTex) => {
      loadedTex.colorSpace = THREE.SRGBColorSpace;
      loadedTex.anisotropy = 8;
      planMat.map = loadedTex;
      planMat.visible = true;
      planMat.needsUpdate = true;
    },
    undefined,
    () => {
      // Keep clean architectural limestone floor if site plan image is unavailable
      planMat.visible = false;
    }
  );
  planTex.colorSpace = THREE.SRGBColorSpace;
  planTex.anisotropy = 8;
  const planPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 50),
    planMat
  );
  planPlane.rotation.x = -Math.PI / 2;
  planPlane.position.set(4, 0.01, 2);
  planPlane.receiveShadow = true;
  l1Group.add(planPlane);

  // Grand Staircase Stepped Ascending Spine (from x=3,y=0 to x=-4,y=6 at z=-2)
  const stepCount = 10;
  for (let i = 0; i < stepCount; i++) {
    const frac = (i + 0.5) / stepCount;
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.52, 5.0), floorMat);
    step.position.set(3 - frac * 7, frac * 6 - 0.25, -2);
    step.receiveShadow = true;
    l1Group.add(step);
  }
  for (const rz of [-4.5, 0.5]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.14, 0.14), bronzeMat);
    rail.position.set(-0.5, 3.55, rz);
    rail.rotation.z = -Math.atan2(6, 7);
    l1Group.add(rail);
  }

  // Panoramic Step-Free Glass Elevator Shaft connecting L1 (4,0,4) <-> L2 (-3,6,4)
  const elevShaft = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.2, 2.2), elevatorMat);
  elevShaft.position.set(0.5, 3.6, 4);
  l1Group.add(elevShaft);
  const elevCap = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.22, 2.5), bronzeMat);
  elevCap.position.set(0.5, 7.25, 4);
  l1Group.add(elevCap);

  // Upper Gallery Level (L2, y = 6) — Museum Building [MU] elevated glass-and-limestone deck
  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(22, 0.3, 30), upperDeckMat);
  upperDeck.position.set(-11, 5.85, 2.5);
  upperDeck.receiveShadow = true;
  l2Group.add(upperDeck);

  // Subtle bronze border trim around L2 deck
  const l2Border = new THREE.Mesh(new THREE.BoxGeometry(22.3, 0.12, 30.3), bronzeMat);
  l2Border.position.set(-11, 5.72, 2.5);
  l2Group.add(l2Border);

  // Low translucent gallery dividers on L2
  const l2Partitions: [number, number, number, number][] = [
    [-11, -12.3, 22, 0.22],
    [-21.8, 2.5, 0.22, 30],
  ];
  for (const [px, pz, pw, pd] of l2Partitions) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(pw, 1.4, pd), wallMat);
    w.position.set(px, 6.7, pz);
    l2Group.add(w);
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
  isEmergencyRoute = false,
  showTraffic = false,
  highlightedStopId = null,
  deferredStopId = null,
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

    const textureLoader = new THREE.TextureLoader();
    const baseUrl = import.meta.env.BASE_URL;
    const { l1Group, l2Group, horizonGroup } = buildMuseumArchitecture(textureLoader, baseUrl);
    scene.add(l1Group, l2Group, horizonGroup);

    // Place all real photographic 3D monument plinths in world space with Visual DNA & selection halos
    const artifactMeshes: THREE.Object3D[] = [];
    const billboardPanels: THREE.Group[] = [];
    const haloMap = new Map<string, THREE.Mesh>();
    const ringGeo = new THREE.RingGeometry(1.65, 2.1, 32);
    ringGeo.rotateX(-Math.PI / 2);

    for (const asset of ASSET_REGISTRY_3D) {
      const { root, panel } = createPhotographicMonument(asset, textureLoader, baseUrl);
      const parentGroup = asset.floor === 'L2' ? l2Group : l1Group;
      parentGroup.add(root);
      artifactMeshes.push(root);
      billboardPanels.push(panel);

      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xd4a438,
        transparent: true,
        opacity: 0.35,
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

      // Smoothly orient photographic monument panels toward the camera on the Y axis so photos stay crisp
      for (const p of billboardPanels) {
        const wp = p.parent?.position;
        if (wp) {
          p.rotation.y = Math.atan2(camera.position.x - wp.x, camera.position.z - wp.z);
        }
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

    // Inner navigation tube (Emerald for Smart Detour / DNA Upgrade, Blue normal, Crimson emergency)
    const isDetourHighlight = Boolean(highlightedStopId);
    const tubeGeo = new THREE.TubeGeometry(curve, segments, 0.26, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: isEmergencyRoute ? 0xdc2626 : isDetourHighlight ? 0x059669 : 0x2563eb,
      emissive: isEmergencyRoute ? 0x991b1b : isDetourHighlight ? 0x047857 : 0x1d4ed8,
      emissiveIntensity: isEmergencyRoute ? 0.55 : isDetourHighlight ? 0.5 : 0.35,
      roughness: 0.3,
    });
    routeGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

    // Directional 3D chevrons positioned along the route
    const chevronGeo = new THREE.ConeGeometry(0.42, 0.9, 4);
    chevronGeo.rotateX(Math.PI / 2);
    const chevronMat = new THREE.MeshBasicMaterial({
      color: isEmergencyRoute ? 0xfca5a5 : isDetourHighlight ? 0x6ee7b7 : 0x93c5fd,
    });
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

    // Highlight active detour / DNA-upgraded node vs deferred queued node
    objs.haloMap.forEach((halo, stopId) => {
      const mat = halo.material as THREE.MeshBasicMaterial;
      if (highlightedStopId && stopId === highlightedStopId) {
        mat.color.setHex(0x10b981);
        mat.opacity = 0.92;
        halo.scale.set(1.38, 1.38, 1.38);
      } else if (deferredStopId && stopId === deferredStopId) {
        mat.color.setHex(0xf59e0b);
        mat.opacity = 0.78;
        halo.scale.set(1.18, 1.18, 1.18);
      }
    });

    // Prominent destination beacon pin at final point
    const dest = curvePts[curvePts.length - 1];
    const pinMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.65, 1.8, 12),
      new THREE.MeshStandardMaterial({
        color: isEmergencyRoute ? 0xdc2626 : isDetourHighlight ? 0x059669 : 0x2563eb,
        emissive: isEmergencyRoute ? 0x991b1b : isDetourHighlight ? 0x047857 : 0x1e40af,
        emissiveIntensity: 0.4,
      })
    );
    pinMesh.rotation.x = Math.PI;
    pinMesh.position.set(dest.x, dest.y + 1.6, dest.z);
    routeGroup.add(pinMesh);
  }, [route, isEmergencyRoute, highlightedStopId, deferredStopId]);

  // Update Floor visibility filter (All / L1 / L2)
  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;
    objs.l1Group.visible = floorFilter === 'all' || floorFilter === 'L1';
    objs.l2Group.visible = floorFilter === 'all' || floorFilter === 'L2';
  }, [floorFilter]);

  // Update Artifact Visual DNA, Smart-City Traffic & Selection Halos
  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs) return;
    const journeySet = new Set(journeyStopIds);
    for (const asset of ASSET_REGISTRY_3D) {
      const halo = objs.haloMap.get(asset.stopId);
      if (!halo) continue;
      const mat = halo.material as THREE.MeshBasicMaterial;
      if (showTraffic) {
        const level = NODE_TRAFFIC[asset.nodeId] ?? 'low';
        mat.color.setHex(level === 'high' ? 0xdc2626 : level === 'moderate' ? 0xd97706 : 0x059669);
        mat.opacity = level === 'high' ? 0.85 : 0.65;
        halo.scale.setScalar(level === 'high' ? 1.45 : 1.2);
        continue;
      }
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
  }, [selectedStopId, journeyStopIds, dnaVector, showTraffic]);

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
