import { useState, useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { Navbar } from "./components/Navbar";
import { AmbientPurpleShader } from "./components/AmbientPurpleShader";
import { ScrollRibbonHero } from "./components/ScrollRibbonHero";
import { StrategicPortfolio } from "./components/StrategicPortfolio";
import {
  ArtworkLightbox,
  type LightboxGallery,
} from "./components/ArtworkLightbox";
import {
  WhatsAppFloatingButton,
  WhatsAppIcon,
} from "./components/WhatsAppFloatingButton";
import { ScrollBlurReveal } from "./components/ScrollBlurReveal";
import { buildWhatsAppUrl } from "./lib/whatsapp";

export default function App() {
  const [siteReady, setSiteReady] = useState(false);
  const [veilUnmounted, setVeilUnmounted] = useState(false);
  const [lightboxGallery, setLightboxGallery] =
    useState<LightboxGallery | null>(null);

  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  const startProjectWhatsAppUrl = buildWhatsAppUrl(
    "Hi Diihsign! I'm ready to start a design project for my brand. Here is what I need:"
  );

  return (
    <div id="top" className="relative min-h-screen text-[var(--ink)]">
      {/* Subtle full-site WebGL purple silk ambient shader */}
      <AmbientPurpleShader theme="dark" />

      {/* Obsidian intro veil sits behind the unified Hero wordmark (z-10) and dissolves smoothly once handwriting completes */}
      {!veilUnmounted && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={siteReady ? { opacity: 0 } : { opacity: 1 }}
          transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          onAnimationComplete={() => {
            if (siteReady) setVeilUnmounted(true);
          }}
          className="fixed inset-0 z-[5] bg-[#0a0614] pointer-events-none"
        />
      )}

      {/* Top-level frosted Navbar (outside z-10 content wrapper so its z-40 cleanly sits above all scrolling elements) */}
      <Navbar ready={siteReady} />

      <div className="relative z-10">
        {/* UNIFIED HANDWRITING LOADER + 3D PURPLE LIGHT BEAM HERO + WHAT WE CRAFT */}
        <ScrollRibbonHero
          theme="dark"
          ready={siteReady}
          onIntroComplete={() => setSiteReady(true)}
        />

        <main className="wrap">
          {/* SECTION 1: PORTFOLIO WITH DIRECT PRICED WHATSAPP ORDER CTAS */}
          <StrategicPortfolio onInspectGallery={setLightboxGallery} />

          {/* SECTION 2: CLOSING CONVERSION CTA -> WHATSAPP */}
          <section
            id="contact"
            className="pt-28 pb-24 sm:pt-40 sm:pb-32 scroll-mt-20"
          >
            <div className="max-w-3xl">
              <ScrollBlurReveal delay={0} blurPx={14} yOffset={22} once>
                <h2 className="font-display text-[clamp(28px,4.8vw,50px)] font-bold tracking-[-0.03em] leading-[1.03] text-[var(--ink)] text-balance">
                  YOUR BRAND DESERVES MORE THAN ORDINARY DESIGN.
                </h2>
              </ScrollBlurReveal>

              <ScrollBlurReveal delay={0.1} blurPx={11} yOffset={18} once>
                <p className="mt-4 text-[15px] sm:text-base text-[var(--mute)] max-w-[50ch] leading-relaxed">
                  Your brand has something worth saying. Let’s build a visual
                  presence with clarity, character, and intent.
                </p>
              </ScrollBlurReveal>

              <ScrollBlurReveal delay={0.2} blurPx={10} yOffset={16} once>
                <div className="mt-8">
                  <a
                    href={startProjectWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-sheen inline-flex items-center gap-3 bg-[var(--v)] hover:bg-[#6A3DE8] text-white px-7 py-4 rounded-xl text-xs sm:text-sm font-semibold tracking-[0.06em] uppercase shadow-[0_14px_34px_-12px_rgba(122,77,245,0.6)] transition-transform duration-150 hover:-translate-y-0.5"
                  >
                    <WhatsAppIcon className="w-4 h-4 text-[#86EFAC]" />
                    <span>START YOUR PROJECT.</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </ScrollBlurReveal>
            </div>
          </section>

          <footer className="pb-16 pt-10 flex items-center justify-center sm:justify-start">
            <span className="font-brand text-[26px] leading-none">
              <span className="text-[#7a4df5]">Diih</span>
              <span className="text-[var(--ink)]">sign</span>
            </span>
          </footer>
        </main>
      </div>

      <ArtworkLightbox
        gallery={lightboxGallery}
        onNavigate={(nextIndex) =>
          setLightboxGallery((prev) =>
            prev ? { ...prev, index: nextIndex } : null
          )
        }
        onClose={() => setLightboxGallery(null)}
      />
      <WhatsAppFloatingButton ready={siteReady} />
    </div>
  );
}
