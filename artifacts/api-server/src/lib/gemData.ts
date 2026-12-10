import {
  STOP_ENRICHMENTS,
  LEGACY_RING_BY_STOP,
  LEGACY_PROGRAM_ACTIVITIES,
  type LegacyRing,
  type LegacyProgramActivity,
  type VisitMode,
  type ContentDepthLevel,
  type WalkingPace,
  type RestPreference,
  type StopContentLevels,
  type StopVerificationMetadata,
  type StopRestAndFatigueMetadata,
} from "./stopMetadata";

export {
  VISIT_MODES,
  LEGACY_RING_BY_STOP,
  LEGACY_PROGRAM_ACTIVITIES,
  type LegacyRing,
  type LegacyProgramActivity,
  type VisitMode,
  type ContentDepthLevel,
  type WalkingPace,
  type RestPreference,
  type StopContentLevels,
  type StopVerificationMetadata,
  type StopRestAndFatigueMetadata,
} from "./stopMetadata";

export type DnaDimensionKey =
  | "monumentality"
  | "artisticDetail"
  | "mystery"
  | "humanStories"
  | "powerRoyalty"
  | "engineeringInnovation";

export type DnaVector = Record<DnaDimensionKey, number>;

export const DNA_DIMENSIONS: DnaDimensionKey[] = [
  "monumentality",
  "artisticDetail",
  "mystery",
  "humanStories",
  "powerRoyalty",
  "engineeringInnovation",
];

export const DIMENSION_LABELS: Record<DnaDimensionKey, { en: string; ar: string }> = {
  monumentality: { en: "Monumentality", ar: "الضخامة" },
  artisticDetail: { en: "Artistic Detail", ar: "التفاصيل الفنية" },
  mystery: { en: "Mystery", ar: "الغموض" },
  humanStories: { en: "Human Stories", ar: "الجانب الإنساني" },
  powerRoyalty: { en: "Power & Royalty", ar: "السلطة والملكية" },
  engineeringInnovation: { en: "Engineering & Innovation", ar: "الابتكار الهندسي" },
};

export interface PerspectiveLensData {
  dimension: DnaDimensionKey;
  angleTitle: string;
  story: string;
  deepDive: string;
  audioScript: string;
}

export type FloorId = "L1" | "L2";

export interface MuseumStopData {
  id: string;
  name: string;
  arabicName: string;
  zone: string;
  floorId: FloorId;
  floorLevel: string;
  category: "gallery" | "monument" | "immersive" | "family" | "dining" | "garden" | "architecture";
  isSignature: boolean;
  isHiddenGem: boolean;
  estimatedMinutes: number;
  mapX: number;
  mapY: number;
  imageUrl: string;
  imageAlt: string;
  shortDescription: string;
  childFriendlyStory: string;
  accessibility: {
    wheelchairFriendly: boolean;
    stepFree: boolean;
    seatingAvailable: boolean;
    quietZone: boolean;
    audioAvailable: boolean;
  };
  vector: DnaVector;
  lenses: PerspectiveLensData[];
  lookUp: {
    soloQuestion: string;
    groupQuestion: string;
    visualDetailHint: string;
  };
  wayfindingLandmark: string;
  simulatedCrowdLevel: "low" | "moderate" | "busy";
  dataStatus: "verified_zone" | "demonstration_content";
  contentLevels: StopContentLevels;
  verification: StopVerificationMetadata;
  restAndFatigue: StopRestAndFatigueMetadata;
  thematicTags: string[];
  recommendedVisitModes: VisitMode[];
  legacyRing?: LegacyRing;
}

type RawMuseumStopData = Omit<
  MuseumStopData,
  "contentLevels" | "verification" | "restAndFatigue" | "thematicTags" | "recommendedVisitModes"
>;

function buildLenses(
  stopName: string,
  entries: Record<DnaDimensionKey, { angleTitle: string; story: string; deepDive: string }>
): PerspectiveLensData[] {
  return DNA_DIMENSIONS.map((dimension) => ({
    dimension,
    angleTitle: entries[dimension].angleTitle,
    story: entries[dimension].story,
    deepDive: entries[dimension].deepDive,
    audioScript: `${stopName} — ${entries[dimension].angleTitle}. ${entries[dimension].story} ${entries[dimension].deepDive}`,
  }));
}

const RAW_MUSEUM_STOPS: RawMuseumStopData[] = [
  {
    id: "hanging-obelisk",
    name: "The Hanging Obelisk",
    arabicName: "المسلة المعلقة",
    zone: "Entrance Courtyard",
    floorId: "L1",
    floorLevel: "Plaza Level (Outdoor)",
    category: "monument",
    isSignature: true,
    isHiddenGem: false,
    estimatedMinutes: 12,
    mapX: 60,
    mapY: 48,
    imageUrl: "/images/stop-hanging-obelisk.png",
    imageAlt: "Red granite obelisk suspended on four columns in the GEM Entrance Courtyard",
    shortDescription:
      "The world's first suspended obelisk welcomes visitors in the Entrance Courtyard, revealing the hidden royal cartouche carved beneath its base.",
    childFriendlyStory:
      "Look up underneath this giant pink stone needle! For thousands of years nobody could see the secret signature carved on its bottom—until engineers lifted it into the sky so you can walk right beneath it.",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: false,
      audioAvailable: true,
    },
    vector: {
      monumentality: 0.92,
      artisticDetail: 0.55,
      mystery: 0.72,
      humanStories: 0.35,
      powerRoyalty: 0.88,
      engineeringInnovation: 0.94,
    },
    lenses: buildLenses("The Hanging Obelisk", {
      monumentality: {
        angleTitle: "Weight Suspended in Daylight",
        story:
          "Rising over 16 meters and carved from a single shaft of Aswan red granite, the obelisk transforms the arrival plaza into a vertical threshold between Cairo and antiquity.",
        deepDive:
          "Ancient quarrymen extracted blocks of this scale without iron tools, relying on dolerite pounders and Nile flood barges to travel hundreds of kilometers north.",
      },
      artisticDetail: {
        angleTitle: "The Underside Signature",
        story:
          "Unlike every standing obelisk in the world, its elevated mount exposes the crisp sunken relief of Ramses II's cartouche carved directly on the underside.",
        deepDive:
          "Notice the sharp V-cut edges of the hieroglyphs—designed to catch raking desert light so the inscription stayed legible even at noon.",
      },
      mystery: {
        angleTitle: "A Message Never Meant to Be Seen",
        story:
          "Why carve a king's name on a surface destined to be sealed against stone for eternity? For ancient Egyptians, presence mattered even when hidden from human eyes.",
        deepDive:
          "Inscribed bases acted as eternal ownership seals—declaring the monument's identity to the earth and the gods even if the surface above eroded.",
      },
      humanStories: {
        angleTitle: "Hands Across 3,200 Years",
        story:
          "From Aswan stonecutters who shaped the granite to modern Egyptian structural engineers who suspended it over a glass viewing floor, two eras of craft meet in one frame.",
        deepDive:
          "Every chisel mark on the lower edge records the rhythm of crews working in teams under desert heat.",
      },
      powerRoyalty: {
        angleTitle: "Ramses II's Eternal Claim",
        story:
          "Obelisks were petrified rays of the sun—proclaiming a pharaoh's divine right to rule at the threshold of a temple.",
        deepDive:
          "By anchoring GEM's entrance with Ramses II's granite shaft, the museum echoes the ceremonial approach of New Kingdom sanctuaries.",
      },
      engineeringInnovation: {
        angleTitle: "Cantilevered Heritage",
        story:
          "Suspending a multi-ton fractured granite monument above a walkable glass oculus required precision load distribution and seismic isolation.",
        deepDive:
          "The four-pillar cradle supports the ancient stone without drilling destructive anchors into its historic core, turning structural engineering into a lens.",
      },
    }),
    lookUp: {
      soloQuestion: "Step directly onto the glass viewing area and look straight up: how does seeing the hidden underside change how solid this stone feels?",
      groupQuestion: "Stand beneath the obelisk together—if you could hide one secret message under a building for people 3,000 years from now, what would it say?",
      visualDetailHint: "Look for the oval cartouche ring carved cleanly into the flat bottom face of the granite base.",
    },
    wayfindingLandmark: "Center of the Entrance Courtyard, straight ahead after the Ticketing Building",
    simulatedCrowdLevel: "moderate",
    dataStatus: "verified_zone",
  },
  {
    id: "grand-hall-ramses",
    name: "Grand Hall & Colossus of Ramses II",
    arabicName: "البهو العظيم وتمثال رمسيس الثاني",
    zone: "Grand Hall",
    floorId: "L1",
    floorLevel: "Ground Level (Atrium)",
    category: "monument",
    isSignature: true,
    isHiddenGem: false,
    estimatedMinutes: 20,
    mapX: 52,
    mapY: 42,
    imageUrl: "/images/stop-grand-hall-ramses.png",
    imageAlt: "Colossal red granite statue of Ramses II standing in the sunlit Grand Hall atrium",
    shortDescription:
      "Inside GEM's soaring atrium, the 11-meter red granite colossus of Ramses II greets visitors beneath a perforated stone-and-glass canopy.",
    childFriendlyStory:
      "Meet the tallest greeter in the museum! King Ramses II is as tall as a three-story house and weighs more than 12 elephants—look at his left foot stepping forward to say welcome.",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: false,
      audioAvailable: true,
    },
    vector: {
      monumentality: 0.98,
      artisticDetail: 0.62,
      mystery: 0.45,
      humanStories: 0.58,
      powerRoyalty: 0.97,
      engineeringInnovation: 0.78,
    },
    lenses: buildLenses("Grand Hall & Colossus of Ramses II", {
      monumentality: {
        angleTitle: "Eleven Meters of Presence",
        story:
          "Carved from an 83-ton monolith of red granite, the colossus anchors the vast volume of the Grand Hall so human scale is felt immediately upon entry.",
        deepDive:
          "The atrium roof was designed around the statue—allowing natural daylight to shift across its shoulders from morning to late afternoon.",
      },
      artisticDetail: {
        angleTitle: "Subtle Serenity in Hard Stone",
        story:
          "Despite the unforgiving hardness of granite, the sculptors achieved a calm half-smile, finely incised pleats on the royal kilt, and balanced symmetry across the crown.",
        deepDive:
          "Look closely at the dagger tucked into his belt and the cartouches carved on his shoulders and chest—miniature artistry on a giant canvas.",
      },
      mystery: {
        angleTitle: "The King Who Outlived His Temple",
        story:
          "Discovered lying broken in six pieces at Memphis in 1820, this colossus traveled from ancient temple to Cairo's busiest square before reaching Giza.",
        deepDive:
          "Every relocation raised questions of how a single figure becomes the living emblem of an entire civilization across three millennia.",
      },
      humanStories: {
        angleTitle: "A Father Beside His Stride",
        story:
          "Amid the imperial grandeur, notice the small carved figure beside Ramses's leg—a human reminder that this towering ruler was also a father of dozens of children.",
        deepDive:
          "In 2018, the statue's slow 400-meter final procession into the Grand Hall brought together conservators, engineers, and citizens watching in silence.",
      },
      powerRoyalty: {
        angleTitle: "Architecture of Authority",
        story:
          "Ramses II ruled for 66 years and mastered monumental self-portraiture: one forward stride projecting strength, permanence, and cosmic order (Ma'at).",
        deepDive:
          "The double crown of Upper and Lower Egypt sits high above the atrium floor, asserting unified sovereignty over the Nile Valley.",
      },
      engineeringInnovation: {
        angleTitle: "Passive Desert Climate & Moving 83 Tons",
        story:
          "The Grand Hall's shaded roof filters harsh Giza sunlight while natural airflow cools the space—protecting an 83-ton statue moved inside before the walls closed around it.",
        deepDive:
          "Because the colossus was too heavy for finished gallery floors, it rests on an independent reinforced foundation isolated from the surrounding slab.",
      },
    }),
    lookUp: {
      soloQuestion: "Walk slowly in a full circle around the colossus: from which angle does Ramses feel most approachable rather than intimidating?",
      groupQuestion: "Pick a spot around the statue and point out one detail nobody else noticed—the belt, the crown, the stride, or the light on the stone.",
      visualDetailHint: "Check the right shoulder and belt buckle for Ramses II's carved cartouche and the small figure tucked beside his leg.",
    },
    wayfindingLandmark: "Main entrance atrium immediately inside the Glass Facade",
    simulatedCrowdLevel: "busy",
    dataStatus: "verified_zone",
  },
  {
    id: "grand-staircase",
    name: "The Grand Staircase",
    arabicName: "الدرج العظيم",
    zone: "Museum Building [MU]",
    floorId: "L2",
    floorLevel: "Levels 1–4 (Escalators & Elevators Available)",
    category: "architecture",
    isSignature: true,
    isHiddenGem: false,
    estimatedMinutes: 25,
    mapX: 48,
    mapY: 50,
    imageUrl: "/images/stop-grand-staircase.png",
    imageAlt: "Monumental ascending limestone staircase lined with ancient Egyptian royal statues toward a panoramic window",
    shortDescription:
      "A six-story chronological ascent lined with royal statues, temple gateways, and sarcophagi leading directly toward the panoramic view of the Pyramids.",
    childFriendlyStory:
      "This giant staircase is like a time machine going up! As you ride the escalator or walk up, giant statues of kings and gods line both sides like an honor guard leading to the Pyramids.",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: false,
      audioAvailable: true,
    },
    vector: {
      monumentality: 0.95,
      artisticDetail: 0.72,
      mystery: 0.65,
      humanStories: 0.52,
      powerRoyalty: 0.92,
      engineeringInnovation: 0.85,
    },
    lenses: buildLenses("The Grand Staircase", {
      monumentality: {
        angleTitle: "An Ascent Through Four Millennia",
        story:
          "Sixty-plus monumental stone sculptures rise along a stepped limestone spine that builds anticipation with every terrace until the horizon opens to Giza.",
        deepDive:
          "The spatial sequence mirrors an ancient temple axis—moving from outer courts upward toward a luminous sanctuary.",
      },
      artisticDetail: {
        angleTitle: "Stone Varieties as Palette",
        story:
          "Look across the ascending rows: black granodiorite, pink granite, honeyed alabaster, and greywacke—ancient sculptors chose each stone for its symbolic color and sheen.",
        deepDive:
          "Dark stones evoked the fertile black soil of the Nile and rebirth, while red granite echoed the rising sun.",
      },
      mystery: {
        angleTitle: "From Kingship to Eternity",
        story:
          "The staircase is organized into four thematic chapters: Royal Image, Divine Houses, Kings and Gods, and the Journey to Eternity.",
        deepDive:
          "At the upper landings, royal sarcophagi remind visitors that monumental stone was built not just for memory, but for passage beyond death.",
      },
      humanStories: {
        angleTitle: "Faces Across Dynasties",
        story:
          "Compare the solemn, weathered cheekbones of Middle Kingdom kings with the youthful idealism of New Kingdom rulers—royal portraits shifted with the anxieties of their times.",
        deepDive:
          "Each statue originally stood in a living town or temple where priests offered bread, incense, and prayers daily.",
      },
      powerRoyalty: {
        angleTitle: "The Royal Procession",
        story:
          "Standing beside statues of Senusret, Hatshepsut, and Amenhotep III places you inside an unbroken lineage of kingship.",
        deepDive:
          "Notice how pharaohs are shown side-by-side with deities—visually encoding the belief that the ruler bridged heaven and earth.",
      },
      engineeringInnovation: {
        angleTitle: "Radial Prism Geometry",
        story:
          "Directly reflecting GEM's architectural grid—radial lines from the Pyramids overlapping parallel lines of time—the staircase aligns your climb with Khufu and Menkaure.",
        deepDive:
          "Parallel travelators and panoramic elevators are integrated into the stone spine so visitors of every mobility level experience the exact same ascent.",
      },
    }),
    lookUp: {
      soloQuestion: "Pause halfway up the ascent and look both backward into the Grand Hall and forward toward the light: how does the architecture pace your curiosity?",
      groupQuestion: "As you climb, each person picks one statue that feels like it has the strongest personality—at the top landing, share why you chose yours.",
      visualDetailHint: "Watch how the stone colors shift from warm granite to dark polished basalt as you move into the upper eternity section.",
    },
    wayfindingLandmark: "Directly ahead from the Grand Hall atrium; accessible elevators on both flanks",
    simulatedCrowdLevel: "busy",
    dataStatus: "verified_zone",
  },
  {
    id: "giza-panoramic-window",
    name: "Pyramids Panoramic Overlook",
    arabicName: "إطلالة الأهرامات البانورامية",
    zone: "Museum Building [MU]",
    floorId: "L2",
    floorLevel: "Upper Gallery Level",
    category: "architecture",
    isSignature: true,
    isHiddenGem: false,
    estimatedMinutes: 10,
    mapX: 46,
    mapY: 58,
    imageUrl: "/images/stop-giza-window.png",
    imageAlt: "Soaring glass window at the top of the Grand Staircase framing the Pyramids of Giza",
    shortDescription:
      "At the summit of the Grand Staircase, a towering glass wall frames the Pyramids of Giza along GEM's exact radial sightlines.",
    childFriendlyStory:
      "You made it to the top! Look straight through the giant window—the museum was aimed like a giant telescope so the real Pyramids sit right inside the picture frame.",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: false,
      audioAvailable: true,
    },
    vector: {
      monumentality: 0.96,
      artisticDetail: 0.52,
      mystery: 0.78,
      humanStories: 0.45,
      powerRoyalty: 0.72,
      engineeringInnovation: 0.91,
    },
    lenses: buildLenses("Pyramids Panoramic Overlook", {
      monumentality: {
        angleTitle: "Framing the Horizon",
        story:
          "Two kilometers away, the Great Pyramids rise directly inside the museum's geometric frame—turning the entire Giza plateau into GEM's largest exhibit.",
        deepDive:
          "The window sits at the exact elevation where the desert escarpment meets the Nile Valley floor.",
      },
      artisticDetail: {
        angleTitle: "Triangular Light & Shadow",
        story:
          "GEM's translucent alabaster and triangular facade motifs echo the geometry of the pyramids beyond, dissolving the boundary between building and desert.",
        deepDive:
          "Watch how afternoon sun turns the limestone horizon from pale gold to rose.",
      },
      mystery: {
        angleTitle: "Where Time Collapses",
        story:
          "As the official GEM architectural diagram explains, radial lines from the Pyramids cross parallel lines representing the passage of time.",
        deepDive:
          "Standing here, you look simultaneously at 4,500-year-old monuments and the galleries that hold the lives of the people who built them.",
      },
      humanStories: {
        angleTitle: "A Shared Moment of Awe",
        story:
          "For first-time visitors and Cairo locals alike, this landing is where conversations quiet down and generations take in the same view.",
        deepDive:
          "Notice how people instinctively slow their pace here—an intentional breathing pause before entering the main galleries.",
      },
      powerRoyalty: {
        angleTitle: "Old Kingdom Horizons",
        story:
          "Khufu, Khafre, and Menkaure reshaped the skyline of Egypt forever—and every later dynasty measured its legitimacy against these three silhouettes.",
        deepDive:
          "The radial sightlines from the museum's origin point lock directly onto Khufu and Menkaure's pyramids.",
      },
      engineeringInnovation: {
        angleTitle: "The Prism Grid in Real Life",
        story:
          "The building's north-south and east-west structural axes are mathematically keyed to the Giza Plateau's exact pyramid bearings.",
        deepDive:
          "From the official GEM architectural layout: the grid is a prism overlapping radial lines from the Pyramids and parallel lines of time.",
      },
    }),
    lookUp: {
      soloQuestion: "Step back three paces from the glass instead of standing right against it: how do the museum's triangular beams frame the distant pyramids?",
      groupQuestion: "Take 30 quiet seconds looking out together before raising a camera—what is the first detail on the desert horizon each of you notices?",
      visualDetailHint: "Trace the diagonal roof lines above your head—they point directly toward the Great Pyramid of Khufu.",
    },
    wayfindingLandmark: "Top landing of the Grand Staircase, directly facing south toward the Giza Plateau",
    simulatedCrowdLevel: "moderate",
    dataStatus: "verified_zone",
  },
  {
    id: "tutankhamun-galleries",
    name: "Tutankhamun Galleries",
    arabicName: "قاعات توت عنخ آمون",
    zone: "Museum Building [MU]",
    floorId: "L2",
    floorLevel: "Upper Gallery Level (Main Wing)",
    category: "gallery",
    isSignature: true,
    isHiddenGem: false,
    estimatedMinutes: 35,
    mapX: 44,
    mapY: 53,
    imageUrl: "/images/stop-tutankhamun.png",
    imageAlt: "Golden funerary mask of Tutankhamun illuminated inside a dark museum vitrine",
    shortDescription:
      "For the first time in history, the complete collection from Tutankhamun's tomb is presented together as one coherent story of a young king's life and afterlife.",
    childFriendlyStory:
      "Tutankhamun became king when he was only nine years old! Inside these glowing rooms you can see his golden mask, his royal chariots, his board games, and even his tiny childhood chair.",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: false,
      audioAvailable: true,
    },
    vector: {
      monumentality: 0.68,
      artisticDetail: 0.99,
      mystery: 0.95,
      humanStories: 0.88,
      powerRoyalty: 0.98,
      engineeringInnovation: 0.72,
    },
    lenses: buildLenses("Tutankhamun Galleries", {
      monumentality: {
        angleTitle: "The Scale of an Intact Tomb",
        story:
          "Even though Tutankhamun's burial chamber was modest, seeing all 5,000+ objects assembled together reveals the overwhelming material scale of a single royal burial.",
        deepDive:
          "Nested gilded shrines fit inside one another like a golden architectural puzzle filling an entire room.",
      },
      artisticDetail: {
        angleTitle: "Gold, Lapis & Micro-Inlay",
        story:
          "Eleven kilograms of solid gold inlaid with lapis lazuli, quartz, obsidian, and turquoise—every millimeter of the funerary mask and golden throne is a masterwork of royal workshops.",
        deepDive:
          "Look at the inlaid throne back: the fluid Amarna-era lines capture sunlight rays ending in tiny hands offering life.",
      },
      mystery: {
        angleTitle: "Sealed for 3,300 Years",
        story:
          "Why did a boy king's tomb survive untouched while far grander pharaohs were plundered? Flood debris and workers' huts hid his doorway until November 1922.",
        deepDive:
          "Every protective amulet wrapped between his linen layers tells a coded story of spells meant to guide him safely through the twelve hours of the night.",
      },
      humanStories: {
        angleTitle: "A Teenager Behind the Gold",
        story:
          "Beyond the dazzling mask, look for his walking sticks, his childhood ebony-and-ivory chair, and the tender scene of Queen Ankhesenamun anointing his shoulder.",
        deepDive:
          "Tutankhamun died around age nineteen—his tomb preserves not just a ruler, but the personal belongings of a young couple navigating turbulent times.",
      },
      powerRoyalty: {
        angleTitle: "Restoring the Kingdom",
        story:
          "Ascending the throne after the radical Amarna upheaval, Tutankhamun's regalia broadcast stability, divine legitimacy, and the restoration of Egypt's traditional temples.",
        deepDive:
          "The vulture and cobra on his brow unite Nekhbet and Wadjet—the twin protectors of Upper and Lower Egypt.",
      },
      engineeringInnovation: {
        angleTitle: "Lightweight Chariots & Precision Joinery",
        story:
          "Examine his disassembled royal chariots: heat-bent ash and birch wood, rawhide lashings, and spoked wheels engineered for high-speed suspension over desert terrain.",
        deepDive:
          "The nested burial shrines were pre-built with numbered carpenter's marks so priests could assemble them rapidly inside the tight rock-cut chamber.",
      },
    }),
    lookUp: {
      soloQuestion: "Look past the gold of the mask for ten seconds and focus on the eyes: what emotion do the quartz and obsidian inlays hold?",
      groupQuestion: "After walking through the first hall, compare notes: which object made Tutankhamun feel like a real teenager rather than a legend?",
      visualDetailHint: "Notice the subtle shift in gold alloy color between the face and the neck of the funerary mask—crafted deliberately by royal goldsmiths.",
    },
    wayfindingLandmark: "Dedicated Tutankhamun Wing directly off the upper Grand Staircase terrace",
    simulatedCrowdLevel: "busy",
    dataStatus: "verified_zone",
  },
  {
    id: "khufu-boats-museum",
    name: "Khufu's Boats Museum",
    arabicName: "متحف مراكب خوفو",
    zone: "Khufu's Boats Museum",
    floorId: "L1",
    floorLevel: "Dedicated West Pavilion (Multi-Level Viewing)",
    category: "monument",
    isSignature: true,
    isHiddenGem: false,
    estimatedMinutes: 25,
    mapX: 39,
    mapY: 42,
    imageUrl: "/images/stop-khufu-boat.png",
    imageAlt: "Ancient 43-meter cedarwood solar boat of King Khufu inside its modern museum pavilion",
    shortDescription:
      "A dedicated pavilion housing King Khufu's 4,600-year-old cedarwood solar boat—one of the oldest intact vessels in human history.",
    childFriendlyStory:
      "Imagine a giant wooden puzzle with 1,224 pieces and zero metal nails! Ancient boatbuilders tied this huge cedar ship together with ropes so King Khufu could sail across the sky.",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: true,
      audioAvailable: true,
    },
    vector: {
      monumentality: 0.86,
      artisticDetail: 0.68,
      mystery: 0.85,
      humanStories: 0.64,
      powerRoyalty: 0.82,
      engineeringInnovation: 0.99,
    },
    lenses: buildLenses("Khufu's Boats Museum", {
      monumentality: {
        angleTitle: "A 43-Meter Timber Cathedral",
        story:
          "Stretching 43.4 meters from papyrus-shaped prow to stern, Khufu's solar boat dwarfs visitors with a sweeping silhouette carved from Lebanese cedar.",
        deepDive:
          "Viewing walkways let you appreciate both its towering upturned bow and the graceful curvature of its hull from above.",
      },
      artisticDetail: {
        angleTitle: "Sculpted in Wood Like a Lotus",
        story:
          "The prow and stern curl skyward like bound bundles of Nile papyrus—translating river plant forms into monumental maritime sculpture.",
        deepDive:
          "Notice the delicate reed-matting aesthetic echoed in the carved deckhouse screens.",
      },
      mystery: {
        angleTitle: "Buried in Pieces Beside the Great Pyramid",
        story:
          "Sealed airtight inside a limestone pit for 4,600 years, was this vessel a symbolic solar barque for the afterlife, or did it actually carry Khufu's body along the Nile?",
        deepDive:
          "Subtle wear marks on some timbers suggest the boat may have touched water at least once before being carefully dismantled into 1,224 numbered pieces.",
      },
      humanStories: {
        angleTitle: "Shipwrights & Modern Restorers",
        story:
          "Over 4,500 years after Khufu's master carpenters incised assembly symbols onto each plank, Egyptian restorer Ahmed Youssef spent over a decade reassembling the puzzle by hand.",
        deepDive:
          "Two teams of patient artisans separated by millennia collaborated on the exact same joinery marks.",
      },
      powerRoyalty: {
        angleTitle: "Voyage of the Sun King",
        story:
          "In Old Kingdom theology, the king joined the sun god Ra on his eternal voyage across the day sky and through the night underworld.",
        deepDive:
          "Importing massive cedar trunks from Lebanon demonstrated the diplomatic and trade reach of Khufu's Fourth Dynasty state.",
      },
      engineeringInnovation: {
        angleTitle: "Zero Nails, Pure Tension",
        story:
          "Built entirely with mortise-and-tenon joints sewn together with halfa-grass rope—when submerged in water, the cedar swelled and the ropes tightened to make the hull watertight.",
        deepDive:
          "In 2021, moving the entire assembled 43-meter vessel intact from the Giza Plateau to this climate-controlled pavilion was itself a landmark feat of modern engineering.",
      },
    }),
    lookUp: {
      soloQuestion: "Look along the side of the hull near the middle ribs: can you spot where the planks lock together without a single metal nail?",
      groupQuestion: "Standing before the boat together, vote on the ancient mystery: do you think this ship actually sailed on the Nile, or was it built purely for the sky?",
      visualDetailHint: "Look beneath the curved hull planks to see the rhythmic stitched rope bindings and mortise slots.",
    },
    wayfindingLandmark: "Dedicated pavilion just west of the Courtyard across from the Cultural Commercial Building",
    simulatedCrowdLevel: "moderate",
    dataStatus: "verified_zone",
  },
  {
    id: "daily-life-ostraca",
    name: "Voices of the Artisans & Daily Life",
    arabicName: "حكايات الحرفيين والحياة اليومية",
    zone: "Museum Building [MU] — Society Galleries",
    floorId: "L2",
    floorLevel: "Upper Gallery Level (Main Galleries)",
    category: "gallery",
    isSignature: false,
    isHiddenGem: true,
    estimatedMinutes: 20,
    mapX: 43,
    mapY: 47,
    imageUrl: "/images/stop-daily-life.png",
    imageAlt: "Ancient Egyptian painted limestone ostraca, wooden scribe palette, and household pottery",
    shortDescription:
      "Intimate sketches on limestone flakes, wooden scribe palettes, love poems, and everyday tools that bring ordinary ancient Egyptians vividly to life.",
    childFriendlyStory:
      "Before paper notebooks, ancient Egyptian kids and artists doodled on smooth white stones! Look for funny cartoons of animals acting like people and real school homework.",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: true,
      audioAvailable: true,
    },
    vector: {
      monumentality: 0.18,
      artisticDetail: 0.88,
      mystery: 0.55,
      humanStories: 0.99,
      powerRoyalty: 0.22,
      engineeringInnovation: 0.58,
    },
    lenses: buildLenses("Voices of the Artisans & Daily Life", {
      monumentality: {
        angleTitle: "The Hands Behind the Monuments",
        story:
          "Without the village artisans, surveyors, and scribes whose tools fill these cases, not a single colossal temple or royal tomb could ever have stood.",
        deepDive:
          "These palm-sized objects are the human counterweight to the towering stone outside.",
      },
      artisticDetail: {
        angleTitle: "Unfiltered Brushstrokes",
        story:
          "Unlike formal temple reliefs bound by strict canons, limestone ostraca capture quick, playful, and brilliantly expressive ink sketches.",
        deepDive:
          "Notice the confident red-ochre underdrawing corrected in crisp black carbon ink—the exact working method of master draftsmen.",
      },
      mystery: {
        angleTitle: "Hidden Humor & Private Letters",
        story:
          "Between formal inscriptions lie private complaints, sick-leave excuses, satirical animal cartoons, and whispered household prayers.",
        deepDive:
          "Workers' attendance logs even list reasons for missing shifts—from brewing beer to scorpion stings.",
      },
      humanStories: {
        angleTitle: "People Remarkably Like Us",
        story:
          "A wooden comb, a child's toy, a scribe's worn reed brush, and a letter reminding a friend not to forget a debt collapse 3,500 years into a heartbeat.",
        deepDive:
          "This gallery shifts Egypt from distant myth to lived neighborhood warmth.",
      },
      powerRoyalty: {
        angleTitle: "Life Beneath the Crown",
        story:
          "Official rations, grain measures, and scribal seals show how the pharaoh's administration reached every kitchen table and workshop bench.",
        deepDive:
          "Scribes occupied a coveted rung of society—exempt from heavy labor because literacy kept the state running.",
      },
      engineeringInnovation: {
        angleTitle: "Everyday Precision Tools",
        story:
          "Plumb bobs, cubit measuring rods, copper chisels, and balanced scales reveal the practical toolkit that turned architectural theory into stone reality.",
        deepDive:
          "Egyptian pigments like Egyptian blue were the world's first synthetic pigment, engineered in kilns from silica, lime, and copper.",
      },
    }),
    lookUp: {
      soloQuestion: "Find the smallest object in the display case and imagine the person who last held it: what were they doing right before they set it down?",
      groupQuestion: "Each person pick one everyday object in this room you would genuinely want in your own home today—compare your choices.",
      visualDetailHint: "Look closely at the scribe's palette cakes: dried red and black pigment wells still show hollow dips from wet reed brushes.",
    },
    wayfindingLandmark: "Main Galleries Society wing, quieter side corridor off the central timeline",
    simulatedCrowdLevel: "low",
    dataStatus: "demonstration_content",
  },
  {
    id: "senet-afterlife-mysteries",
    name: "Games of Eternity & Sacred Amulets",
    arabicName: "ألغاز الخلود والتمائم المقدسة",
    zone: "Museum Building [MU] — Beliefs Galleries",
    floorId: "L2",
    floorLevel: "Upper Gallery Level (Main Galleries)",
    category: "gallery",
    isSignature: false,
    isHiddenGem: true,
    estimatedMinutes: 18,
    mapX: 47,
    mapY: 45,
    imageUrl: "/images/stop-senet-mystery.png",
    imageAlt: "Carved ivory and ebony Senet board game alongside turquoise faience amulets in warm museum light",
    shortDescription:
      "A quieter, atmospheric gallery exploring how ancient Egyptians blended play, symbolism, and cosmic spells—from ivory Senet boards to heart scarabs.",
    childFriendlyStory:
      "Senet was ancient Egypt's favorite board game—kind of like backgammon! People loved playing it so much they believed it could even help them win a safe journey to the stars.",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: true,
      audioAvailable: true,
    },
    vector: {
      monumentality: 0.24,
      artisticDetail: 0.89,
      mystery: 0.98,
      humanStories: 0.78,
      powerRoyalty: 0.56,
      engineeringInnovation: 0.48,
    },
    lenses: buildLenses("Games of Eternity & Sacred Amulets", {
      monumentality: {
        angleTitle: "Cosmic Architecture in Miniature",
        story:
          "Thirty carved squares on a wooden box map the entire architecture of the universe—compressing cosmic trials into an object you can hold on your lap.",
        deepDive:
          "Scale in ancient Egypt was never only about size; a tiny amulet carried the same cosmic weight as a temple pylon.",
      },
      artisticDetail: {
        angleTitle: "Luminous Blue Faience",
        story:
          "Glazed turquoise faience, carnelian beads, and micro-carved ivory game pieces glow like jewels under low gallery light.",
        deepDive:
          "Egyptians called faience 'tjehenet'—meaning that which is dazzling or luminous, echoing sunlight on water.",
      },
      mystery: {
        angleTitle: "Playing Against Fate",
        story:
          "Senet began as a beloved parlor game and gradually evolved into a spiritual allegory: moving your piece safely past the 'House of Water' toward rebirth.",
        deepDive:
          "Heart scarabs carried a quiet plea inscribed on their underside: 'O my heart, do not stand against me as a witness.'",
      },
      humanStories: {
        angleTitle: "Hope, Fear & Playfulness",
        story:
          "These objects reveal what ancient families worried about and hoped for—protection for newborns, safe travel, and the joy of evening games together.",
        deepDive:
          "Throw-sticks made of ivory acted as ancient dice, clattering on wooden tables in lamplit courtyards.",
      },
      powerRoyalty: {
        angleTitle: "Sacred Protection of the Realm",
        story:
          "The Eye of Horus and royal scarabs linked personal devotion with the cosmic legitimacy of kingship.",
        deepDive:
          "High officials and royals alike commissioned personalized amulets bearing their titles to carry status into eternity.",
      },
      engineeringInnovation: {
        angleTitle: "Early Ceramic Glaze Chemistry",
        story:
          "Creating self-glazing Egyptian faience required precise control of crushed quartz, alkali salts, and copper oxide firing temperatures.",
        deepDive:
          "Sliding drawer compartments built into Senet boxes show clever compact furniture joinery.",
      },
    }),
    lookUp: {
      soloQuestion: "Look at the last five squares of the Senet board: notice how the symbols shift from everyday life to cosmic trials—which symbol draws your eye first?",
      groupQuestion: "If you designed one protective amulet for someone you care about today, what shape and color would you choose?",
      visualDetailHint: "Look for the three wavy water lines on square 27 of the Senet board—the hazard square players tried to leap over.",
    },
    wayfindingLandmark: "Main Galleries Beliefs wing, adjacent to the Society corridor",
    simulatedCrowdLevel: "low",
    dataStatus: "demonstration_content",
  },
  {
    id: "royal-regalia-treasury",
    name: "Royal Craft & Ceremonial Treasury",
    arabicName: "روائع الصياغة الملكية",
    zone: "Museum Building [MU] — Kingship Galleries",
    floorId: "L2",
    floorLevel: "Upper Gallery Level (Main Galleries)",
    category: "gallery",
    isSignature: false,
    isHiddenGem: false,
    estimatedMinutes: 22,
    mapX: 50,
    mapY: 54,
    imageUrl: "/images/stop-royal-regalia.png",
    imageAlt: "Ancient Egyptian gold pectoral collar inlaid with turquoise and carnelian and translucent alabaster vessels",
    shortDescription:
      "Exquisite royal jewelry, translucent calcite-alabaster vessels, and diplomatic gifts showcasing three millennia of Egyptian luxury craft.",
    childFriendlyStory:
      "Shine a mental flashlight on these royal treasures! Ancient jewelers shaped tiny pieces of blue, red, and turquoise stone like a glowing jigsaw puzzle set in pure gold.",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: false,
      audioAvailable: true,
    },
    vector: {
      monumentality: 0.42,
      artisticDetail: 0.97,
      mystery: 0.62,
      humanStories: 0.54,
      powerRoyalty: 0.94,
      engineeringInnovation: 0.74,
    },
    lenses: buildLenses("Royal Craft & Ceremonial Treasury", {
      monumentality: {
        angleTitle: "Power Concentrated in Gold",
        story:
          "Where the Grand Staircase expresses empire through colossal granite, this gallery distills the same majesty into luminous gold and semi-precious stone.",
        deepDive:
          "Every ceremonial collar and vessel carried the political weight of royal patronage.",
      },
      artisticDetail: {
        angleTitle: "Cloisonné Perfection",
        story:
          "Microscopic gold cells hold hand-cut slivers of carnelian, lapis lazuli, and feldspar—fitted so seamlessly they look painted.",
        deepDive:
          "Even the backs of royal pectorals were chased with delicate engraving, though only the wearer knew it was there.",
      },
      mystery: {
        angleTitle: "Color as Coded Language",
        story:
          "Nothing in royal jewelry was merely decorative: gold was the flesh of the gods, lapis lazuli their hair, turquoise the promise of renewal.",
        deepDive:
          "Translucent alabaster perfume jars were carved paper-thin so sacred oils glowed warm amber in candlelight.",
      },
      humanStories: {
        angleTitle: "Queens, Diplomats & Master Goldsmiths",
        story:
          "Royal jewels were gifted at weddings, diplomatic alliances, and military honors—carrying personal dedications between courts.",
        deepDive:
          "Goldsmith workshops passed secret soldering alloys from parent to apprentice over generations.",
      },
      powerRoyalty: {
        angleTitle: "The Visual Language of Diplomacy",
        story:
          "Ancient Egypt's Nubian gold mines made its court legendary across the Mediterranean—'gold is as plentiful as dust in your land,' foreign kings wrote.",
        deepDive:
          "Ceremonial insignia signaled rank instantly at royal audiences.",
      },
      engineeringInnovation: {
        angleTitle: "Hollowing Stone & Micro-Soldering",
        story:
          "Hollowing narrow-necked alabaster jars with tubular copper drills and quartz sand abrasive demanded extraordinary patience and control.",
        deepDive:
          "Granulation—fusing sub-millimeter gold spheres onto gold sheet without melting either—was mastered millennia before modern torches.",
      },
    }),
    lookUp: {
      soloQuestion: "Look at the thinness of the alabaster vessel walls where gallery light passes through: how long do you imagine it took to hollow without cracking?",
      groupQuestion: "Choose one piece in the treasury you think required the most skill to make—explain your reasoning to the group.",
      visualDetailHint: "Check the reflections behind the inlaid collars—mirrors often reveal the chased goldwork on the reverse side.",
    },
    wayfindingLandmark: "Kingship Galleries wing on the Upper Gallery Level",
    simulatedCrowdLevel: "moderate",
    dataStatus: "demonstration_content",
  },
  {
    id: "hololens-immersion",
    name: "Immersive Mixed-Reality Experience (HoloLens)",
    arabicName: "تجربة الواقع المختلط التفاعلية",
    zone: "Cultural Commercial Building [CCB] & Glass Court",
    floorId: "L1",
    floorLevel: "Atrium / Commercial Level",
    category: "immersive",
    isSignature: false,
    isHiddenGem: false,
    estimatedMinutes: 25,
    mapX: 48,
    mapY: 36,
    imageUrl: "/images/stop-hololens.png",
    imageAlt: "Contemporary museum immersive gallery with golden architectural holographic projections",
    shortDescription:
      "An interactive mixed-reality experience highlighted in the GEM Hackathon brief—reconstructing ancient monuments and rituals around you in 3D space.",
    childFriendlyStory:
      "Put on special magic glasses and watch ancient temples and statues rebuild themselves right in front of you in glowing 3D!",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: false,
      audioAvailable: true,
    },
    vector: {
      monumentality: 0.72,
      artisticDetail: 0.76,
      mystery: 0.84,
      humanStories: 0.68,
      powerRoyalty: 0.62,
      engineeringInnovation: 0.96,
    },
    lenses: buildLenses("Immersive Mixed-Reality Experience (HoloLens)", {
      monumentality: {
        angleTitle: "Stepping Inside Lost Temples",
        story:
          "Spatial projections restore missing roofs, painted colonnades, and soaring pylons at full architectural scale around you.",
        deepDive:
          "Seeing weathered stone ruins reunited with their original vivid pigments transforms how you read every other gallery.",
      },
      artisticDetail: {
        angleTitle: "Pigments Brought Back to Life",
        story:
          "What looks like bare limestone today was once dazzling with ochre, Egyptian blue, malachite green, and gold leaf.",
        deepDive:
          "Digital pigment reconstruction draws directly on microscopic paint traces analyzed by conservators.",
      },
      mystery: {
        angleTitle: "Walking Through Sealed Chambers",
        story:
          "Mixed reality lets you step virtually into spaces too fragile for foot traffic, decoding tomb layouts in three dimensions.",
        deepDive:
          "Note: Live session times and headset availability are simulated in this MVP demonstration.",
      },
      humanStories: {
        angleTitle: "Ancient Spaces Filled With Life",
        story:
          "Hear reconstructed ambient soundscapes and see how courtyards functioned as lively civic spaces rather than silent ruins.",
        deepDive:
          "Technology becomes a bridge back to human experience rather than a screen between you and history.",
      },
      powerRoyalty: {
        angleTitle: "Ceremony in Motion",
        story:
          "Watch how royal processions moved through axial temple gates, using sunlight and incense to choreograph awe.",
        deepDive:
          "Understanding ceremonial choreography unlocks the purpose of the statues you saw on the Grand Staircase.",
      },
      engineeringInnovation: {
        angleTitle: "Heritage Meets Spatial Computing",
        story:
          "High-resolution photogrammetry and spatial mapping turn fragile archaeology into an interactive, non-invasive learning lab.",
        deepDive:
          "GEM integrates emerging media alongside traditional galleries to welcome new generations of visitors.",
      },
    }),
    lookUp: {
      soloQuestion: "After stepping out of the immersive room, look back at the real limestone walls around you—what colors can you now imagine on ancient stone?",
      groupQuestion: "What surprised your group most about seeing ancient monuments restored in full color versus bare stone?",
      visualDetailHint: "Notice how spatial audio and scale shifts work together to convey architectural depth.",
    },
    wayfindingLandmark: "Glass Court & Cultural Commercial Building [CCB], north side of the Grand Hall",
    simulatedCrowdLevel: "moderate",
    dataStatus: "demonstration_content",
  },
  {
    id: "children-museum",
    name: "GEM Children's Museum & Park",
    arabicName: "متحف وحديقة الطفل",
    zone: "Children's Park",
    floorId: "L1",
    floorLevel: "Ground Level (West Wing)",
    category: "family",
    isSignature: false,
    isHiddenGem: false,
    estimatedMinutes: 30,
    mapX: 43,
    mapY: 50,
    imageUrl: "/images/stop-children-museum.png",
    imageAlt: "Bright interactive family discovery hall with tactile limestone blocks and hieroglyph puzzles",
    shortDescription:
      "A hands-on discovery space and adjacent outdoor Children's Park designed for young explorers and multi-generational families.",
    childFriendlyStory:
      "This whole zone is built just for you! Touch replica stone blocks, crack hieroglyph codes, build your own mini pyramid, and stretch your legs in the outdoor park.",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: false,
      audioAvailable: true,
    },
    vector: {
      monumentality: 0.35,
      artisticDetail: 0.65,
      mystery: 0.72,
      humanStories: 0.94,
      powerRoyalty: 0.42,
      engineeringInnovation: 0.82,
    },
    lenses: buildLenses("GEM Children's Museum & Park", {
      monumentality: {
        angleTitle: "Building Big From Small Blocks",
        story:
          "Hands-on pyramid-building stations let young visitors test how weight, ramps, and teamwork lift massive structures.",
        deepDive:
          "Physical play makes monumental engineering intuitive for every age.",
      },
      artisticDetail: {
        angleTitle: "Drawing in Hieroglyphs",
        story:
          "Interactive drawing stations break down how birds, reeds, and waves combine to spell names and stories.",
        deepDive:
          "Kids discover that hieroglyphs are both art and alphabet at once.",
      },
      mystery: {
        angleTitle: "Junior Archaeologist Quests",
        story:
          "Tactile puzzle tables turn excavation and symbol decoding into a collaborative treasure hunt.",
        deepDive:
          "Curiosity replaces 'don't touch' fatigue with active discovery.",
      },
      humanStories: {
        angleTitle: "Families Discovering Together",
        story:
          "Designed so grandparents, parents, and kids can solve challenges side-by-side without anyone feeling left behind.",
        deepDive:
          "A natural anchor stop for family journeys needing energy release and joyful connection.",
      },
      powerRoyalty: {
        angleTitle: "A Day in a Young Prince's Shoes",
        story:
          "Playful storytelling introduces what growing up in ancient Egypt felt like—from royal scribal schools to Nile boat rides.",
        deepDive:
          "Connects directly with Tutankhamun's childhood objects in the main wing.",
      },
      engineeringInnovation: {
        angleTitle: "Playful Ancient Science",
        story:
          "Water-clock models, simple levers, and Nile irrigation games turn ancient Egyptian STEM into memorable experiments.",
        deepDive:
          "Inspires young builders by showing engineering started thousands of years ago along the Nile.",
      },
    }),
    lookUp: {
      soloQuestion: "Watch how tactile exhibits spark instant questions—which ancient skill would you want to try with your own hands?",
      groupQuestion: "Challenge each other to spell one family member's name in hieroglyphs or build the tallest stable arch together!",
      visualDetailHint: "Adjacent outdoor Children's Park connects directly to the shaded Land of Egypt Gardens.",
    },
    wayfindingLandmark: "West side of the Museum Building, adjacent to the Land of Egypt Gardens",
    simulatedCrowdLevel: "moderate",
    dataStatus: "verified_zone",
  },
  {
    id: "conservation-center-overlook",
    name: "Conservation Science Showcase",
    arabicName: "نافذة علوم الترميم",
    zone: "Conservation Center",
    floorId: "L1",
    floorLevel: "South-West Campus Wing (Demo Experience)",
    category: "immersive",
    isSignature: false,
    isHiddenGem: true,
    estimatedMinutes: 20,
    mapX: 37,
    mapY: 70,
    imageUrl: "/images/stop-conservation-window.png",
    imageAlt: "Modern archaeological conservation studio with microscopes and restored ancient painted wood",
    shortDescription:
      "Inspired by GEM's world-renowned Conservation Center (verified on the official site plan), showcasing how modern science stabilizes 3,000-year-old wood, textiles, and gold.",
    childFriendlyStory:
      "Meet the museum's artifact doctors! Using tiny brushes, microscopes, and laser scanners, scientists carefully heal ancient wood, cloth, and stone so they last another thousand years.",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: true,
      audioAvailable: true,
    },
    vector: {
      monumentality: 0.25,
      artisticDetail: 0.86,
      mystery: 0.74,
      humanStories: 0.82,
      powerRoyalty: 0.28,
      engineeringInnovation: 0.97,
    },
    lenses: buildLenses("Conservation Science Showcase", {
      monumentality: {
        angleTitle: "Protecting Civilization at Scale",
        story:
          "GEM's Conservation Center is one of the largest heritage conservation complexes in the world—supporting tens of thousands of artifacts behind the scenes.",
        deepDive:
          "Note: Public viewing access to active labs varies; this stop represents a curated conservation showcase.",
      },
      artisticDetail: {
        angleTitle: "Microscopic Craftsmanship",
        story:
          "Under magnification, conservators reveal ancient brushstrokes, woven linen thread counts, and gold-leaf joins invisible to the naked eye.",
        deepDive:
          "Restoring a single gilded chariot panel can take months of millimeter-by-millimeter stabilization.",
      },
      mystery: {
        angleTitle: "Forensic Clues in Dust & Resin",
        story:
          "Spectroscopy and X-ray imaging uncover hidden repairs made by ancient Egyptians themselves—even ancient glue recipes and botanical traces.",
        deepDive:
          "Every artifact carries two biographies: its ancient life and its modern rescue.",
      },
      humanStories: {
        angleTitle: "The Unsung Guardians",
        story:
          "Hundreds of Egyptian conservators, chemists, and registrars spent over a decade preparing Tutankhamun's collection and Khufu's timbers for this moment.",
        deepDive:
          "Their quiet patience is the reason these treasures can be shared with the world today.",
      },
      powerRoyalty: {
        angleTitle: "Preserving Royal Fragility",
        story:
          "Even pharaohs' textiles, sandals, and papyri are exquisitely fragile—surviving only through strict humidity, light, and oxygen control.",
        deepDive:
          "Modern museum science extends the ancient wish for eternity into the 21st century.",
      },
      engineeringInnovation: {
        angleTitle: "Lasers, CT Scans & Climate Precision",
        story:
          "Non-invasive 3D scanning, micro-climate vitrines, and custom structural mounts turn heritage preservation into cutting-edge applied science.",
        deepDive:
          "An underground tunnel links the Conservation Center directly to the main Museum Building for vibration-safe artifact transport.",
      },
    }),
    lookUp: {
      soloQuestion: "Next time you see a brightly painted wooden artifact, pause and consider: what invisible science is keeping that pigment alive right now?",
      groupQuestion: "If your group were museum conservators for a day, which material sounds hardest to preserve: ancient linen cloth, cedar wood, or gold inlay?",
      visualDetailHint: "Located on the south-west wing of the GEM master plan (Gate 7' access side).",
    },
    wayfindingLandmark: "South-west campus wing (Conservation Center zone on the GEM site plan)",
    simulatedCrowdLevel: "low",
    dataStatus: "demonstration_content",
  },
  {
    id: "land-of-egypt-gardens",
    name: "Land of Egypt Gardens",
    arabicName: "حدائق أرض مصر",
    zone: "Land of Egypt Gardens",
    floorId: "L1",
    floorLevel: "Ground Level (Outdoor)",
    category: "garden",
    isSignature: false,
    isHiddenGem: true,
    estimatedMinutes: 15,
    mapX: 35,
    mapY: 54,
    imageUrl: "/images/stop-gardens.png",
    imageAlt: "Sunlit landscaped Egyptian desert gardens with date palms, papyrus channels, and shaded limestone paths",
    shortDescription:
      "Shaded botanical gardens planted with native Egyptian flora—date palms, papyrus, and citrus—offering a restorative outdoor pause.",
    childFriendlyStory:
      "Take a deep breath of fresh air! These gardens grow the exact same plants ancient Egyptians painted on temple walls—like tall date palms and papyrus reeds used to make paper.",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: true,
      audioAvailable: true,
    },
    vector: {
      monumentality: 0.45,
      artisticDetail: 0.62,
      mystery: 0.48,
      humanStories: 0.85,
      powerRoyalty: 0.35,
      engineeringInnovation: 0.64,
    },
    lenses: buildLenses("Land of Egypt Gardens", {
      monumentality: {
        angleTitle: "Architecture Meets Desert Landscape",
        story:
          "Stepping outside reveals the full sweep of GEM's limestone geometry anchored into the Giza plateau's natural slope.",
        deepDive:
          "The gardens soften the transition between monumental stone and open desert sky.",
      },
      artisticDetail: {
        angleTitle: "Living Motifs of Ancient Art",
        story:
          "The lotus buds, papyrus stalks, and palm fronds growing beside these paths are the exact botanical forms carved into temple columns inside.",
        deepDive:
          "Seeing them move in the breeze illuminates why Egyptian art felt so alive.",
      },
      mystery: {
        angleTitle: "Sacred Flora of the Nile",
        story:
          "To ancient Egyptians, the blue lotus opening at dawn symbolized creation itself, while sycamore figs offered shade in the afterlife.",
        deepDive:
          "A quiet walk here lets the visual intensity of the galleries settle into memory.",
      },
      humanStories: {
        angleTitle: "A Breath Between Centuries",
        story:
          "Museum fatigue is real—this shaded oasis gives families, seniors, and solo wanderers space to rest, hydrate, and talk.",
        deepDive:
          "Shaded benches and wide paved walkways make it an ideal sensory reset stop.",
      },
      powerRoyalty: {
        angleTitle: "Royal Pleasure Gardens",
        story:
          "New Kingdom nobles and pharaohs prized walled gardens with reflecting pools as sanctuaries of calm amid desert heat.",
        deepDive:
          "Tomb paintings show families resting under palms listening to harpists.",
      },
      engineeringInnovation: {
        angleTitle: "Sustainable Desert Landscaping",
        story:
          "Native drought-adapted planting and shaded microclimates reduce heat island effect across the vast GEM campus.",
        deepDive:
          "Water channels echo ancient Nile basin irrigation principles in a modern sustainable layout.",
      },
    }),
    lookUp: {
      soloQuestion: "Sit on a shaded bench for two quiet minutes: which single artifact from your visit so far is still clearest in your mind?",
      groupQuestion: "Take a quick breather together in the shade—everyone share one highlight so far and one thing you're still hoping to see.",
      visualDetailHint: "Look for papyrus reeds and palm silhouettes—the living originals behind ancient Egyptian column capitals.",
    },
    wayfindingLandmark: "West outdoor terrace beside the Children's Park",
    simulatedCrowdLevel: "low",
    dataStatus: "verified_zone",
  },
  {
    id: "fine-dining-terrace",
    name: "Fine Dining & Pyramid View Terrace",
    arabicName: "المطاعم وإطلالة الأهرامات",
    zone: "Fine Dining",
    floorId: "L1",
    floorLevel: "South Terrace (Gate 7 Side)",
    category: "dining",
    isSignature: false,
    isHiddenGem: false,
    estimatedMinutes: 35,
    mapX: 50,
    mapY: 66,
    imageUrl: "/images/stop-fine-dining.png",
    imageAlt: "Upscale sunlit Egyptian museum terrace restaurant with limestone arches and views toward the Giza plateau",
    shortDescription:
      "Recharge with contemporary Egyptian dining and refreshments on GEM's southern terrace overlooking the Giza plateau.",
    childFriendlyStory:
      "Time to refuel like a royal explorer! Grab a cool drink, a tasty bite, and rest your feet while looking out toward the Pyramids.",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: false,
      audioAvailable: false,
    },
    vector: {
      monumentality: 0.55,
      artisticDetail: 0.64,
      mystery: 0.30,
      humanStories: 0.88,
      powerRoyalty: 0.52,
      engineeringInnovation: 0.42,
    },
    lenses: buildLenses("Fine Dining & Pyramid View Terrace", {
      monumentality: {
        angleTitle: "Dining Against the Horizon",
        story:
          "Few dining tables on earth frame 4,500-year-old monuments—a memorable pause that turns lunch into part of the cultural journey.",
        deepDive:
          "Directly accessible from the museum's southern wing and near Gate 7 (Fine Dining access on the official site plan).",
      },
      artisticDetail: {
        angleTitle: "Contemporary Egyptian Craft",
        story:
          "From warm brass lighting to ceramic tableware, the dining terrace celebrates living Egyptian design alongside antiquity.",
        deepDive:
          "Culinary heritage connects ancient ingredients—pomegranate, dates, honey, dukkah—to modern Cairo hospitality.",
      },
      mystery: {
        angleTitle: "Echoes of Ancient Banquets",
        story:
          "Tomb reliefs depict joyful feasts with flatbread, roasted poultry, figs, and spiced drinks—hospitality has always anchored Egyptian life.",
        deepDive:
          "Taking time to eat well restores attention for the second half of your visit.",
      },
      humanStories: {
        angleTitle: "Where Stories Are Shared",
        story:
          "The best part of a group museum trip often happens over coffee or lunch—comparing what moved each person in the galleries.",
        deepDive:
          "Ideal mid-visit anchor for 3+ hour journeys or whenever you tap 'Hungry' in Dynamic Replanning.",
      },
      powerRoyalty: {
        angleTitle: "Hospitality Fit for Guests of Giza",
        story:
          "Relaxed table service and shaded views let visitors savor GEM as a full cultural destination, not a rushed checklist.",
        deepDive:
          "Menus and seating availability are demonstration placeholders; check on-site dining signage for live hours.",
      },
      engineeringInnovation: {
        angleTitle: "Shaded Thermal Comfort",
        story:
          "Deep architectural overhangs shield diners from direct midday sun while preserving wide sightlines toward the plateau.",
        deepDive:
          "Positioned along the southern edge of the Museum Building for smooth flow.",
      },
    }),
    lookUp: {
      soloQuestion: "Over your drink or meal, glance at your Visual DNA so far—has anything in the museum surprised you today?",
      groupQuestion: "Around the table, each person nominate one 'unexpected favorite' from the visit so far!",
      visualDetailHint: "Located at the Fine Dining zone on the southern edge of the Museum Building (Gate 7 side).",
    },
    wayfindingLandmark: "Southern terrace wing of the Museum Building (Fine Dining zone near Gate 7)",
    simulatedCrowdLevel: "moderate",
    dataStatus: "verified_zone",
  },
  {
    id: "glass-court-bazaar",
    name: "Glass Court & Cultural Commercial Atrium",
    arabicName: "الساحة الزجاجية والمنطقة الثقافية التجارية",
    zone: "Cultural Commercial Building [CCB] & Glass Court",
    floorId: "L1",
    floorLevel: "Ground Level",
    category: "dining",
    isSignature: false,
    isHiddenGem: false,
    estimatedMinutes: 20,
    mapX: 46,
    mapY: 32,
    imageUrl: "/images/gem-aerial-hero.png",
    imageAlt: "Sunlit Glass Court and Cultural Commercial Building at the Grand Egyptian Museum",
    shortDescription:
      "A lively sunlit hub for quick cafés, artisan craft shops, bookshops, and shaded seating—ideal for a short espresso break or final keepsake.",
    childFriendlyStory:
      "A bright indoor plaza with cool snacks, museum books, and handmade Egyptian treasures to browse before you head home!",
    accessibility: {
      wheelchairFriendly: true,
      stepFree: true,
      seatingAvailable: true,
      quietZone: false,
      audioAvailable: false,
    },
    vector: {
      monumentality: 0.48,
      artisticDetail: 0.72,
      mystery: 0.25,
      humanStories: 0.84,
      powerRoyalty: 0.38,
      engineeringInnovation: 0.62,
    },
    lenses: buildLenses("Glass Court & Cultural Commercial Atrium", {
      monumentality: {
        angleTitle: "Sunlit Canopy of Geometry",
        story:
          "The Glass Court extends GEM's triangular architectural language into a bright civic gathering space.",
        deepDive:
          "A natural transition between the quiet intensity of the galleries and the energy of Cairo outside.",
      },
      artisticDetail: {
        angleTitle: "Living Egyptian Artisans",
        story:
          "Curated museum shops spotlight contemporary Egyptian alabaster carvers, textile weavers, and jewelry makers continuing ancient traditions.",
        deepDive:
          "Every piece connects historical motifs to living workshops across Egypt.",
      },
      mystery: {
        angleTitle: "Books & Curated Artifacts",
        story:
          "Pick up exhibition catalogs or illustrated guides to continue exploring the questions your journey sparked.",
        deepDive:
          "Pairs naturally with your GEM Mosaic Keepsake at the end of the visit.",
      },
      humanStories: {
        angleTitle: "Quick Coffee & Regrouping",
        story:
          "Convenient seating, restrooms, and casual cafés make this the easiest place to recharge in 15 minutes.",
        deepDive:
          "Especially handy when you tap 'Tired' or 'Hungry' during a shorter visit.",
      },
      powerRoyalty: {
        angleTitle: "Modern Cultural Destination",
        story:
          "Reflects GEM's vision as more than a museum—a vibrant destination for culture, food, and gathering.",
        deepDive:
          "Located directly between the Grand Hall and Khufu's Boats Museum.",
      },
      engineeringInnovation: {
        angleTitle: "Daylight-Harvesting Glass Roof",
        story:
          "Shaded glazing fills the court with glare-free natural light while moderating desert heat.",
        deepDive:
          "Connects smoothly to the Bus Pick-up and The Village on the northern plaza.",
      },
    }),
    lookUp: {
      soloQuestion: "Before leaving the Glass Court, look up at the triangular skylight geometry—notice how it echoes the Pyramids you saw earlier.",
      groupQuestion: "If your group could take home one book or handmade piece representing today's shared story, what would it be?",
      visualDetailHint: "Directly north of the Grand Hall, linking the main museum to Khufu's Boats Museum.",
    },
    wayfindingLandmark: "Glass Court & Cultural Commercial Building [CCB], north of the Grand Hall",
    simulatedCrowdLevel: "moderate",
    dataStatus: "verified_zone",
  },
];

export const MUSEUM_STOPS: MuseumStopData[] = RAW_MUSEUM_STOPS.map((raw) => {
  const enrichment = STOP_ENRICHMENTS[raw.id];
  if (!enrichment) {
    throw new Error(`Missing STOP_ENRICHMENTS entry for stop: ${raw.id}`);
  }
  return {
    ...raw,
    ...enrichment,
    legacyRing: LEGACY_RING_BY_STOP[raw.id] ?? "heritage_archaeology",
  };
});

export const VERIFIED_ACCESS_GATES = [
  {
    gateNumber: "Gate 2",
    label: "Uber, Visitors Pickup & Drop-off",
    purpose: "Primary ride-hailing (Uber/Careem) and private visitor drop-off entrance along the eastern perimeter road.",
    recommendedFor: "Solo visitors, families arriving by Uber/taxi, and quick drop-offs.",
    sourceVerified: true,
  },
  {
    gateNumber: "Gates 3 & 4",
    label: "EGOTH 1 Visitor Parking Access",
    purpose: "Direct access from EGOTH 1 parking area (P1) toward the Entrance Courtyard and Ticketing Building.",
    recommendedFor: "Visitors arriving by private car parking in P1 / EGOTH 1.",
    sourceVerified: true,
  },
  {
    gateNumber: "Gates 5 & 6",
    label: "EGOTH 2 Visitor Parking Access",
    purpose: "Access from EGOTH 2 parking area on the southeastern side.",
    recommendedFor: "Peak-day private vehicle visitors parking in EGOTH 2.",
    sourceVerified: true,
  },
  {
    gateNumber: "Gate 7",
    label: "Fine Dining Access",
    purpose: "Dedicated southern access near the Fine Dining wing.",
    recommendedFor: "Evening dining guests or visitors starting near the Fine Dining terrace.",
    sourceVerified: true,
  },
  {
    gateNumber: "Gate 7'",
    label: "Conservation Center Access",
    purpose: "Access serving the GEM Conservation Center on the southwestern campus.",
    recommendedFor: "Special conservation tours and researchers.",
    sourceVerified: true,
  },
  {
    gateNumber: "Gate 8",
    label: "Gema Access",
    purpose: "Western perimeter access point near the Land of Egypt Gardens.",
    recommendedFor: "Authorized western campus access.",
    sourceVerified: true,
  },
  {
    gateNumber: "Gate 9",
    label: "Staff, VIPs, Loading & Events Setup",
    purpose: "Operational, VIP, and events logistics gate on the northwest corner.",
    recommendedFor: "VIP delegations and museum operations only (not general admission).",
    sourceVerified: true,
  },
  {
    gateNumber: "Point 10",
    label: "Bus Pick-up (Not a Gate)",
    purpose: "Designated tour bus pick-up zone on the northern edge near The Village.",
    recommendedFor: "Organized tour groups departing by coach.",
    sourceVerified: true,
  },
];

export const DEMONSTRATION_DAILY_HIGHLIGHTS = [
  {
    id: "hl-1",
    title: "GEM Children's Museum & Write Like an Ancient Egyptian (Clay Cartouche / ZINE)",
    timeWindow: "10:00 AM – 11:30 AM (Verified Program · Demo Slot)",
    location: "Children's Museum & Children's Park",
    category: "GEM Learning (Grades 1–12)",
    isSimulated: true,
  },
  {
    id: "hl-2",
    title: "HoloLens Mixed-Reality & Assemble the Chariot STEM Workshop",
    timeWindow: "12:00 PM & 2:30 PM (Verified Program · Demo Slot)",
    location: "Glass Court & Cultural Commercial Building [CCB]",
    category: "Immersive & STEM",
    isSimulated: true,
  },
  {
    id: "hl-3",
    title: "Bilingual Design & Ancient Crafts: Pigment Making & Make Your Jewellery",
    timeWindow: "1:30 PM – 3:00 PM (Verified Program · Demo Slot)",
    location: "Cultural Commercial Building [CCB] & Learning Studios",
    category: "Heritage & Design",
    isSimulated: true,
  },
  {
    id: "hl-4",
    title: "GEM Discovery Challenge & Golden Hour Pyramids Overlook",
    timeWindow: "4:00 PM – 5:30 PM (Galleries open 9 AM–6 PM; Wed & Sat until 9 PM)",
    location: "12 Main Galleries (Society, Kingship & Beliefs) → Grand Staircase Summit",
    category: "Guided Exploration",
    isSimulated: true,
  },
];

export const SOURCE_REGISTRY = [
  {
    id: "src-1",
    sourceFilename: "GEM_Layout_+_Access_1796851156237.pdf",
    section: "Pages 2–4: The Architecture of the Grand Egyptian Museum",
    extractedInfo:
      "GEM's architectural grid is a prism overlapping radial lines from the Pyramids (Khufu & Menkaure) and parallel lines expressing the passage of time.",
    verificationStatus: "verified" as const,
    dependentFeatures: ["Interactive Site Map Geometry", "Pyramids Overlook Lens", "Grand Staircase Engineering Lens"],
  },
  {
    id: "src-2",
    sourceFilename: "GEM_Layout_+_Access_1796851156237.pdf",
    section: "Page 5: Master Site Plan",
    extractedInfo:
      "Verified campus zones: Entrance Courtyard, Ticketing Building, Events Park, Grand Hall, Museum Building [MU], Cultural Commercial Building [CCB], Glass Court, Khufu's Boats Museum, Children's Park, Land of Egypt Gardens, Fine Dining, Conservation Center, The Village, Bus Pick-up, Parking P1/P2/P3.",
    verificationStatus: "verified" as const,
    dependentFeatures: ["14-Stop Spatial Coordinates", "Turn-by-Turn Route Directions", "Interactive Site Map"],
  },
  {
    id: "src-3",
    sourceFilename: "GEM_Layout_+_Access_1796851156237.pdf",
    section: "Pages 6–7: Entrances, Exits & Wayfinding",
    extractedInfo:
      "Verified Access Gates 1–10 including Gate 2 (Uber/drop-off), Gates 3–4 (EGOTH 1), Gates 5–6 (EGOTH 2), Gate 7 (Fine Dining), Gate 7' (Conservation Center), Gate 8 (Gema access), Gate 9 (Staff/VIPs), Point 10 (Bus pick-up), and exit locations.",
    verificationStatus: "verified" as const,
    dependentFeatures: ["Arrival Gate Selector", "Gate-to-First-Stop Directions", "Explore Gates Guide"],
  },
  {
    id: "src-4",
    sourceFilename: "Learning_Brief_1796852796969.pdf",
    section: "GEM Learning & Cultural Programming (Legacy / Hassan Allam Holding)",
    extractedInfo:
      "Verified GEM positioning ('The world's largest museum dedicated to a single civilization' — operated by Legacy), real cultural programs (Art Cairo, RiseUp Summit, Bilingual Design, Student Art Competition), hands-on workshops (Write Like an Ancient Egyptian, Pigment Making, Make Your Jewellery, Assemble the Chariot), GEM Discovery Challenge, and inclusive audience segments including Kids with Special Needs.",
    verificationStatus: "verified" as const,
    dependentFeatures: ["Today's GEM Programs", "Children's Museum & Family Stories", "Accessible & Inclusive Personas"],
  },
  {
    id: "src-5",
    sourceFilename: "GEM Hackathon Problem Statement (4th Edition — 4 attached pages)",
    section: "Problem Statement, The Goal, Personalization & Evaluation Criteria",
    extractedInfo:
      "Official challenge theme 'Your GEM, Your Way', visitor questions, HoloLens/dining/gardens/Tutankhamun scope, 7 personalization factors, and weighted evaluation rubric.",
    verificationStatus: "verified" as const,
    dependentFeatures: ["Core Product Architecture", "Dynamic Replanning", "Accessibility Modes", "Group Harmony"],
  },
  {
    id: "src-6",
    sourceFilename: "GEM Official Visitor Statistics & Demonstration Simulation",
    section: "Verified Attendance (5.2M+ first-year visitors, 60% international / 40% Egyptian; 9 AM–6 PM galleries, Wed/Sat until 9 PM) + Simulated Crowd/Dwell Estimates",
    extractedInfo:
      "Top 8 visitor languages reflect official 2025–2026 Egypt/GEM tourism markets. Live crowd levels (low/moderate/busy), exact minute-by-minute walking times, and daily workshop time slots are clearly labeled demonstration simulations until official live GEM operational feeds are connected.",
    verificationStatus: "demonstration_simulation" as const,
    dependentFeatures: ["8-Language Support", "Avoid Crowds Replanning", "Walking Time Estimates", "Operational Analytics"],
  },
];
