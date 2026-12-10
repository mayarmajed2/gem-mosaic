export type VisitMode =
  | "first_time_highlights"
  | "quick_express"
  | "deep_cultural"
  | "family_kids"
  | "senior_comfort"
  | "academic_study"
  | "photography_architecture"
  | "hidden_gems"
  | "returning_visitor"
  | "quiet_mindful"
  | "social_group_harmony";

export const VISIT_MODES: VisitMode[] = [
  "first_time_highlights",
  "quick_express",
  "deep_cultural",
  "family_kids",
  "senior_comfort",
  "academic_study",
  "photography_architecture",
  "hidden_gems",
  "returning_visitor",
  "quiet_mindful",
  "social_group_harmony",
];

export type ContentDepthLevel =
  | "quick_story"
  | "explore"
  | "deep_dive"
  | "young_explorer"
  | "accessible_alternative";

export type WalkingPace = "gentle" | "moderate" | "brisk";
export type RestPreference = "minimal" | "regular" | "frequent" | "essential";

export type LegacyRing =
  | "heritage_archaeology"
  | "programming_learning"
  | "dining_contemporary";

export const LEGACY_RING_BY_STOP: Record<string, LegacyRing> = {
  "hanging-obelisk": "heritage_archaeology",
  "grand-hall-ramses": "heritage_archaeology",
  "grand-staircase": "heritage_archaeology",
  "giza-panoramic-window": "heritage_archaeology",
  "tutankhamun-galleries": "heritage_archaeology",
  "khufu-boats-museum": "heritage_archaeology",
  "daily-life-ostraca": "heritage_archaeology",
  "senet-afterlife-mysteries": "heritage_archaeology",
  "royal-regalia-treasury": "heritage_archaeology",
  "hololens-immersion": "programming_learning",
  "children-museum": "programming_learning",
  "conservation-center-overlook": "programming_learning",
  "land-of-egypt-gardens": "dining_contemporary",
  "fine-dining-terrace": "dining_contemporary",
  "glass-court-bazaar": "dining_contemporary",
};

export interface LegacyProgramActivity {
  id: string;
  ring: LegacyRing;
  titleEn: string;
  titleAr: string;
  ageBands: string[];
  linkedStopIds: string[];
  durationMinutes: number;
  zoneEn: string;
  zoneAr: string;
}

export const LEGACY_PROGRAM_ACTIVITIES: LegacyProgramActivity[] = [
  {
    id: "assemble-the-chariot",
    ring: "programming_learning",
    titleEn: "Assemble the Chariot (Hands-On STEM Workshop)",
    titleAr: "ركّب العربة الحربية (ورشة تفاعلية)",
    ageBands: ["9–15", "15–18", "Family"],
    linkedStopIds: ["tutankhamun-galleries", "conservation-center-overlook"],
    durationMinutes: 15,
    zoneEn: "Learning Studios · CCB",
    zoneAr: "استوديوهات التعلم · المبنى الثقافي",
  },
  {
    id: "write-like-ancient-egyptian",
    ring: "programming_learning",
    titleEn: "Write Like an Ancient Egyptian (Clay Cartouche)",
    titleAr: "اكتب كمصري قديم (خرطوش الطين)",
    ageBands: ["4–9", "9–15", "Family"],
    linkedStopIds: ["children-museum", "daily-life-ostraca"],
    durationMinutes: 20,
    zoneEn: "Children's Museum & Park",
    zoneAr: "متحف وحديقة الطفل",
  },
  {
    id: "pigment-making-jewellery",
    ring: "programming_learning",
    titleEn: "Pigment Making & Make Your Jewellery",
    titleAr: "صناعة الألوان وتصميم حُليّك",
    ageBands: ["4–9", "9–15", "Family"],
    linkedStopIds: ["children-museum", "royal-regalia-treasury"],
    durationMinutes: 20,
    zoneEn: "Children's Museum & Learning Studios",
    zoneAr: "متحف الطفل واستوديوهات الحرف",
  },
  {
    id: "gem-discovery-challenge",
    ring: "programming_learning",
    titleEn: "GEM Discovery Challenge",
    titleAr: "تحدي استكشاف المتحف الكبير",
    ageBands: ["9–15", "15–18", "Family"],
    linkedStopIds: ["grand-staircase", "khufu-boats-museum", "tutankhamun-galleries"],
    durationMinutes: 25,
    zoneEn: "12 Main Galleries & Grand Staircase",
    zoneAr: "القاعات الرئيسية والدرج العظيم",
  },
  {
    id: "art-cairo-gem-talks",
    ring: "dining_contemporary",
    titleEn: "Art Cairo, GEM Talks & Contemporary Egyptian Crafts",
    titleAr: "آرت كايرو وحوارات المتحف والحرف المعاصرة",
    ageBands: ["15–18", "Adults", "Family"],
    linkedStopIds: ["glass-court-bazaar", "fine-dining-terrace", "hololens-immersion"],
    durationMinutes: 30,
    zoneEn: "Cultural Commercial Building [CCB] & Glass Court",
    zoneAr: "المبنى الثقافي التجاري والساحة الزجاجية",
  },
];

export interface StopContentLevels {
  quick_story: {
    title: string;
    body: string;
    estimatedReadSeconds: number;
  };
  explore: {
    title: string;
    body: string;
    keyTakeaway: string;
  };
  deep_dive: {
    title: string;
    body: string;
    scholarlyContext: string;
  };
  young_explorer: {
    title: string;
    story: string;
    observationActivity: string;
    safetyNote: string;
  };
  accessible_alternative: {
    title: string;
    audioDescription: string;
    sensoryNotes: string;
    seatedViewingTip: string;
    plainLanguageSummary: string;
  };
}

export interface StopVerificationMetadata {
  accessibilityVerified: boolean;
  stepFreeVerified: boolean;
  elevatorLocationVerified: boolean;
  seatingVerified: boolean;
  restroomProximityVerified: boolean;
  photographyPolicy: "allowed_no_flash" | "restricted" | "unverified_check_onsite";
  photographyVerified: boolean;
  verificationNote: string;
}

export interface StopRestAndFatigueMetadata {
  isRestStop: boolean;
  physicalExertion: "low" | "moderate" | "high";
  sensoryIntensity: "calm" | "moderate" | "intense";
  walkingMetersEstimate: number;
}

export interface StopEnrichment {
  contentLevels: StopContentLevels;
  verification: StopVerificationMetadata;
  restAndFatigue: StopRestAndFatigueMetadata;
  thematicTags: string[];
  recommendedVisitModes: VisitMode[];
}

const DEFAULT_SAFETY_NOTE =
  "Observe with your eyes only — stay behind barriers and never touch stone, glass cases, or architectural surfaces.";

export const STOP_ENRICHMENTS: Record<string, StopEnrichment> = {
  "hanging-obelisk": {
    contentLevels: {
      quick_story: {
        title: "A Royal Signature Revealed From Below",
        body: "Suspended above the Entrance Courtyard on four columns, this Aswan red granite obelisk of Ramses II lets you stand beneath its base and see a royal cartouche hidden for over 3,000 years.",
        estimatedReadSeconds: 25,
      },
      explore: {
        title: "Ancient Granite Meets Modern Suspension",
        body: "Rising over 16 meters, the obelisk was quarried from Aswan granite and erected for Ramses II. Modern Egyptian engineers elevated it over a viewing oculus so visitors can read the sunken-relief cartouche carved into the underside of the shaft — a seal originally meant to remain unseen.",
        keyTakeaway: "Ancient Egyptians inscribed even concealed surfaces to anchor a monument's identity eternally.",
      },
      deep_dive: {
        title: "Quarry Craft, Solar Symbolism & Non-Invasive Mounting",
        body: "New Kingdom obelisks functioned as petrified solar rays framing temple pylons. Extracting a monolithic granite shaft relied on dolerite pounders, wooden levers, and seasonal Nile flood transport. At GEM, a four-column structural cradle distributes load without drilling anchors into the historic stone.",
        scholarlyContext: "Reign of Ramses II (19th Dynasty, c. 1279–1213 BCE); Aswan red granite; Entrance Courtyard verified on GEM Master Site Plan.",
      },
      young_explorer: {
        title: "The Secret Message Under the Giant Stone Needle",
        story: "Look up underneath this giant pink stone needle! For thousands of years nobody could see the secret signature carved on its bottom — until engineers lifted it into the sky so you can walk beneath it.",
        observationActivity: "Stand safely on the viewing plaza and look straight up: can you spot the oval ring (cartouche) carved into the bottom face and count the four columns holding the obelisk?",
        safetyNote: DEFAULT_SAFETY_NOTE,
      },
      accessible_alternative: {
        title: "Step-Free Courtyard Overview & Audio Description",
        audioDescription: "An outdoor sunlit plaza surrounds a tall pink-red granite obelisk raised on four modern supports, with a clear view of the flat carved underside above eye level.",
        sensoryNotes: "Open-air plaza with bright desert sunlight and moderate arrival foot traffic; sunglasses and shade breaks help at midday.",
        seatedViewingTip: "Courtyard perimeter benches offer an angled view of the full obelisk height without standing directly in the center crowd.",
        plainLanguageSummary: "This tall ancient stone monument is lifted up so everyone can see the king's name carved underneath.",
      },
    },
    verification: {
      accessibilityVerified: true,
      stepFreeVerified: true,
      elevatorLocationVerified: false,
      seatingVerified: true,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Outdoor Entrance Courtyard zone is verified on GEM's site plan; exact photography rules and nearest restroom locations should be confirmed on site.",
    },
    restAndFatigue: {
      isRestStop: false,
      physicalExertion: "low",
      sensoryIntensity: "moderate",
      walkingMetersEstimate: 90,
    },
    thematicTags: ["architecture", "new_kingdom", "ramses_ii", "engineering", "outdoor", "hieroglyphs"],
    recommendedVisitModes: ["first_time_highlights", "quick_express", "photography_architecture", "family_kids", "returning_visitor"],
  },

  "grand-hall-ramses": {
    contentLevels: {
      quick_story: {
        title: "Eleven Meters of Royal Welcome",
        body: "Inside GEM's sunlit Grand Hall stands the 83-ton red granite colossus of Ramses II, greeting visitors beneath a shaded limestone-and-glass canopy.",
        estimatedReadSeconds: 25,
      },
      explore: {
        title: "An 83-Ton Monolith Anchoring the Atrium",
        body: "Discovered in six pieces at Memphis in 1820 and relocated to Giza in 2018, the 11-meter statue of Ramses II anchors GEM's arrival atrium. The building's shaded roof filters harsh Giza daylight while the colossus rests on an independent foundation built before the surrounding walls closed.",
        keyTakeaway: "Notice both monumental scale and intimate detail — including the small royal figure carved beside Ramses's stride.",
      },
      deep_dive: {
        title: "19th-Dynasty Royal Statuary & Passive Atrium Microclimate",
        body: "Ramses II (19th Dynasty) used colossal statuary to project cosmic order (Ma'at) and unified rule through the Double Crown of Upper and Lower Egypt. Despite granite's extreme hardness, artisans rendered finely incised kilt pleats, shoulder cartouches, and a serene expression. Architecturally, the Grand Hall mediates desert heat through passive shading and high-volume natural airflow.",
        scholarlyContext: "Provenance: Mit Rahina (ancient Memphis); 19th Dynasty red granite; moved to GEM Grand Hall in January 2018.",
      },
      young_explorer: {
        title: "The Tallest Greeter in the Museum",
        story: "Meet the tallest greeter in the museum! King Ramses II is as tall as a three-story house and weighs more than 12 elephants — look at his left foot stepping forward to welcome you.",
        observationActivity: "Walk slowly around the viewing area and count how many hidden details you can spot with your eyes: his double crown, the belt buckle, and the small figure tucked beside his leg.",
        safetyNote: DEFAULT_SAFETY_NOTE,
      },
      accessible_alternative: {
        title: "Wide Atrium Viewing & Sensory Guide",
        audioDescription: "A towering 11-meter reddish granite pharaoh stands upright in a vast, bright indoor atrium with geometric roof shadows shifting across the floor.",
        sensoryNotes: "Large echoing atrium with high visitor volume during peak hours; calmer along the side perimeter columns.",
        seatedViewingTip: "Atrium perimeter seating provides clear sightlines to the statue's full height and upper crown without neck strain.",
        plainLanguageSummary: "A giant 3,200-year-old stone statue of King Ramses II stands in the main entrance hall.",
      },
    },
    verification: {
      accessibilityVerified: true,
      stepFreeVerified: true,
      elevatorLocationVerified: false,
      seatingVerified: true,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Grand Hall ground-level access is verified on GEM's site plan; exact elevator locations and current photography rules are not verified in this dataset.",
    },
    restAndFatigue: {
      isRestStop: false,
      physicalExertion: "low",
      sensoryIntensity: "intense",
      walkingMetersEstimate: 110,
    },
    thematicTags: ["signature", "new_kingdom", "ramses_ii", "monumental", "architecture", "sculpture"],
    recommendedVisitModes: ["first_time_highlights", "quick_express", "photography_architecture", "senior_comfort", "social_group_harmony"],
  },

  "grand-staircase": {
    contentLevels: {
      quick_story: {
        title: "A Six-Story Ascent Through Royal History",
        body: "Lined with more than sixty monumental sculptures, the Grand Staircase climbs through four thematic chapters from Royal Image to the Journey to Eternity.",
        estimatedReadSeconds: 30,
      },
      explore: {
        title: "Four Thematic Chapters Rising Toward Giza",
        body: "Arranged as a ceremonial procession, the Grand Staircase guides visitors upward past statues of kings, temple gateways, and royal sarcophagi. Parallel escalators and panoramic lifts let visitors of varying mobility experience the same chronological sequence leading to the Pyramids view.",
        keyTakeaway: "Watch how stone colors shift from warm granite to dark polished basalt as themes move from earthly kingship to eternity.",
      },
      deep_dive: {
        title: "Curatorial Narrative Axis & Material Symbolism",
        body: "The staircase curates four distinct themes: Royal Image, Divine Houses, Kings and Gods, and the Journey to Eternity. Sculptors selected stone for symbolic resonance — black granodiorite evoking fertile Nile silt and rebirth, red granite invoking solar energy. Architecturally, the spine embodies GEM's radial prism grid aligned toward the Giza Plateau.",
        scholarlyContext: "Spans Old, Middle, New Kingdom, and Late Period monumental statuary; Museum Building [MU] verified on GEM site plan.",
      },
      young_explorer: {
        title: "The Time-Machine Escalator",
        story: "This giant staircase is like a time machine going up! Giant statues of kings and gods line both sides like an honor guard guiding you toward the Pyramids.",
        observationActivity: "As you ascend, play a color-spotting game: count how many different stone colors you can find (pink, black, honey-gold, grey) without stepping off the walkway.",
        safetyNote: DEFAULT_SAFETY_NOTE,
      },
      accessible_alternative: {
        title: "Step-Free Lift Ascent & Paced Landings",
        audioDescription: "A broad ascending limestone hall flanked by rows of monumental stone statues and temple columns rising toward a bright sunlit horizon window.",
        sensoryNotes: "Busy central spine with moving travelators and open vertical sightlines; quieter at intermediate landings.",
        seatedViewingTip: "Use the resting benches on intermediate terraces to pause and compare statues across dynasties at a comfortable pace.",
        plainLanguageSummary: "A tall indoor walkway lined with ancient stone statues leads up to the main galleries; lifts provide step-free access.",
      },
    },
    verification: {
      accessibilityVerified: true,
      stepFreeVerified: true,
      elevatorLocationVerified: false,
      seatingVerified: true,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Step-free lift access parallels the Grand Staircase, but exact elevator locations and current photography rules are not verified in this dataset — confirm with GEM Visitor Services.",
    },
    restAndFatigue: {
      isRestStop: false,
      physicalExertion: "high",
      sensoryIntensity: "intense",
      walkingMetersEstimate: 220,
    },
    thematicTags: ["signature", "architecture", "sculpture", "royalty", "chronology", "museum_building"],
    recommendedVisitModes: ["first_time_highlights", "deep_cultural", "photography_architecture", "academic_study"],
  },

  "giza-panoramic-window": {
    contentLevels: {
      quick_story: {
        title: "The Museum Framed Around the Pyramids",
        body: "At the top of the Grand Staircase, a towering glass wall aligns GEM's triangular architecture directly with the Pyramids of Giza two kilometers away.",
        estimatedReadSeconds: 25,
      },
      explore: {
        title: "Radial Sightlines Connecting Museum and Plateau",
        body: "GEM's architectural grid overlaps radial lines projecting from the Pyramids of Khufu and Menkaure with parallel lines representing time. Standing at this upper landing reveals the Giza Plateau as the museum's living horizon before you enter the main galleries.",
        keyTakeaway: "Step back three paces from the glass to see how the roof beams frame the distant pyramids like a geometric telescope.",
      },
      deep_dive: {
        title: "The Prism Grid & Landscape Integration",
        body: "Documented in GEM's official architectural overview, the building sits along the desert escarpment separating the Nile Valley from the Giza Plateau. The north-south and east-west structural axes lock onto the bearing of Khufu and Menkaure, translating 4th-Dynasty monumental geometry into contemporary museum architecture.",
        scholarlyContext: "Verified in GEM_Layout_+_Access architectural overview (Pages 2–4); Old Kingdom 4th-Dynasty Giza Plateau sightline.",
      },
      young_explorer: {
        title: "The Giant Pyramid Telescope",
        story: "You made it to the top! Look straight through the giant window — the museum was aimed like a telescope so the real Pyramids sit right inside the picture frame.",
        observationActivity: "Trace the big triangular shapes in the ceiling above you with your eyes, then match them to the triangular silhouettes of the Pyramids outside.",
        safetyNote: DEFAULT_SAFETY_NOTE,
      },
      accessible_alternative: {
        title: "Seated Horizon Pause & Audio Description",
        audioDescription: "A floor-to-ceiling glass wall opens onto the golden Giza desert horizon, where the three Great Pyramids rise beneath angled triangular roof beams.",
        sensoryNotes: "Bright natural glare from the south-facing desert sun; moderate chatter as visitors pause for views.",
        seatedViewingTip: "Settle on a bench slightly back from the glass for full pyramid framing with less glare and foot traffic.",
        plainLanguageSummary: "A huge window at the top of the stairs looks straight out at the Pyramids of Giza.",
      },
    },
    verification: {
      accessibilityVerified: true,
      stepFreeVerified: true,
      elevatorLocationVerified: false,
      seatingVerified: true,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Upper landing overlook is verified on GEM's layout; exact elevator coordinates and photography rules should be confirmed on site.",
    },
    restAndFatigue: {
      isRestStop: false,
      physicalExertion: "low",
      sensoryIntensity: "moderate",
      walkingMetersEstimate: 70,
    },
    thematicTags: ["signature", "architecture", "pyramids", "giza_plateau", "photography", "old_kingdom"],
    recommendedVisitModes: ["first_time_highlights", "quick_express", "photography_architecture", "senior_comfort", "social_group_harmony"],
  },

  "tutankhamun-galleries": {
    contentLevels: {
      quick_story: {
        title: "One Complete Tomb, Told Together for the First Time",
        body: "For the first time since Howard Carter's 1922 discovery, the complete assemblage from Tutankhamun's tomb is displayed together — from the golden mask to personal childhood items.",
        estimatedReadSeconds: 30,
      },
      explore: {
        title: "Beyond the Gold Mask: A Young King's World",
        body: "Over 5,000 objects from tomb KV62 are united in one narrative sequence: nested gilded shrines, ceremonial chariots, inlaid thrones, board games, and everyday sandals. Together they reveal both royal craft at its peak and the personal life of a ruler who died around age nineteen.",
        keyTakeaway: "Look past the dazzling gold to find personal belongings — walking sticks, a childhood chair, and scenes with Queen Ankhesenamun.",
      },
      deep_dive: {
        title: "Late 18th-Dynasty Restoration & Funerary Assemblage",
        body: "Tutankhamun reigned during the post-Amarna restoration (c. 1332–1323 BCE), re-establishing traditional Theban cults while retaining fluid Amarna artistic naturalism visible on his golden throne. His intact burial offers unmatched insight into royal workshop metallurgy (11 kg solid gold mask inlaid with lapis lazuli, quartz, obsidian, and turquoise), heat-bent chariot joinery, and protective funerary liturgy.",
        scholarlyContext: "18th Dynasty, Valley of the Kings (KV62), discovered November 1922; dedicated Tutankhamun Wing in Museum Building [MU].",
      },
      young_explorer: {
        title: "The Boy Who Became King at Age Nine",
        story: "Tutankhamun became king when he was only nine years old! Inside these glowing rooms you can see his golden mask, his royal chariots, his board games, and even his tiny childhood chair.",
        observationActivity: "Spot three objects in the cases that a kid or teenager would use for fun or travel (like a game board, a chair, or a chariot wheel) and notice how they are decorated.",
        safetyNote: DEFAULT_SAFETY_NOTE,
      },
      accessible_alternative: {
        title: "Low-Light Gallery Guide & Audio Description",
        audioDescription: "Warm spotlighting illuminates gold, deep blue lapis, and carved wood inside darkened conservation vitrines arranged along wide level corridors.",
        sensoryNotes: "Dimmed conservation lighting with high visual contrast and busy crowds near the central mask vitrine.",
        seatedViewingTip: "Use gallery benches between rooms to rest and listen to audio stories before stepping closer to popular cases.",
        plainLanguageSummary: "These rooms display the complete treasures from King Tutankhamun's tomb, including his famous gold mask.",
      },
    },
    verification: {
      accessibilityVerified: true,
      stepFreeVerified: true,
      elevatorLocationVerified: false,
      seatingVerified: true,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Tutankhamun Galleries are verified core zones; exact photography rules (especially near the golden mask) and elevator locations must be confirmed on site.",
    },
    restAndFatigue: {
      isRestStop: false,
      physicalExertion: "moderate",
      sensoryIntensity: "intense",
      walkingMetersEstimate: 260,
    },
    thematicTags: ["signature", "new_kingdom", "tutankhamun", "goldsmithing", "royalty", "funerary", "kv62"],
    recommendedVisitModes: ["first_time_highlights", "quick_express", "deep_cultural", "academic_study", "family_kids", "social_group_harmony"],
  },

  "khufu-boats-museum": {
    contentLevels: {
      quick_story: {
        title: "A 4,600-Year-Old Cedar Ship Built Without Nails",
        body: "Stretching over 43 meters, King Khufu's solar boat was dismantled into 1,224 cedar pieces beside the Great Pyramid and reassembled using ancient rope-and-joinery craftsmanship.",
        estimatedReadSeconds: 30,
      },
      explore: {
        title: "Ancient Maritime Engineering & Modern Relocation",
        body: "Housed in its own dedicated west pavilion, Khufu's solar boat is one of the oldest intact vessels in human history. Built from imported Lebanese cedar using mortise-and-tenon joinery sewn with halfa-grass rope, the planks swelled in water to seal watertight. In 2021, engineers moved the entire 43-meter vessel intact from the Giza Plateau to GEM.",
        keyTakeaway: "Two masterpieces meet here: 4th-Dynasty shipbuilding and the decade-long modern reconstruction by restorer Ahmed Youssef.",
      },
      deep_dive: {
        title: "Fourth-Dynasty Naval Architecture & Solar Theology",
        body: "Discovered in 1954 sealed inside a limestone pit south of the Great Pyramid, the vessel preserves carpenter's assembly marks that guided both ancient crews and modern conservators. Scholars continue to debate whether subtle hull wear marks indicate a ceremonial Nile funerary voyage or whether the barque was built purely for Khufu's eternal solar circuit with Ra.",
        scholarlyContext: "4th Dynasty (reign of Khufu, c. 2589–2566 BCE); Lebanese cedar (Cedrus libani); dedicated Khufu's Boats Museum verified on GEM Master Site Plan.",
      },
      young_explorer: {
        title: "The Giant 1,224-Piece Wooden Puzzle",
        story: "Imagine a giant wooden puzzle with 1,224 pieces and zero metal nails! Ancient boatbuilders tied this huge cedar ship together with ropes so King Khufu could sail across the sky.",
        observationActivity: "Look along the side of the curved wooden hull and try to spot the rhythmic slots and stitched bindings where the planks lock together without nails.",
        safetyNote: DEFAULT_SAFETY_NOTE,
      },
      accessible_alternative: {
        title: "Calm Pavilion Viewing & Audio Description",
        audioDescription: "A graceful 43-meter golden-brown cedar ship with upturned papyrus-shaped ends rests inside a calm, climate-controlled modern pavilion with multi-level walkways.",
        sensoryNotes: "Quieter, climate-controlled pavilion with soft architectural lighting and spacious viewing rails.",
        seatedViewingTip: "Viewing benches along the pavilion perimeter allow unhurried observation of the entire hull curve from a single seated spot.",
        plainLanguageSummary: "A huge 4,600-year-old wooden boat belonging to King Khufu, built with wooden joints and ropes instead of nails.",
      },
    },
    verification: {
      accessibilityVerified: true,
      stepFreeVerified: true,
      elevatorLocationVerified: false,
      seatingVerified: true,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Khufu's Boats Museum pavilion is verified on GEM's site plan; multi-level lift locations and photography rules should be confirmed on site.",
    },
    restAndFatigue: {
      isRestStop: false,
      physicalExertion: "moderate",
      sensoryIntensity: "calm",
      walkingMetersEstimate: 160,
    },
    thematicTags: ["signature", "old_kingdom", "khufu", "engineering", "maritime", "quiet", "conservation"],
    recommendedVisitModes: ["first_time_highlights", "deep_cultural", "academic_study", "senior_comfort", "quiet_mindful", "photography_architecture"],
  },

  "daily-life-ostraca": {
    contentLevels: {
      quick_story: {
        title: "Sketches, Humor & Everyday Voices on Limestone",
        body: "Painted limestone flakes (ostraca), scribe palettes, and household tools reveal the humor, work, and daily routines of ordinary ancient Egyptians.",
        estimatedReadSeconds: 25,
      },
      explore: {
        title: "Meet the Artisans Behind the Monuments",
        body: "Away from monumental state propaganda, limestone ostraca served as ancient Egypt's sketchpads and sticky notes. They preserve playful animal cartoons, student writing exercises, letters between neighbors, and attendance logs from artisan villages — showing the real hands that built Egypt's temples.",
        keyTakeaway: "Personal letters, worn reed brushes, and everyday tools collapse 3,500 years into relatable human moments.",
      },
      deep_dive: {
        title: "Artisan Literacy, Pigments & Workshop Practice",
        body: "Excavated ostraca (especially from New Kingdom artisan communities) demonstrate spontaneous draftsman skill: red-ochre underdrawings corrected in carbon-black ink. Accompanying tools — cubit rods, plumb bobs, and kilns producing Egyptian blue (calcium copper silicate, the world's first synthetic pigment) — illuminate the technical backbone of everyday craft.",
        scholarlyContext: "Society Galleries theme in Museum Building [MU]; demonstration curation grounded in New Kingdom artisan material culture.",
      },
      young_explorer: {
        title: "Ancient Stone Notebooks & Funny Doodles",
        story: "Before paper notebooks, ancient Egyptian kids and artists doodled on smooth white stones! Look for playful drawings and real writing tools used by scribes.",
        observationActivity: "Look closely at a scribe's palette or stone sketch: can you spot two ink colors (red and black) and imagine what story the artist was drawing?",
        safetyNote: DEFAULT_SAFETY_NOTE,
      },
      accessible_alternative: {
        title: "Quiet Corridor Viewing & Close-Up Audio",
        audioDescription: "Small palm-sized white limestone flakes with crisp black and red ink drawings sit beside wooden scribe palettes and everyday clay vessels in a calm gallery.",
        sensoryNotes: "Quieter side gallery with low foot traffic and soft display lighting — ideal for sensory-sensitive visitors.",
        seatedViewingTip: "Take a seat near the center bench to listen to translated excerpts of ancient letters and workshop excuses.",
        plainLanguageSummary: "Everyday objects, sketches on stone, and writing tools that show how ordinary people lived in ancient Egypt.",
      },
    },
    verification: {
      accessibilityVerified: true,
      stepFreeVerified: true,
      elevatorLocationVerified: false,
      seatingVerified: true,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Representative Society Galleries stop (demonstration content); confirm exact case locations and photography rules on site.",
    },
    restAndFatigue: {
      isRestStop: false,
      physicalExertion: "low",
      sensoryIntensity: "calm",
      walkingMetersEstimate: 120,
    },
    thematicTags: ["hidden_gem", "daily_life", "scribes", "art", "human_stories", "quiet", "society"],
    recommendedVisitModes: ["hidden_gems", "deep_cultural", "academic_study", "quiet_mindful", "returning_visitor", "senior_comfort"],
  },

  "senet-afterlife-mysteries": {
    contentLevels: {
      quick_story: {
        title: "Board Games & Cosmic Spells",
        body: "Carved Senet game boards and luminous turquoise faience amulets show how ancient Egyptians wove play, hope, and afterlife symbolism together.",
        estimatedReadSeconds: 25,
      },
      explore: {
        title: "From Parlor Game to Spiritual Journey",
        body: "Senet was one of the world's oldest board games, played across 30 squares with ivory throw-sticks. Over centuries it also became a symbolic map of the soul's passage past hazards like the 'House of Water' toward rebirth — displayed alongside heart scarabs and glazed faience amulets.",
        keyTakeaway: "In ancient Egypt, even a tabletop game or palm-sized amulet carried cosmic meaning and personal hope.",
      },
      deep_dive: {
        title: "Faience Glaze Chemistry & Funerary Liturgy",
        body: "Known in ancient Egyptian as 'tjehenet' (dazzling/luminous), faience used crushed quartz, alkali, and copper oxides to self-glaze during kiln firing. Heart scarabs frequently bore Chapter 30B of the Book of the Dead, imploring the heart not to testify against the deceased during the Weighing of the Heart.",
        scholarlyContext: "Beliefs Galleries theme in Museum Building [MU]; demonstration curation grounded in Middle and New Kingdom funerary beliefs.",
      },
      young_explorer: {
        title: "Ancient Egypt's Favorite Board Game",
        story: "Senet was ancient Egypt's favorite board game — a bit like backgammon! People loved playing it so much they believed it could help guide them safely to the stars.",
        observationActivity: "Count the rows of squares on the Senet board (3 rows of 10) and look near the final five squares for the wavy water symbol players tried to jump over.",
        safetyNote: DEFAULT_SAFETY_NOTE,
      },
      accessible_alternative: {
        title: "Calm Beliefs Gallery & Audio Guide",
        audioDescription: "Intimate warm spotlights highlight carved ivory-and-wood game boards and glowing blue-green faience charms inside a quiet gallery room.",
        sensoryNotes: "Calm, low-crowd atmosphere with muted lighting and minimal background noise.",
        seatedViewingTip: "Adjacent gallery seating lets you pause while listening to the rules and symbolism of Senet.",
        plainLanguageSummary: "A quiet room showing ancient board games and colorful lucky charms used for protection and fun.",
      },
    },
    verification: {
      accessibilityVerified: true,
      stepFreeVerified: true,
      elevatorLocationVerified: false,
      seatingVerified: true,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Representative Beliefs Galleries stop (demonstration content); confirm exact room signage and photography rules on site.",
    },
    restAndFatigue: {
      isRestStop: false,
      physicalExertion: "low",
      sensoryIntensity: "calm",
      walkingMetersEstimate: 110,
    },
    thematicTags: ["hidden_gem", "beliefs", "mystery", "games", "faience", "quiet", "symbolism"],
    recommendedVisitModes: ["hidden_gems", "quiet_mindful", "deep_cultural", "returning_visitor", "academic_study"],
  },

  "royal-regalia-treasury": {
    contentLevels: {
      quick_story: {
        title: "Cloisonné Gold & Translucent Alabaster",
        body: "Royal collars inlaid with carnelian and lapis lazuli sit beside paper-thin calcite-alabaster vessels showcasing three millennia of Egyptian luxury craft.",
        estimatedReadSeconds: 25,
      },
      explore: {
        title: "Color as Sacred Diplomatic Language",
        body: "Every material in royal jewelry carried symbolic meaning: gold represented the imperishable flesh of the gods, lapis lazuli evoked the night sky, and turquoise promised renewal. Translucent alabaster jars were hollowed with copper tubular drills and sand abrasive until light glowed through the stone.",
        keyTakeaway: "Even the hidden undersides of royal pectorals were finely chased — craftsmanship honored perfection beyond what others could see.",
      },
      deep_dive: {
        title: "Metallurgy, Granulation & Eastern Mediterranean Diplomacy",
        body: "Nubian gold reserves positioned Egypt as a premier supplier of royal prestige gifts across the Bronze Age Mediterranean, famously noted in the Amarna Letters. Goldsmiths mastered cloisonné stone-setting and sub-millimeter granulation without modern torches, using controlled copper-salt diffusion bonding.",
        scholarlyContext: "Kingship Galleries theme in Museum Building [MU]; demonstration curation grounded in Middle and New Kingdom court craft.",
      },
      young_explorer: {
        title: "Royal Treasure Puzzle Pieces",
        story: "Ancient jewelers shaped tiny slivers of blue, red, and turquoise stone like a glowing jigsaw puzzle and locked each piece inside pure gold.",
        observationActivity: "Look closely at the colors in a royal collar: how many different colors can you spot, and can you see light shining through any of the white stone jars nearby?",
        safetyNote: DEFAULT_SAFETY_NOTE,
      },
      accessible_alternative: {
        title: "High-Contrast Detail Audio & Viewing",
        audioDescription: "Brightly lit glass cases display gleaming gold collars inlaid with deep blue and red stones alongside cream-white glowing alabaster jars.",
        sensoryNotes: "Moderate gallery lighting and steady visitor flow; reflective glass cases may require viewing from a slight angle.",
        seatedViewingTip: "Bench seating in the Kingship wing offers a comfortable pause between detailed vitrine inspections.",
        plainLanguageSummary: "A collection of finely made royal gold jewelry and thin glowing stone jars.",
      },
    },
    verification: {
      accessibilityVerified: true,
      stepFreeVerified: true,
      elevatorLocationVerified: false,
      seatingVerified: true,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Representative Kingship Galleries stop (demonstration content); verify photography permissions on site.",
    },
    restAndFatigue: {
      isRestStop: false,
      physicalExertion: "low",
      sensoryIntensity: "moderate",
      walkingMetersEstimate: 130,
    },
    thematicTags: ["kingship", "jewelry", "goldsmithing", "artistic_detail", "diplomacy", "alabaster"],
    recommendedVisitModes: ["deep_cultural", "academic_study", "returning_visitor", "first_time_highlights"],
  },

  "hololens-immersion": {
    contentLevels: {
      quick_story: {
        title: "Reconstructing Ancient Monuments in 3D",
        body: "An interactive mixed-reality experience inside the Cultural Commercial Building reconstructs painted temples and fragile chambers around you in spatial 3D.",
        estimatedReadSeconds: 25,
      },
      explore: {
        title: "Seeing Bare Limestone Restored to Vivid Color",
        body: "What survives today as bare desert limestone was originally vivid with ochre, Egyptian blue, malachite green, and gold leaf. Photogrammetry and mixed-reality headsets let visitors step into reconstructions of spaces too fragile for foot traffic.",
        keyTakeaway: "Spatial computing restores original pigment and architectural scale without physically altering ancient stone.",
      },
      deep_dive: {
        title: "Photogrammetry & Non-Invasive Digital Heritage",
        body: "Digital pigment reconstructions draw on microscopic paint traces documented by conservators. By pairing 3D laser scans with spatial audio, museums can contextualize architectural fragments while protecting fragile originals. Note: Live session slots and headset availability are demonstration simulations.",
        scholarlyContext: "Cultural Commercial Building [CCB] & Glass Court zone verified on GEM site plan; mixed-reality session details are demonstration content.",
      },
      young_explorer: {
        title: "Magic Glasses That Rebuild Ancient Temples",
        story: "Step into an interactive room where ancient temples and painted statues appear in glowing 3D right around you!",
        observationActivity: "After finishing the experience, look back at the real stone walls outside the room and name three colors ancient painters used on temples.",
        safetyNote: "Follow staff guidance when wearing headsets and stay within marked floor boundaries.",
      },
      accessible_alternative: {
        title: "Sensory & Headset Comfort Advisory",
        audioDescription: "An indoor modern media gallery using spatial audio and 3D light projections to illustrate reconstructed ancient architecture.",
        sensoryNotes: "Contains bright projections, spatial sound, and optional headsets — may not suit visitors sensitive to motion or visual stimulation.",
        seatedViewingTip: "Ask staff on site whether seated viewing or non-headset screen alternatives are available.",
        plainLanguageSummary: "A modern 3D digital room that shows what ancient Egyptian buildings looked like in full color.",
      },
    },
    verification: {
      accessibilityVerified: false,
      stepFreeVerified: true,
      elevatorLocationVerified: false,
      seatingVerified: false,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Demonstration mixed-reality stop; headset accessibility, seated options, sensory intensity, and photography rules are not verified — confirm on site.",
    },
    restAndFatigue: {
      isRestStop: false,
      physicalExertion: "low",
      sensoryIntensity: "intense",
      walkingMetersEstimate: 110,
    },
    thematicTags: ["immersive", "technology", "architecture", "color_reconstruction", "stem"],
    recommendedVisitModes: ["family_kids", "returning_visitor", "social_group_harmony"],
  },

  "children-museum": {
    contentLevels: {
      quick_story: {
        title: "Hands-On Discovery for Young Explorers",
        body: "Built for kids and families, the GEM Children's Museum & Park blends tactile puzzles, hieroglyph workshops, and outdoor play beside the west gardens.",
        estimatedReadSeconds: 25,
      },
      explore: {
        title: "Active Learning Across Generations",
        body: "Grounded in GEM's official Learning Brief (including workshops like 'Write Like an Ancient Egyptian' and 'Assemble the Chariot'), this dedicated zone invites children, parents, and grandparents to explore ancient STEM, hieroglyphs, and daily life together.",
        keyTakeaway: "Interactive tactile stations turn museum fatigue into active curiosity for multi-generational groups.",
      },
      deep_dive: {
        title: "Inclusive Museum Pedagogy & GEM Learning Programs",
        body: "GEM's official learning curriculum serves Grades 1–12 and explicitly includes inclusive programming for Kids with Special Needs. Tactile replicas, collaborative building blocks, and bilingual craft activities reinforce spatial reasoning and historical empathy.",
        scholarlyContext: "Verified in GEM Learning Brief (Legacy / Hassan Allam Holding) and Children's Park on GEM Master Site Plan.",
      },
      young_explorer: {
        title: "Your Own Ancient Egypt Workshop",
        story: "This whole zone is built just for you! Try interactive hieroglyph puzzles, explore how ancient builders balanced stone blocks, and stretch your legs in the Children's Park.",
        observationActivity: "Look for three animal symbols used in hieroglyphs (like a bird, a snake, or a lion) and trace their shapes in the air with your finger.",
        safetyNote: "Touch only the interactive hands-on stations clearly marked for play, and stay with your family group.",
      },
      accessible_alternative: {
        title: "Inclusive Family Space & Step-Free Access",
        audioDescription: "A bright, colorful ground-level discovery hall with interactive tables opening directly onto the shaded outdoor Children's Park.",
        sensoryNotes: "Lively, energetic family atmosphere with playful chatter; quiet shaded gardens sit immediately adjacent if a calm reset is needed.",
        seatedViewingTip: "Parent and grandparent benches ring the activity zones so adults can rest while keeping clear sightlines.",
        plainLanguageSummary: "A ground-floor kids' museum and outdoor park with hands-on games about ancient Egypt.",
      },
    },
    verification: {
      accessibilityVerified: true,
      stepFreeVerified: true,
      elevatorLocationVerified: false,
      seatingVerified: true,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Children's Park zone and GEM Learning programs are verified; confirm daily workshop times, restroom proximity, and photography rules on site.",
    },
    restAndFatigue: {
      isRestStop: false,
      physicalExertion: "moderate",
      sensoryIntensity: "moderate",
      walkingMetersEstimate: 140,
    },
    thematicTags: ["family", "kids", "hands_on", "education", "stem", "hieroglyphs", "verified_zone"],
    recommendedVisitModes: ["family_kids", "social_group_harmony"],
  },

  "conservation-center-overlook": {
    contentLevels: {
      quick_story: {
        title: "Modern Science Healing 3,000-Year-Old Treasures",
        body: "Inspired by GEM's world-renowned Conservation Center, this showcase reveals how microscopes, CT scans, and climate precision stabilize wood, linen, and gold.",
        estimatedReadSeconds: 25,
      },
      explore: {
        title: "Two Biographies: Ancient Craft & Modern Rescue",
        body: "GEM's Conservation Center (verified on the south-west site plan) is one of the largest heritage conservation complexes on earth, connected to the Museum Building by a vibration-safe underground tunnel. Conservators spent over a decade stabilizing Tutankhamun's fragile textiles, wood, and gilded panels.",
        keyTakeaway: "Every artifact on display survives today because of quiet scientific stewardship behind the scenes.",
      },
      deep_dive: {
        title: "Non-Invasive Diagnostics & Preventive Conservation",
        body: "Spectroscopy, X-ray fluorescence, and CT scanning uncover ancient adhesives, botanical residues, and original repair work without sampling fragile fabric. Micro-climate vitrines maintain strict humidity and low-lux lighting to halt organic decay. Note: Public access to active labs varies; this stop represents a demonstration showcase.",
        scholarlyContext: "Conservation Center zone verified on GEM Master Site Plan (Gate 7' side); public viewing showcase is demonstration content.",
      },
      young_explorer: {
        title: "Meet the Artifact Doctors",
        story: "Using tiny brushes, microscopes, and gentle light scanners, museum scientists act like doctors for ancient wood, cloth, and gold so they stay healthy for another thousand years.",
        observationActivity: "Look closely at a restored object or display panel and think like a scientist: which material looks hardest to protect — fragile cloth, cedar wood, or stone?",
        safetyNote: DEFAULT_SAFETY_NOTE,
      },
      accessible_alternative: {
        title: "Conservation Showcase Advisory",
        audioDescription: "A quiet scientific showcase illustrating conservation tables, magnification tools, and stabilized ancient materials.",
        sensoryNotes: "Calm, low-crowd demonstration zone located further out on the south-west campus.",
        seatedViewingTip: "Note that this south-west wing requires a longer outdoor campus walk; confirm shuttle or step-free access on site.",
        plainLanguageSummary: "A science showcase explaining how museum experts clean and protect ancient Egyptian objects.",
      },
    },
    verification: {
      accessibilityVerified: false,
      stepFreeVerified: false,
      elevatorLocationVerified: false,
      seatingVerified: false,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Demonstration showcase; public lab access, step-free pathways, seating, and photography rules are not verified in official GEM visitor guidance.",
    },
    restAndFatigue: {
      isRestStop: false,
      physicalExertion: "high",
      sensoryIntensity: "calm",
      walkingMetersEstimate: 280,
    },
    thematicTags: ["hidden_gem", "conservation", "science", "engineering", "academic", "quiet"],
    recommendedVisitModes: ["academic_study", "hidden_gems", "returning_visitor", "deep_cultural"],
  },

  "land-of-egypt-gardens": {
    contentLevels: {
      quick_story: {
        title: "A Shaded Botanical Pause With Ancient Flora",
        body: "Planted with native date palms, papyrus reeds, and citrus trees, the Land of Egypt Gardens offer a calm outdoor rest stop beside the west wing.",
        estimatedReadSeconds: 20,
      },
      explore: {
        title: "Living Motifs From Ancient Temple Columns",
        body: "The papyrus stalks, lotus buds, and palm fronds swaying along these shaded paths are the exact botanical forms carved into ancient Egyptian temple capitals inside. Wide paved paths and benches make this a restorative break between intense galleries.",
        keyTakeaway: "Stepping outside into native flora helps prevent museum fatigue and connects ancient art back to the living Nile landscape.",
      },
      deep_dive: {
        title: "Sacred Botany & Sustainable Desert Microclimate",
        body: "In ancient Egyptian symbolism, the blue lotus opening at dawn represented creation, while papyrus signified Lower Egypt and the sycamore fig offered afterlife shade. Modern drought-adapted landscaping and shaded water channels reduce campus heat-island intensity across the Giza escarpment.",
        scholarlyContext: "Land of Egypt Gardens verified on GEM Master Site Plan (west terrace adjacent to Children's Park).",
      },
      young_explorer: {
        title: "Plants Straight Out of Ancient Paintings",
        story: "Take a deep breath of fresh air! These gardens grow the exact same plants ancient Egyptians painted on temple walls — like tall date palms and papyrus reeds used to make paper.",
        observationActivity: "Find a palm tree or papyrus reed and trace its shape in the air — then remember it next time you see stone columns inside the museum!",
        safetyNote: "Stay on the paved garden walkways and admire the plants without picking leaves or flowers.",
      },
      accessible_alternative: {
        title: "Sensory Reset & Shaded Step-Free Oasis",
        audioDescription: "Wide, level limestone garden paths wind beneath date palms and papyrus beds with shaded seating alcoves and open sky.",
        sensoryNotes: "Calm, quiet outdoor refuge with natural breeze and dappled shade — ideal for sensory breaks and rest.",
        seatedViewingTip: "Shaded benches line the paved loop for effortless seated rest, hydration, and quiet conversation.",
        plainLanguageSummary: "A peaceful, shaded outdoor garden with benches and native Egyptian plants where you can rest.",
      },
    },
    verification: {
      accessibilityVerified: true,
      stepFreeVerified: true,
      elevatorLocationVerified: false,
      seatingVerified: true,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Land of Egypt Gardens zone is verified on GEM's site plan; confirm exact restroom proximity and photography rules on site.",
    },
    restAndFatigue: {
      isRestStop: true,
      physicalExertion: "low",
      sensoryIntensity: "calm",
      walkingMetersEstimate: 100,
    },
    thematicTags: ["rest_stop", "garden", "botany", "quiet", "sensory_friendly", "outdoor", "hidden_gem"],
    recommendedVisitModes: ["quiet_mindful", "senior_comfort", "family_kids", "hidden_gems", "photography_architecture"],
  },

  "fine-dining-terrace": {
    contentLevels: {
      quick_story: {
        title: "Recharge Overlooking the Giza Plateau",
        body: "GEM's southern Fine Dining terrace offers shaded seated meals and refreshments with wide views toward the Giza Plateau near Gate 7.",
        estimatedReadSeconds: 20,
      },
      explore: {
        title: "Hospitality Framed Against Antiquity",
        body: "Positioned along the southern edge of the Museum Building, the Fine Dining wing turns a mid-visit meal into part of the cultural experience. Contemporary Egyptian tableware and deep shaded overhangs provide thermal comfort while groups compare favorite discoveries.",
        keyTakeaway: "A proper seated meal restores focus for the second half of a longer museum journey.",
      },
      deep_dive: {
        title: "Culinary Continuity & Southern Terrace Architecture",
        body: "Ancient Egyptian tomb reliefs celebrate communal banquets featuring flatbread, dates, figs, honey, and spiced beverages — continuity echoed in modern Egyptian hospitality. Deep overhangs moderate southern desert glare. Note: Menus and live seating availability are demonstration placeholders.",
        scholarlyContext: "Fine Dining zone and Gate 7 access verified on GEM Master Site Plan (Pages 5–6).",
      },
      young_explorer: {
        title: "Refuel Like a Royal Explorer",
        story: "Time to refuel! Grab a cool drink and a tasty bite while resting your feet and looking out toward the Pyramids.",
        observationActivity: "While seated at the table, play a quick game: each person names one ancient object they saw today and one thing they want to discover next.",
        safetyNote: "Stay seated comfortably while eating and hydrate well before heading back to the galleries.",
      },
      accessible_alternative: {
        title: "Full Seated Rest & Dining Pause",
        audioDescription: "A sunlit, shaded southern terrace restaurant with comfortable table seating and panoramic views toward the desert plateau.",
        sensoryNotes: "Moderate dining-room ambience with full table seating and shaded shelter from outdoor heat.",
        seatedViewingTip: "Ideal full rest anchor for visitors needing extended seated recovery during 2+ hour visits.",
        plainLanguageSummary: "A sit-down restaurant terrace with shaded views toward the Pyramids where you can eat and rest.",
      },
    },
    verification: {
      accessibilityVerified: true,
      stepFreeVerified: true,
      elevatorLocationVerified: false,
      seatingVerified: true,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Fine Dining zone near Gate 7 is verified on GEM's site plan; menus, hours, and restroom proximity should be confirmed on site.",
    },
    restAndFatigue: {
      isRestStop: true,
      physicalExertion: "low",
      sensoryIntensity: "moderate",
      walkingMetersEstimate: 120,
    },
    thematicTags: ["rest_stop", "dining", "hospitality", "giza_plateau", "seating"],
    recommendedVisitModes: ["senior_comfort", "social_group_harmony", "family_kids"],
  },

  "glass-court-bazaar": {
    contentLevels: {
      quick_story: {
        title: "Sunlit Cafés, Craft Shops & Quick Recharge",
        body: "Directly north of the Grand Hall, the Glass Court & Cultural Commercial Building offers quick coffee, shaded seating, museum books, and contemporary Egyptian crafts.",
        estimatedReadSeconds: 20,
      },
      explore: {
        title: "A Civic Gathering Hub Between Galleries",
        body: "Extending GEM's triangular daylight roof into a bright indoor plaza, the Glass Court links the Grand Hall to Khufu's Boats Museum. It is the fastest stop for a 15-minute coffee break, browsing exhibition catalogs, or admiring contemporary Egyptian alabaster and textile artisans.",
        keyTakeaway: "An easy ground-level rest and regrouping hub that fits even tighter visit schedules.",
      },
      deep_dive: {
        title: "Daylight-Harvesting Canopy & Living Artisan Heritage",
        body: "Shaded glazing fills the Cultural Commercial Building [CCB] with diffused natural light while mitigating desert solar gain. Curated retail spaces connect ancient motifs seen in the galleries with living Egyptian workshops across alabaster carving, weaving, and metalwork.",
        scholarlyContext: "Cultural Commercial Building [CCB] & Glass Court verified on GEM Master Site Plan (Page 5).",
      },
      young_explorer: {
        title: "The Bright Indoor Plaza & Treasure Shop",
        story: "A sunny indoor square with cool snacks, picture books about ancient Egypt, and handmade crafts to explore!",
        observationActivity: "Look up at the giant glass roof above the plaza — how many triangle shapes can you count in the skylight beams?",
        safetyNote: "Keep close to your group in the busy plaza and ask before picking up fragile craft items.",
      },
      accessible_alternative: {
        title: "Level Indoor Rest & Café Hub",
        audioDescription: "A bright, climate-controlled ground-level indoor atrium with cafés, bookshops, and shaded seating beneath a geometric skylight.",
        sensoryNotes: "Lively indoor plaza with café bustle and diffused natural light; level tiled floors throughout.",
        seatedViewingTip: "Café tables and plaza benches provide quick 10–15 minute rest breaks without leaving the ground level.",
        plainLanguageSummary: "A bright indoor area on the ground floor with cafés, seating, and museum shops for a quick break.",
      },
    },
    verification: {
      accessibilityVerified: true,
      stepFreeVerified: true,
      elevatorLocationVerified: false,
      seatingVerified: true,
      restroomProximityVerified: false,
      photographyPolicy: "unverified_check_onsite",
      photographyVerified: false,
      verificationNote: "Glass Court & Cultural Commercial Building [CCB] are verified on GEM's site plan; confirm exact café hours and restroom locations on site.",
    },
    restAndFatigue: {
      isRestStop: true,
      physicalExertion: "low",
      sensoryIntensity: "moderate",
      walkingMetersEstimate: 90,
    },
    thematicTags: ["rest_stop", "dining", "crafts", "books", "architecture", "indoor"],
    recommendedVisitModes: ["quick_express", "senior_comfort", "social_group_harmony", "family_kids"],
  },
};
