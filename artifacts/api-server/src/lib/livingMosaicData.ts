import type { DnaDimensionKey } from "./gemData";

export type MosaicRoleKey = "young_explorer" | "engineering" | "history" | "art_detail";

export interface AsymmetricTilePiece {
  roleKey: MosaicRoleKey;
  roleLabelEn: string;
  roleLabelAr: string;
  clueTextEn: string;
  clueTextAr: string;
  lookUpTargetEn: string;
  lookUpTargetAr: string;
  askPartnerPromptEn: string;
  askPartnerPromptAr: string;
}

export interface AsymmetricMosaicTileSet {
  stopId: string;
  tiles: AsymmetricTilePiece[];
  combinedReveal: {
    titleEn: string;
    titleAr: string;
    synthesizedStoryEn: string;
    synthesizedStoryAr: string;
    tileBadgeEn: string;
    tileBadgeAr: string;
  };
}

export interface CuratedDnaEcho {
  id: string;
  stopId: string;
  archetypeKey: DnaDimensionKey;
  archetypeLabelEn: string;
  archetypeLabelAr: string;
  matchPercent: number;
  minutesAgo: number;
  secretEn: string;
  secretAr: string;
  lookUpHintEn: string;
  lookUpHintAr: string;
}

export interface LivingBridgeExtension {
  stopId: string;
  targetStopId: string;
  ringTag: "programming_learning" | "dining_contemporary";
  ringLabelEn: string;
  ringLabelAr: string;
  presentExtensionEn: string;
  presentExtensionAr: string;
  futureExtensionEn: string;
  futureExtensionAr: string;
  ageFitEn: string;
  ageFitAr: string;
  durationMinutes: number;
  walkMinutes: number;
  quickHookEn: string;
  quickHookAr: string;
}

export const LIVING_BRIDGES_BY_STOP: Record<string, LivingBridgeExtension> = {
  "tutankhamun-galleries": {
    stopId: "tutankhamun-galleries",
    targetStopId: "children-museum",
    ringTag: "programming_learning",
    ringLabelEn: "Ring 2 · Hands-On Learning",
    ringLabelAr: "الحلقة ٢ · التعلّم التفاعلي",
    presentExtensionEn: "'Assemble the Chariot' Hands-On Wooden Workshop",
    presentExtensionAr: "ورشة «ركّب العربة الحربية» الخشبية التفاعلية",
    futureExtensionEn: "Tutankhamun Immersive HoloLens Reconstruction",
    futureExtensionAr: "تجربة توت عنخ آمون بالواقع المختلط (HoloLens)",
    ageFitEn: "Ages 9–18 & Families",
    ageFitAr: "للأعمار ٩–١٨ والعائلات",
    durationMinutes: 15,
    walkMinutes: 3,
    quickHookEn: "Loved Tutankhamun's Chariot? Step into the Present: 15-min 'Assemble the Chariot' Workshop • 3 min away.",
    quickHookAr: "أعجبتك عربة توت عنخ آمون؟ انتقل للحاضر: ورشة «ركّب العربة» (١٥ د) • على بُعد ٣ دقائق.",
  },
  "royal-regalia-treasury": {
    stopId: "royal-regalia-treasury",
    targetStopId: "glass-court-bazaar",
    ringTag: "dining_contemporary",
    ringLabelEn: "Ring 3 · Contemporary Craft",
    ringLabelAr: "الحلقة ٣ · الحرف المعاصرة",
    presentExtensionEn: "'Make Your Jewellery' Workshop & Egyptian Artisans at CCB",
    presentExtensionAr: "ورشة «صمّم حُليّك» وحرفيو مصر المعاصرون في CCB",
    futureExtensionEn: "Contemporary Egyptian Design & Art Cairo Pop-Up",
    futureExtensionAr: "التصميم المصري المعاصر ومعرض آرت كايرو",
    ageFitEn: "All Ages",
    ageFitAr: "لجميع الأعمار",
    durationMinutes: 20,
    walkMinutes: 4,
    quickHookEn: "Inspired by royal goldsmiths? Try 'Make Your Jewellery' & Contemporary Egyptian Artisans at CCB • 4 min away.",
    quickHookAr: "ألهمتك صياغة الذهب الملكية؟ جرّب ورشة «صمّم حُليّك» والحرف المعاصرة في CCB • على بُعد ٤ دقائق.",
  },
  "daily-life-ostraca": {
    stopId: "daily-life-ostraca",
    targetStopId: "fine-dining-terrace",
    ringTag: "dining_contemporary",
    ringLabelEn: "Ring 3 · Gastronomy & Views",
    ringLabelAr: "الحلقة ٣ · المطاعم والإطلالة",
    presentExtensionEn: "Contemporary Egyptian Gastronomy & Giza-View Fine Dining",
    presentExtensionAr: "المطبخ المصري المعاصر وشرفة المطاعم المطلة على الجيزة",
    futureExtensionEn: "Seasonal Farm-to-Plateau Culinary Tasting",
    futureExtensionAr: "تذوق موسمي للمطبخ المصري بإطلالة الأهرامات",
    ageFitEn: "Adults & Families",
    ageFitAr: "للكبار والعائلات",
    durationMinutes: 30,
    walkMinutes: 4,
    quickHookEn: "From 3,300-year-old worker bread to today: Contemporary Egyptian Gastronomy overlooking the Pyramids • 4 min away.",
    quickHookAr: "من خبز عمّال مصر القديمة إلى اليوم: تجربة المطبخ المصري المعاصر بإطلالة الأهرامات • ٤ دقائق.",
  },
  "hanging-obelisk": {
    stopId: "hanging-obelisk",
    targetStopId: "children-museum",
    ringTag: "programming_learning",
    ringLabelEn: "Ring 2 · Learning Wing",
    ringLabelAr: "الحلقة ٢ · جناح التعلّم",
    presentExtensionEn: "'Write Like an Ancient Egyptian (Clay Cartouche)' & Pigment Making",
    presentExtensionAr: "ورشة «اكتب كمصري قديم (خرطوش الطين)» وصناعة الألوان",
    futureExtensionEn: "GEM Discovery Challenge Digital Trail",
    futureExtensionAr: "تحدي استكشاف المتحف الكبير التفاعلي",
    ageFitEn: "Ages 4–15 & Families",
    ageFitAr: "للأعمار ٤–١٥ والعائلات",
    durationMinutes: 20,
    walkMinutes: 3,
    quickHookEn: "Spotted Ramses II's hidden cartouche underneath? Carve your own in 'Write Like an Ancient Egyptian' • 3 min away.",
    quickHookAr: "شاهدت خرطوش رمسيس المخفي؟ انقش اسمك بالهيروغليفية في ورشة «خرطوش الطين» • ٣ دقائق.",
  },
  "grand-hall-ramses": {
    stopId: "grand-hall-ramses",
    targetStopId: "children-museum",
    ringTag: "programming_learning",
    ringLabelEn: "Ring 2 · Learning Wing",
    ringLabelAr: "الحلقة ٢ · جناح التعلّم",
    presentExtensionEn: "'Write Like an Ancient Egyptian (Clay Cartouche)' & Pigment Making",
    presentExtensionAr: "ورشة «اكتب كمصري قديم (خرطوش الطين)» وصناعة الألوان",
    futureExtensionEn: "GEM Talks & Monumental Architecture Studio",
    futureExtensionAr: "حوارات المتحف واستوديو العمارة الأثرية",
    ageFitEn: "Ages 4–15 & Families",
    ageFitAr: "للأعمار ٤–١٥ والعائلات",
    durationMinutes: 20,
    walkMinutes: 3,
    quickHookEn: "Stood beneath Ramses II? Step into the Learning Wing for 'Clay Cartouche' & Pigment Making • 3 min away.",
    quickHookAr: "وقفت أمام تمثال رمسيس الثاني؟ انتقل لجناح التعلّم لورشة «خرطوش الطين» والألوان • ٣ دقائق.",
  },
  "conservation-center-overlook": {
    stopId: "conservation-center-overlook",
    targetStopId: "hololens-immersion",
    ringTag: "programming_learning",
    ringLabelEn: "Ring 2 · STEM & Talks",
    ringLabelAr: "الحلقة ٢ · العلوم والحوارات",
    presentExtensionEn: "Ancient Engineering & STEM Challenge / GEM Talks",
    presentExtensionAr: "تحدي الهندسة القديمة والعلوم / حوارات المتحف",
    futureExtensionEn: "Bilingual Design & Mixed-Reality Conservation Lab",
    futureExtensionAr: "التصميم ثنائي اللغة ومعمل الترميم بالواقع المختلط",
    ageFitEn: "Ages 12+ & Adults",
    ageFitAr: "١٢ سنة فأكثر والكبار",
    durationMinutes: 15,
    walkMinutes: 3,
    quickHookEn: "Fascinated by live conservation science? Join the Ancient Engineering STEM Challenge & GEM Talks • 3 min away.",
    quickHookAr: "أعجبك علم الترميم الحي؟ انضم لتحدي الهندسة القديمة وحوارات المتحف • ٣ دقائق.",
  },
  "khufu-boats-museum": {
    stopId: "khufu-boats-museum",
    targetStopId: "hololens-immersion",
    ringTag: "programming_learning",
    ringLabelEn: "Ring 2 · STEM & Design",
    ringLabelAr: "الحلقة ٢ · الهندسة والتصميم",
    presentExtensionEn: "Ancient Engineering & STEM Challenge / Bilingual Design",
    presentExtensionAr: "تحدي الهندسة القديمة والتصميم ثنائي اللغة",
    futureExtensionEn: "HoloLens 1:1 Cedar Hull Structural Simulation",
    futureExtensionAr: "محاكاة هيكل مركب خوفو بالواقع المختلط",
    ageFitEn: "Ages 9+ & Adults",
    ageFitAr: "٩ سنوات فأكثر والكبار",
    durationMinutes: 15,
    walkMinutes: 3,
    quickHookEn: "Amazed by nail-free cedar engineering? Test your skills at the Ancient Engineering STEM Challenge • 3 min away.",
    quickHookAr: "أدهشتك هندسة الأرز بدون مسامير؟ جرّب تحدي الهندسة القديمة والعلوم • ٣ دقائق.",
  },
};

export function getLivingBridgeForStop(stopId: string): LivingBridgeExtension {
  if (LIVING_BRIDGES_BY_STOP[stopId]) {
    return LIVING_BRIDGES_BY_STOP[stopId];
  }
  return {
    stopId,
    targetStopId: "glass-court-bazaar",
    ringTag: "dining_contemporary",
    ringLabelEn: "Ring 3 · Contemporary Culture",
    ringLabelAr: "الحلقة ٣ · الثقافة المعاصرة",
    presentExtensionEn: "Art Cairo, GEM Talks & Contemporary Egyptian Craft at CCB",
    presentExtensionAr: "آرت كايرو وحوارات المتحف والحرف المصرية في CCB",
    futureExtensionEn: "Fine Dining Giza Panorama Terrace",
    futureExtensionAr: "شرفة المطاعم الفاخرة بإطلالة الأهرامات",
    ageFitEn: "All Ages",
    ageFitAr: "لجميع الأعمار",
    durationMinutes: 20,
    walkMinutes: 3,
    quickHookEn: "Bridge ancient inspiration into today: Contemporary Egyptian Craft & GEM Talks at CCB • 3 min away.",
    quickHookAr: "حوّل إلهام الماضي إلى الحاضر: الحرف المصرية المعاصرة وحوارات المتحف في CCB • ٣ دقائق.",
  };
}

export const CURATED_MOOD_TAGS = [
  { id: "awestruck", en: "Awestruck", ar: "منبهر" },
  { id: "mind_blown", en: "Mind-blown", ar: "مندهش" },
  { id: "peaceful", en: "Peaceful", ar: "هادئ" },
  { id: "curious", en: "Curious", ar: "فضولي" },
] as const;

export const ASYMMETRIC_TILES_BY_STOP: Record<string, AsymmetricMosaicTileSet> = {
  "khufu-boats-museum": {
    stopId: "khufu-boats-museum",
    tiles: [
      {
        roleKey: "young_explorer",
        roleLabelEn: "Young Explorer",
        roleLabelAr: "المستكشف الصغير",
        clueTextEn: "Spot the cedar planks tied together with rope—there isn't a single iron nail in this 43-meter ship!",
        clueTextAr: "انظر إلى ألواح خشب الأرز المربوطة بالحبال — لا يوجد مسمار حديدي واحد في هذه السفينة الضخمة!",
        lookUpTargetEn: "Look along the lower hull seams for woven rope lashings.",
        lookUpTargetAr: "ابحث على طول مفاصل الهيكل السفلي عن آثار ربط الحبال.",
        askPartnerPromptEn: "Ask your group: if there are no nails, how did it stay waterproof on the Nile?",
        askPartnerPromptAr: "اسأل مجموعتك: بدون مسامير، كيف لم تتسرب المياه داخل السفينة في النيل؟",
      },
      {
        roleKey: "engineering",
        roleLabelEn: "Engineering Lens",
        roleLabelAr: "عدسة الهندسة",
        clueTextEn: "Dry Lebanese cedar expands when wet, swelling the mortise-and-tenon joints into a watertight seal.",
        clueTextAr: "خشب الأرز اللبناني الجاف يتمدد عند ملامسة الماء فيغلق المفاصل بإحكام تام ضد التسرب.",
        lookUpTargetEn: "Notice the curved hull ribs flexing like a suspension bridge.",
        lookUpTargetAr: "لاحظ انحناء أضلاع الهيكل المصممة لامتصاص ضغط الأمواج.",
        askPartnerPromptEn: "Ask who spotted the rope lashings—and who knows how many puzzle pieces it was found in.",
        askPartnerPromptAr: "اسأل من وجد الحبال — ومن يعرف كم قطعة كانت السفينة مفككة إليها.",
      },
      {
        roleKey: "history",
        roleLabelEn: "History Lens",
        roleLabelAr: "عدسة التاريخ",
        clueTextEn: "Archaeologists discovered this vessel disassembled into 1,224 numbered pieces inside a sealed limestone pit beside the Great Pyramid.",
        clueTextAr: "اكتشف الأثريون السفينة مفككة إلى ١٢٢٤ قطعة مرقّمة داخل حفرة جيرية محكمة الإغلاق بجوار الهرم الأكبر.",
        lookUpTargetEn: "Scan the stern canopy where the pharaoh's spirit sailed with the sun god Ra.",
        lookUpTargetAr: "تأمل المقصورة الخلفية التي صُممت لإبحار روح الملك خوفو مع إله الشمس.",
        askPartnerPromptEn: "Combine your piece count with the rope & wood-swelling clues to unlock the full tile.",
        askPartnerPromptAr: "ادمج عدد القطع مع لغز الحبال وتمدد الخشب لفتح القطعة الكاملة.",
      },
    ],
    combinedReveal: {
      titleEn: "The 1,224-Piece Nail-Free Solar Vessel",
      titleAr: "سفينة الشمس ذات الـ ١٢٢٤ قطعة بدون مسامير",
      synthesizedStoryEn:
        "Built 4,600 years ago from Lebanese cedar, Khufu's 43-meter solar boat relied on rope tension and water-swelling joinery rather than metal nails—then was carefully disassembled into 1,224 numbered pieces so the pharaoh could reassemble and sail it into eternity.",
      synthesizedStoryAr:
        "بُنيت سفينة خوفو منذ ٤٦٠٠ عام من خشب الأرز اللبناني بتقنية شد الحبال وتمدد الخشب بدون مسمار واحد، ثم فُككت بعناية إلى ١٢٢٤ قطعة مرقّمة لترافق الملك في رحلته الأبدية.",
      tileBadgeEn: "Solar Shipwrights",
      tileBadgeAr: "صنّاع سفينة الشمس",
    },
  },
  "tutankhamun-galleries": {
    stopId: "tutankhamun-galleries",
    tiles: [
      {
        roleKey: "young_explorer",
        roleLabelEn: "Young Explorer",
        roleLabelAr: "المستكشف الصغير",
        clueTextEn: "Find the tiny carved footprints or everyday childhood objects beside the golden throne—King Tut was only 9 when he became pharaoh!",
        clueTextAr: "ابحث عن الألعاب والأدوات اليومية بجوار العرش الذهبي — توت عنخ آمون تولّى الحكم وعمره ٩ سنوات فقط!",
        lookUpTargetEn: "Look at the inlaid backrest of the Golden Throne for a tender royal scene.",
        lookUpTargetAr: "انظر إلى مسند العرش الذهبي لترى مشهداً إنسانياً دافئاً بين الملك وزوجته.",
        askPartnerPromptEn: "Ask your group: what clue on the golden mask proves it was rushed or adapted?",
        askPartnerPromptAr: "اسأل مجموعتك: ما التفاصيل الدقيقة في القناع الذهبي التي تدهش الخبراء؟",
      },
      {
        roleKey: "art_detail",
        roleLabelEn: "Art & Craft Lens",
        roleLabelAr: "عدسة التفاصيل الفنية",
        clueTextEn: "Look closely at the mask's blue stripes: ancient goldsmiths inlaid genuine Afghan lapis lazuli and colored glass into solid 11-kilogram gold.",
        clueTextAr: "دقّق في الخطوط الزرقاء على القناع: صاغة مصر القديمة طعّموا ١١ كيلوجراماً من الذهب الخالص بحجر اللازورد الأفغاني والزجاج الملون.",
        lookUpTargetEn: "Inspect the tiny quartz-and-obsidian eyes catching the gallery spotlight.",
        lookUpTargetAr: "تأمل العيون المصنوعة من الكوارتز والأوبسيديان تحت إضاءة القاعة.",
        askPartnerPromptEn: "Ask the History lens why all 5,000+ objects are finally reunited here for the first time.",
        askPartnerPromptAr: "اسأل عدسة التاريخ لماذا تجتمع أكثر من ٥٠٠٠ قطعة هنا معاً لأول مرة.",
      },
      {
        roleKey: "history",
        roleLabelEn: "History Lens",
        roleLabelAr: "عدسة التاريخ",
        clueTextEn: "For a century after Howard Carter's 1922 discovery, the collection was split across storage rooms—GEM displays the complete tomb ensemble together for the first time.",
        clueTextAr: "لقرن كامل بعد اكتشاف هوارد كارتر عام ١٩٢٢، كانت المجموعة موزعة بين المخازن — ويعرضها المتحف الكبير كاملة معاً لأول مرة في التاريخ.",
        lookUpTargetEn: "Trace how the nested gilded shrines encircle the inner funerary treasures.",
        lookUpTargetAr: "تتبّع تدرج المقاصير المذهّبة التي أحاطت بالتابوت الملكي.",
        askPartnerPromptEn: "Merge the boy-king's human story with the goldsmithing to lock your Tutankhamun tile.",
        askPartnerPromptAr: "ادمج حكاية الملك الشاب مع أسرار الصياغة الذهبية لقفل قطعة توت عنخ آمون.",
      },
    ],
    combinedReveal: {
      titleEn: "The Complete Tomb of the Boy King",
      titleAr: "المقبرة الكاملة للملك الشاب",
      synthesizedStoryEn:
        "Behind the 11-kilogram lapis-and-gold funerary mask was a real teenager who loved board games, archery, and his wife Ankhesenamun. Seeing all 5,000+ objects reunited at GEM restores the full human portrait of Tutankhamun.",
      synthesizedStoryAr:
        "خلف القناع الذهبي المرصع باللازورد بوزن ١١ كجم كان هناك شاب حقيقي أحب الألعاب والرماية وزوجته عنخ إس إن آمون. عرض المجموعة كاملة معاً يعيد رسم صورته الإنسانية الكاملة.",
      tileBadgeEn: "Guardians of the Golden Tomb",
      tileBadgeAr: "حراس المقبرة الذهبية",
    },
  },
  "grand-hall-ramses": {
    stopId: "grand-hall-ramses",
    tiles: [
      {
        roleKey: "young_explorer",
        roleLabelEn: "Young Explorer",
        roleLabelAr: "المستكشف الصغير",
        clueTextEn: "Stand by the pedestal and look straight up: this granite statue weighs 83 tons—as heavy as 14 African elephants!",
        clueTextAr: "قف بجانب القاعدة وانظر للأعلى: هذا التمثال يزن ٨٣ طناً — أي بوزن ١٤ فيلاً إفريقياً!",
        lookUpTargetEn: "Look near Ramses II's left leg—can you spot a much smaller carved figure?",
        lookUpTargetAr: "انظر بجوار ساق رمسيس الثاني اليسرى — هل ترى تمثالاً صغيراً منحوتاً بجانبه؟",
        askPartnerPromptEn: "Ask your group: why did the museum architects leave the roof open to sunlight here?",
        askPartnerPromptAr: "اسأل مجموعتك: لماذا صمّم المهندسون سقف البهو العظيم ليسمح بدخول ضوء الشمس؟",
      },
      {
        roleKey: "engineering",
        roleLabelEn: "Engineering Lens",
        roleLabelAr: "عدسة الهندسة",
        clueTextEn: "The Grand Hall's translucent roof and solar alignment are engineered so sunlight illuminates Ramses II's face on February 21—echoing Abu Simbel.",
        clueTextAr: "صُمم سقف البهو العظيم بزاوية فلكية دقيقة لتتعامد الشمس على وجه رمسيس الثاني في ٢١ فبراير تماماً كمعبد أبو سمبل.",
        lookUpTargetEn: "Trace the angled skylight beams overhead pointing toward the statue's crown.",
        lookUpTargetAr: "تتبّع خطوط السقف المائلة التي توجّه الضوء نحو تاج التمثال.",
        askPartnerPromptEn: "Ask who spotted the smaller figure beside the king's leg!",
        askPartnerPromptAr: "اسأل من لاحظ الشكل الصغير المنحوت بجوار ساق الملك!",
      },
      {
        roleKey: "history",
        roleLabelEn: "History Lens",
        roleLabelAr: "عدسة التاريخ",
        clueTextEn: "Carved 3,200 years ago for the Great Temple of Ptah in Memphis, this colossus stood in downtown Cairo for decades before its ceremonial procession to GEM.",
        clueTextAr: "نُحت هذا التمثال منذ ٣٢٠٠ عام لمعبد بتاح في منف، ووقف في قلب القاهرة لعقود قبل موكبه المهيب إلى المتحف الكبير.",
        lookUpTargetEn: "Read the bold sunken cartouches across the king's shoulders and belt.",
        lookUpTargetAr: "تأمل الخراطيش الملكية المحفورة بعمق على كتفي الملك وحزامه.",
        askPartnerPromptEn: "Combine the 83-ton scale, solar alignment, and Memphis origin to lock the Grand Hall tile.",
        askPartnerPromptAr: "ادمج الوزن الهائل والتعامد الشمسي ورحلة التمثال لقفل قطعة البهو العظيم.",
      },
    ],
    combinedReveal: {
      titleEn: "The Sun-Aligned Colossus of Memphis",
      titleAr: "العملاق المتعامد مع الشمس",
      synthesizedStoryEn:
        "Weighing 83 tons of Aswan red granite, Ramses II's colossus traveled from ancient Memphis to downtown Cairo and finally to GEM's sunlit atrium—where modern architects recreated the solar miracle of Abu Simbel inside the museum.",
      synthesizedStoryAr:
        "بوزن ٨٣ طناً من جرانيت أسوان الوردي، انتقل تمثال رمسيس الثاني من منف القديمة إلى قلب القاهرة ثم إلى البهو العظيم حيث أعاد المعماريون إحياء معجزة تعامد الشمس داخله.",
      tileBadgeEn: "Solar Atrium Witnesses",
      tileBadgeAr: "شهود البهو الشمسي",
    },
  },
  "grand-staircase": {
    stopId: "grand-staircase",
    tiles: [
      {
        roleKey: "young_explorer",
        roleLabelEn: "Young Explorer",
        roleLabelAr: "المستكشف الصغير",
        clueTextEn: "Count how many different animal-headed gods or royal crowns you can spot as you climb—every level tells a new chapter!",
        clueTextAr: "عدّ كم تاجاً ملكياً أو رمزاً للآلهة يمكنك رصده أثناء الصعود — كل مستوى يحكي فصلاً جديداً!",
        lookUpTargetEn: "Look up at the giant glass wall ahead—what famous triangles are waiting at the top?",
        lookUpTargetAr: "انظر نحو الجدار الزجاجي العملاق في الأعلى — ما المثلثات الشهيرة التي تنتظرك؟",
        askPartnerPromptEn: "Ask your group: how are the 60+ statues organized as you move upward?",
        askPartnerPromptAr: "اسأل مجموعتك: كيف تم ترتيب أكثر من ٦٠ تمثالاً أثناء الصعود؟",
      },
      {
        roleKey: "history",
        roleLabelEn: "History Lens",
        roleLabelAr: "عدسة التاريخ",
        clueTextEn: "The Grand Staircase is curated into four ascending themes: Royal Image, Divine Houses, Kings & Gods, and the Journey to Eternity.",
        clueTextAr: "ينقسم الدرج العظيم إلى أربعة محاور صاعدة: الصورة الملكية، بيوت الآلهة، الملوك والآلهة، والرحلة إلى الأبدية.",
        lookUpTargetEn: "Notice how human-scale rulers at the bottom transition to eternal funerary monuments at the top.",
        lookUpTargetAr: "لاحظ الانتقال من تماثيل الملوك في الأسفل إلى شواهد الأبدية في القمة.",
        askPartnerPromptEn: "Combine your four-chapter map with the panoramic vista at the summit!",
        askPartnerPromptAr: "ادمج خريطة الفصول الأربعة مع الإطلالة البانورامية في القمة!",
      },
    ],
    combinedReveal: {
      titleEn: "Four Chapters Ascending to the Pyramids",
      titleAr: "أربعة فصول تصعد نحو الأهرامات",
      synthesizedStoryEn:
        "More than a staircase, this six-story chronological gallery guides you through four curatorial themes of Egyptian kingship and eternity—culminating in a breathtaking unobstructed frame of the Giza Pyramids.",
      synthesizedStoryAr:
        "أكثر من مجرد درج، إنه معرض زمني من ستة طوابق يأخذك عبر أربعة محاور للملكية والأبدية، وينتهي بإطلالة مذهلة ومباشرة على أهرامات الجيزة.",
      tileBadgeEn: "Ascenders of Eternity",
      tileBadgeAr: "صاعدو طريق الأبدية",
    },
  },
  "conservation-center-overlook": {
    stopId: "conservation-center-overlook",
    tiles: [
      {
        roleKey: "engineering",
        roleLabelEn: "Science & Engineering",
        roleLabelAr: "عدسة العلم والهندسة",
        clueTextEn: "Conservators here use non-invasive laser spectroscopy and 3D microscopy to detect invisible ancient pigments before touching a single millimeter of wood.",
        clueTextAr: "يستخدم خبراء الترميم هنا التحليل الطيفي بالليزر والمجاهر ثلاثية الأبعاد لاكتشاف الألوان الخفية قبل لمس ملليمتر واحد من الأثر.",
        lookUpTargetEn: "Look for the climate-controlled benches and precision optical lenses.",
        lookUpTargetAr: "لاحظ طاولات العمل المكيفة والمجاهر الدقيقة داخل المختبر.",
        askPartnerPromptEn: "Ask your partner: how many specialized labs operate inside GEM's Conservation Center?",
        askPartnerPromptAr: "اسأل شريكك: كم مختبراً متخصصاً يعمل داخل مركز ترميم المتحف الكبير؟",
      },
      {
        roleKey: "history",
        roleLabelEn: "Human Craft Lens",
        roleLabelAr: "عدسة الإنسان والحرفة",
        clueTextEn: "Over 19 specialized laboratories—for wood, textiles, papyrus, stone, and mummies—connect directly to the museum via an underground tunnel.",
        clueTextAr: "أكثر من ١٩ مختبراً متخصصاً للأخشاب والمنسوجات والبردي والأحجار تتصل بالمتحف عبر نفق أرضي آمن.",
        lookUpTargetEn: "Watch how modern Egyptian specialists continue the craft of ancient artisans.",
        lookUpTargetAr: "شاهد كيف يواصل المرممون المصريون اليوم حرفة الفنانين القدماء.",
        askPartnerPromptEn: "Lock the tile to celebrate the hidden hands keeping 5,000 years alive.",
        askPartnerPromptAr: "اقفل القطعة تقديراً للأيادي الخفية التي تحفظ ٥٠٠٠ عام من التاريخ.",
      },
    ],
    combinedReveal: {
      titleEn: "Where Lasers Heal 3,000-Year-Old Craft",
      titleAr: "حيث يعيد الليزر الحياة لحرفة عمرها ٣٠٠٠ عام",
      synthesizedStoryEn:
        "GEM is not only a showcase—it is the world's largest archaeological conservation hub, where 19 specialized labs use laser diagnostics and microscopic craft to rescue fragile artifacts for the next millennium.",
      synthesizedStoryAr:
        "المتحف الكبير ليس قاعة عرض فحسب، بل أكبر مركز ترميم أثري في العالم حيث تعمل ١٩ وحدة متخصصة بالليزر والمجاهر لحماية الآثار للألفية القادمة.",
      tileBadgeEn: "Timekeepers of Craft",
      tileBadgeAr: "حراس الحرفة والزمن",
    },
  },
  "hanging-obelisk": {
    stopId: "hanging-obelisk",
    tiles: [
      {
        roleKey: "young_explorer",
        roleLabelEn: "Young Explorer",
        roleLabelAr: "المستكشف الصغير",
        clueTextEn: "Step onto the glass viewing floor and look straight up: you can read a secret royal signature on the bottom of a giant granite needle!",
        clueTextAr: "قف على الأرضية الزجاجية وانظر للأعلى مباشرة: يمكنك قراءة توقيع ملكي سري محفور أسفل المسلة!",
        lookUpTargetEn: "Spot the oval cartouche ring carved into the underside of the pink granite.",
        lookUpTargetAr: "ابحث عن الخرطوش البيضاوي المحفور في قاعدة الجرانيت الوردية.",
        askPartnerPromptEn: "Ask your group: why would Ramses II carve his name where nobody was supposed to see it?",
        askPartnerPromptAr: "اسأل مجموعتك: لماذا نقش رمسيس الثاني اسمه في مكان لم يكن من المفترض أن يراه أحد؟",
      },
      {
        roleKey: "engineering",
        roleLabelEn: "Engineering Lens",
        roleLabelAr: "عدسة الهندسة",
        clueTextEn: "Four structural columns cradle the 16-meter fractured Aswan granite shaft without drilling a single destructive bolt into the ancient stone.",
        clueTextAr: "أربعة أعمدة هندسية تحمل المسلة الجرانيتية بطول ١٦ متراً دون حفر مسمار واحد يضر بالحجر الأثري.",
        lookUpTargetEn: "Notice how the cradle isolates vibration while opening a walkable oculus underneath.",
        lookUpTargetAr: "لاحظ كيف توزّع القاعدة الأحمال بدقة مع فتح نافذة رؤية سفلية.",
        askPartnerPromptEn: "Combine the hidden signature with the zero-bolt suspension to lock your arrival tile.",
        askPartnerPromptAr: "ادمج التوقيع السري مع التعليق الهندسي الذكي لقفل قطعة المسلة المعلقة.",
      },
    ],
    combinedReveal: {
      titleEn: "The World's First Suspended Obelisk",
      titleAr: "أول مسلة معلقة في العالم",
      synthesizedStoryEn:
        "For 3,200 years, Ramses II's underside cartouche was sealed against stone—an eternal ownership seal meant for the gods. GEM's non-invasive four-pillar cradle turned structural engineering into a window onto a hidden message.",
      synthesizedStoryAr:
        "لمدة ٣٢٠٠ عام، ظل خرطوش رمسيس الثاني السفلي مخفياً كختم أبدي. بفضل الهندسة المصرية الحديثة، أصبحت المسلة المعلقة نافذة تكشف هذه الرسالة السرية لأول مرة.",
      tileBadgeEn: "Threshold Decoders",
      tileBadgeAr: "فكاكو شفرة البوابة",
    },
  },
  "giza-panoramic-window": {
    stopId: "giza-panoramic-window",
    tiles: [
      {
        roleKey: "engineering",
        roleLabelEn: "Architecture Lens",
        roleLabelAr: "عدسة العمارة",
        clueTextEn: "GEM's entire triangular roof and façade axes radiate directly from the apexes of the three Giza Pyramids two kilometers away.",
        clueTextAr: "محاور واجهة المتحف المثلثة وسقفه تمتد هندسياً مباشرة من قمم أهرامات الجيزة الثلاثة على بُعد كيلومترين.",
        lookUpTargetEn: "Line up the museum's translucent alabaster triangles with Khufu's Pyramid outside.",
        lookUpTargetAr: "قارن المثلثات المعمارية في الواجهة مع قمة هرم خوفو في الأفق.",
        askPartnerPromptEn: "Ask your partner what artifact they just saw that originally lived out on that exact plateau!",
        askPartnerPromptAr: "اسأل شريكك عن الأثر الذي شاهده للتو وكان موجوداً في تلك الهضبة بالذات!",
      },
      {
        roleKey: "art_detail",
        roleLabelEn: "Vista & Light Lens",
        roleLabelAr: "عدسة الضوء والإطلالة",
        clueTextEn: "This panoramic frame is intentionally placed at the climax of the Grand Staircase—connecting the objects inside to the landscape that birthed them.",
        clueTextAr: "وُضعت هذه النافذة البانورامية في قمة الدرج العظيم لتربط الآثار داخل القاعات بالهضبة التي وُلدت فيها.",
        lookUpTargetEn: "Notice how desert daylight shifts the limestone colors from ivory to warm gold.",
        lookUpTargetAr: "لاحظ كيف يحوّل ضوء الصحراء ألوان الحجر الجيري من العاجي إلى الذهبي الدافئ.",
        askPartnerPromptEn: "Lock this tile together at the Pyramids horizon!",
        askPartnerPromptAr: "اقفل هذه القطعة معاً أمام أفق الأهرامات!",
      },
    ],
    combinedReveal: {
      titleEn: "Where Architecture Meets the Giza Horizon",
      titleAr: "حيث تلتقي العمارة بأفق الجيزة",
      synthesizedStoryEn:
        "GEM's architects aligned the building's geometry directly to the three Pyramids of Giza—turning the museum itself into a modern lens bridging 4,500 years of Egyptian landscape and craft.",
      synthesizedStoryAr:
        "وجّه معماريو المتحف خطوطه الهندسية مباشرة نحو أهرامات الجيزة الثلاثة، ليصبح المبنى نفسه جسراً بصرياً يربط ٤٥٠٠ عام من التاريخ بالطبيعة.",
      tileBadgeEn: "Horizon Aligners",
      tileBadgeAr: "راصدو أفق الجيزة",
    },
  },
  "hololens-immersion": {
    stopId: "hololens-immersion",
    tiles: [
      {
        roleKey: "young_explorer",
        roleLabelEn: "Young Explorer",
        roleLabelAr: "المستكشف الصغير",
        clueTextEn: "Mixed reality lets ancient painted colors pop back onto weathered limestone right in front of your eyes—no dark VR blackout!",
        clueTextAr: "الواقع المختلط يعيد الألوان الأصلية الزاهية على الأحجار أمام عينيك مباشرة دون أن يعزلك عن القاعة!",
        lookUpTargetEn: "Compare a bare stone relief with its vivid reconstructed mineral pigments.",
        lookUpTargetAr: "قارن النقش الحجري العادي بألوانه الأصلية المستعادة رقمياً.",
        askPartnerPromptEn: "Ask your group: which ancient color surprises you most—Egyptian blue or ochre gold?",
        askPartnerPromptAr: "اسأل مجموعتك: أي لون قديم أدهشك أكثر — الأزرق المصري أم الذهبي؟",
      },
      {
        roleKey: "engineering",
        roleLabelEn: "Immersion Tech Lens",
        roleLabelAr: "عدسة التقنية الغامرة",
        clueTextEn: "Spatial holograms are anchored to real curatorial scans, letting visitors walk around reconstructed shrines at 1:1 scale.",
        clueTextAr: "تعتمد الهولوجرامات على مسح أثري دقيق بنسبة ١:١ لتتجول حول المقاصير المستعادة كما كانت.",
        lookUpTargetEn: "Watch how light and sound cues react as you step closer to the reconstructed scene.",
        lookUpTargetAr: "لاحظ كيف يتفاعل الضوء والصوت مع خطواتك داخل التجربة.",
        askPartnerPromptEn: "Lock the Immersion tile to bridge ancient craft and modern technology.",
        askPartnerPromptAr: "اقفل قطعة التقنية الغامرة لربط الإبداع القديم بالمستقبل.",
      },
    ],
    combinedReveal: {
      titleEn: "Restoring Lost Color in Real Space",
      titleAr: "إعادة الألوان المفقودة في الفضاء الحقيقي",
      synthesizedStoryEn:
        "Ancient Egyptian temples were never monochrome stone—they blazed with Egyptian blue, malachite green, and gold leaf. GEM's HoloLens immersion restores that original vibrancy using curatorial pigment research.",
      synthesizedStoryAr:
        "لم تكن معابد مصر القديمة أحجاراً باهتة أبداً، بل كانت تزخر بالأزرق المصري والأخضر والذهب. تعيد تجربة HoloLens هذا البريق الأصلي استناداً لأبحاث الصبغات الأثرية.",
      tileBadgeEn: "Spectrum Travelers",
      tileBadgeAr: "مسافرو الألوان",
    },
  },
};

export const CURATED_ECHOES_BY_STOP: Record<string, CuratedDnaEcho[]> = {
  "khufu-boats-museum": [
    {
      id: "echo-khufu-eng",
      stopId: "khufu-boats-museum",
      archetypeKey: "engineeringInnovation",
      archetypeLabelEn: "Silent Engineering Explorer",
      archetypeLabelAr: "مستكشف الهندسة الصامتة",
      matchPercent: 95,
      minutesAgo: 28,
      secretEn: "Stand by the starboard curve and trace the rope-lashing channels—ancient shipwrights tightened the whole 43m hull using water swelling instead of a single iron nail.",
      secretAr: "قف عند انحناء الجانب الأيمن وتتبّع قنوات الحبال — شدّ البنّاؤون هيكل السفينة بطول ٤٣ متراً بتمدد الخشب في الماء دون مسمار حديدي واحد.",
      lookUpHintEn: "Look near the mid-hull ribs at eye level.",
      lookUpHintAr: "انظر عند منتصف أضلاع الهيكل بمستوى العين.",
    },
    {
      id: "echo-khufu-mys",
      stopId: "khufu-boats-museum",
      archetypeKey: "mystery",
      archetypeLabelEn: "Seeker of Ancient Mysteries",
      archetypeLabelAr: "باحث في ألغاز الحضارة",
      matchPercent: 92,
      minutesAgo: 44,
      secretEn: "Notice the wear marks on the steering oars—Egyptologists still debate whether this vessel carried Khufu's funeral procession on the Nile before being buried in 1,224 pieces.",
      secretAr: "لاحظ آثار الاحتكاك على المجاديف — لا يزال العلماء يتساءلون إن كانت السفينة قد أبحرت فعلاً في جنازة خوفو قبل دفنها مفككة إلى ١٢٢٤ قطعة.",
      lookUpHintEn: "Inspect the twin steering blades at the stern.",
      lookUpHintAr: "دقّق في مجدافي التوجيه في مؤخرة السفينة.",
    },
  ],
  "tutankhamun-galleries": [
    {
      id: "echo-tut-art",
      stopId: "tutankhamun-galleries",
      archetypeKey: "artisticDetail",
      archetypeLabelEn: "Observer of Timeless Details",
      archetypeLabelAr: "متأمل التفاصيل الخالدة",
      matchPercent: 96,
      minutesAgo: 19,
      secretEn: "Step slightly to the side of the Golden Mask so the spotlight catches the quartz-and-obsidian eyes—and look at the back of the collar where a protective spell from the Book of the Dead is engraved.",
      secretAr: "تحرّك قليلاً بجانب القناع الذهبي ليلتقط الضوء عيون الكوارتز والأوبسيديان، وتأمل النقش السحري من كتاب الموتى على ظهر الياقة.",
      lookUpHintEn: "Walk 360° around the central vitrine.",
      lookUpHintAr: "تجوّل حول الفاترينة المركزية بزاوية كاملة.",
    },
    {
      id: "echo-tut-hum",
      stopId: "tutankhamun-galleries",
      archetypeKey: "humanStories",
      archetypeLabelEn: "Discoverer of Human Stories",
      archetypeLabelAr: "مكتشف الحكايات الإنسانية",
      matchPercent: 94,
      minutesAgo: 35,
      secretEn: "Don't miss the Golden Throne's backrest: Tutankhamun's wife Ankhesenamun gently anoints his shoulder with perfume while the sun's rays end in tiny blessing hands—the most tender scene in royal art.",
      secretAr: "لا تفوّت مسند العرش الذهبي: عنخ إس إن آمون تطيّب كتف زوجها بالعطر تحت أشعة الشمس المنتهية بأيدٍ صغيرة — أرق مشهد إنساني في الفن الملكي.",
      lookUpHintEn: "Look directly at the inlaid gold backrest panel.",
      lookUpHintAr: "انظر مباشرة إلى اللوحة المطعّمة في مسند العرش.",
    },
  ],
  "grand-hall-ramses": [
    {
      id: "echo-ramses-mon",
      stopId: "grand-hall-ramses",
      archetypeKey: "monumentality",
      archetypeLabelEn: "Witness of Monumental Scale",
      archetypeLabelAr: "شاهد العظمة والضخامة",
      matchPercent: 95,
      minutesAgo: 14,
      secretEn: "Walk five paces back toward the reflecting pool and look up: the entire 83-ton granite colossus is framed inside a giant desert-stone triangle pointing straight toward the Giza Plateau.",
      secretAr: "تراجع خمس خطوات نحو البركة العاكسة وانظر للأعلى: التمثال البالغ وزنه ٨٣ طناً يتوسط مثلثاً معمارياً ضخماً يشير مباشرة نحو هضبة الجيزة.",
      lookUpHintEn: "Stand near the reflecting water edge.",
      lookUpHintAr: "قف بالقرب من حافة المياه العاكسة.",
    },
    {
      id: "echo-ramses-eng",
      stopId: "grand-hall-ramses",
      archetypeKey: "engineeringInnovation",
      archetypeLabelEn: "Silent Engineering Explorer",
      archetypeLabelAr: "مستكشف الهندسة الصامتة",
      matchPercent: 93,
      minutesAgo: 31,
      secretEn: "Look up at the louvered skylight angle above Ramses II's crown—engineers calibrated it so a beam of sunlight strikes his face on February 21, echoing Abu Simbel.",
      secretAr: "انظر إلى زاوية السقف فوق تاج رمسيس الثاني — صممها المهندسون لتتعامد أشعة الشمس على وجهه يوم ٢١ فبراير مثل معبد أبو سمبل.",
      lookUpHintEn: "Check the diagonal sunbeams across the upper granite.",
      lookUpHintAr: "تتبّع خطوط الضوء القطرية فوق الجرانيت.",
    },
  ],
  "grand-staircase": [
    {
      id: "echo-stair-mon",
      stopId: "grand-staircase",
      archetypeKey: "monumentality",
      archetypeLabelEn: "Witness of Monumental Scale",
      archetypeLabelAr: "شاهد العظمة والضخامة",
      matchPercent: 94,
      minutesAgo: 22,
      secretEn: "Pause at the third landing and turn around before reaching the top—you'll see 3,000 years of royal statues cascading down toward Ramses II in one unbroken axial line.",
      secretAr: "توقّف عند المستوى الثالث والتفت للخلف قبل الوصول للقمة — سترى ٣٠٠٠ عام من التماثيل الملكية تمتد في محور واحد متواصل نحو رمسيس الثاني.",
      lookUpHintEn: "Look back down the central axis from Landing 3.",
      lookUpHintAr: "انظر للخلف على المحور الأوسط من المستوى الثالث.",
    },
  ],
  "conservation-center-overlook": [
    {
      id: "echo-cons-eng",
      stopId: "conservation-center-overlook",
      archetypeKey: "engineeringInnovation",
      archetypeLabelEn: "Silent Engineering Explorer",
      archetypeLabelAr: "مستكشف الهندسة الصامتة",
      matchPercent: 97,
      minutesAgo: 40,
      secretEn: "Look closely at the multispectral imaging stations—modern Egyptian conservators uncover faded ancient brushstrokes invisible to the naked eye before stabilizing a single wood joint.",
      secretAr: "تأمل أجهزة التصوير متعدد الأطياف — يكشف المرممون المصريون ضربات فرشاة قديمة غير مرئية بالعين المجردة قبل تثبيت أي قطعة خشبية.",
      lookUpHintEn: "Look across the glass studio overlook.",
      lookUpHintAr: "انظر عبر النافذة الزجاجية لمختبر الترميم.",
    },
  ],
  "hanging-obelisk": [
    {
      id: "echo-obelisk-mys",
      stopId: "hanging-obelisk",
      archetypeKey: "mystery",
      archetypeLabelEn: "Seeker of Ancient Mysteries",
      archetypeLabelAr: "باحث في ألغاز الحضارة",
      matchPercent: 94,
      minutesAgo: 12,
      secretEn: "Stand right in the center of the glass oculus and look straight up: you're one of the first generations in 3,200 years to read Ramses II's hidden underside cartouche.",
      secretAr: "قف في منتصف الأرضية الزجاجية وانظر للأعلى مباشرة: أنت من أوائل الأجيال منذ ٣٢٠٠ عام التي تقرأ خرطوش رمسيس الثاني المخفي أسفل المسلة.",
      lookUpHintEn: "Look directly overhead through the glass floor.",
      lookUpHintAr: "انظر للأعلى مباشرة من وسط الأرضية الزجاجية.",
    },
  ],
  "giza-panoramic-window": [
    {
      id: "echo-giza-mon",
      stopId: "giza-panoramic-window",
      archetypeKey: "monumentality",
      archetypeLabelEn: "Witness of Monumental Scale",
      archetypeLabelAr: "شاهد العظمة والضخامة",
      matchPercent: 95,
      minutesAgo: 17,
      secretEn: "Take a quiet 60-second breath here: every geometric line in GEM's ceiling converges directly onto the tips of Khufu, Khafre, and Menkaure outside this glass wall.",
      secretAr: "خذ نفساً هادئاً لمدة دقيقة هنا: كل خط هندسي في سقف المتحف يلتقي بصرياً مع قمم أهرامات خوفو وخفرع ومنكاورع خلف هذا الزجاج.",
      lookUpHintEn: "Sight along the ceiling trusses toward the desert horizon.",
      lookUpHintAr: "تتبّع خطوط السقف نحو أفق الأهرامات.",
    },
  ],
  "hololens-immersion": [
    {
      id: "echo-holo-art",
      stopId: "hololens-immersion",
      archetypeKey: "artisticDetail",
      archetypeLabelEn: "Observer of Timeless Details",
      archetypeLabelAr: "متأمل التفاصيل الخالدة",
      matchPercent: 93,
      minutesAgo: 26,
      secretEn: "Watch the pigment reconstruction layer closely—Egyptian blue was humanity's first synthetic pigment, engineered from sand, copper, and lime heated to 850°C.",
      secretAr: "راقب طبقة استعادة الألوان بدقة — الأزرق المصري كان أول صبغة صناعية ابتكرها الإنسان من الرمل والنحاس والجير عند حرارة ٨٥٠ درجة مئوية.",
      lookUpHintEn: "Notice the bright azure pigments glowing over carved reliefs.",
      lookUpHintAr: "لاحظ توهّج اللون الأزرق المصري فوق النقوش.",
    },
  ],
};

export function getAsymmetricTilesForStop(stopId: string, stopName: string, stopArabicName: string): AsymmetricMosaicTileSet {
  const curated = ASYMMETRIC_TILES_BY_STOP[stopId];
  if (curated) return curated;
  return {
    stopId,
    tiles: [
      {
        roleKey: "young_explorer",
        roleLabelEn: "Visual Spotter",
        roleLabelAr: "راصد التفاصيل",
        clueTextEn: `Look closely at the lighting, textures, and materials inside ${stopName}—pick one detail nobody else noticed yet.`,
        clueTextAr: `تأمل الإضاءة والخامات في ${stopArabicName} — اختر تفصيلة واحدة لم يلاحظها الآخرون بعد.`,
        lookUpTargetEn: "Scan the highest and lowest carved details in the space.",
        lookUpTargetAr: "تفحّص أعلى وأدنى التفاصيل في القاعة.",
        askPartnerPromptEn: "Share what caught your eye first and ask your partner for the historical story behind it.",
        askPartnerPromptAr: "شارك ما لفت نظرك أولاً واسأل شريكك عن القصة التاريخية وراءه.",
      },
      {
        roleKey: "history",
        roleLabelEn: "Story Weaver",
        roleLabelAr: "راوي الحكاية",
        clueTextEn: `Connect ${stopName} to the previous gallery on your route—notice how ancient Egyptian craft evolves across dynasties.`,
        clueTextAr: `اربط ${stopArabicName} بالمحطة السابقة في مسارك — لاحظ كيف تطوّر الفن المصري عبر الأسرات.`,
        lookUpTargetEn: "Look for recurring royal symbols, hieroglyphs, or craft techniques.",
        lookUpTargetAr: "ابحث عن الرموز الملكية أو أساليب النحت المتكررة.",
        askPartnerPromptEn: "Combine your observation with your partner's detail to lock this Mosaic tile.",
        askPartnerPromptAr: "ادمج ملاحظتك مع تفصيلة شريكك لقفل هذه القطعة في الموزاييك.",
      },
    ],
    combinedReveal: {
      titleEn: `Shared Discovery: ${stopName}`,
      titleAr: `اكتشاف مشترك: ${stopArabicName}`,
      synthesizedStoryEn: `By combining different eyes on ${stopName}, your group turned a quick gallery stop into a living conversation.`,
      synthesizedStoryAr: `بجمع نظراتكم المختلفة حول ${stopArabicName}، حوّلتم هذه المحطة إلى حوار حي وتجربة لا تُنسى.`,
      tileBadgeEn: "Mosaic Explorers",
      tileBadgeAr: "مستكشفو الموزاييك",
    },
  };
}

export function getBestCuratedEchoForStop(
  stopId: string,
  stopName: string,
  stopArabicName: string,
  topDimension: DnaDimensionKey
): { primary: CuratedDnaEcho; alternatives: CuratedDnaEcho[] } {
  const list = CURATED_ECHOES_BY_STOP[stopId];
  if (list && list.length > 0) {
    const exact = list.find((e) => e.archetypeKey === topDimension) ?? list[0];
    const alternatives = list.filter((e) => e.id !== exact.id);
    return { primary: exact, alternatives };
  }
  const fallback: CuratedDnaEcho = {
    id: `echo-gen-${stopId}`,
    stopId,
    archetypeKey: topDimension,
    archetypeLabelEn: "Matched DNA Explorer",
    archetypeLabelAr: "زائر متطابق البصمة",
    matchPercent: 91,
    minutesAgo: 24,
    secretEn: `Take 30 seconds eyes-up at ${stopName}: step slightly off-center to see how GEM's architecture frames the artifacts in natural shadow and light.`,
    secretAr: `خذ ٣٠ ثانية بعينيك مرفوعتين في ${stopArabicName}: تحرّك قليلاً جانباً لترى كيف يبرز الضوء والظل تفاصيل الأثر.`,
    lookUpHintEn: "Notice the architectural sightline around the centerpiece.",
    lookUpHintAr: "لاحظ المحور البصري المعماري حول القطعة المركزية.",
  };
  return { primary: fallback, alternatives: [] };
}
