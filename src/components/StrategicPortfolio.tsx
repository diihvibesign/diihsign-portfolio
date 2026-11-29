import { useState, useMemo, useRef } from "react";
import { ArrowUpRight, Maximize2 } from "lucide-react";
import CardDeckCarousel from "./ui/card-deck-carousel";
import type { LightboxGallery } from "./ArtworkLightbox";
import { WhatsAppIcon } from "./WhatsAppFloatingButton";
import { ScrollBlurReveal } from "./ScrollBlurReveal";
import { buildWhatsAppUrl } from "../lib/whatsapp";
import {
  AIRMAX_PROJECT,
  COCACOLA_PROJECT,
  SPOTIFY_PROJECT,
  type MediaPlacementSpec,
  type ServiceOfferSpec,
} from "../data/strategicPortfolioData";

interface StrategicPortfolioProps {
  onInspectGallery: (gallery: LightboxGallery) => void;
}

function ServiceOrderButton({
  bridge,
  offer,
}: {
  bridge: string;
  offer: ServiceOfferSpec;
}) {
  return (
    <div className="pt-2 flex flex-col gap-3.5">
      <p className="text-sm text-[var(--ink)]/80 font-medium">{bridge}</p>
      <a
        href={buildWhatsAppUrl(offer.whatsappMessage)}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-sheen group inline-flex items-center justify-between gap-4 w-full sm:w-auto sm:min-w-[320px] pl-5 pr-4 py-3.5 rounded-xl bg-[var(--v)] hover:bg-[#6A3DE8] text-white shadow-[0_14px_34px_-12px_rgba(122,77,245,0.6)] transition-all duration-200 hover:-translate-y-0.5"
      >
        <span className="inline-flex items-center gap-2.5 text-[13px] sm:text-sm font-semibold tracking-[-0.01em]">
          <WhatsAppIcon className="w-4 h-4 shrink-0 text-[#86EFAC]" />
          <span>{offer.ctaLabel}</span>
        </span>
        <span className="inline-flex items-center gap-2 pl-3.5 border-l border-white/25 shrink-0">
          <span className="font-display tabular-nums text-base sm:text-[17px] font-bold tracking-[-0.02em] leading-none">
            {offer.price}
          </span>
          <ArrowUpRight className="w-4 h-4 opacity-90 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </a>
    </div>
  );
}

export function StrategicPortfolio({
  onInspectGallery,
}: StrategicPortfolioProps) {
  const [airMaxSlideIdx, setAirMaxSlideIdx] = useState(0);
  const [activePlacementId, setActivePlacementId] =
    useState<MediaPlacementSpec["id"]>("feed");
  const placementTabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const airMaxDeckSlides = useMemo(
    () =>
      AIRMAX_PROJECT.slides.map((sl) => ({
        image: sl.src,
        alt: sl.alt,
      })),
    []
  );

  const airMaxLightboxItems = useMemo(
    () =>
      AIRMAX_PROJECT.slides.map((sl) => ({
        src: sl.src,
        alt: sl.alt,
        title: `${AIRMAX_PROJECT.title} — ${sl.headline}`,
      })),
    []
  );

  const spotifyLightboxItems = useMemo(
    () =>
      SPOTIFY_PROJECT.plates.map((plate) => ({
        src: plate.src,
        alt: plate.alt,
        title: `${SPOTIFY_PROJECT.title} — ${plate.title}`,
      })),
    []
  );

  const activePlacementIndex = Math.max(
    0,
    COCACOLA_PROJECT.placements.findIndex((p) => p.id === activePlacementId)
  );
  const activePlacement =
    COCACOLA_PROJECT.placements[activePlacementIndex] ||
    COCACOLA_PROJECT.placements[0];

  const handlePlacementKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    const total = COCACOLA_PROJECT.placements.length;
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % total;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + total) % total;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = total - 1;

    if (nextIdx === null) return;
    e.preventDefault();
    const nextPlacement = COCACOLA_PROJECT.placements[nextIdx];
    if (nextPlacement) {
      setActivePlacementId(nextPlacement.id);
      placementTabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section
      id="explore"
      className="pt-16 sm:pt-24 pb-20 sm:pb-28 scroll-mt-20"
      aria-labelledby="sec-explore"
    >
      {/* Clean Section Header */}
      <ScrollBlurReveal
        delay={0}
        blurPx={14}
        yOffset={22}
        className="mb-20 sm:mb-28"
      >
        <h2
          id="sec-explore"
          className="font-display text-[clamp(28px,4.5vw,44px)] font-bold tracking-[-0.03em] leading-[1.03]"
        >
          Visuals built to convert
        </h2>
      </ScrollBlurReveal>

      {/* Generous gallery whitespace between each project chapter */}
      <div className="space-y-32 sm:space-y-44 lg:space-y-52">
        {/* ===================================================================
            01 — NIKE AIR MAX 95 | FRAMELESS INTERACTIVE 5-SLIDE DECK
        =================================================================== */}
        <article aria-labelledby="proj-airmax-title">
          <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-10 lg:gap-16 items-center">
            <ScrollBlurReveal
              delay={0.04}
              yOffset={26}
              skipBlur
              className="flex flex-col items-center"
            >
              <CardDeckCarousel
                slides={airMaxDeckSlides}
                aspect="4 / 5"
                scatter={7}
                autoplay={5000}
                cardWidth="min(78vw, 370px)"
                background="transparent"
                ink="var(--ink)"
                enableGlobalKeyboard
                onChange={(idx) => setAirMaxSlideIdx(idx)}
                onInspect={(idx) =>
                  onInspectGallery({
                    items: airMaxLightboxItems,
                    index: idx,
                  })
                }
                ariaLabel="Nike Air Max 95 Honey Blacks carousel"
              />
              <button
                type="button"
                onClick={() =>
                  onInspectGallery({
                    items: airMaxLightboxItems,
                    index: airMaxSlideIdx,
                  })
                }
                className="mt-1 inline-flex items-center gap-1.5 font-mono-tabular text-[11px] text-[var(--mute)] hover:text-[var(--ink)] transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Inspect slide</span>
              </button>
            </ScrollBlurReveal>

            <div className="flex flex-col gap-6">
              <div>
                <ScrollBlurReveal delay={0} blurPx={14} yOffset={22}>
                  <h3
                    id="proj-airmax-title"
                    className="font-display text-[clamp(26px,3.6vw,38px)] font-bold tracking-[-0.025em] leading-[1.06] text-[var(--ink)]"
                  >
                    {AIRMAX_PROJECT.title}
                  </h3>
                </ScrollBlurReveal>
                <ScrollBlurReveal delay={0.09} blurPx={11} yOffset={18}>
                  <p className="mt-3.5 text-sm sm:text-[15px] text-[var(--mute)] leading-relaxed max-w-[44ch]">
                    {AIRMAX_PROJECT.summary}
                  </p>
                </ScrollBlurReveal>
              </div>

              <ScrollBlurReveal delay={0.18} blurPx={10} yOffset={16}>
                <ServiceOrderButton
                  bridge={AIRMAX_PROJECT.bridge}
                  offer={AIRMAX_PROJECT.offer}
                />
              </ScrollBlurReveal>
            </div>
          </div>
        </article>

        {/* ===================================================================
            02 — COCA-COLA | ZERO-BOX FRAMELESS PAID MEDIA STAGE
        =================================================================== */}
        <article aria-labelledby="proj-cocacola-title">
          <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.05fr] gap-10 lg:gap-16 items-center">
            <div className="flex flex-col gap-6 order-2 lg:order-1">
              <div>
                <ScrollBlurReveal delay={0} blurPx={14} yOffset={22}>
                  <h3
                    id="proj-cocacola-title"
                    className="font-display text-[clamp(26px,3.6vw,38px)] font-bold tracking-[-0.025em] leading-[1.06] text-[var(--ink)]"
                  >
                    {COCACOLA_PROJECT.title}
                  </h3>
                </ScrollBlurReveal>
                <ScrollBlurReveal delay={0.09} blurPx={11} yOffset={18}>
                  <p className="mt-3.5 text-sm sm:text-[15px] text-[var(--mute)] leading-relaxed max-w-[44ch]">
                    {COCACOLA_PROJECT.summary}
                  </p>
                </ScrollBlurReveal>
              </div>

              <ScrollBlurReveal delay={0.18} blurPx={10} yOffset={16}>
                <ServiceOrderButton
                  bridge={COCACOLA_PROJECT.bridge}
                  offer={COCACOLA_PROJECT.offer}
                />
              </ScrollBlurReveal>
            </div>

            <ScrollBlurReveal
              delay={0.08}
              blurPx={14}
              yOffset={24}
              className="order-1 lg:order-2 flex flex-col items-center gap-4"
            >
              <div
                role="tablist"
                aria-label="Paid media placement ratio"
                aria-keyshortcuts="ArrowLeft ArrowRight"
                className="flex flex-wrap items-center justify-center gap-5 border-b border-[var(--line)] pb-2.5 w-full max-w-[420px]"
              >
                {COCACOLA_PROJECT.placements.map((pl, idx) => {
                  const isActive = pl.id === activePlacement.id;
                  return (
                    <button
                      key={pl.id}
                      ref={(el) => {
                        placementTabRefs.current[idx] = el;
                      }}
                      type="button"
                      role="tab"
                      tabIndex={isActive ? 0 : -1}
                      aria-selected={isActive}
                      onClick={() => setActivePlacementId(pl.id)}
                      onKeyDown={(e) => handlePlacementKeyDown(e, idx)}
                      className={`font-mono-tabular text-[11px] tracking-[0.06em] pb-1 border-b-[1.5px] -mb-[11px] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--v)] ${
                        isActive
                          ? "border-[#E11D48] text-[var(--ink)] font-medium"
                          : "border-transparent text-[var(--mute)] hover:text-[var(--ink)]"
                      }`}
                    >
                      {pl.label} {pl.ratio}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() =>
                  onInspectGallery({
                    items: [
                      {
                        src: COCACOLA_PROJECT.image,
                        alt: COCACOLA_PROJECT.imageAlt,
                        title: `${COCACOLA_PROJECT.title} — ${activePlacement.label} (${activePlacement.ratio})`,
                      },
                    ],
                    index: 0,
                  })
                }
                className={`group relative w-full overflow-hidden rounded-2xl shadow-[0_26px_60px_-24px_rgba(0,0,0,0.68)] transition-all duration-300 cursor-zoom-in ${
                  activePlacement.id === "display"
                    ? "max-w-[500px]"
                    : activePlacement.id === "square"
                      ? "max-w-[390px]"
                      : "max-w-[355px]"
                } ${activePlacement.aspectClass}`}
              >
                <img
                  src={COCACOLA_PROJECT.image}
                  alt={COCACOLA_PROJECT.imageAlt}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover transition-all duration-500 ease-out ${activePlacement.objectPosition} ${activePlacement.scaleClass}`}
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-black/50 text-white/85 inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </span>
              </button>

              <p className="text-center text-xs text-[var(--mute)] max-w-[40ch]">
                {activePlacement.note}
              </p>
            </ScrollBlurReveal>
          </div>
        </article>

        {/* ===================================================================
            03 — SPOTIFY | COMPACT FRAMELESS MONOGRAPH GALLERY
        =================================================================== */}
        <article aria-labelledby="proj-spotify-title">
          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-10 lg:gap-14 items-center">
            <div className="flex flex-col gap-6">
              <div>
                <ScrollBlurReveal delay={0} blurPx={14} yOffset={22}>
                  <h3
                    id="proj-spotify-title"
                    className="font-display text-[clamp(26px,3.6vw,38px)] font-bold tracking-[-0.025em] leading-[1.06] text-[var(--ink)]"
                  >
                    {SPOTIFY_PROJECT.title}
                  </h3>
                </ScrollBlurReveal>
                <ScrollBlurReveal delay={0.09} blurPx={11} yOffset={18}>
                  <p className="mt-3.5 text-sm sm:text-[15px] text-[var(--mute)] leading-relaxed max-w-[46ch]">
                    {SPOTIFY_PROJECT.summary}
                  </p>
                </ScrollBlurReveal>
              </div>

              <ScrollBlurReveal delay={0.18} blurPx={10} yOffset={16}>
                <ServiceOrderButton
                  bridge={SPOTIFY_PROJECT.bridge}
                  offer={SPOTIFY_PROJECT.offer}
                />
              </ScrollBlurReveal>
            </div>

            <ScrollBlurReveal
              delay={0.1}
              blurPx={14}
              yOffset={22}
              className="w-full max-w-[340px] mx-auto lg:ml-auto"
            >
              <button
                type="button"
                onClick={() =>
                  onInspectGallery({
                    items: spotifyLightboxItems,
                    index: 0,
                  })
                }
                className="group relative rounded-2xl overflow-hidden shadow-[0_24px_56px_-24px_rgba(0,0,0,0.65)] aspect-square w-full cursor-zoom-in"
              >
                <img
                  src={SPOTIFY_PROJECT.plates[0].src}
                  alt={SPOTIFY_PROJECT.plates[0].alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-black/55 text-white/85 inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </span>
              </button>
            </ScrollBlurReveal>
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {SPOTIFY_PROJECT.plates.slice(1).map((plate, idx) => (
              <ScrollBlurReveal
                key={plate.id}
                delay={idx * 0.12}
                blurPx={14}
                yOffset={24}
              >
                <figure className="group flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onInspectGallery({
                        items: spotifyLightboxItems,
                        index: idx + 1,
                      })
                    }
                    className="relative block w-full rounded-2xl overflow-hidden shadow-[0_22px_50px_-24px_rgba(0,0,0,0.65)] cursor-zoom-in"
                  >
                    <img
                      src={plate.src}
                      alt={plate.alt}
                      referrerPolicy="no-referrer"
                      className="w-full h-auto block transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 text-white/85 inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </button>
                  <figcaption className="px-0.5 text-xs text-[var(--mute)]">
                    {plate.title}
                  </figcaption>
                </figure>
              </ScrollBlurReveal>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
