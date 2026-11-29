import { useState } from "react";
import type { MouseEvent } from "react";
import type { ScalableArtwork } from "../data/portfolioData";

interface ScalableArtProps {
  art: ScalableArtwork;
  interactive?: boolean;
  onClick?: () => void;
}

const STAR_PATH =
  "M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z";

function getStarStyle(
  star: NonNullable<ScalableArtwork["star"]>
): React.CSSProperties {
  const size = `${star.sizeCqw}cqw`;
  switch (star.position) {
    case "top-right":
      return { right: "7cqw", top: "7cqw", width: size, height: size };
    case "mid-left":
      return { left: "8cqw", top: "30cqw", width: size, height: size };
    case "mid-right":
      return { right: "8cqw", top: "28cqw", width: size, height: size };
    case "bottom-right":
      return { right: "8cqw", bottom: "10cqw", width: size, height: size };
    case "banner-right":
      return {
        right: "6cqw",
        top: "50%",
        marginTop: `-${star.sizeCqw / 2}cqw`,
        width: size,
        height: size,
      };
  }
}

export function ScalableArt({
  art,
  interactive = true,
  onClick,
}: ScalableArtProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 50, sy: 50, active: false });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 7,
      ry: (px - 0.5) * 8,
      sx: px * 100,
      sy: py * 100,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, sx: 50, sy: 50, active: false });
  };

  const themeClass =
    art.theme === "violet"
      ? "on-v"
      : art.theme === "ivory"
        ? "on-i"
        : "";

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      aria-label={onClick ? `Expand ${art.headline}` : undefined}
      style={{
        transform: interactive
          ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`
          : undefined,
        transition: tilt.active
          ? "transform 110ms ease-out, box-shadow 200ms ease"
          : "transform 420ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 300ms ease",
      }}
      className={`art ${art.aspect} ${themeClass} ${art.ring ? "ring" : ""} ${
        onClick ? "cursor-pointer group" : ""
      } focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#7A4DF5]`}
    >
      {/* Optional generated photography layer with controlled contrast scrim */}
      {art.image && (
        <>
          <img
            src={art.image}
            alt={art.imageAlt || art.headline}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover z-0 transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className={`absolute inset-0 z-0 ${
              art.theme === "violet"
                ? "bg-gradient-to-t from-[#582FD1]/92 via-[#7A4DF5]/78 to-[#3A1E8F]/68"
                : "bg-gradient-to-t from-[#07060A]/92 via-[#07060A]/42 to-[#07060A]/55"
            }`}
          />
        </>
      )}

      {/* Subtle cursor spotlight sheen */}
      {interactive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[3] transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(280px circle at ${tilt.sx}% ${tilt.sy}%, rgba(164, 135, 255, 0.22), transparent 62%)`,
          }}
        />
      )}

      {/* Animated geometric 4-point star */}
      {art.star && (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="st animate-star-float"
          style={getStarStyle(art.star)}
        >
          <path d={STAR_PATH} />
        </svg>
      )}

      {/* Exact original minimalist inner composition */}
      <span className="art-layer t">{art.topLabel}</span>

      <div className="art-layer">
        <h3>{art.headline}</h3>
        {art.body && (
          <p className={art.theme === "ivory" ? "opacity-80" : "opacity-90"}>
            {art.body}
          </p>
        )}
      </div>

      {art.cta ? (
        <span className="art-layer cta-chip">{art.cta}</span>
      ) : art.bottomLabel ? (
        <span className="art-layer t">{art.bottomLabel}</span>
      ) : (
        <span className="art-layer" aria-hidden="true" />
      )}
    </div>
  );
}
