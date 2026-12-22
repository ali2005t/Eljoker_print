import {
  Award,
  Flag,
  Stamp,
  Maximize2,
  ScrollText,
  Medal,
  Trophy,
  ReceiptText,
  FileBadge2,
  BookOpen,
  CreditCard,
  Coffee,
  Shirt,
  ShoppingBag,
  Frame,
  Sticker,
  ShieldCheck,
  PenTool,
  Layers,
  BadgePercent,
  Truck,
  type LucideIcon,
} from 'lucide-react';

export const SITE_DOMAIN = 'eljoker_print.online';
export const SITE_URL = 'https://eljoker_print.online';
export const WHATSAPP_NUMBER_INTL = '201142288411';
export const WHATSAPP_NUMBER_LOCAL = '01142288411';
export const GOOGLE_MAPS_SHORT_URL = 'https://maps.app.goo.gl/htWuHJ2WD3QrCvrT6?g_st=awb';
export const FACEBOOK_URL = 'https://www.facebook.com/ELjokerPrintAdvertising/';
export const GOOGLE_MAPS_EMBED_URL =
  'https://maps.google.com/maps?q=Eljoker+print,+V82M%2B4JV,+Helwan,+Cairo&t=&z=16&ie=UTF8&iwloc=&output=embed&hl=ar';
export const VERIFIED_ADDRESS =
  'إمتداد شارع منصور، حلوان الشرقية، قسم حلوان، محافظة القاهرة';

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER_INTL}?text=${encodeURIComponent(message)}`;
}

export const IMAGES = {
  heroAwards: '/src/assets/images/hero_awards_print_1797872406971.jpg',
  safetyVests: '/src/assets/images/safety_vests_industrial_1797872408590.jpg',
  stamps: '/src/assets/images/custom_stamps_collection_1797872408684.jpg',
  printMerch: '/src/assets/images/custom_print_merch_1797872410260.jpg',
  workshopDivider: '/src/assets/images/printing_workshop_divider_1797872850184.jpg',
  ogShowcase: '/src/assets/images/eljoker_og_showcase_1797872849353.jpg',
  jokerSuitIntro: '/src/assets/images/joker_suit_intro_1797873179646.jpg',
  prodBannersRollup: '/src/assets/images/prod_banners_rollup_1797874849460.jpg',
  prodFlagsStands: '/src/assets/images/prod_flags_stands_1797874848993.jpg',
  prodMedalsOscars: '/src/assets/images/prod_medals_oscars_1797874849217.jpg',
  prodPrintStationery: '/src/assets/images/prod_print_stationery_1797874850169.jpg',
  prodMugsTshirts: '/src/assets/images/prod_mugs_tshirts_1797874851582.jpg',
  prodPortraitsStickers: '/src/assets/images/prod_portraits_stickers_1797874850198.jpg',
  medalGoldSolo: '/src/assets/images/medal_gold_solo_1797875963956.jpg',
  medalSilverSolo: '/src/assets/images/medal_silver_solo_1797875963442.jpg',
  medalBronzeSolo: '/src/assets/images/medal_bronze_solo_1797875963968.jpg',
  shieldCrystalSolo: '/src/assets/images/shield_crystal_solo_1797875962783.jpg',
  shieldBrassWoodSolo: '/src/assets/images/shield_brass_wood_solo_1797875964480.jpg',
  oscarTrophySolo: '/src/assets/images/oscar_trophy_solo_1797875964382.jpg',
  shieldAcrylicSolo: '/src/assets/images/shield_acrylic_solo_1797876831215.jpg',
  shieldMetalPlateSolo: '/src/assets/images/shield_metal_plate_solo_1797876830451.jpg',
  stampRoundSolo: '/src/assets/images/stamp_round_solo_1797876831959.jpg',
  stampRectMediumSolo: '/src/assets/images/stamp_rect_medium_solo_1797876833277.jpg',
  stampRectLargeSolo: '/src/assets/images/stamp_rect_large_solo_1797876832127.jpg',
  stampPocketSolo: '/src/assets/images/stamp_pocket_solo_1797876833106.jpg',
  prodInvoicesSolo: '/src/assets/images/prod_invoices_solo_1797882776531.jpg',
  prodCertificatesSolo: '/src/assets/images/prod_certificates_solo_1797882778579.jpg',
  prodMenusSolo: '/src/assets/images/prod_menus_solo_1797882779668.jpg',
  prodBusinessCardsSolo: '/src/assets/images/prod_business_cards_solo_1797882779071.jpg',
  prodMugsSolo: '/src/assets/images/prod_mugs_solo_1797882777933.jpg',
  prodStickersSolo: '/src/assets/images/prod_stickers_solo_1797882780372.jpg',
  shieldWoodSolo: '/src/assets/images/shield_wood_solo_1797883109230.jpg',
  mugWhiteSolo: '/src/assets/images/mug_white_solo_1797883109662.jpg',
  mugBlackSolo: '/src/assets/images/mug_black_solo_1797883110110.jpg',
  vestOrangeSolo: '/src/assets/images/vest_orange_solo_1797883110778.jpg',
  vestYellowSolo: '/src/assets/images/vest_yellow_solo_1797883112291.jpg',
  vestNavySolo: '/src/assets/images/vest_navy_solo_1797883111341.jpg',
} as const;

export const QUANTITY_TIERS = [
  'قطعة واحدة / فردي',
  'كمية متوسطة',
  'كمية شركات ومصانع',
] as const;

export interface ProductOptionVariant {
  label: string;
  image?: string;
  /** CSS transform-origin like "22% 62%" to zoom cleanly onto the exact item */
  origin?: string;
  /** Zoom scale factor applied in the product page preview */
  scale?: number;
  /** Subtle finish filter for material/color previews (matte, glossy, silver, etc.) */
  filter?: string;
  /** Optional subtitle inside the billboard mockup */
  billboardSubtitle?: string;
  /** Optional gradient theme for billboard mockup */
  billboardTheme?: 'orange' | 'dark' | 'gold';
  /** Short hint shown inside the live preview tag */
  note?: string;
  /** Optional hex swatch color for color variants (e.g. "#FF6A13") */
  colorHex?: string;
  /** Optional variant kind to separate colors from styles/materials */
  styleKind?: 'color' | 'style';
}

export interface ProductItem {
  id: string;
  name: string;
  details?: string;
  icon: LucideIcon;
  image: string;
  imagePosition: string;
  useBillboardMockup?: boolean;
  summary: string;
  options: ProductOptionVariant[];
  specs: string[];
}

export const PRODUCTS: ProductItem[] = [
  {
    id: 'shields',
    name: 'دروع تكريم',
    details: 'كريستال · نحاس · خشب · أطباق معدنية · أكريليك',
    icon: Award,
    image: IMAGES.heroAwards,
    imagePosition: 'object-center',
    summary:
      'تصميم وتنفيذ دروع التكريم للمؤسسات والشركات والمدارس والفعاليات بخامات متعددة، مع حفر أو طباعة الاسم واللوجو بوضوح ودقة.',
    options: [
      {
        label: 'دروع كريستال',
        image: IMAGES.shieldCrystalSolo,
        note: 'كريستال شفاف محفور بالليزر',
      },
      {
        label: 'دروع نحاس',
        image: IMAGES.shieldBrassWoodSolo,
        note: 'وجه نحاس لامع على قاعدة خشب',
      },
      {
        label: 'دروع خشب',
        image: IMAGES.shieldWoodSolo,
        note: 'خشب جوز داكن محفور بحافة دقيقة',
      },
      {
        label: 'أطباق معدنية',
        image: IMAGES.shieldMetalPlateSolo,
        note: 'طبق معدني دائري بستاند مكتبي',
      },
      {
        label: 'دروع أكريليك',
        image: IMAGES.shieldAcrylicSolo,
        note: 'أكريليك شفاف بقص ليزر حاد',
      },
    ],
    specs: [
      'تنفيذ التصميم بالاسم والشعار والتاريخ المطلوب',
      'خامات متنوعة تناسب التكريم الرسمي والشخصي',
      'أسعار خاصة للكميات والحفلات والمؤسسات',
      'توصيل آمن لجميع محافظات مصر',
    ],
  },
  {
    id: 'flags',
    name: 'أعلام',
    details: 'ستاند مكتب · ريشة · علم كبير',
    icon: Flag,
    image: IMAGES.prodFlagsStands,
    imagePosition: 'object-center',
    summary:
      'طباعة وتجهيز أعلام الشركات والفعاليات والمعارض بجميع الأشكال، بألوان ثابتة وخامات مناسبة للاستخدام الداخلي والخارجي.',
    options: [
      {
        label: 'ستاند مكتب',
        origin: '84% 64%',
        scale: 2.75,
        filter: 'brightness(1.08)',
        note: 'قاعدة ستاند مكتب ثلاثية معدنية',
      },
      {
        label: 'علم ريشة',
        origin: '38% 45%',
        scale: 1.55,
        filter: 'saturate(1.1)',
        note: 'ريشة خارجية بارتفاع كامل',
      },
      {
        label: 'علم كبير',
        origin: '50% 50%',
        scale: 1,
        filter: 'brightness(1.02)',
        note: 'تشكيلة أعلام مقاسات كبيرة',
      },
    ],
    specs: [
      'طباعة الشعار والهوية بألوان واضحة وثابتة',
      'متوفر بستاندات مكتب أو قواعد للأعلام الريشة',
      'مناسب للشركات والمعارض والمحلات',
      'شحن متاح لجميع المحافظات',
    ],
  },
  {
    id: 'stamps',
    name: 'أختام',
    details: 'دائري · مستطيل وسط · مستطيل كبير · جيب',
    icon: Stamp,
    image: IMAGES.stamps,
    imagePosition: 'object-center',
    summary:
      'أختام مكتبية وجيب مصممة مخصوص بالبيانات المطلوبة لكل التخصصات: محامي، دكتور، صيدلي، مهندس، مدرس، موظف، محاسب وتاجر.',
    options: [
      {
        label: 'ختم دائري',
        image: IMAGES.stampRoundSolo,
        note: 'مناسب للشركات والعيادات والجهات الرسمية',
      },
      {
        label: 'ختم مستطيل وسط',
        image: IMAGES.stampRectMediumSolo,
        note: 'مقاس عملي للاستخدام اليومي',
      },
      {
        label: 'ختم مستطيل كبير',
        image: IMAGES.stampRectLargeSolo,
        note: 'مساحة أوسع للبيانات الكاملة والفواتير',
      },
      {
        label: 'ختم جيب',
        image: IMAGES.stampPocketSolo,
        note: 'حجم مدمج سهل الحمل في الجيب',
      },
    ],
    specs: [
      'ابعتلنا البيانات فقط وبنجهز التصميم كامل',
      'انطباعة واضحة وثابتة مع الاستخدام اليومي',
      'تخصصات طبية وهندسية وقانونية وتجارية',
      'أسعار خاصة للكميات وتوصيل لكل مصر',
    ],
  },
  {
    id: 'banners',
    name: 'بانرات',
    details: 'واجهات محلات · إعلانات · فعاليات',
    icon: Maximize2,
    image: IMAGES.prodBannersRollup,
    imagePosition: 'object-left',
    useBillboardMockup: true,
    summary:
      'طباعة بانرات بجميع المقاسات لواجهات المحلات والشركات والمناسبات والفعاليات، بدقة طباعة عالية وألوان ثابتة تتحمل العرض الخارجي.',
    options: [
      {
        label: 'بانر خارجي',
        billboardTheme: 'orange',
        billboardSubtitle: 'طباعة خارجية مقاومة للعوامل الجوية',
        note: 'مقاسات واجهات وإعلانات طرق',
      },
      {
        label: 'بانر داخلي',
        billboardTheme: 'dark',
        billboardSubtitle: 'دقة عرض عالية للمعارض والشركات',
        note: 'مناسب للداخل وقاعات المؤتمرات',
      },
      {
        label: 'بانر فعاليات ومناسبات',
        billboardTheme: 'gold',
        billboardSubtitle: 'تصميم خاص للحفلات والمؤتمرات',
        note: 'خلفية تصوير ومنصات تكريم',
      },
    ],
    specs: [
      'تنفيذ أي مقاس حسب المساحة المطلوبة',
      'ألوان واضحة ومقاومة للبهتان',
      'إمكانية إضافة التصميم كامل مع اسمك ورقمك',
      'أسعار مناسبة للكميات والمشاريع',
    ],
  },
  {
    id: 'rollup',
    name: 'رول أب مستورد',
    details: 'ستاند ألمنيوم · طباعة عالية الدقة',
    icon: ScrollText,
    image: IMAGES.prodBannersRollup,
    imagePosition: 'object-right',
    summary:
      'رول أب مستورد بستاند قوي وسهل الفك والتركيب، مناسب للمعارض والمؤتمرات ومداخل الشركات والعيادات.',
    options: [
      {
        label: 'رول أب قياسي',
        origin: '82% 52%',
        scale: 1.75,
        filter: 'brightness(1.06)',
        note: 'ستاند ألمنيوم مستورد جاهز للعرض',
      },
      {
        label: 'رول أب عريض',
        origin: '32% 50%',
        scale: 1.35,
        filter: 'contrast(1.08)',
        note: 'عرض أوسع للمنصات والمعارض',
      },
      {
        label: 'طباعة جديدة لستاند موجود',
        origin: '82% 48%',
        scale: 2.15,
        filter: 'saturate(1.18) brightness(1.06)',
        note: 'تغيير الفلكس/البانر فقط بنفس الستاند',
      },
    ],
    specs: [
      'ستاند مستورد متين سهل النقل والتخزين',
      'طباعة عالية الوضوح مع ألوان ثابتة',
      'تجهيز التصميم بما يتناسب مع هوية شركتك',
      'توصيل سريع لجميع المحافظات',
    ],
  },
  {
    id: 'medals',
    name: 'ميداليات',
    details: 'ذهبي · فضي · برونزي · شرائط مخصصة',
    icon: Medal,
    image: IMAGES.medalGoldSolo,
    imagePosition: 'object-center',
    summary:
      'ميداليات تكريم وبطولات رياضية وفعاليات مدرسية بخامات معدنية وتشطيبات ذهبي وفضي وبرونزي مع طباعة أو حفر الشعار.',
    options: [
      {
        label: 'ميدالية ذهبي',
        image: IMAGES.medalGoldSolo,
        note: 'مركز أول · تشطيب ذهبي لامع',
      },
      {
        label: 'ميدالية فضي',
        image: IMAGES.medalSilverSolo,
        note: 'مركز ثاني · تشطيب فضي نقي',
      },
      {
        label: 'ميدالية برونزي',
        image: IMAGES.medalBronzeSolo,
        note: 'مركز ثالث · تشطيب برونزي معدني',
      },
      {
        label: 'طقم كامل',
        image: IMAGES.prodMedalsOscars,
        note: 'ذهبي + فضي + برونزي مع الشرائط',
      },
    ],
    specs: [
      'تخصيص الاسم والشعار على وجه الميدالية',
      'شرائط متينة بألوان متعددة',
      'أسعار خاصة لطلبات البطولات والمدارس والكميات',
      'توصيل لأي مكان في مصر',
    ],
  },
  {
    id: 'oscars',
    name: 'أوسكارات',
    details: 'تماثيل تكريم · قواعد مخصصة بالاسم',
    icon: Trophy,
    image: IMAGES.oscarTrophySolo,
    imagePosition: 'object-center',
    summary:
      'أوسكارات تكريم مميزة للحفلات والمؤتمرات والشركات وتكريم المتفوقين، مع قاعدة مخصصة مطبوع أو محفور عليها بيانات التكريم.',
    options: [
      {
        label: 'أوسكار ذهبي كلاسيك',
        image: IMAGES.oscarTrophySolo,
        note: 'تمثال ذهبي لامع بارتفاع متناسق',
      },
      {
        label: 'أوسكار قاعدة كبيرة',
        image: IMAGES.oscarTrophySolo,
        origin: '50% 72%',
        scale: 1.5,
        note: 'مساحة أوسع لنقش الاسم والتاريخ',
      },
      {
        label: 'طلب كميات للحفلات',
        image: IMAGES.prodMedalsOscars,
        note: 'أسعار خاصة لطلبات الفعاليات والتكريم',
      },
    ],
    specs: [
      'مظهر رسمي مناسب لحفلات التكريم والمسابقات',
      'كتابة الاسم واللقب والتاريخ على القاعدة',
      'متاح بالقطعة أو بالكميات بأسعار خاصة',
      'تغليف مناسب للشحن الآمن',
    ],
  },
  {
    id: 'invoices',
    name: 'دفاتر فواتير',
    details: 'مكربنة · بدون كربون · فواتير مخصصة',
    icon: ReceiptText,
    image: IMAGES.prodInvoicesSolo,
    imagePosition: 'object-center',
    summary:
      'طباعة دفاتر فواتير وإيصالات استلام وتقارير مخصصة باسم شركتك أو محلك، مع ترقيم وتصميم عملي ومنظم للعمل اليومي.',
    options: [
      {
        label: 'ورق بدون كربون (نسختين)',
        origin: '54% 40%',
        scale: 1.05,
        filter: 'brightness(1.04)',
        note: 'أصل + صورة مكررة تلقائيًا',
      },
      {
        label: 'ورق بدون كربون (3 نسخ)',
        origin: '32% 55%',
        scale: 1.38,
        filter: 'contrast(1.06) brightness(1.02)',
        note: 'أصل + صورتان بألوان ورق مختلفة',
      },
      {
        label: 'دفتر إيصالات',
        origin: '64% 48%',
        scale: 1.5,
        filter: 'contrast(1.08)',
        note: 'إيصالات استلام ونقدية مرقمة',
      },
    ],
    specs: [
      'تضمين اللوجو والعنوان وبيانات التواصل',
      'طباعة واضحة وتخريم سهل للنزع',
      'مناسب للمحلات والشركات والمصانع',
      'أسعار خاصة لطلبات الكميات',
    ],
  },
  {
    id: 'certificates',
    name: 'شهادات تكريم',
    details: 'ورق مقوى فاخر · تصميم رسمي مخصص',
    icon: FileBadge2,
    image: IMAGES.prodCertificatesSolo,
    imagePosition: 'object-center',
    summary:
      'تصميم وطباعة شهادات تقدير وتكريم وتدريب للمدارس والأكاديميات والشركات والمؤتمرات بدقة طباعة عالية.',
    options: [
      {
        label: 'شهادة مطبوعة فقط',
        origin: '50% 48%',
        scale: 1.25,
        filter: 'brightness(1.04)',
        note: 'ورق كوشيه مقوى جاهز للتوزيع',
      },
      {
        label: 'شهادة مع برواز',
        origin: '50% 50%',
        scale: 1,
        filter: 'contrast(1.06)',
        note: 'جاهزة للتقديم والتعليق مباشرة',
      },
      {
        label: 'كميات مدارس وأكاديميات',
        origin: '50% 66%',
        scale: 1.45,
        filter: 'saturate(1.1) brightness(1.02)',
        note: 'تجهيز أسماء المكرمين بدفعات كبيرة',
      },
    ],
    specs: [
      'ورق مقوى بمظهر رسمي مرتب',
      'تصميم مخصوص بأسماء المكرمين والتوقيعات',
      'إمكانية التجهيز مع برواز أنيق',
      'توصيل لجميع المحافظات',
    ],
  },
  {
    id: 'menus',
    name: 'منيوهات',
    details: 'مطاعم · كافيهات · تصميم وطباعة',
    icon: BookOpen,
    image: IMAGES.prodMenusSolo,
    imagePosition: 'object-center',
    summary:
      'تصميم وطباعة منيوهات المطاعم والكافيهات بخامات عملية تتحمل الاستخدام اليومي، سواء ورق مقوى أو مغلف أو جلد فاخر.',
    options: [
      {
        label: 'منيو مطوي',
        origin: '72% 48%',
        scale: 1.45,
        filter: 'brightness(1.05)',
        note: 'مقاس عملي للطاولات والتوصيل',
      },
      {
        label: 'منيو كتيب',
        origin: '50% 50%',
        scale: 1,
        filter: 'contrast(1.04)',
        note: 'صفحات متعددة لتنظيم الأصناف',
      },
      {
        label: 'غلاف جلد فاخر',
        origin: '26% 44%',
        scale: 1.55,
        filter: 'contrast(1.1) brightness(1.05)',
        note: 'مظهر رسمي للمطاعم والكافيهات',
      },
      {
        label: 'منيو مغلف',
        origin: '68% 52%',
        scale: 1.35,
        filter: 'saturate(1.14) brightness(1.06)',
        note: 'مقاوم للسوائل وسهل التنظيف',
      },
    ],
    specs: [
      'تنظيم واضح للأصناف والأسعار والأقسام',
      'خامات تتحمل التنظيف والتصفح المتكرر',
      'طباعة ألوان ثابتة وواضحة',
      'تنفيذ الكميات المطلوبة حسب حجم المكان',
    ],
  },
  {
    id: 'business-cards',
    name: 'كروت شخصية',
    details: 'طباعة وجهين · سلوفان مط أو لامع',
    icon: CreditCard,
    image: IMAGES.prodBusinessCardsSolo,
    imagePosition: 'object-center',
    summary:
      'كروت شخصية احترافية للأفراد والشركات والعيادات والمكاتب الهندسية والقانونية بتصميم واضح وخامات متينة.',
    options: [
      {
        label: 'وجه واحد',
        origin: '64% 40%',
        scale: 1.4,
        filter: 'brightness(1.04)',
        note: 'طباعة واضحة على الوجه الأمامي',
      },
      {
        label: 'وجهين',
        origin: '50% 50%',
        scale: 1,
        filter: 'saturate(1.12) brightness(1.05)',
        note: 'وجه أمامي للشعار وخلفي للتفاصيل',
      },
      {
        label: 'سلوفان مط',
        origin: '32% 52%',
        scale: 1.45,
        filter: 'contrast(0.95) brightness(1.06)',
        note: 'ملمس ناعم غير عاكس للإضاءة',
      },
      {
        label: 'سلوفان لامع',
        origin: '64% 44%',
        scale: 1.5,
        filter: 'contrast(1.16) brightness(1.08)',
        note: 'لمعة بارزة تزيد من وضوح الألوان',
      },
    ],
    specs: [
      'تصميم يبرز الاسم والتخصص وبيانات التواصل',
      'قص دقيق وخامة ورق قوية',
      'إمكانية إضافة كود واتساب أو موقعك',
      'أسعار خاصة للكميات والمؤسسات',
    ],
  },
  {
    id: 'mugs',
    name: 'مجات',
    details: 'طباعة سبلميشن · ألوان ثابتة',
    icon: Coffee,
    image: IMAGES.prodMugsSolo,
    imagePosition: 'object-center',
    summary:
      'طباعة على مجات سيراميك بالاسم أو الصورة أو شعار الشركة كهدايا دعائية أو هدايا شخصية بجودة طباعة عالية.',
    options: [
      {
        label: 'مج أبيض',
        image: IMAGES.mugWhiteSolo,
        note: 'سطح أبيض نقي مناسب للصور والشعارات',
      },
      {
        label: 'مج أبيض بحافة/يد ملونة',
        image: IMAGES.prodMugsSolo,
        origin: '24% 52%',
        scale: 1.55,
        note: 'لون داخلي ويد برتقالي مميز',
      },
      {
        label: 'مج أسود مط',
        image: IMAGES.mugBlackSolo,
        note: 'تشطيب أسود مط أنيق للهدايا',
      },
      {
        label: 'كميات هدايا شركات',
        image: IMAGES.prodMugsSolo,
        note: 'تغليف وتسعير خاص للكميات',
      },
    ],
    specs: [
      'ألوان ثابتة لا تتغير مع الاستخدام العادي',
      'مناسب للوجو الشركات والمناسبات والهدايا',
      'متاح بالقطعة أو بالكميات',
      'تغليف مناسب للتوصيل الآمن',
    ],
  },
  {
    id: 'tshirts-uniforms',
    name: 'طباعة تيشيرتات ويونيفورم',
    details: 'شركات · مصانع · فرق عمل · مناسبات',
    icon: Shirt,
    image: IMAGES.prodMugsTshirts,
    imagePosition: 'object-right',
    summary:
      'طباعة تيشيرتات وبولو ويونيفورم موظفين وعمال الشركات والمصانع والمطاعم بشعار شركتك وألوان ثابتة تتحمل الغسيل.',
    options: [
      {
        label: 'تيشيرت قطن',
        origin: '54% 56%',
        scale: 2.25,
        filter: 'brightness(1.05)',
        note: 'خامة قطن مريحة للطباعة المخصصة',
      },
      {
        label: 'بولو يونيفورم',
        origin: '82% 50%',
        scale: 2.1,
        filter: 'saturate(1.18) brightness(1.06)',
        note: 'بولو ياقة ملونة رسمي للشركات',
      },
      {
        label: 'يونيفورم شركات ومطاعم',
        origin: '68% 52%',
        scale: 1.45,
        filter: 'contrast(1.08)',
        note: 'تجهيز طواقم كاملة بنفس الهوية',
      },
      {
        label: 'طباعة كميات',
        origin: '60% 52%',
        scale: 1.12,
        filter: 'brightness(1.04)',
        note: 'تسعير مخصص للكميات الكبيرة',
      },
    ],
    specs: [
      'طباعة شعار الشركة على الصدر أو الظهر',
      'خامات مريحة تتحمل الاستخدام اليومي',
      'كل المقاسات متاحة لفرق العمل',
      'أسعار خاصة للكميات والتوريد للمصانع',
    ],
  },
  {
    id: 'bags',
    name: 'شنط كرافت وقماش',
    details: 'مطبوعة بشعارك · متاجر · معارض',
    icon: ShoppingBag,
    image: IMAGES.printMerch,
    imagePosition: 'object-left',
    summary:
      'تجهيز وطباعة شنط كرافت ورقية وشنط قماش بشعار متجرك أو شركتك بمقاسات مختلفة مناسبة للتغليف والهدايا والمعارض.',
    options: [
      {
        label: 'شنط كرافت ورقية',
        origin: '34% 38%',
        scale: 2.55,
        filter: 'saturate(1.14) brightness(1.08)',
        note: 'كرافت طبيعي متين بمقبض مجدول',
      },
      {
        label: 'شنط قماش توت باج',
        origin: '15% 34%',
        scale: 2.35,
        filter: 'contrast(1.1) brightness(1.08)',
        note: 'لون أسود مط وخامة قوية متكررة الاستخدام',
      },
      {
        label: 'كميات للمحلات والمعارض',
        origin: '24% 36%',
        scale: 1.65,
        filter: 'brightness(1.04)',
        note: 'مقاسات متنوعة بشعار متجرك',
      },
    ],
    specs: [
      'طباعة واضحة للشعار وبيانات التواصل',
      'خامات قوية بمقابض متينة',
      'مقاسات متنوعة تناسب المنتجات المختلفة',
      'أسعار خاصة لطلبات الكميات',
    ],
  },
  {
    id: 'portraits',
    name: 'بورتريهات',
    details: 'براويز خشبية · طباعة صور عالية الدقة',
    icon: Frame,
    image: IMAGES.prodPortraitsStickers,
    imagePosition: 'object-left',
    summary:
      'طباعة وتجهيز البورتريهات والصور الشخصية والتذكارية داخل براويز أنيقة جاهزة للتعليق بألوان ومقاسات متعددة.',
    options: [
      {
        label: 'برواز خشب داكن',
        origin: '20% 30%',
        scale: 2.25,
        filter: 'saturate(1.15) brightness(1.06)',
        note: 'خشب جوزي دافئ كلاسيكي',
      },
      {
        label: 'برواز أسود مط',
        origin: '83% 30%',
        scale: 2.35,
        filter: 'contrast(1.12) brightness(1.08)',
        note: 'إطار أسود عصري للمكاتب والمنازل',
      },
      {
        label: 'طقم براويز حائط',
        origin: '24% 52%',
        scale: 1.25,
        filter: 'brightness(1.04)',
        note: 'مجموعة متناسقة بأكثر من مقاس',
      },
    ],
    specs: [
      'طباعة واضحة للصور بألوان طبيعية وثابتة',
      'براويز متينة جاهزة للتعليق مباشرة',
      'مقاسات متنوعة للغرف والمكاتب والهدايا',
      'تغليف محكم أثناء الشحن',
    ],
  },
  {
    id: 'stickers',
    name: 'ستيكر برينت اند كت',
    details: 'قص بالكمبيوتر · تغليف منتجات · براندات',
    icon: Sticker,
    image: IMAGES.prodStickersSolo,
    imagePosition: 'object-center',
    summary:
      'ستيكر برينت اند كت مقصوص بدقة بأي شكل لتغليف المنتجات والمطاعم والبراندات والمكاتب، بخامات لاصقة قوية وطباعة واضحة.',
    options: [
      {
        label: 'ستيكر لامع',
        origin: '28% 58%',
        scale: 1.5,
        filter: 'contrast(1.14) saturate(1.18) brightness(1.06)',
        note: 'لمعة عالية تبرز ألوان الشعار',
      },
      {
        label: 'ستيكر مط',
        origin: '72% 48%',
        scale: 1.45,
        filter: 'contrast(0.95) brightness(1.04)',
        note: 'ملمس مط ناعم غير عاكس',
      },
      {
        label: 'ستيكر شفاف',
        origin: '64% 46%',
        scale: 1.85,
        filter: 'brightness(1.1) saturate(0.92)',
        note: 'خلفية شفافة مثالية للزجاج والعبوات',
      },
      {
        label: 'ستيكر مقاوم للماء',
        origin: '50% 50%',
        scale: 1,
        filter: 'contrast(1.08) saturate(1.1)',
        note: 'فينيل قوي مناسب للأكواب والمنتجات المبردة',
      },
    ],
    specs: [
      'قص دقيق حسب شكل اللوجو أو التصميم المطلوب',
      'مناسب للعبوات والأكواب والشنط والمكاتب',
      'ألوان واضحة وجودة لصق ثابتة',
      'تنفيذ الكميات المطلوبة للبراندات والمتاجر',
    ],
  },
  {
    id: 'safety-vests',
    name: 'فيستات أمن صناعي',
    details: 'عمال · مشرفين · مهندسين',
    icon: ShieldCheck,
    image: IMAGES.safetyVests,
    imagePosition: 'object-center',
    summary:
      'فيستات أمن صناعي مطبوعة بشعار شركتك ومصممة للعمال والمشرفين والمهندسين، بخامات قوية عاكسة للإضاءة وكل المقاسات والكميات.',
    options: [
      {
        label: 'فيست عمال',
        image: IMAGES.vestOrangeSolo,
        note: 'برتقالي فسفوري بشرائط عاكسة قوية',
      },
      {
        label: 'فيست مشرفين',
        image: IMAGES.vestYellowSolo,
        note: 'أصفر فسفوري لتمييز المشرفين بالموقع',
      },
      {
        label: 'فيست مهندسين',
        image: IMAGES.vestNavySolo,
        note: 'أزرق كحلي عملي مع جيوب متعددة',
      },
      {
        label: 'طقم شركة / مصنع كامل',
        image: IMAGES.safetyVests,
        note: 'تجهيز كافة الأدوار والمقاسات بشعار الشركة',
      },
    ],
    specs: [
      'طباعة لوجو الشركة بألوان ثابتة',
      'شرائط عاكسة واضحة لبيئات العمل والمواقع',
      'خامات قوية تتحمل الاستخدام اليومي',
      'كل المقاسات والكميات بأسعار خاصة',
    ],
  },
];

export function getProductById(id: string): ProductItem | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export interface StampType {
  id: string;
  title: string;
  subtitle: string;
  image: string;
}

export const STAMP_TYPES: StampType[] = [
  {
    id: 'round',
    title: 'ختم دائري',
    subtitle: 'مناسب للشركات والعيادات والجهات الرسمية',
    image: IMAGES.stampRoundSolo,
  },
  {
    id: 'rect-medium',
    title: 'ختم مستطيل وسط',
    subtitle: 'مقاس عملي للاستخدام اليومي والمكاتب',
    image: IMAGES.stampRectMediumSolo,
  },
  {
    id: 'rect-large',
    title: 'ختم مستطيل كبير',
    subtitle: 'مساحة أوسع للبيانات الكاملة والفواتير',
    image: IMAGES.stampRectLargeSolo,
  },
  {
    id: 'pocket',
    title: 'ختم جيب',
    subtitle: 'خفيف وسهل الحمل خارج المكتب',
    image: IMAGES.stampPocketSolo,
  },
];

export const STAMP_PROFESSIONS = [
  'محامي',
  'دكتور',
  'صيدلي',
  'مهندس',
  'مدرس',
  'موظف',
  'محاسب',
  'تاجر',
] as const;

export const VEST_HIGHLIGHTS = [
  {
    title: 'فيستات أمن صناعي مطبوعة',
    description: 'تجهيز فرق العمال والمشرفين والمهندسين بتصميم يوضح كل دور.',
  },
  {
    title: 'طباعة لوجو شركتك بألوان ثابتة',
    description: 'ثبات عالٍ للطباعة مع الاستخدام اليومي والغسيل المتكرر.',
  },
  {
    title: 'خامات قوية تتحمل الاستخدام',
    description: 'خامات عملية مخصصة لمواقع العمل والمصانع والمخازن.',
  },
  {
    title: 'كل المقاسات والكميات',
    description: 'تجهيز طلبات الشركات الصغيرة والمصانع الكبيرة بأسعار خاصة للكميات.',
  },
] as const;

export interface ReasonItem {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

export const WHY_US_ITEMS: ReasonItem[] = [
  {
    id: 'custom-design',
    title: 'تصميم مخصوص',
    description: 'كل درع أو ختم أو مطبوع بيتجهز بالبيانات واللوجو الخاص بيك.',
    icon: PenTool,
  },
  {
    id: 'durable-materials',
    title: 'خامات قوية',
    description: 'نختار خامات ثابتة وعملية تتحمل الاستخدام اليومي وتظهر الشغل صح.',
    icon: Layers,
  },
  {
    id: 'bulk-pricing',
    title: 'أسعار خاصة للكميات',
    description: 'تسعير مخصص لطلبات الشركات والمصانع والمدارس والفعاليات.',
    icon: BadgePercent,
  },
  {
    id: 'nationwide-delivery',
    title: 'توصيل في كل مصر',
    description: 'شحن وتوصيل الطلبات لجميع المحافظات في مصر.',
    icon: Truck,
  },
];

export const NAV_LINKS = [
  { href: '#top', label: 'الرئيسية' },
  { href: '#products', label: 'منتجاتنا' },
  { href: '#vests', label: 'الفيستات' },
  { href: '#stamps', label: 'الأختام' },
  { href: '#contact', label: 'تواصل معنا' },
] as const;
