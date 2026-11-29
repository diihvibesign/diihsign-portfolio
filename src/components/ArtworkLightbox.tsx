import { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export interface LightboxPlate {
  src: string;
  alt: string;
  title: string;
}

export interface LightboxGallery {
  items: LightboxPlate[];
  index: number;
}

interface ArtworkLightboxProps {
  gallery: LightboxGallery | null;
  onNavigate: (nextIndex: number) => void;
  onClose: () => void;
}

export function ArtworkLightbox({
  gallery,
  onNavigate,
  onClose,
}: ArtworkLightboxProps) {
  const count = gallery?.items.length ?? 0;
  const activeIndex = gallery ? ((gallery.index % count) + count) % count : 0;
  const plate = gallery ? gallery.items[activeIndex] ?? null : null;

  useEffect(() => {
    if (!gallery || count === 0) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (count <= 1) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        onNavigate((activeIndex + 1) % count);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        onNavigate((activeIndex - 1 + count) % count);
      } else if (e.key === "Home") {
        e.preventDefault();
        onNavigate(0);
      } else if (e.key === "End") {
        e.preventDefault();
        onNavigate(count - 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [gallery, count, activeIndex, onNavigate, onClose]);

  const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));

  return (
    <AnimatePresence>
      {plate && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={plate.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#070411]/92 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl flex flex-col items-center"
          >
            <div className="w-full flex items-center justify-between mb-3">
              {count > 1 ? (
                <span className="font-mono-tabular text-xs tracking-[0.14em] text-white/65">
                  <b className="text-white font-semibold">
                    {pad2(activeIndex + 1)}
                  </b>{" "}
                  / {pad2(count)}
                </span>
              ) : (
                <span />
              )}

              <button
                type="button"
                aria-label="Close preview"
                onClick={onClose}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/22 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative w-full rounded-xl overflow-hidden bg-[#0a0614] border border-white/10 flex items-center justify-center">
              <img
                src={plate.src}
                alt={plate.alt}
                referrerPolicy="no-referrer"
                className="w-full max-h-[76vh] object-contain block"
              />

              {count > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous item"
                    aria-keyshortcuts="ArrowLeft"
                    onClick={() => onNavigate((activeIndex - 1 + count) % count)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 hover:bg-[var(--v)] border border-white/15 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next item"
                    aria-keyshortcuts="ArrowRight"
                    onClick={() => onNavigate((activeIndex + 1) % count)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 hover:bg-[var(--v)] border border-white/15 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="mt-3.5 w-full flex items-center justify-between gap-2 px-1">
              <span className="font-display font-semibold text-sm text-white">
                {plate.title}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
