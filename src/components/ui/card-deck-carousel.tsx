import * as React from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";

/*
 * Card Deck Carousel — projects stacked like a loose deck of studio prints.
 * Drag and throw the top card in any direction and it flies off, then tucks
 * back at the bottom of the pile; the next project is already waiting.
 * Arrow keys, prev/next controls and autoplay mirror the same motion.
 */

export type LandPalette = "dawn" | "alpine" | "dusk" | "mist";

export type Slide = {
  image?: string;
  title?: string;
  caption?: string;
  category?: string;
  format?: string;
  alt?: string;
  /** Palette and seed of the painted fallback used when `image` is empty. */
  palette?: LandPalette;
  seed?: number;
};

export type CardDeckCarouselProps = {
  slides?: Slide[];
  /** Any CSS length or "auto". Default "clamp(540px, 78svh, 700px)". */
  height?: number | string;
  /** Width of a card, any CSS length. */
  cardWidth?: string;
  /** CSS aspect-ratio of a card. */
  aspect?: string;
  /** How messy the pile is: the largest tilt in degrees of the cards behind. */
  scatter?: number;
  /** ms per card; 0 turns autoplay off. Waits while someone is interacting. */
  autoplay?: number;
  background?: string;
  ink?: string;
  onChange?: (index: number) => void;
  onInspect?: (index: number) => void;
  /** Allow Left/Right arrow keys while this carousel is visible in the viewport even before manually focusing it. */
  enableGlobalKeyboard?: boolean;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
};

export function wrap(i: number, n: number): number {
  return n ? ((i % n) + n) % n : 0;
}

/** Resting pose of a card `depth` places down the pile. Only the top four show. */
export function deckPose(depth: number, tilt: number, reduce = false) {
  const d = Math.min(depth, 3);
  return {
    y: d ? -d * 14 : 0,
    scale: 1 - d * 0.055,
    rot: depth === 0 || reduce ? 0 : tilt,
    opacity: depth > 3 ? 0 : 1,
    shade: 1 - d * 0.08,
  };
}

/** A stable, slightly random tilt per card, in [-max, max] degrees. */
export function tiltFor(i: number, max: number): number {
  const u = (((i + 1) * 2654435761) >>> 0) / 4294967296;
  return (u * 2 - 1) * max;
}

/** Did the drag end as a throw? dx in px, vx in px/ms, w = card width. */
export function isThrow(dx: number, vx: number, w: number): boolean {
  return Math.abs(dx) > w * 0.26 || (Math.abs(vx) > 0.5 && Math.abs(dx) > 22);
}

export function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

/* ------------------------------------------------------- painted fallback */

const PALETTES = {
  dawn: {
    top: "#2a1e47",
    bottom: "#7a4df5",
    sun: "#f3efe8",
    far: "#5b3b9e",
    near: "#0d0a16",
    mist: "164,135,255",
  },
  alpine: {
    top: "#181329",
    bottom: "#51359c",
    sun: "#f3efe8",
    far: "#3b286d",
    near: "#09070f",
    mist: "180,160,245",
  },
  dusk: {
    top: "#1f1538",
    bottom: "#8e62ff",
    sun: "#f5efe6",
    far: "#4c3288",
    near: "#0b0812",
    mist: "188,162,255",
  },
  mist: {
    top: "#d8d1e8",
    bottom: "#f4f0ea",
    sun: "#ffffff",
    far: "#9d8bc7",
    near: "#1e1633",
    mist: "244,240,234",
  },
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexRgb(h: string): [number, number, number] {
  const v = parseInt(h.replace("#", ""), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function mixRgb(a: string, b: string, t: number): string {
  const A = hexRgb(a);
  const B = hexRgb(b);
  return (
    "rgb(" + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",") + ")"
  );
}

function paintLandscape(
  seed: number,
  palette: LandPalette,
  w = 960,
  h = 1200
): string {
  if (typeof document === "undefined") return "";
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) return "";
  const P = PALETTES[palette] ?? PALETTES.dawn;
  const r = mulberry32(seed * 104729 + 7);

  const sky = g.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, P.top);
  sky.addColorStop(1, P.bottom);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);

  const sx = w * (0.25 + r() * 0.5);
  const sy = h * (0.24 + r() * 0.16);
  const halo = g.createRadialGradient(sx, sy, 0, sx, sy, w * 0.48);
  halo.addColorStop(0, "rgba(" + hexRgb(P.sun).join(",") + ",.78)");
  halo.addColorStop(0.1, "rgba(" + hexRgb(P.sun).join(",") + ",.38)");
  halo.addColorStop(1, "rgba(" + hexRgb(P.sun).join(",") + ",0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, w, h);

  const layers = 5;
  for (let L = 0; L < layers; L++) {
    const k = L / (layers - 1);
    const base = h * (0.44 + k * 0.38);
    const amp = h * (0.06 + k * 0.09);
    const ph = [r(), r(), r(), r()].map((v) => v * Math.PI * 2);
    const fr = [1.3 + r(), 3.1 + r() * 2, 7 + r() * 4, 17 + r() * 8];
    const ridge = (x: number) => {
      const u = x / w;
      return (
        base -
        amp *
          (0.55 * Math.sin(u * fr[0] + ph[0]) +
            0.28 * Math.sin(u * fr[1] + ph[1]) +
            0.12 * Math.abs(Math.sin(u * fr[2] + ph[2])) +
            0.05 * Math.sin(u * fr[3] + ph[3]))
      );
    };
    const body = g.createLinearGradient(0, base - amp, 0, h);
    body.addColorStop(0, mixRgb(P.far, P.near, Math.pow(k, 1.3)));
    body.addColorStop(
      1,
      mixRgb(P.far, P.near, Math.min(1, Math.pow(k, 1.3) + 0.18))
    );
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) g.lineTo(x, ridge(x));
    g.lineTo(w, h);
    g.closePath();
    g.fill();
  }
  return c.toDataURL("image/jpeg", 0.86);
}

const DEFAULT_SLIDES: Slide[] = [
  {
    title: "Brand Identity",
    caption: "Distinctive wordmarks & visual baselines.",
    palette: "dawn",
    seed: 3,
  },
  {
    title: "Paid Social Ads",
    caption: "Scroll-stopping creative built to convert.",
    palette: "alpine",
    seed: 8,
  },
  {
    title: "5-Slide Carousels",
    caption: "Hook first, clear action last.",
    palette: "dusk",
    seed: 14,
  },
];

function useSlideImages(slides: Slide[]): string[] {
  const key = slides
    .map((s) => s.image || (s.palette || "dawn") + ":" + (s.seed ?? 1))
    .join("|");
  const [painted, setPainted] = React.useState(() => slides.map(() => ""));
  React.useEffect(() => {
    setPainted(
      slides.map((s, i) =>
        s.image ? "" : paintLandscape(s.seed ?? i + 1, s.palette || "dawn")
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return slides.map((s, i) => s.image || painted[i] || "");
}

const CD_CSS = [
  ".cd-root{position:relative;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(24px,4vh,42px);overflow:hidden;background:var(--cd-bg);color:var(--cd-ink);outline:none;padding:40px 16px 24px;box-sizing:border-box}",
  ".cd-root:focus-visible{box-shadow:inset 0 0 0 2px var(--v,#7a4df5)}",
  ".cd-deck{position:relative;width:var(--cd-w);aspect-ratio:var(--cd-aspect);max-height:520px;touch-action:pan-y;margin-top:24px}",
  ".cd-card{position:absolute;inset:0;border-radius:18px;overflow:hidden;background:var(--surface-card,#12101a);border:1px solid var(--cd-line);box-shadow:0 2px 6px rgba(0,0,0,.12),0 28px 56px -28px rgba(0,0,0,.55);transition:transform .58s cubic-bezier(.2,.8,.2,1),opacity .38s ease,filter .38s ease;will-change:transform}",
  ".cd-card[data-top='1']{cursor:grab}",
  ".cd-card[data-drag='1']{cursor:grabbing;transition:none}",
  ".cd-card[data-fly='1']{transition:transform .44s cubic-bezier(.3,.5,.3,1),opacity .44s ease}",
  ".cd-card[data-snap='1']{transition:none}",
  ".cd-card img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;display:block;pointer-events:none;user-select:none}",
  ".cd-card-scrim{position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,6,10,0) 0%,rgba(7,6,10,.08) 54%,rgba(7,6,10,.86) 100%);pointer-events:none}",
  ".cd-card-overlay{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;padding:20px;color:#f3efe8;pointer-events:none}",
  ".cd-meta{display:flex;align-items:center;justify-content:center;gap:20px;width:min(var(--cd-w),100%);max-width:360px}",
  ".cd-count{font-family:'IBM Plex Mono',ui-monospace,monospace;font-variant-numeric:tabular-nums;font-size:12px;line-height:1;letter-spacing:.14em;color:var(--cd-muted);white-space:nowrap;min-width:62px;text-align:center}",
  ".cd-count b{color:var(--cd-ink);font-weight:600}",
  ".cd-btn{appearance:none;border:1px solid var(--cd-line);background:transparent;color:var(--cd-ink);width:42px;height:42px;border-radius:50%;display:grid;place-items:center;cursor:pointer;flex:none;transition:background .2s ease,border-color .2s ease,color .2s ease}",
  ".cd-btn:hover{background:var(--v,#7a4df5);border-color:var(--v,#7a4df5);color:#fff}",
  ".cd-btn:focus-visible{outline:2px solid var(--v,#7a4df5);outline-offset:2px}",
  ".cd-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
  "@keyframes cd-in{from{transform:translateY(80%);opacity:0}to{transform:none;opacity:1}}",
  "@media (prefers-reduced-motion:reduce){.cd-card,.cd-card[data-fly='1']{transition:opacity .3s ease}.cd-cap>*{animation:none}}",
].join("\n");

type Override = {
  i: number;
  x: number;
  y: number;
  r: number;
  mode: "drag" | "fly" | "snap";
};

export default function CardDeckCarousel({
  slides = DEFAULT_SLIDES,
  height = "auto",
  cardWidth = "min(80vw, 390px)",
  aspect = "4 / 5",
  scatter = 7,
  autoplay = 4600,
  background = "transparent",
  ink = "var(--ink)",
  onChange,
  onInspect,
  enableGlobalKeyboard = true,
  className,
  style,
  ariaLabel = "Project presentation deck",
}: CardDeckCarouselProps) {
  const n = slides.length;
  const srcs = useSlideImages(slides);
  const [top, setTop] = React.useState(0);
  const [over, setOver] = React.useState<Override | null>(null);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const deckRef = React.useRef<HTMLDivElement | null>(null);
  const busy = React.useRef(false);
  const lastTouch = React.useRef(0);
  const timerRef = React.useRef<number | null>(null);
  const topRef = React.useRef(0);
  topRef.current = top;

  const reduce = React.useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  const later = React.useCallback((fn: () => void, ms: number) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      fn();
    }, ms);
  }, []);

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const throwTop = React.useCallback(
    (dirX: number, fromX = 0, fromY = 0, dirY = 0) => {
      const w = deckRef.current?.offsetWidth || 380;
      if (busy.current || n < 2) return;
      busy.current = true;
      const i = topRef.current;
      const sx = dirX >= 0 ? 1 : -1;
      setOver({
        i,
        x: fromX + sx * w * 1.25,
        y: fromY + dirY * 0.4 - 36,
        r: sx * 15,
        mode: "fly",
      });
      later(
        () => {
          setOver(null);
          setTop((t) => wrap(t + 1, n));
          busy.current = false;
        },
        reduce ? 200 : 420
      );
    },
    [n, reduce]
  );

  const pullBack = React.useCallback(() => {
    const w = deckRef.current?.offsetWidth || 380;
    if (busy.current || n < 2) return;
    busy.current = true;
    const i = wrap(topRef.current - 1, n);
    setOver({ i, x: -w * 1.25, y: -36, r: -15, mode: "snap" });
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setOver({ i, x: 0, y: 0, r: 0, mode: "fly" });
        later(
          () => {
            setOver(null);
            setTop(i);
            busy.current = false;
          },
          reduce ? 200 : 440
        );
      })
    );
  }, [n, reduce]);

  React.useEffect(() => {
    onChange?.(top);
  }, [top, onChange]);

  const jumpTo = React.useCallback(
    (index: number) => {
      if (busy.current || n < 2) return;
      const target = wrap(index, n);
      if (target === topRef.current) return;
      setOver(null);
      setTop(target);
    },
    [n]
  );

  React.useEffect(() => {
    if (!enableGlobalKeyboard || n < 2) return;
    const root = rootRef.current;
    if (!root) return;

    let visible = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
      },
      { threshold: 0.35 }
    );
    io.observe(root);

    const onWindowKeyDown = (e: KeyboardEvent) => {
      if (
        !visible ||
        e.defaultPrevented ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }

      // Yield to any open modal dialog (e.g., ArtworkLightbox handles its own arrow keys)
      if (document.querySelector('[role="dialog"]')) return;

      const active = document.activeElement as HTMLElement | null;
      if (active) {
        // Local onKeyDown handles events when focus is already inside this carousel
        if (root.contains(active)) return;
        const tag = active.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          active.isContentEditable ||
          active.closest('[role="tablist"]')
        ) {
          return;
        }
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        lastTouch.current = performance.now();
        throwTop(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        lastTouch.current = performance.now();
        pullBack();
      }
    };

    window.addEventListener("keydown", onWindowKeyDown);
    return () => {
      io.disconnect();
      window.removeEventListener("keydown", onWindowKeyDown);
    };
  }, [enableGlobalKeyboard, n, throwTop, pullBack]);

  React.useEffect(() => {
    if (!autoplay || n < 2) return;
    const root = rootRef.current;
    let seen = true;
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
    if (root) io.observe(root);
    const t = window.setInterval(() => {
      if (
        !seen ||
        document.hidden ||
        performance.now() - lastTouch.current < autoplay
      )
        return;
      throwTop(1);
    }, autoplay);
    return () => {
      window.clearInterval(t);
      io.disconnect();
    };
  }, [autoplay, n, throwTop]);

  const drag = React.useRef<{
    x: number;
    y: number;
    lx: number;
    lt: number;
    vx: number;
    moved: boolean;
  } | null>(null);

  const onDown = (e: React.PointerEvent) => {
    lastTouch.current = performance.now();
    if (busy.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      lx: e.clientX,
      lt: e.timeStamp,
      vx: 0,
      moved: false,
    };
  };

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dt = Math.max(1, e.timeStamp - d.lt);
    d.vx = 0.8 * ((e.clientX - d.lx) / dt) + 0.2 * d.vx;
    d.lx = e.clientX;
    d.lt = e.timeStamp;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) d.moved = true;
    setOver({
      i: topRef.current,
      x: dx,
      y: dy,
      r: reduce ? 0 : dx * 0.05,
      mode: "drag",
    });
  };

  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    lastTouch.current = performance.now();
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    const w = deckRef.current?.offsetWidth || 380;
    if (!d.moved && Math.abs(dx) < 6 && Math.abs(dy) < 6) {
      setOver(null);
      onInspect?.(topRef.current);
      return;
    }
    if (isThrow(dx, d.vx, w)) {
      throwTop(dx, dx, dy, dy);
    } else {
      setOver(null);
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    lastTouch.current = performance.now();
    if (e.key === "ArrowRight") throwTop(1);
    else if (e.key === "ArrowLeft") pullBack();
    else if (e.key === "Home") jumpTo(0);
    else if (e.key === "End") jumpTo(n - 1);
    else if (e.key === "Enter" && e.target === rootRef.current) {
      onInspect?.(topRef.current);
    } else return;
    e.preventDefault();
  };

  const s = slides[top] || {};

  return (
    <div
      ref={rootRef}
      className={["cd-root", className].filter(Boolean).join(" ")}
      style={{
        height,
        ["--cd-w" as string]: cardWidth,
        ["--cd-aspect" as string]: aspect,
        ["--cd-bg" as string]: background,
        ["--cd-ink" as string]: ink,
        ["--cd-muted" as string]: "var(--mute)",
        ["--cd-line" as string]: "var(--line)",
        ...style,
      }}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      aria-keyshortcuts="ArrowLeft ArrowRight"
      tabIndex={0}
      onKeyDown={onKey}
    >
      <style>{CD_CSS}</style>

      <div ref={deckRef} className="cd-deck">
        {slides.map((sl, i) => {
          const depth = wrap(i - top, n);
          const p = deckPose(depth, tiltFor(i, scatter), reduce);
          const o = over && over.i === i ? over : null;
          const isTop = depth === 0;
          const transform = o
            ? `translate3d(${o.x}px, ${o.y}px, 0) rotate(${o.r}deg)`
            : `translate3d(0, ${p.y}px, 0) scale(${p.scale}) rotate(${p.rot.toFixed(2)}deg)`;

          return (
            <div
              key={i}
              className="cd-card"
              data-top={isTop ? "1" : "0"}
              data-drag={o?.mode === "drag" ? "1" : "0"}
              data-fly={o?.mode === "fly" ? "1" : "0"}
              data-snap={o?.mode === "snap" ? "1" : "0"}
              style={{
                transform,
                zIndex: o ? n + 1 : n - depth,
                opacity: o ? 1 : p.opacity,
                filter: o || isTop ? "none" : `brightness(${p.shade})`,
              }}
              aria-hidden={isTop ? undefined : true}
              onPointerDown={isTop ? onDown : undefined}
              onPointerMove={isTop ? onMove : undefined}
              onPointerUp={isTop ? onUp : undefined}
              onPointerCancel={isTop ? onUp : undefined}
            >
              {srcs[i] ? (
                <img
                  src={srcs[i]}
                  alt={isTop ? sl.alt || sl.title || "" : ""}
                  referrerPolicy="no-referrer"
                  draggable={false}
                />
              ) : null}
              {(sl.title || sl.caption) && (
                <div className="cd-card-scrim" aria-hidden="true" />
              )}
              {(sl.title || sl.caption || (isTop && onInspect)) && (
                <div className="cd-card-overlay">
                  <div className="flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      {sl.title && (
                        <p className="font-display font-bold text-2xl sm:text-[26px] leading-[1.06] text-white">
                          {sl.title}
                        </p>
                      )}
                      {sl.caption && (
                        <p className="mt-1.5 text-xs text-white/75 line-clamp-2">
                          {sl.caption}
                        </p>
                      )}
                    </div>
                    {isTop && onInspect && (
                      <span
                        aria-hidden="true"
                        className="w-8 h-8 rounded-full bg-black/45 border border-white/15 text-white/85 inline-flex items-center justify-center shrink-0"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="cd-meta">
        <button
          type="button"
          className="cd-btn"
          aria-label="Previous slide"
          aria-keyshortcuts="ArrowLeft"
          onClick={() => {
            lastTouch.current = performance.now();
            pullBack();
          }}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <span className="cd-count" aria-hidden="true">
          <b>{pad2(top + 1)}</b> / {pad2(n)}
        </span>

        <button
          type="button"
          className="cd-btn"
          aria-label="Next slide"
          aria-keyshortcuts="ArrowRight"
          onClick={() => {
            lastTouch.current = performance.now();
            throwTop(1);
          }}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="cd-sr" aria-live="polite">
        {`Project ${top + 1} of ${n}${s.title ? `: ${s.title}` : ""}`}
      </div>
    </div>
  );
}
