import { ArrowUpRight } from "lucide-react";
import { STUDIO_SERVICES } from "../data/portfolioData";
import { ScrollBlurReveal } from "./ScrollBlurReveal";
import { BeamSliceHero } from "./ui/beam-slice-hero";

interface ScrollRibbonHeroProps {
  theme?: "dark" | "light";
  ready: boolean;
  onIntroComplete?: () => void;
}

/** Minimalist 1px architectural format wireframe per discipline */
function DisciplineWireframe({ id }: { id: string }) {
  switch (id) {
    case "srv-logos":
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6 sm:w-7 sm:h-7" fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="9.5" stroke="currentColor" strokeWidth="1.15" />
          <path d="M14 7.5L15.6 12.4L20.5 14L15.6 15.6L14 20.5L12.4 15.6L7.5 14L12.4 12.4Z" stroke="var(--v)" strokeWidth="1.15" />
        </svg>
      );
    case "srv-ads":
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6 sm:w-7 sm:h-7" fill="none" aria-hidden="true">
          <rect x="5" y="5" width="18" height="18" rx="1.5" stroke="currentColor" strokeWidth="1.15" />
          <line x1="9" y1="11" x2="19" y2="11" stroke="var(--v)" strokeWidth="1.25" />
          <line x1="9" y1="15.5" x2="15" y2="15.5" stroke="currentColor" strokeWidth="1.1" opacity="0.6" />
        </svg>
      );
    case "srv-carousels":
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6 sm:w-7 sm:h-7" fill="none" aria-hidden="true">
          <rect x="4" y="5.5" width="13" height="17" rx="1.5" stroke="currentColor" strokeWidth="1.15" />
          <path d="M19.5 7.5H22C22.8 7.5 23.5 8.2 23.5 9V19C23.5 19.8 22.8 20.5 22 20.5H19.5" stroke="var(--v)" strokeWidth="1.15" />
          <line x1="7.5" y1="11" x2="13.5" y2="11" stroke="currentColor" strokeWidth="1.1" opacity="0.6" />
        </svg>
      );
    case "srv-stories":
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6 sm:w-7 sm:h-7" fill="none" aria-hidden="true">
          <rect x="8.5" y="3.5" width="11" height="21" rx="2" stroke="currentColor" strokeWidth="1.15" />
          <line x1="11" y1="7" x2="17" y2="7" stroke="var(--v)" strokeWidth="1.2" />
          <line x1="12" y1="21" x2="16" y2="21" stroke="currentColor" strokeWidth="1.1" opacity="0.55" />
        </svg>
      );
    case "srv-social":
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6 sm:w-7 sm:h-7" fill="none" aria-hidden="true">
          <rect x="4" y="6" width="20" height="7" rx="1.2" stroke="var(--v)" strokeWidth="1.15" />
          <rect x="4" y="15.5" width="8.5" height="6.5" rx="1.2" stroke="currentColor" strokeWidth="1.15" />
          <rect x="15.5" y="15.5" width="8.5" height="6.5" rx="1.2" stroke="currentColor" strokeWidth="1.15" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6 sm:w-7 sm:h-7" fill="none" aria-hidden="true">
          <rect x="6" y="4.5" width="16" height="19" rx="1.2" stroke="currentColor" strokeWidth="1.15" />
          <path d="M4 8H6M22 8H24M4 20H6M22 20H24" stroke="var(--v)" strokeWidth="1.15" />
          <line x1="9.5" y1="11.5" x2="18.5" y2="11.5" stroke="currentColor" strokeWidth="1.15" />
        </svg>
      );
  }
}

export function ScrollRibbonHero({
  ready,
  onIntroComplete,
}: ScrollRibbonHeroProps) {
  return (
    <>
      {/* UNIFIED HANDWRITING LOADER + SCROLL-DRIVEN BEAM SLICE HERO */}
      <BeamSliceHero ready={ready} onIntroComplete={onIntroComplete} />

      {/* =====================================================================
          WHAT WE CRAFT — LEVEL 3×2 ARCHITECTURAL MATRIX WITH ELEMENT BLUR REVEAL
      ===================================================================== */}
      <section
        id="showcase"
        aria-labelledby="sec-craft"
        className="wrap pt-24 pb-28 sm:pt-32 sm:pb-36 scroll-mt-20"
      >
        <div className="mb-10 sm:mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <ScrollBlurReveal delay={0} blurPx={12} yOffset={20}>
            <h2
              id="sec-craft"
              className="font-display text-[clamp(28px,4.2vw,42px)] font-bold tracking-[-0.03em] text-[var(--ink)] leading-[1.04]"
            >
              What we craft
            </h2>
          </ScrollBlurReveal>
          <ScrollBlurReveal delay={0.08} blurPx={10} yOffset={16}>
            <p className="text-sm text-[var(--mute)] max-w-[34ch] sm:text-right leading-relaxed">
              Upload-ready creative formats built for modern brands.
            </p>
          </ScrollBlurReveal>
        </div>

        <div className="border-t border-l border-[var(--line)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {STUDIO_SERVICES.map((srv, idx) => (
            <a
              key={srv.id}
              href={srv.targetSection}
              className="group relative h-full border-r border-b border-[var(--line)] bg-transparent hover:bg-[var(--surface)] p-6 sm:p-7 transition-colors duration-200 flex flex-col justify-between gap-8 focus-visible:outline-2 focus-visible:outline-[var(--v)]"
            >
              {/* Razor-thin top violet sweep bar on hover */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 right-0 h-[1.5px] bg-[var(--v)] scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300 ease-out"
              />

              <ScrollBlurReveal
                delay={idx * 0.055}
                blurPx={10}
                yOffset={18}
                className="flex flex-col justify-between gap-8 h-full"
              >
                <div className="flex items-center justify-between text-[var(--ink)]/75">
                  <DisciplineWireframe id={srv.id} />
                  <ArrowUpRight className="w-4 h-4 text-[var(--ink)]/45 group-hover:text-[var(--v)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                </div>

                <div>
                  <h3 className="font-display text-xl sm:text-[22px] font-semibold tracking-[-0.02em] text-[var(--ink)] leading-snug group-hover:translate-x-0.5 transition-transform duration-200">
                    {srv.title}
                  </h3>
                  <p className="mt-2 text-sm text-[var(--mute)] leading-relaxed">
                    {srv.description}
                  </p>
                </div>
              </ScrollBlurReveal>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
