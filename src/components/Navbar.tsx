import { useEffect, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { Menu, X } from "lucide-react";

interface NavbarProps {
  ready: boolean;
}

const NAV_LINKS = [
  { href: "#showcase", label: "Services" },
  { href: "#explore", label: "Explore" },
  { href: "#contact", label: "Contact" },
];

export function Navbar({ ready }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <>
      {/* Constant-height spacer keeps hero and page layout 100% stationary when navbar expands */}
      <div className="h-14 sm:h-16" aria-hidden="true" />

      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className={`fixed top-0 left-0 right-0 z-40 border-b border-[var(--line)] transition-colors duration-200 ${
          mobileOpen
            ? "bg-[#0a0614]/94 backdrop-blur-2xl"
            : "bg-[#0a0614]/84 backdrop-blur-xl"
        }`}
      >
        <div className="wrap h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Brand mark — "Diih" in purple (#7a4df5), "sign" in ink */}
          <a
            href="#top"
            onClick={() => setMobileOpen(false)}
            className="font-brand text-[30px] sm:text-[36px] leading-none text-[var(--ink)] whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7a4df5]"
          >
            <span className="text-[#7a4df5]">Diih</span>sign
          </a>

          {/* Desktop navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--mute)]"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="relative py-1 hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:w-0 after:bg-[var(--v)] hover:after:w-full after:transition-all after:duration-200"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Mobile hamburger trigger */}
          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden w-9 h-9 rounded-lg border border-[var(--line)] hover:border-[var(--v)] text-[var(--ink)] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            {mobileOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Menu className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Expanding in-navbar mobile menu div — crisp and unblurred, enlarges header without moving hero */}
        <AnimatePresence initial={false}>
          {mobileOpen && (
            <motion.div
              id="mobile-nav-drawer"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="md:hidden overflow-hidden border-t border-[var(--line)]/60"
            >
              <nav
                aria-label="Mobile navigation"
                className="wrap py-4 flex flex-col gap-1"
              >
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="py-3 text-base font-display font-semibold tracking-[-0.015em] text-[var(--ink)] hover:text-[var(--v2)] border-b border-[var(--line)]/50 last:border-b-0 transition-colors"
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hairline scroll-progress bar anchored to the bottom edge of the navbar */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: smoothProgress }}
          className="h-[1.5px] bg-[var(--v)] origin-left w-full"
        />

        {/* Soft fade lip beneath navbar so scrolling content smoothly vanishes as it passes behind the frosted bar */}
        {!mobileOpen && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 top-full h-10 bg-gradient-to-b from-[#0a0614]/80 via-[#0a0614]/25 to-transparent"
          />
        )}
      </motion.header>
    </>
  );
}
