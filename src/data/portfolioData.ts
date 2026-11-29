export const GENERATED_IMAGES = {
  skincareCarousel:
    "/src/assets/images/carousel_luxury_skincare_1795813789655.jpg",
  streetwearEditorial:
    "/src/assets/images/carousel_streetwear_editorial_1795813792821.jpg",
  artisanCoffee: "/src/assets/images/carousel_artisan_coffee_1795813793450.jpg",
  beautyGlowAd: "/src/assets/images/ad_beauty_glow_1795813792343.jpg",
  logoAureaMockup: "/src/assets/images/logo_mockup_aurea_1795813794473.jpg",
  logoKoraMockup: "/src/assets/images/logo_mockup_kora_1795813797650.jpg",
} as const;

export type ArtAspect = "sq" | "po" | "sv" | "cv";
export type ArtTheme = "dark" | "violet" | "ivory";

export interface ScalableArtwork {
  id: string;
  aspect: ArtAspect;
  theme: ArtTheme;
  topLabel: string;
  headline: string;
  body?: string;
  bottomLabel?: string;
  cta?: string;
  image?: string;
  imageAlt?: string;
  ring?: boolean;
  star?: {
    position:
      | "top-right"
      | "mid-left"
      | "mid-right"
      | "bottom-right"
      | "banner-right";
    sizeCqw: number;
  };
  captionTitle?: string;
  captionMeta?: string;
  recipe?: string;
}

export interface DisciplinePreview {
  id: string;
  label: string;
  format: string;
  image: string;
  alt: string;
  targetSection: string;
}

export const HERO_DISCIPLINES: DisciplinePreview[] = [
  {
    id: "disc-ads",
    label: "Ad creatives",
    format: "1080×1080 · Paid Social",
    image: GENERATED_IMAGES.beautyGlowAd,
    alt: "Luxury skincare ad creative preview",
    targetSection: "#work",
  },
  {
    id: "disc-carousels",
    label: "Carousels",
    format: "1080×1350 · 5-Slide Deck",
    image: GENERATED_IMAGES.skincareCarousel,
    alt: "Botanical serum carousel cover preview",
    targetSection: "#carousel",
  },
  {
    id: "disc-stories",
    label: "Stories",
    format: "1080×1920 · Vertical",
    image: GENERATED_IMAGES.streetwearEditorial,
    alt: "Editorial sneaker vertical story preview",
    targetSection: "#work",
  },
  {
    id: "disc-logos",
    label: "Logos & brand kits",
    format: "SVG · Embossed Identity",
    image: GENERATED_IMAGES.logoAureaMockup,
    alt: "Embossed champagne foil brand crest preview",
    targetSection: "#work",
  },
  {
    id: "disc-flyers",
    label: "Covers & flyers",
    format: "A5 / 1640×624 · Editorial",
    image: GENERATED_IMAGES.artisanCoffee,
    alt: "Editorial specialty coffee flyer preview",
    targetSection: "#work",
  },
];

export interface StudioService {
  id: string;
  index: string;
  title: string;
  format: string;
  description: string;
  targetSection: string;
}

export const STUDIO_SERVICES: StudioService[] = [
  {
    id: "srv-logos",
    index: "01",
    title: "Logos & Brand Kits",
    format: "SVG · Visual Identity",
    description:
      "Distinctive wordmarks, symbols, palettes and cohesive visual baselines.",
    targetSection: "#explore",
  },
  {
    id: "srv-ads",
    index: "02",
    title: "Ad Creatives",
    format: "1080×1080 · Paid Social",
    description:
      "Scroll-stopping creatives structured around clear hooks and conversion.",
    targetSection: "#explore",
  },
  {
    id: "srv-carousels",
    index: "03",
    title: "Carousels",
    format: "1080×1350 · 5-Slide Deck",
    description:
      "Narrative swipe sequences engineered for retention, saves and clicks.",
    targetSection: "#explore",
  },
  {
    id: "srv-stories",
    index: "04",
    title: "Stories & Reels",
    format: "1080×1920 · Vertical",
    description:
      "Mobile-first vertical frames built around Instagram safe zones.",
    targetSection: "#explore",
  },
  {
    id: "srv-social",
    index: "05",
    title: "Social Media Art",
    format: "Feed · Covers · Banners",
    description:
      "Unified campaign visuals for Instagram, LinkedIn and Facebook headers.",
    targetSection: "#explore",
  },
  {
    id: "srv-flyers",
    index: "06",
    title: "Flyers & Launches",
    format: "A5 · 300 DPI · Digital",
    description:
      "Editorial event posters, launch promos and print-ready campaign layouts.",
    targetSection: "#contact",
  },
];

export const AUREA_SHOWCASE_ART: ScalableArtwork = {
  id: "w-logo-aurea",
  aspect: "sq",
  theme: "dark",
  topLabel: "Brand Identity",
  headline: "Aurea Botanics",
  body: "Champagne foil monogram, typography & packaging baseline.",
  cta: "Mini brand kit",
  image: GENERATED_IMAGES.logoAureaMockup,
  imageAlt: "Embossed champagne foil Aurea brand crest on charcoal linen",
  captionTitle: "Aurea Brand Identity",
  captionMeta: "Logo & Mini Kit · SVG / Print",
  recipe:
    "Minimal architectural crest with high-contrast serif wordmark, warm ivory and obsidian print specs, delivered in SVG, PNG and brand guide.",
};

export const KORA_SHOWCASE_ART: ScalableArtwork = {
  id: "w-logo-kora",
  aspect: "sq",
  theme: "ivory",
  topLabel: "Visual Identity",
  headline: "Kora Studio",
  body: "Geometric wordmark & editorial social launch system.",
  cta: "Brand system",
  image: GENERATED_IMAGES.logoKoraMockup,
  imageAlt: "Minimalist embossed Kora studio identity card",
  captionTitle: "Kora Studio Mark",
  captionMeta: "Brand Identity · SVG / Social Kit",
  recipe:
    "Clean typographic identity paired with stone-toned stationary textures and upload-ready social profile assets.",
};

export interface ExploreDeckProject {
  id: string;
  title: string;
  caption: string;
  category: string;
  format: string;
  image: string;
  alt: string;
  artworkId: string;
}

export const EXPLORE_DECK_PROJECTS: ExploreDeckProject[] = [
  {
    id: "deck-ad-glow",
    title: "Glow Season Sale",
    caption: "Beauty Shop · Paid Social Ad · 1080×1080",
    category: "Ad Creative",
    format: "1080×1080",
    image: GENERATED_IMAGES.beautyGlowAd,
    alt: "Luxury glass perfume bottle and crystal prism on velvet",
    artworkId: "w-ad",
  },
  {
    id: "deck-carousel",
    title: "5 Ad Mistakes Costing Sales",
    caption: "5-Slide Retention Carousel · Hook first, action last · 1080×1350",
    category: "Carousel Deck",
    format: "1080×1350",
    image: GENERATED_IMAGES.skincareCarousel,
    alt: "Botanical serum bottle on obsidian basalt with violet rim light",
    artworkId: "car-1",
  },
  {
    id: "deck-story",
    title: "Brand Feed Audit",
    caption: "7-Day Sprint · Vertical Campaign Story · 1080×1920",
    category: "Story",
    format: "1080×1920",
    image: GENERATED_IMAGES.streetwearEditorial,
    alt: "Minimalist sneaker editorial photo with directional spotlight",
    artworkId: "w-story-1",
  },
  {
    id: "deck-aurea",
    title: "Aurea Botanics",
    caption: "Embossed Champagne Foil Crest · Logo & Mini Brand Kit",
    category: "Brand Identity",
    format: "SVG · Print",
    image: GENERATED_IMAGES.logoAureaMockup,
    alt: "Embossed champagne foil Aurea brand crest on charcoal linen",
    artworkId: "w-logo-aurea",
  },
  {
    id: "deck-flyer",
    title: "Brand Clinic Live",
    caption: "Editorial Event Flyer · Print A5 & Social Feed · 300 DPI",
    category: "Event Flyer",
    format: "A5 · 1080×1350",
    image: GENERATED_IMAGES.artisanCoffee,
    alt: "Artisan ceramic espresso cup on honed dark marble",
    artworkId: "w-flyer",
  },
  {
    id: "deck-kora",
    title: "Kora Studio",
    caption: "Geometric Wordmark & Social Launch Identity System",
    category: "Visual Identity",
    format: "Brand System",
    image: GENERATED_IMAGES.logoKoraMockup,
    alt: "Minimalist embossed Kora studio identity card",
    artworkId: "w-logo-kora",
  },
];

export const CAROUSEL_SLIDES: ScalableArtwork[] = [
  {
    id: "car-1",
    aspect: "po",
    theme: "dark",
    topLabel: "Swipe",
    headline: "5 ad mistakes costing you sales",
    bottomLabel: "1 of 5",
    image: GENERATED_IMAGES.skincareCarousel,
    imageAlt: "Botanical serum bottle on obsidian basalt with violet rim light",
    ring: true,
    captionTitle: "Slide 1 · Cover Hook",
    captionMeta: "1080×1350",
  },
  {
    id: "car-2",
    aspect: "po",
    theme: "ivory",
    topLabel: "Mistake 1",
    headline: "A weak first line",
    body: "If the hook needs a second read, the scroll wins.",
    bottomLabel: "2 of 5",
    captionTitle: "Slide 2 · Retention",
    captionMeta: "1080×1350",
  },
  {
    id: "car-3",
    aspect: "po",
    theme: "violet",
    topLabel: "Mistake 2",
    headline: "Too many ideas",
    body: "One message per creative. Test the rest separately.",
    bottomLabel: "3 of 5",
    captionTitle: "Slide 3 · Clarity",
    captionMeta: "1080×1350",
  },
  {
    id: "car-4",
    aspect: "po",
    theme: "dark",
    topLabel: "Mistake 3",
    headline: "No clear next step",
    body: "Say exactly what to do: book, shop or send a message.",
    bottomLabel: "4 of 5",
    image: GENERATED_IMAGES.streetwearEditorial,
    imageAlt: "Minimalist architectural sneaker on concrete pedestal",
    captionTitle: "Slide 4 · Direction",
    captionMeta: "1080×1350",
  },
  {
    id: "car-5",
    aspect: "po",
    theme: "violet",
    topLabel: "Your turn",
    headline: "Want ads that convert?",
    cta: "Book your creative",
    star: { position: "top-right", sizeCqw: 16 },
    captionTitle: "Slide 5 · Conversion CTA",
    captionMeta: "1080×1350",
  },
];

export const CAROUSEL_RECIPE =
  "Five slides, 1080×1350. Slide 1 pairs dark studio photography with a Bricolage Grotesque 800 hook; slides 2 to 4 isolate one mistake per frame alternating obsidian (#07060A), warm ivory (#F3EFE8) and violet (#7A4DF5); slide 5 closes with a single direct action. Delivered ready to upload as PNG.";

export const SELECTED_WORKS: ScalableArtwork[] = [
  {
    id: "w-ad",
    aspect: "sq",
    theme: "dark",
    topLabel: "Winter edit",
    headline: "Glow season sale",
    body: "Up to 30% off until Sunday",
    cta: "Shop the edit",
    image: GENERATED_IMAGES.beautyGlowAd,
    imageAlt: "Luxury glass perfume bottle and crystal prism on velvet",
    star: { position: "top-right", sizeCqw: 13 },
    captionTitle: "Ad creative",
    captionMeta: "Beauty shop · 1080×1080",
    recipe:
      "Square feed ad. Studio product shot with soft violet refraction, Bricolage Grotesque headline in ivory, one focal star, offer in 5 words, one action.",
  },
  {
    id: "w-story-1",
    aspect: "sv",
    theme: "dark",
    topLabel: "7-day sprint",
    headline: "Brand feed audit",
    body: "Three concrete wins for your visual presence.",
    cta: "Book a slot",
    image: GENERATED_IMAGES.streetwearEditorial,
    imageAlt: "Minimalist sneaker editorial photo with directional spotlight",
    ring: true,
    star: { position: "mid-left", sizeCqw: 24 },
    captionTitle: "Story",
    captionMeta: "Services promo · 1080×1920",
    recipe:
      "Vertical story respecting Instagram safe zones (250px top, 340px bottom). Headline centred in the middle third, focal ring, single booking action.",
  },
  {
    id: "w-cover",
    aspect: "cv",
    theme: "dark",
    topLabel: "Design that connects",
    headline: "Strategy that transforms your feed",
    cta: "Message us",
    star: { position: "banner-right", sizeCqw: 18 },
    captionTitle: "Cover banner",
    captionMeta: "Facebook & LinkedIn · 1640×624",
    recipe:
      "Wide banner keeping key typography centred so mobile never crops the sides. Tracked caps kicker, two-line serif headline, violet focal star.",
  },
  {
    id: "w-flyer",
    aspect: "po",
    theme: "violet",
    topLabel: "Online · Limited seats",
    headline: "Brand Clinic Live",
    body: "Thursday 4 December, 19:00 CET",
    cta: "Reserve a seat",
    image: GENERATED_IMAGES.artisanCoffee,
    imageAlt: "Artisan ceramic espresso cup on honed dark marble",
    star: { position: "mid-right", sizeCqw: 26 },
    captionTitle: "Flyer",
    captionMeta: "Event · A5 or 1080×1350",
    recipe:
      "High-contrast editorial wash in violet and ivory with clear hierarchy separating date, theme and CTA. Ready for feed or A5 print (300 dpi, 3 mm bleed).",
  },
  {
    id: "w-story-2",
    aspect: "sv",
    theme: "ivory",
    topLabel: "Tip of the day",
    headline: "One message, one action",
    body: "Cut every second idea from your ad.",
    star: { position: "bottom-right", sizeCqw: 24 },
    captionTitle: "Story",
    captionMeta: "Educational tip · 1080×1920",
    recipe:
      "Warm ivory story built to contrast against dark social feeds. Short label, bold serif headline, single supporting line and violet star.",
  },
];

export type CurrencyCode = "EUR" | "GBP";

export interface PricingPackage {
  id: string;
  index: string;
  name: string;
  prices: Record<CurrencyCode, string>;
  secondaryPrices: Record<CurrencyCode, string>;
  turnaround: string;
  summary: string;
  deliverables: string[];
  featured?: boolean;
}

export const EUROPEAN_PRICING: PricingPackage[] = [
  {
    id: "pkg-single",
    index: "01",
    name: "Single Post or Ad",
    prices: { EUR: "€35", GBP: "£30" },
    secondaryPrices: { EUR: "£30", GBP: "€35" },
    turnaround: "48h",
    summary: "One high-impact creative for Meta Ads or feed.",
    deliverables: ["1080×1080 or 1080×1350 · PNG"],
  },
  {
    id: "pkg-carousel",
    index: "02",
    name: "5-Slide Carousel",
    prices: { EUR: "€90", GBP: "£78" },
    secondaryPrices: { EUR: "£78", GBP: "€90" },
    turnaround: "48–72h",
    summary: "Narrative swipe deck built for saves and clicks.",
    featured: true,
    deliverables: ["5 cohesive slides · PNG & source"],
  },
  {
    id: "pkg-logo",
    index: "03",
    name: "Logo & Brand Kit",
    prices: { EUR: "€150", GBP: "£130" },
    secondaryPrices: { EUR: "£130", GBP: "€150" },
    turnaround: "5 days",
    summary: "Distinctive mark, palette and typography baseline.",
    deliverables: ["Primary + icon · SVG & PNG"],
  },
  {
    id: "pkg-monthly",
    index: "04",
    name: "Monthly Retainer",
    prices: { EUR: "€130", GBP: "£112" },
    secondaryPrices: { EUR: "£112", GBP: "€130" },
    turnaround: "Weekly",
    summary: "4 custom creatives per month for active campaigns.",
    deliverables: ["Ads, stories & banners · Flexible"],
  },
];
