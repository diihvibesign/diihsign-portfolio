import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

interface ScrollBlurRevealProps {
  children: ReactNode;
  className?: string;
  /** Stagger delay in seconds for editorial element-by-element choreography. */
  delay?: number;
  /** Initial blur radius in px (default 14px for crisp Claude-like blur-to-sharp reveal). */
  blurPx?: number;
  /** Vertical rise distance in px. */
  yOffset?: number;
  /** Set true for nested 3D elements (like CardDeckCarousel) to preserve 3D transforms while keeping smooth opacity/y reveal. */
  skipBlur?: boolean;
  /** Keep visible once revealed (false allows elements to smoothly blur out when leaving the viewport and re-focus on scroll). */
  once?: boolean;
}

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

/**
 * Editorial blur-to-sharp scroll reveal applied strictly to scrolling content
 * elements. Elements emerge cleanly from optical blur into crisp focus upon
 * entering the viewport and softly blur away as they scroll out.
 */
export function ScrollBlurReveal({
  children,
  className,
  delay = 0,
  blurPx = 14,
  yOffset = 22,
  skipBlur = false,
  once = false,
}: ScrollBlurRevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={
        skipBlur
          ? { opacity: 0, y: yOffset, scale: 0.98 }
          : {
              opacity: 0,
              y: yOffset,
              scale: 0.985,
              filter: `blur(${blurPx}px)`,
            }
      }
      whileInView={
        skipBlur
          ? { opacity: 1, y: 0, scale: 1 }
          : {
              opacity: 1,
              y: 0,
              scale: 1,
              filter: "blur(0px)",
            }
      }
      viewport={{
        once,
        amount: 0.12,
        margin: "-7% 0px -7% 0px",
      }}
      transition={{
        duration: 0.72,
        delay,
        ease: EASE_EDITORIAL,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
