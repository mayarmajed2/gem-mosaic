import type { DnaDimensionKey, DnaVector, JourneyStop } from '@workspace/api-client-react';

export type FloorId = 'L1' | 'L2';
export type FloorFilter = 'all' | FloorId;
export type PlaceCategory = 'artifact' | 'gallery' | 'food' | 'accessibility';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface SpatialNode {
  id: string;
  name: string;
  arabicName: string;
  zone: string;
  floor: FloorId;
  pos: Vec3;
  kind: 'stop' | 'gate' | 'elevator' | 'stairs' | 'facility' | 'junction';
  stopId?: string;
  category: PlaceCategory;
  accessible: boolean;
}

export interface SpatialEdge {
  from: string;
  to: string;
  requiresStairs?: boolean;
  isElevator?: boolean;
}

export type SculpturalArchetype =
  | 'colossus'
  | 'obelisk'
  | 'solar_boat'
  | 'golden_shrine'
  | 'staircase_statues'
  | 'panoramic_portal'
  | 'gallery_pedestal'
  | 'glass_pavilion'
  | 'gardens'
  | 'dining_terrace';

export interface ArtifactAsset3D {
  stopId: string;
  nodeId: string;
  name: string;
  arabicName: string;
  zone: string;
  floor: FloorId;
  pos: Vec3;
  rotationY: number;
  scale: number;
  archetype: SculpturalArchetype;
  category: PlaceCategory;
  primaryDimensions: DnaDimensionKey[];
  /** Transparent Asset Registry fields */
  modelSource: string;
  license: string;
  verificationStatus: 'verified_zone_representative_3d' | 'demonstration_representative_3d';
  isAuthenticScan: false;
  reconstructionNote: string;
}

export type ManeuverType =
  | 'straight'
  | 'left'
  | 'right'
  | 'elevator_up'
  | 'elevator_down'
  | 'stairs_up'
  | 'stairs_down'
  | 'arrive';

export type ManeuverInstructionKey =
  | 'nav3d.maneuver.atDest'
  | 'nav3d.maneuver.start'
  | 'nav3d.maneuver.straight'
  | 'nav3d.maneuver.right'
  | 'nav3d.maneuver.left'
  | 'nav3d.maneuver.elevatorUp'
  | 'nav3d.maneuver.elevatorDown'
  | 'nav3d.maneuver.stairsUp'
  | 'nav3d.maneuver.stairsDown'
  | 'nav3d.maneuver.arrive';

export interface TurnManeuver {
  id: string;
  type: ManeuverType;
  instruction: string;
  instructionKey: ManeuverInstructionKey;
  fromName?: string;
  fromArabicName?: string;
  toName: string;
  toArabicName: string;
  landmark: string;
  distanceMeters: number;
  floor: FloorId;
  targetFloor?: FloorId;
  nodeId: string;
  progressStart: number;
  progressEnd: number;
}

export interface ComputedSpatialRoute {
  nodeIds: string[];
  points: Vec3[];
  totalMeters: number;
  estimatedWalkMinutes: number;
  usesElevator: boolean;
  usesStairs: boolean;
  maneuvers: TurnManeuver[];
  accessibilityNote: string;
}

/**
 * 1 Three.js world unit ≈ 2 meters.
 * Ground Level (L1): y = 0 | Upper Gallery Level (L2): y = 6.
 * Orientation: +X = East (Entrance Courtyard / Gates), -X = West (Khufu's Boats / Gardens),
 * +Z = South (Giza Pyramids Horizon / Fine Dining), -Z = North (Glass Court / CCB).
 * Grounded in GEM_Layout_+_Access_1796851156237.pdf.
 */
export const SPATIAL_NODES: SpatialNode[] = [
  // Ground Level (L1) — Entry, Atrium, Commercial, Boats, Gardens, Dining, Conservation
  { id: 'gate-entry', name: 'Main Entrance & Ticketing Plaza', arabicName: 'بوابة الدخول وساحة التذاكر', zone: 'Entrance Courtyard', floor: 'L1', pos: { x: 28, y: 0, z: -12 }, kind: 'gate', category: 'accessibility', accessible: true },
  { id: 'hanging-obelisk', name: 'The Hanging Obelisk', arabicName: 'المسلة المعلقة', zone: 'Entrance Courtyard', floor: 'L1', pos: { x: 21, y: 0, z: -4 }, kind: 'stop', stopId: 'hanging-obelisk', category: 'artifact', accessible: true },
  { id: 'grand-hall-ramses', name: 'Grand Hall & Colossus of Ramesses II', arabicName: 'البهو العظيم وتمثال رمسيس الثاني', zone: 'Grand Hall', floor: 'L1', pos: { x: 10, y: 0, z: -4 }, kind: 'stop', stopId: 'grand-hall-ramses', category: 'artifact', accessible: true },
  { id: 'atrium-north', name: 'Grand Hall North Passage', arabicName: 'الممر الشمالي للبهو', zone: 'Grand Hall', floor: 'L1', pos: { x: 8, y: 0, z: -11 }, kind: 'junction', category: 'gallery', accessible: true },
  { id: 'glass-court-bazaar', name: 'Glass Court & Cultural Commercial Atrium', arabicName: 'البهو الزجاجي والمنطقة الثقافية', zone: 'Cultural Commercial Building [CCB]', floor: 'L1', pos: { x: 2, y: 0, z: -16 }, kind: 'stop', stopId: 'glass-court-bazaar', category: 'food', accessible: true },
  { id: 'hololens-immersion', name: 'HoloLens Mixed-Reality Studio', arabicName: 'تجربة الواقع المختلط (هولولينز)', zone: 'Cultural Commercial Building [CCB]', floor: 'L1', pos: { x: 13, y: 0, z: -16 }, kind: 'stop', stopId: 'hololens-immersion', category: 'gallery', accessible: true },
  { id: 'west-walkway', name: 'West Shaded Courtyard Spine', arabicName: 'الممشى الغربي المظلل', zone: 'Museum Courtyard', floor: 'L1', pos: { x: -8, y: 0, z: -14 }, kind: 'junction', category: 'gallery', accessible: true },
  { id: 'khufu-boats-museum', name: "Khufu's Boats Museum", arabicName: 'متحف مراكب خوفو', zone: "Khufu's Boats Museum", floor: 'L1', pos: { x: -17, y: 0, z: -14 }, kind: 'stop', stopId: 'khufu-boats-museum', category: 'artifact', accessible: true },
  { id: 'west-gardens-junction', name: 'West Park Promenade', arabicName: 'ممشى الحدائق الغربي', zone: "Children's Park", floor: 'L1', pos: { x: -12, y: 0, z: 2 }, kind: 'junction', category: 'gallery', accessible: true },
  { id: 'children-museum', name: "GEM Children's Museum & Park", arabicName: 'متحف وحديقة الأطفال', zone: "Children's Park", floor: 'L1', pos: { x: -17, y: 0, z: 4 }, kind: 'stop', stopId: 'children-museum', category: 'gallery', accessible: true },
  { id: 'land-of-egypt-gardens', name: 'Land of Egypt Gardens', arabicName: 'حدائق أرض مصر', zone: 'Land of Egypt Gardens', floor: 'L1', pos: { x: -19, y: 0, z: 14 }, kind: 'stop', stopId: 'land-of-egypt-gardens', category: 'gallery', accessible: true },
  { id: 'conservation-center-overlook', name: 'Conservation Science Showcase', arabicName: 'مركز ترميم الآثار', zone: 'Conservation Center', floor: 'L1', pos: { x: -10, y: 0, z: 21 }, kind: 'stop', stopId: 'conservation-center-overlook', category: 'gallery', accessible: true },
  { id: 'south-terrace', name: 'Southern Giza Terrace', arabicName: 'الشرفة الجنوبية', zone: 'Fine Dining', floor: 'L1', pos: { x: 4, y: 0, z: 14 }, kind: 'junction', category: 'food', accessible: true },
  { id: 'fine-dining-terrace', name: 'Fine Dining & Pyramid View Terrace', arabicName: 'المطاعم المطلة على الأهرامات', zone: 'Fine Dining', floor: 'L1', pos: { x: 11, y: 0, z: 19 }, kind: 'stop', stopId: 'fine-dining-terrace', category: 'food', accessible: true },

  // Vertical Connectors (L1 <-> L2)
  { id: 'staircase-base', name: 'Grand Staircase Base (Travelators)', arabicName: 'بداية الدرج العظيم', zone: 'Museum Building [MU]', floor: 'L1', pos: { x: 3, y: 0, z: -2 }, kind: 'stairs', category: 'gallery', accessible: false },
  { id: 'elevator-l1', name: 'Panoramic Elevators (Ground Level)', arabicName: 'المصاعد البانورامية (الدور الأرضي)', zone: 'Grand Hall', floor: 'L1', pos: { x: 4, y: 0, z: 4 }, kind: 'elevator', category: 'accessibility', accessible: true },
  { id: 'elevator-l2', name: 'Panoramic Elevators (Upper Level)', arabicName: 'المصاعد البانورامية (الدور العلوي)', zone: 'Museum Building [MU]', floor: 'L2', pos: { x: -3, y: 6, z: 4 }, kind: 'elevator', category: 'accessibility', accessible: true },

  // Facilities on L1 & L2
  { id: 'restroom-l1', name: 'Grand Hall Restrooms & Accessible WC', arabicName: 'دورات المياه (الدور الأرضي)', zone: 'Grand Hall', floor: 'L1', pos: { x: 14, y: 0, z: 4 }, kind: 'facility', category: 'accessibility', accessible: true },
  { id: 'seating-l1', name: 'Glass Court Shaded Rest Seating', arabicName: 'مقاعد استراحة البهو الزجاجي', zone: 'Glass Court', floor: 'L1', pos: { x: 6, y: 0, z: -15 }, kind: 'facility', category: 'accessibility', accessible: true },
  { id: 'restroom-l2', name: 'Upper Galleries Restrooms', arabicName: 'دورات المياه (الدور العلوي)', zone: 'Museum Building [MU]', floor: 'L2', pos: { x: -19, y: 6, z: 1 }, kind: 'facility', category: 'accessibility', accessible: true },

  // Emergency & Crisis Protocol Nodes (Step-Free Safe Exits, First-Aid & Assembly Point — Simulated GIS Demo)
  { id: 'emergency-exit-east', name: 'Emergency Safe Exit (East Plaza)', arabicName: 'مخرج الطوارئ الآمن (الساحة الشرقية)', zone: 'Entrance Courtyard', floor: 'L1', pos: { x: 26, y: 0, z: 2 }, kind: 'gate', category: 'accessibility', accessible: true },
  { id: 'emergency-exit-west', name: 'Emergency Safe Exit (West Gardens)', arabicName: 'مخرج الطوارئ الآمن (الحدائق الغربية)', zone: 'Land of Egypt Gardens', floor: 'L1', pos: { x: -23, y: 0, z: 8 }, kind: 'gate', category: 'accessibility', accessible: true },
  { id: 'first-aid-station', name: 'First-Aid & Medical Assist Station', arabicName: 'نقطة الإسعافات الأولية والرعاية الطبية', zone: 'Grand Hall South', floor: 'L1', pos: { x: 12, y: 0, z: 10 }, kind: 'facility', category: 'accessibility', accessible: true },
  { id: 'family-assembly-plaza', name: 'Family Assembly Point (Open Courtyard)', arabicName: 'نقطة تجمع العائلات الآمنة', zone: 'Entrance Courtyard', floor: 'L1', pos: { x: 22, y: 0, z: -12 }, kind: 'gate', category: 'accessibility', accessible: true },

  // Upper Gallery Level (L2, y = 6) — Grand Staircase Summit, 12 Main Galleries, Tutankhamun, Pyramids Overlook
  { id: 'grand-staircase', name: 'The Grand Staircase', arabicName: 'الدرج العظيم', zone: 'Museum Building [MU]', floor: 'L2', pos: { x: -4, y: 6, z: -2 }, kind: 'stop', stopId: 'grand-staircase', category: 'artifact', accessible: true },
  { id: 'upper-spine', name: 'Upper Gallery Central Concourse', arabicName: 'الممر الرئيسي للقاعات العلوية', zone: 'Museum Building [MU]', floor: 'L2', pos: { x: -8, y: 6, z: 2 }, kind: 'junction', category: 'gallery', accessible: true },
  { id: 'giza-panoramic-window', name: 'Pyramids Panoramic Overlook', arabicName: 'إطلالة الأهرامات البانورامية', zone: 'Museum Building [MU]', floor: 'L2', pos: { x: -3, y: 6, z: 12 }, kind: 'stop', stopId: 'giza-panoramic-window', category: 'gallery', accessible: true },
  { id: 'tutankhamun-galleries', name: 'Tutankhamun Galleries', arabicName: 'قاعات توت عنخ آمون', zone: 'Museum Building [MU]', floor: 'L2', pos: { x: -14, y: 6, z: 8 }, kind: 'stop', stopId: 'tutankhamun-galleries', category: 'artifact', accessible: true },
  { id: 'royal-regalia-treasury', name: 'Royal Craft & Ceremonial Treasury', arabicName: 'كنوز الملكية والحرف الملكية', zone: 'Museum Building [MU] — Kingship Galleries', floor: 'L2', pos: { x: -10, y: 6, z: 14 }, kind: 'stop', stopId: 'royal-regalia-treasury', category: 'artifact', accessible: true },
  { id: 'daily-life-ostraca', name: 'Voices of the Artisans & Daily Life', arabicName: 'حكايات الحرفيين والحياة اليومية', zone: 'Museum Building [MU] — Society Galleries', floor: 'L2', pos: { x: -15, y: 6, z: -4 }, kind: 'stop', stopId: 'daily-life-ostraca', category: 'artifact', accessible: true },
  { id: 'senet-afterlife-mysteries', name: 'Games of Eternity & Sacred Amulets', arabicName: 'ألعاب الخلود والتمائم المقدسة', zone: 'Museum Building [MU] — Beliefs Galleries', floor: 'L2', pos: { x: -9, y: 6, z: -9 }, kind: 'stop', stopId: 'senet-afterlife-mysteries', category: 'artifact', accessible: true },
];

export const SPATIAL_EDGES: SpatialEdge[] = [
  // L1 Entry -> Courtyard -> Grand Hall
  { from: 'gate-entry', to: 'hanging-obelisk' },
  { from: 'hanging-obelisk', to: 'grand-hall-ramses' },
  { from: 'grand-hall-ramses', to: 'staircase-base' },
  { from: 'grand-hall-ramses', to: 'elevator-l1' },
  { from: 'grand-hall-ramses', to: 'restroom-l1' },
  { from: 'grand-hall-ramses', to: 'atrium-north' },
  { from: 'grand-hall-ramses', to: 'south-terrace' },
  { from: 'staircase-base', to: 'elevator-l1' },
  { from: 'elevator-l1', to: 'south-terrace' },

  // L1 Commercial / Glass Court / HoloLens / Khufu's Boats
  { from: 'atrium-north', to: 'seating-l1' },
  { from: 'atrium-north', to: 'hololens-immersion' },
  { from: 'atrium-north', to: 'glass-court-bazaar' },
  { from: 'seating-l1', to: 'glass-court-bazaar' },
  { from: 'hololens-immersion', to: 'glass-court-bazaar' },
  { from: 'glass-court-bazaar', to: 'west-walkway' },
  { from: 'west-walkway', to: 'khufu-boats-museum' },

  // L1 West Gardens / Children's Museum / Conservation / Fine Dining
  { from: 'west-walkway', to: 'west-gardens-junction' },
  { from: 'elevator-l1', to: 'west-gardens-junction' },
  { from: 'west-gardens-junction', to: 'children-museum' },
  { from: 'children-museum', to: 'land-of-egypt-gardens' },
  { from: 'land-of-egypt-gardens', to: 'conservation-center-overlook' },
  { from: 'conservation-center-overlook', to: 'south-terrace' },
  { from: 'south-terrace', to: 'fine-dining-terrace' },

  // Vertical Transitions L1 <-> L2
  { from: 'staircase-base', to: 'grand-staircase', requiresStairs: true },
  { from: 'elevator-l1', to: 'elevator-l2', isElevator: true },

  // L2 Upper Galleries Network
  { from: 'grand-staircase', to: 'upper-spine' },
  { from: 'grand-staircase', to: 'elevator-l2' },
  { from: 'elevator-l2', to: 'upper-spine' },
  { from: 'elevator-l2', to: 'giza-panoramic-window' },
  { from: 'upper-spine', to: 'giza-panoramic-window' },
  { from: 'upper-spine', to: 'tutankhamun-galleries' },
  { from: 'upper-spine', to: 'daily-life-ostraca' },
  { from: 'upper-spine', to: 'senet-afterlife-mysteries' },
  { from: 'tutankhamun-galleries', to: 'royal-regalia-treasury' },
  { from: 'tutankhamun-galleries', to: 'daily-life-ostraca' },
  { from: 'tutankhamun-galleries', to: 'restroom-l2' },
  { from: 'daily-life-ostraca', to: 'restroom-l2' },
  { from: 'daily-life-ostraca', to: 'senet-afterlife-mysteries' },
  // Emergency & Medical Step-Free Connections
  { from: 'hanging-obelisk', to: 'emergency-exit-east' },
  { from: 'restroom-l1', to: 'emergency-exit-east' },
  { from: 'gate-entry', to: 'family-assembly-plaza' },
  { from: 'hanging-obelisk', to: 'family-assembly-plaza' },
  { from: 'restroom-l1', to: 'first-aid-station' },
  { from: 'south-terrace', to: 'first-aid-station' },
  { from: 'fine-dining-terrace', to: 'first-aid-station' },
  { from: 'children-museum', to: 'emergency-exit-west' },
  { from: 'land-of-egypt-gardens', to: 'emergency-exit-west' },
];

export const NODE_MAP = new Map<string, SpatialNode>(SPATIAL_NODES.map((n) => [n.id, n]));

/**
 * Transparent 3D Asset Registry.
 * Every 3D sculpture is explicitly labeled as an optimized representative 3D reconstruction
 * positioned in verified GEM campus zones (not an archaeological photogrammetry scan).
 */
export const ASSET_REGISTRY_3D: ArtifactAsset3D[] = [
  {
    stopId: 'hanging-obelisk',
    nodeId: 'hanging-obelisk',
    name: 'The Hanging Obelisk',
    arabicName: 'المسلة المعلقة',
    zone: 'Entrance Courtyard',
    floor: 'L1',
    pos: { x: 21, y: 0, z: -4 },
    rotationY: 0,
    scale: 1,
    archetype: 'obelisk',
    category: 'artifact',
    primaryDimensions: ['monumentality', 'engineeringInnovation'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'verified_zone_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D architectural sculpture placed in the verified Entrance Courtyard zone.',
  },
  {
    stopId: 'grand-hall-ramses',
    nodeId: 'grand-hall-ramses',
    name: 'Colossus of Ramesses II',
    arabicName: 'تمثال رمسيس الثاني',
    zone: 'Grand Hall',
    floor: 'L1',
    pos: { x: 10, y: 0, z: -4 },
    rotationY: Math.PI / 2,
    scale: 1.15,
    archetype: 'colossus',
    category: 'artifact',
    primaryDimensions: ['monumentality', 'powerRoyalty'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'verified_zone_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D sculptural reconstruction of the 11m granite colossus in the verified Grand Hall.',
  },
  {
    stopId: 'grand-staircase',
    nodeId: 'grand-staircase',
    name: 'The Grand Staircase Statues',
    arabicName: 'تماثيل الدرج العظيم',
    zone: 'Museum Building [MU]',
    floor: 'L2',
    pos: { x: -4, y: 6, z: -2 },
    rotationY: Math.PI / 2,
    scale: 1,
    archetype: 'staircase_statues',
    category: 'artifact',
    primaryDimensions: ['monumentality', 'powerRoyalty', 'engineeringInnovation'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'verified_zone_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D royal sculpture sequence ascending the verified Grand Staircase spine.',
  },
  {
    stopId: 'giza-panoramic-window',
    nodeId: 'giza-panoramic-window',
    name: 'Pyramids Panoramic Overlook',
    arabicName: 'إطلالة الأهرامات البانورامية',
    zone: 'Museum Building [MU]',
    floor: 'L2',
    pos: { x: -3, y: 6, z: 12 },
    rotationY: 0,
    scale: 1,
    archetype: 'panoramic_portal',
    category: 'gallery',
    primaryDimensions: ['monumentality', 'engineeringInnovation'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'verified_zone_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D viewing portal aligned toward the Giza Pyramids horizon.',
  },
  {
    stopId: 'tutankhamun-galleries',
    nodeId: 'tutankhamun-galleries',
    name: 'Tutankhamun Golden Shrine',
    arabicName: 'قاعات توت عنخ آمون',
    zone: 'Museum Building [MU]',
    floor: 'L2',
    pos: { x: -14, y: 6, z: 8 },
    rotationY: 0,
    scale: 1.05,
    archetype: 'golden_shrine',
    category: 'artifact',
    primaryDimensions: ['artisticDetail', 'mystery', 'powerRoyalty'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'verified_zone_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D gilded shrine sculpture inside the verified Upper Gallery Tutankhamun Wing.',
  },
  {
    stopId: 'khufu-boats-museum',
    nodeId: 'khufu-boats-museum',
    name: "Khufu's Solar Boat",
    arabicName: 'مركب خوفو الشمسي',
    zone: "Khufu's Boats Museum",
    floor: 'L1',
    pos: { x: -17, y: 0, z: -14 },
    rotationY: 0.2,
    scale: 1.1,
    archetype: 'solar_boat',
    category: 'artifact',
    primaryDimensions: ['engineeringInnovation', 'mystery', 'monumentality'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'verified_zone_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D cedar royal barque inside the verified Khufu Boats West Pavilion.',
  },
  {
    stopId: 'daily-life-ostraca',
    nodeId: 'daily-life-ostraca',
    name: 'Voices of the Artisans',
    arabicName: 'حكايات الحرفيين والحياة اليومية',
    zone: 'Society Galleries [MU]',
    floor: 'L2',
    pos: { x: -15, y: 6, z: -4 },
    rotationY: 0,
    scale: 0.95,
    archetype: 'gallery_pedestal',
    category: 'artifact',
    primaryDimensions: ['humanStories', 'artisticDetail'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'demonstration_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D museum display vitrine inside the 12 Main Galleries (Society theme).',
  },
  {
    stopId: 'senet-afterlife-mysteries',
    nodeId: 'senet-afterlife-mysteries',
    name: 'Games of Eternity & Amulets',
    arabicName: 'ألعاب الخلود والتمائم المقدسة',
    zone: 'Beliefs Galleries [MU]',
    floor: 'L2',
    pos: { x: -9, y: 6, z: -9 },
    rotationY: 0.4,
    scale: 0.95,
    archetype: 'gallery_pedestal',
    category: 'artifact',
    primaryDimensions: ['mystery', 'humanStories'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'demonstration_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D museum vitrine inside the 12 Main Galleries (Beliefs theme).',
  },
  {
    stopId: 'royal-regalia-treasury',
    nodeId: 'royal-regalia-treasury',
    name: 'Royal Craft & Treasury',
    arabicName: 'كنوز الملكية والحرف الملكية',
    zone: 'Kingship Galleries [MU]',
    floor: 'L2',
    pos: { x: -10, y: 6, z: 14 },
    rotationY: -0.3,
    scale: 0.95,
    archetype: 'golden_shrine',
    category: 'artifact',
    primaryDimensions: ['artisticDetail', 'powerRoyalty'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'demonstration_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D ceremonial display inside the 12 Main Galleries (Kingship theme).',
  },
  {
    stopId: 'glass-court-bazaar',
    nodeId: 'glass-court-bazaar',
    name: 'Glass Court & CCB Atrium',
    arabicName: 'البهو الزجاجي والمنطقة الثقافية',
    zone: 'Cultural Commercial Building [CCB]',
    floor: 'L1',
    pos: { x: 2, y: 0, z: -16 },
    rotationY: 0,
    scale: 1,
    archetype: 'glass_pavilion',
    category: 'food',
    primaryDimensions: ['humanStories', 'artisticDetail'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'verified_zone_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D glass pavilion marking the verified CCB & Glass Court.',
  },
  {
    stopId: 'hololens-immersion',
    nodeId: 'hololens-immersion',
    name: 'HoloLens Immersion Studio',
    arabicName: 'تجربة الواقع المختلط',
    zone: 'Cultural Commercial Building [CCB]',
    floor: 'L1',
    pos: { x: 13, y: 0, z: -16 },
    rotationY: 0,
    scale: 0.9,
    archetype: 'glass_pavilion',
    category: 'gallery',
    primaryDimensions: ['engineeringInnovation', 'mystery'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'verified_zone_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D mixed-reality pavilion inside the verified CCB zone.',
  },
  {
    stopId: 'children-museum',
    nodeId: 'children-museum',
    name: "GEM Children's Museum",
    arabicName: 'متحف وحديقة الأطفال',
    zone: "Children's Park",
    floor: 'L1',
    pos: { x: -17, y: 0, z: 4 },
    rotationY: 0,
    scale: 0.95,
    archetype: 'gardens',
    category: 'gallery',
    primaryDimensions: ['humanStories', 'engineeringInnovation'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'verified_zone_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D learning pavilion in the verified Children Park zone.',
  },
  {
    stopId: 'land-of-egypt-gardens',
    nodeId: 'land-of-egypt-gardens',
    name: 'Land of Egypt Gardens',
    arabicName: 'حدائق أرض مصر',
    zone: 'Land of Egypt Gardens',
    floor: 'L1',
    pos: { x: -19, y: 0, z: 14 },
    rotationY: 0,
    scale: 1,
    archetype: 'gardens',
    category: 'gallery',
    primaryDimensions: ['humanStories', 'artisticDetail'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'verified_zone_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D landscaped botanical court in the verified Gardens zone.',
  },
  {
    stopId: 'conservation-center-overlook',
    nodeId: 'conservation-center-overlook',
    name: 'Conservation Science Showcase',
    arabicName: 'مركز ترميم الآثار',
    zone: 'Conservation Center',
    floor: 'L1',
    pos: { x: -10, y: 0, z: 21 },
    rotationY: 0,
    scale: 0.95,
    archetype: 'glass_pavilion',
    category: 'gallery',
    primaryDimensions: ['engineeringInnovation', 'artisticDetail'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'demonstration_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D lab overlook positioned in the verified Conservation Center wing.',
  },
  {
    stopId: 'fine-dining-terrace',
    nodeId: 'fine-dining-terrace',
    name: 'Fine Dining Terrace',
    arabicName: 'المطاعم المطلة على الأهرامات',
    zone: 'Fine Dining',
    floor: 'L1',
    pos: { x: 11, y: 0, z: 19 },
    rotationY: 0,
    scale: 1,
    archetype: 'dining_terrace',
    category: 'food',
    primaryDimensions: ['humanStories', 'monumentality'],
    modelSource: 'GEM Mosaic Procedural Three.js Geometry',
    license: 'MIT / Project Original',
    verificationStatus: 'verified_zone_representative_3d',
    isAuthenticScan: false,
    reconstructionNote: 'Representative 3D dining terrace on the verified Gate 7 southern overlook.',
  },
];

export const ASSET_BY_STOP = new Map<string, ArtifactAsset3D>(
  ASSET_REGISTRY_3D.map((a) => [a.stopId, a])
);

function dist3(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/**
 * Shortest-path Dijkstra over the real walkable multi-floor GEM graph.
 * Strictly honors step-free / wheelchair accessibility constraints.
 */
export function computeSpatialRoute(
  fromNodeId: string,
  toNodeId: string,
  options: { avoidStairs?: boolean; wheelchairFriendly?: boolean } = {}
): ComputedSpatialRoute {
  const stepFree = Boolean(options.avoidStairs || options.wheelchairFriendly);
  const startNode = NODE_MAP.get(fromNodeId) ?? NODE_MAP.get('gate-entry')!;
  const endNode = NODE_MAP.get(toNodeId) ?? NODE_MAP.get('grand-hall-ramses')!;

  if (startNode.id === endNode.id) {
    return {
      nodeIds: [startNode.id],
      points: [startNode.pos],
      totalMeters: 0,
      estimatedWalkMinutes: 0,
      usesElevator: false,
      usesStairs: false,
      maneuvers: [
        {
          id: 'm-arrive',
          type: 'arrive',
          instruction: `You are at ${endNode.name}.`,
          instructionKey: 'nav3d.maneuver.atDest',
          toName: endNode.name,
          toArabicName: endNode.arabicName,
          landmark: endNode.name,
          distanceMeters: 0,
          floor: endNode.floor,
          nodeId: endNode.id,
          progressStart: 0,
          progressEnd: 1,
        },
      ],
      accessibilityNote: stepFree
        ? 'Step-free route verified via panoramic elevators.'
        : 'Direct pedestrian route along verified GEM walkways.',
    };
  }

  // Build adjacency list respecting accessibility constraints
  const adj = new Map<string, { to: string; weight: number; edge: SpatialEdge }[]>();
  for (const n of SPATIAL_NODES) adj.set(n.id, []);
  for (const edge of SPATIAL_EDGES) {
    if (stepFree && edge.requiresStairs) continue;
    const a = NODE_MAP.get(edge.from);
    const b = NODE_MAP.get(edge.to);
    if (!a || !b) continue;
    if (
      stepFree &&
      ((!a.accessible && a.id !== startNode.id && a.id !== endNode.id) ||
        (!b.accessible && b.id !== startNode.id && b.id !== endNode.id))
    ) {
      continue;
    }
    const baseDist = dist3(a.pos, b.pos);
    // Slight preference for elevators when step-free, or slight vertical cost otherwise
    const weight = edge.isElevator ? baseDist * (stepFree ? 1.0 : 1.35) : baseDist;
    adj.get(edge.from)!.push({ to: edge.to, weight, edge });
    adj.get(edge.to)!.push({ to: edge.from, weight, edge });
  }

  // Dijkstra
  const dist = new Map<string, number>();
  const prev = new Map<string, { id: string; edge: SpatialEdge } | null>();
  const visited = new Set<string>();
  for (const n of SPATIAL_NODES) dist.set(n.id, Infinity);
  dist.set(startNode.id, 0);

  while (visited.size < SPATIAL_NODES.length) {
    let bestId: string | null = null;
    let bestD = Infinity;
    for (const [id, d] of dist.entries()) {
      if (!visited.has(id) && d < bestD) {
        bestD = d;
        bestId = id;
      }
    }
    if (!bestId || bestId === endNode.id) break;
    visited.add(bestId);
    for (const nb of adj.get(bestId) ?? []) {
      if (visited.has(nb.to)) continue;
      const cand = bestD + nb.weight;
      if (cand < (dist.get(nb.to) ?? Infinity)) {
        dist.set(nb.to, cand);
        prev.set(nb.to, { id: bestId, edge: nb.edge });
      }
    }
  }

  // Reconstruct node sequence
  const nodeIds: string[] = [];
  const edgesUsed: SpatialEdge[] = [];
  let cur: string | undefined = endNode.id;
  while (cur) {
    nodeIds.unshift(cur);
    const p = prev.get(cur);
    if (!p) break;
    edgesUsed.unshift(p.edge);
    cur = p.id;
  }

  if (nodeIds[0] !== startNode.id) {
    // Fallback direct segment if disconnected
    nodeIds.splice(0, nodeIds.length, startNode.id, endNode.id);
  }

  const points = nodeIds.map((id) => NODE_MAP.get(id)!.pos);
  const segMeters: number[] = [];
  let totalMeters = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const m = Math.max(8, Math.round(dist3(points[i], points[i + 1]) * 2.4));
    segMeters.push(m);
    totalMeters += m;
  }

  const usesElevator = edgesUsed.some((e) => e.isElevator);
  const usesStairs = edgesUsed.some((e) => e.requiresStairs);
  const maneuvers: TurnManeuver[] = [];

  let accum = 0;
  for (let i = 0; i < nodeIds.length - 1; i++) {
    const a = NODE_MAP.get(nodeIds[i])!;
    const b = NODE_MAP.get(nodeIds[i + 1])!;
    const m = segMeters[i] ?? 12;
    const pStart = totalMeters > 0 ? accum / totalMeters : 0;
    accum += m;
    const pEnd = totalMeters > 0 ? accum / totalMeters : 1;

    let type: ManeuverType = 'straight';
    let instruction = `Continue toward ${b.name}.`;
    let instructionKey: ManeuverInstructionKey = 'nav3d.maneuver.start';

    if (a.floor !== b.floor) {
      const goingUp = b.floor === 'L2';
      const segEdge = edgesUsed[i];
      if (segEdge?.isElevator || (usesElevator && (a.kind === 'elevator' || b.kind === 'elevator'))) {
        type = goingUp ? 'elevator_up' : 'elevator_down';
        instructionKey = goingUp ? 'nav3d.maneuver.elevatorUp' : 'nav3d.maneuver.elevatorDown';
        instruction = goingUp
          ? 'Take the panoramic elevator up to Level 2 (Upper Galleries).'
          : 'Take the panoramic elevator down to Level 1 (Ground Level).';
      } else {
        type = goingUp ? 'stairs_up' : 'stairs_down';
        instructionKey = goingUp ? 'nav3d.maneuver.stairsUp' : 'nav3d.maneuver.stairsDown';
        instruction = goingUp
          ? 'Ascend the Grand Staircase to Level 2 (Upper Galleries).'
          : 'Descend the Grand Staircase to Level 1 (Ground Level).';
      }
    } else if (i > 0) {
      const prevPt = points[i - 1];
      const v1x = a.pos.x - prevPt.x;
      const v1z = a.pos.z - prevPt.z;
      const v2x = b.pos.x - a.pos.x;
      const v2z = b.pos.z - a.pos.z;
      const cross = v1x * v2z - v1z * v2x;
      const dot = v1x * v2x + v1z * v2z;
      const mag = Math.hypot(v1x, v1z) * Math.hypot(v2x, v2z) || 1;
      const cos = dot / mag;
      if (cos < 0.72) {
        if (cross > 0) {
          type = 'right';
          instructionKey = 'nav3d.maneuver.right';
          instruction = `Turn right at ${a.name} toward ${b.name}.`;
        } else {
          type = 'left';
          instructionKey = 'nav3d.maneuver.left';
          instruction = `Turn left at ${a.name} toward ${b.name}.`;
        }
      } else {
        type = 'straight';
        instructionKey = 'nav3d.maneuver.straight';
        instruction = `Continue straight past ${a.name} toward ${b.name}.`;
      }
    } else {
      instructionKey = 'nav3d.maneuver.start';
      instruction = `Walk from ${a.name} toward ${b.name}.`;
    }

    maneuvers.push({
      id: `m-${i}`,
      type,
      instruction,
      instructionKey,
      fromName: a.name,
      fromArabicName: a.arabicName,
      toName: b.name,
      toArabicName: b.arabicName,
      landmark: b.name,
      distanceMeters: m,
      floor: a.floor,
      targetFloor: a.floor !== b.floor ? b.floor : undefined,
      nodeId: b.id,
      progressStart: pStart,
      progressEnd: pEnd,
    });
  }

  maneuvers.push({
    id: 'm-arrive',
    type: 'arrive',
    instruction: `Arrive at ${endNode.name}.`,
    instructionKey: 'nav3d.maneuver.arrive',
    toName: endNode.name,
    toArabicName: endNode.arabicName,
    landmark: endNode.name,
    distanceMeters: 0,
    floor: endNode.floor,
    nodeId: endNode.id,
    progressStart: 0.98,
    progressEnd: 1,
  });

  const estimatedWalkMinutes = Math.max(1, Math.round(totalMeters / (stepFree ? 38 : 48)));

  return {
    nodeIds,
    points,
    totalMeters,
    estimatedWalkMinutes,
    usesElevator,
    usesStairs,
    maneuvers,
    accessibilityNote: stepFree
      ? usesElevator
        ? 'Step-free route active — routed via Grand Hall Panoramic Elevators (0 stairs).'
        : 'Step-free level corridor verified.'
      : usesStairs
        ? 'Includes Grand Staircase travelators (step-free panoramic elevators available beside staircase).'
        : 'Direct level walkway with rest seating along the spine.',
  };
}

/** Sample a 3D world position + Y-axis heading angle along the computed route (t in [0, 1]) */
export function sampleRoute3D(
  points: Vec3[],
  t: number
): { pos: Vec3; headingRad: number } {
  if (points.length === 0) return { pos: { x: 10, y: 0, z: -4 }, headingRad: 0 };
  if (points.length === 1) return { pos: points[0], headingRad: 0 };
  const safeT = Number.isFinite(t) ? t : 0;
  const clamped = Math.max(0, Math.min(1, safeT));
  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const l = dist3(points[i], points[i + 1]);
    segLens.push(l);
    total += l;
  }
  if (total === 0) return { pos: points[0], headingRad: 0 };
  if (clamped >= 1) {
    const last = points[points.length - 1];
    const prev = points[points.length - 2];
    return {
      pos: last,
      headingRad: Math.atan2(last.x - prev.x, last.z - prev.z),
    };
  }
  let target = clamped * total;
  for (let i = 0; i < segLens.length; i++) {
    if (target <= segLens[i] || i === segLens.length - 1) {
      const k = segLens[i] ? Math.max(0, Math.min(1, target / segLens[i])) : 0;
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      return {
        pos: { x: a.x + dx * k, y: a.y + dy * k, z: a.z + dz * k },
        headingRad: Math.atan2(dx, dz),
      };
    }
    target -= segLens[i];
  }
  const last = points[points.length - 1];
  const prev = points[points.length - 2];
  return {
    pos: last,
    headingRad: Math.atan2(last.x - prev.x, last.z - prev.z),
  };
}

/** Score how strongly a 3D artifact aligns with the visitor's evolved Visual DNA */
export function computeArtifactDnaMatch(asset: ArtifactAsset3D, dna?: DnaVector | null): number {
  if (!dna || asset.primaryDimensions.length === 0) return 0.5;
  const sum = asset.primaryDimensions.reduce((acc, k) => acc + (dna[k] ?? 0.5), 0);
  return sum / asset.primaryDimensions.length;
}

/** Resolve the closest valid spatial node for any journey stop */
export function nodeIdForStop(stop: JourneyStop | null | undefined): string {
  if (!stop) return 'grand-hall-ramses';
  if (NODE_MAP.has(stop.stopId)) return stop.stopId;
  return 'grand-hall-ramses';
}

/** Simulated Smart-City Crowd Traffic density per GEM district node */
export type TrafficLevel = 'low' | 'moderate' | 'high';

export const NODE_TRAFFIC: Record<string, TrafficLevel> = {
  'gate-entry': 'moderate',
  'hanging-obelisk': 'moderate',
  'grand-hall-ramses': 'high',
  'grand-staircase': 'high',
  'tutankhamun-galleries': 'high',
  'giza-panoramic-window': 'moderate',
  'royal-regalia-treasury': 'moderate',
  'khufu-boats-museum': 'moderate',
  'glass-court-bazaar': 'moderate',
  'hololens-immersion': 'low',
  'daily-life-ostraca': 'low',
  'senet-afterlife-mysteries': 'low',
  'children-museum': 'moderate',
  'land-of-egypt-gardens': 'low',
  'conservation-center-overlook': 'low',
  'fine-dining-terrace': 'low',
  'emergency-exit-east': 'low',
  'emergency-exit-west': 'low',
  'first-aid-station': 'low',
  'family-assembly-plaza': 'low',
};

export type EmergencyTargetKind = 'exit' | 'medical' | 'assembly';

const EMERGENCY_TARGETS: Record<EmergencyTargetKind, string[]> = {
  exit: ['emergency-exit-east', 'emergency-exit-west'],
  medical: ['first-aid-station'],
  assembly: ['family-assembly-plaza'],
};

/**
 * Emergency & Crisis GIS Routing Protocol:
 * Overrides personalization, finds the nearest step-free Emergency Exit, First-Aid Station,
 * or Family Assembly Point, and prefers low-traffic corridors away from congested zones.
 */
export function computeEmergencySafeRoute(
  fromNodeId: string,
  targetKind: EmergencyTargetKind,
  opts: { avoidStairs?: boolean } = { avoidStairs: true }
): ComputedSpatialRoute {
  const candidates = EMERGENCY_TARGETS[targetKind];
  let bestRoute: ComputedSpatialRoute | null = null;
  let bestScore = Infinity;

  for (const targetId of candidates) {
    const r = computeSpatialRoute(fromNodeId, targetId, {
      avoidStairs: opts.avoidStairs ?? true,
      wheelchairFriendly: opts.avoidStairs ?? true,
    });
    // Penalize routes passing through high-traffic districts
    const congestionPenalty = r.nodeIds.reduce(
      (acc, id) => acc + (NODE_TRAFFIC[id] === 'high' ? 28 : NODE_TRAFFIC[id] === 'moderate' ? 8 : 0),
      0
    );
    const score = r.totalMeters + congestionPenalty;
    if (score < bestScore) {
      bestScore = score;
      bestRoute = r;
    }
  }

  const chosen = bestRoute ?? computeSpatialRoute(fromNodeId, 'emergency-exit-east', { avoidStairs: true, wheelchairFriendly: true });
  return {
    ...chosen,
    accessibilityNote:
      'EMERGENCY SAFE-EXIT PROTOCOL (Simulated GIS): Step-free route prioritizing low-traffic corridors away from congested galleries.',
  };
}

/** Format a turn-by-turn maneuver instruction in the visitor's active language */
export function formatManeuverInstruction(
  maneuver: TurnManeuver,
  isAr: boolean,
  t: (key: string, vars?: Record<string, string | number>) => string
): string {
  const from = isAr
    ? (maneuver.fromArabicName ?? maneuver.fromName ?? '')
    : (maneuver.fromName ?? '');
  const to = isAr ? maneuver.toArabicName : maneuver.toName;
  const formatted = t(maneuver.instructionKey, { from, to });
  return formatted === maneuver.instructionKey ? maneuver.instruction : formatted;
}
