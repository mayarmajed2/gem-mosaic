import {
  Landmark,
  Crown,
  Compass,
  Sparkles,
  Baby,
  Trees,
  Utensils,
  type LucideIcon,
} from 'lucide-react';

export interface MuseumCategoryMeta {
  id: 'monument' | 'gallery' | 'architecture' | 'immersive' | 'family' | 'garden' | 'dining';
  labelEn: string;
  labelAr: string;
  taglineEn: string;
  taglineAr: string;
  image: string;
  icon: LucideIcon;
  accent: string;
}

export const MUSEUM_CATEGORIES: MuseumCategoryMeta[] = [
  {
    id: 'monument',
    labelEn: 'Monumental Icons',
    labelAr: 'الآثار الضخمة',
    taglineEn: 'Ramesses II, Hanging Obelisk & Solar Boat',
    taglineAr: 'رمسيس الثاني، المسلة المعلقة، ومركب خوفو',
    image: 'images/stop-grand-hall-ramses.png',
    icon: Landmark,
    accent: 'from-amber-950/85 via-amber-950/35 to-transparent',
  },
  {
    id: 'gallery',
    labelEn: 'Royal & Main Galleries',
    labelAr: 'القاعات الملكية والرئيسية',
    taglineEn: 'Tutankhamun treasures, artisans & daily life',
    taglineAr: 'كنوز توت عنخ آمون، الحرفيون، والحياة اليومية',
    image: 'images/stop-royal-regalia.png',
    icon: Crown,
    accent: 'from-[hsl(226_65%_12%/0.88)] via-[hsl(226_65%_12%/0.35)] to-transparent',
  },
  {
    id: 'architecture',
    labelEn: 'Architecture & Horizons',
    labelAr: 'العمارة وبانوراما الأهرامات',
    taglineEn: 'Grand Staircase & Pyramids glass view',
    taglineAr: 'الدرج العظيم والنافذة البانورامية للأهرامات',
    image: 'images/stop-grand-staircase.png',
    icon: Compass,
    accent: 'from-stone-950/85 via-stone-900/35 to-transparent',
  },
  {
    id: 'immersive',
    labelEn: 'Immersive & Conservation',
    labelAr: 'التجارب التفاعلية والترميم',
    taglineEn: 'Live conservation lab & mixed-reality quests',
    taglineAr: 'معمل الترميم المباشر والتجارب التفاعلية',
    image: 'images/stop-conservation-window.png',
    icon: Sparkles,
    accent: 'from-teal-950/85 via-teal-950/35 to-transparent',
  },
  {
    id: 'family',
    labelEn: 'Family & Young Explorers',
    labelAr: 'العائلة والمستكشفون الصغار',
    taglineEn: 'Hands-on Children’s Museum & discovery play',
    taglineAr: 'متحف الطفل التفاعلي وأنشطة الاستكشاف',
    image: 'images/stop-children-museum.png',
    icon: Baby,
    accent: 'from-orange-950/85 via-orange-950/35 to-transparent',
  },
  {
    id: 'garden',
    labelEn: 'Gardens & Rest',
    labelAr: 'الحدائق والاستراحة',
    taglineEn: 'Shaded sculptural courtyards & quiet pauses',
    taglineAr: 'الحدائق المنحوتة ومناطق الاستراحة الهادئة',
    image: 'images/stop-gardens.png',
    icon: Trees,
    accent: 'from-emerald-950/85 via-emerald-950/35 to-transparent',
  },
  {
    id: 'dining',
    labelEn: 'Dining & Cafés',
    labelAr: 'المطاعم والمقاهي',
    taglineEn: 'Pyramids-view dining & museum terraces',
    taglineAr: 'مطاعم بإطلالة على الأهرامات وتراسات المتحف',
    image: 'images/stop-fine-dining.png',
    icon: Utensils,
    accent: 'from-rose-950/85 via-rose-950/35 to-transparent',
  },
];

export const CATEGORY_BY_ID = new Map(MUSEUM_CATEGORIES.map((c) => [c.id, c]));
