export interface CarouselSlideSpec {
  id: string;
  index: string;
  src: string;
  alt: string;
  headline: string;
}

export interface MediaPlacementSpec {
  id: "feed" | "square" | "display";
  label: string;
  ratio: string;
  aspectClass: string;
  objectPosition: string;
  scaleClass: string;
  note: string;
}

export interface ServiceOfferSpec {
  serviceName: string;
  price: string;
  ctaLabel: string;
  whatsappMessage: string;
}

export const AIRMAX_PROJECT = {
  title: "Nike Air Max 95 Honey Blacks",
  summary:
    "A five-frame visual sequence using honey-amber rim light and studio minimalism to turn dark footwear into an immediate focal point.",
  bridge: "Want a swipe sequence like this for your product?",
  offer: {
    serviceName: "5-Slide Ad Carousel",
    price: "€90",
    ctaLabel: "Request a similar carousel",
    whatsappMessage:
      "Hi Diihsign! I saw the Air Max 95 carousel in your portfolio and I'd like to request a similar 5-Slide Ad Carousel (€90) for my brand.",
  } satisfies ServiceOfferSpec,
  slides: [
    {
      id: "am95-1",
      index: "01",
      src: "/assets/aistudio/image_d34e394a.png",
      alt: "Air Max 95 Honey Blacks — Slide 1: Not Made To Blend In",
      headline: "NOT MADE TO BLEND IN.",
    },
    {
      id: "am95-2",
      index: "02",
      src: "/assets/aistudio/image_d03075b6.png",
      alt: "Air Max 95 Honey Blacks — Slide 2: Details Make The Difference",
      headline: "DETAILS MAKE THE DIFFERENCE.",
    },
    {
      id: "am95-3",
      index: "03",
      src: "/assets/aistudio/image_c7ea9b5f.png",
      alt: "Air Max 95 Honey Blacks — Slide 3: Built Different",
      headline: "BUILT DIFFERENT.",
    },
    {
      id: "am95-4",
      index: "04",
      src: "/assets/aistudio/image_160f4357.png",
      alt: "Air Max 95 Honey Blacks — Slide 4: An Iconic Silhouette",
      headline: "AN ICONIC SILHOUETTE.",
    },
    {
      id: "am95-5",
      index: "05",
      src: "/assets/aistudio/image_7a73fc21.png",
      alt: "Air Max 95 Honey Blacks — Slide 5: Make Your Move",
      headline: "MAKE YOUR MOVE.",
    },
  ] as CarouselSlideSpec[],
} as const;

export const COCACOLA_PROJECT = {
  title: "Coca-Cola Digital Campaign",
  image: "/assets/aistudio/image_d501b368.png",
  imageAlt:
    "Coca-Cola Taste The Feeling ad with chilled glass bottle and ice cubes on vivid crimson background",
  summary:
    "Built to register in under a second — pairing unmistakable product contrast with intentional composition across every paid placement.",
  bridge: "Ready for ad creatives designed to stop the scroll?",
  offer: {
    serviceName: "Google & Meta Ad Creative",
    price: "€35",
    ctaLabel: "Request a similar ad creative",
    whatsappMessage:
      "Hi Diihsign! I saw the Coca-Cola ad campaign in your portfolio and I'd like to request a similar Google & Meta Ad Creative (€35) for my brand.",
  } satisfies ServiceOfferSpec,
  placements: [
    {
      id: "feed",
      label: "Meta Feed",
      ratio: "4:5",
      aspectClass: "aspect-[4/5]",
      objectPosition: "object-center",
      scaleClass: "scale-100",
      note: "Full vertical balance — headline on left, chilled bottle anchored right.",
    },
    {
      id: "square",
      label: "Meta Square",
      ratio: "1:1",
      aspectClass: "aspect-square",
      objectPosition: "object-[50%_54%]",
      scaleClass: "scale-[1.06]",
      note: "Tighter focal crop keeping label clarity and copy weight intact.",
    },
    {
      id: "display",
      label: "Google Display",
      ratio: "16:9",
      aspectClass: "aspect-[16/9]",
      objectPosition: "object-[50%_46%]",
      scaleClass: "scale-[1.04]",
      note: "Horizontal optical lock for instant legibility across display banners.",
    },
  ] as MediaPlacementSpec[],
} as const;

export const SPOTIFY_PROJECT = {
  title: "Spotify Brand Exploration",
  summary:
    "A geometric acoustic symbol expanded into a unified visual language — consistent from micro app icons to hardware packaging.",
  bridge: "Need a distinctive logo and identity system for your brand?",
  offer: {
    serviceName: "Logo & Brand Identity Kit",
    price: "€150",
    ctaLabel: "Request a similar brand kit",
    whatsappMessage:
      "Hi Diihsign! I saw the Spotify brand exploration in your portfolio and I'd like to request a similar Logo & Brand Identity Kit (€150) for my brand.",
  } satisfies ServiceOfferSpec,
  plates: [
    {
      id: "spot-symbol",
      src: "/assets/aistudio/image_c552438b.png",
      alt: "Spotify redesign — Primary green acoustic symbol and monochrome mark",
      title: "Symbol & Monochrome Reduction",
    },
    {
      id: "spot-system",
      src: "/assets/aistudio/image_5090364e.png",
      alt: "Spotify Sound Redefined — Visual identity architecture sheet",
      title: "Identity System Architecture",
    },
    {
      id: "spot-mockups",
      src: "/assets/aistudio/image_d0237e5f.png",
      alt: "Spotify Sound Redefined — Digital and physical brand applications",
      title: "Real-World Applications",
    },
  ],
} as const;
