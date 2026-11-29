import { useState } from "react";
import type { MouseEvent } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { GENERATED_IMAGES } from "../data/portfolioData";

interface LogoSlot {
  name: string;
  svgPrimitives: string;
}

const DEFAULT_SVG_LOGOS: LogoSlot[] = [
  {
    name: "Aurea",
    svgPrimitives: `<circle cx="60" cy="42" r="30" fill="#07060a"/><text x="60" y="53" text-anchor="middle" font-size="34" font-weight="800" font-family="Bricolage Grotesque,sans-serif" fill="#f3efe8">A</text><path d="M84 10C84.6 14.5 86.5 16.4 91 17C86.5 17.6 84.6 19.5 84 24C83.4 19.5 81.5 17.6 77 17C81.5 16.4 83.4 14.5 84 10Z" fill="#7a4df5"/>`,
  },
  {
    name: "Norte",
    svgPrimitives: `<text x="52" y="60" text-anchor="middle" font-size="34" font-weight="800" font-family="Bricolage Grotesque,sans-serif" fill="#07060a">Norte</text><circle cx="101" cy="54" r="4.5" fill="#7a4df5"/><rect x="20" y="74" width="80" height="2" fill="#07060a"/>`,
  },
  {
    name: "Vela",
    svgPrimitives: `<path d="M60 12L90 64H30Z" fill="#7a4df5"/><path d="M60 32L76 60H44Z" fill="#f3efe8"/>`,
  },
];

export function LogoConceptsArt() {
  const [view, setView] = useState<"svg" | "mockup">("svg");
  const [mockupIdx, setMockupIdx] = useState(0);
  const [logos, setLogos] = useState<LogoSlot[]>(DEFAULT_SVG_LOGOS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, active: false });

  const mockups = [
    {
      src: GENERATED_IMAGES.logoAureaMockup,
      alt: "Aurea embossed foil brand stationery mockup",
      label: "Aurea · Foil emboss",
    },
    {
      src: GENERATED_IMAGES.logoKoraMockup,
      alt: "Kora blind-debossed minimalist packaging mockup",
      label: "Kora · Blind deboss",
    },
  ];

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({ rx: (0.5 - py) * 6, ry: (px - 0.5) * 7, active: true });
  };

  const generateRandomLogo = async () => {
    setLoading(true);
    setError(null);
    setView("svg");
    try {
      const response = await fetch("/api/ai/generate-logo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ niche: "", style: "minimalist" }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Unable to generate logo.");
      }

      setLogos((prev) => [
        {
          name: data.brandName,
          svgPrimitives: data.svgPrimitives,
        },
        prev[0],
        prev[1],
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate a logo right now."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <figure>
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0, active: false })}
        style={{
          transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`,
          transition: tilt.active
            ? "transform 110ms ease-out"
            : "transform 420ms cubic-bezier(0.16, 1, 0.3, 1)",
        }}
        className="art sq on-i !p-0"
      >
        {view === "svg" ? (
          <div
            role="img"
            aria-label={`Three logo concepts: ${logos.map((l) => l.name).join(", ")}`}
            className="w-full h-full grid grid-cols-2 place-items-center content-center gap-[2cqw] p-[6cqw]"
          >
            {logos.map((logo, idx) => (
              <div
                key={`${logo.name}-${idx}`}
                className={`flex flex-col items-center justify-center w-full ${
                  idx === 2 ? "col-span-2" : ""
                }`}
              >
                <svg
                  viewBox="0 0 120 100"
                  className="w-full max-w-[36cqw] text-[#07060A]"
                  dangerouslySetInnerHTML={{ __html: logo.svgPrimitives }}
                />
                {logo.name !== "Norte" && (
                  <span className="font-display font-bold text-[5.4cqw] text-[#07060A] -mt-[1cqw]">
                    {logo.name}
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div
            onClick={() => setMockupIdx((prev) => (prev + 1) % mockups.length)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setMockupIdx((prev) => (prev + 1) % mockups.length);
              }
            }}
            className="relative w-full h-full cursor-pointer group"
          >
            <img
              src={mockups[mockupIdx].src}
              alt={mockups[mockupIdx].alt}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-x-0 bottom-0 p-[6cqw] bg-gradient-to-t from-black/75 to-transparent text-[#F3EFE8] flex items-center justify-between text-[3.4cqw] font-medium">
              <span>{mockups[mockupIdx].label}</span>
              <span className="opacity-80">Next mockup</span>
            </div>
          </div>
        )}
      </div>

      <figcaption className="pt-2.5 px-0.5 text-sm">
        <div className="flex items-baseline justify-between gap-2">
          <b className="font-display text-lg font-bold text-[var(--ink)]">
            Logo concepts
          </b>
          <div className="flex items-center gap-2.5 text-xs">
            <button
              type="button"
              onClick={() => setView(view === "svg" ? "mockup" : "svg")}
              className="text-[var(--mute)] hover:text-[var(--ink)] underline underline-offset-3 cursor-pointer"
            >
              {view === "svg" ? "Mockups" : "Vectors"}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={generateRandomLogo}
              className="inline-flex items-center gap-1 font-semibold text-[var(--v)] hover:opacity-80 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <RefreshCw className="w-3 h-3" />
              )}
              <span>Generate AI</span>
            </button>
          </div>
        </div>
        <span className="block text-[var(--mute)]">
          Monogram, wordmark, emblem · SVG &amp; mockups
        </span>
        {error && <span className="block text-xs text-rose-500 mt-1">{error}</span>}
      </figcaption>

      <details className="text-[13px] text-[var(--mute)] mt-1">
        <summary className="cursor-pointer text-[var(--v)] focus-visible:outline-2 focus-visible:outline-[var(--v)]">
          Recipe for AI
        </summary>
        <p className="mt-1.5 leading-relaxed">
          Three vector directions in SVG — monogram, wordmark and geometric emblem — plus live random concept generation via AI. Max 2 colours each, tested at 32px, delivered in SVG and PNG.
        </p>
      </details>
    </figure>
  );
}
