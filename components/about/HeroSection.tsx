"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { motion, MotionConfig, useReducedMotion } from "motion/react";
import IeeeGlobalGlobe from "@/components/about/IeeeGlobalGlobe";
import type { AboutPageContent } from "@/types/database.types";

const INTRO_AUTO_SCROLL_MS = 5000;

export default function Hero({ content }: { content: AboutPageContent }) {
  const reducedMotion = Boolean(useReducedMotion());
  const contentViewportRef = useRef<HTMLDivElement | null>(null);
  const autoScrollTimerRef = useRef<number | null>(null);
  const autoScrollCancelledRef = useRef(false);
  const [showCountdownLine, setShowCountdownLine] = useState(false);

  const cancelAutoScroll = useCallback(() => {
    autoScrollCancelledRef.current = true;
    setShowCountdownLine(false);
    if (autoScrollTimerRef.current !== null) {
      window.clearTimeout(autoScrollTimerRef.current);
      autoScrollTimerRef.current = null;
    }
  }, []);

  const scrollToContent = useCallback(() => {
    cancelAutoScroll();
    contentViewportRef.current?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [cancelAutoScroll, reducedMotion]);

  useEffect(() => {
    if (reducedMotion || typeof window === "undefined") return;
    // Only auto-advance if the visitor landed cleanly at the top of the page
    if (window.scrollY > 24 || window.location.hash) {
      autoScrollCancelledRef.current = true;
      return;
    }

    autoScrollCancelledRef.current = false;
    const frameId = window.requestAnimationFrame(() => {
      if (!autoScrollCancelledRef.current) {
        setShowCountdownLine(true);
      }
    });

    const handleManualScroll = () => {
      if (window.scrollY > 24) {
        cancelAutoScroll();
      }
    };
    const handleWheelOrTouch = () => cancelAutoScroll();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "ArrowDown" ||
        event.key === "PageDown" ||
        event.key === "Space" ||
        event.key === " "
      ) {
        cancelAutoScroll();
      }
    };

    window.addEventListener("scroll", handleManualScroll, { passive: true });
    window.addEventListener("wheel", handleWheelOrTouch, { passive: true });
    window.addEventListener("touchmove", handleWheelOrTouch, { passive: true });
    window.addEventListener("keydown", handleKeyDown);

    autoScrollTimerRef.current = window.setTimeout(() => {
      if (autoScrollCancelledRef.current) return;
      if (window.scrollY > 24) {
        cancelAutoScroll();
        return;
      }
      autoScrollCancelledRef.current = true;
      setShowCountdownLine(false);
      contentViewportRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, INTRO_AUTO_SCROLL_MS);

    return () => {
      window.cancelAnimationFrame(frameId);
      if (autoScrollTimerRef.current !== null) {
        window.clearTimeout(autoScrollTimerRef.current);
        autoScrollTimerRef.current = null;
      }
      window.removeEventListener("scroll", handleManualScroll);
      window.removeEventListener("wheel", handleWheelOrTouch);
      window.removeEventListener("touchmove", handleWheelOrTouch);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [cancelAutoScroll, reducedMotion]);

  const fadeUp = (delay = 0) => ({
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: 0.65,
      delay,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  });

  return (
    <MotionConfig reducedMotion="user">
    <section className="relative w-full overflow-hidden text-white">
      {/* Subtle deep-space ambient gradient blending seamlessly into #03091d */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[920px] bg-[radial-gradient(ellipse_70%_50%_at_50%_18%,rgba(28,78,216,0.22)_0%,rgba(6,18,49,0.08)_55%,transparent_80%)]"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col px-5 sm:px-8 lg:px-0">
        {/* ── VIEWPORT 1: Full-Height Cinematic 3D Globe Opening ── */}
        <div className="flex min-h-[100dvh] flex-col items-center justify-between pt-24 pb-8 sm:pt-28 sm:pb-10">
          {/* Top Eyebrow */}
          {content.hero_badge ? (
            <motion.div
              {...fadeUp(0)}
              className="mx-auto flex items-center justify-center gap-3.5 sm:gap-4"
            >
              <span
                aria-hidden="true"
                className="h-px w-8 bg-gradient-to-r from-transparent to-[#8690F8]/75 sm:w-12"
              />
              <p className="border-b border-primary-blue/55 pb-1 text-xs font-semibold tracking-[0.2em] text-blue-200/95 uppercase sm:text-[13px]">
                {content.hero_badge}
              </p>
              <span
                aria-hidden="true"
                className="h-px w-8 bg-gradient-to-l from-transparent to-[#8690F8]/75 sm:w-12"
              />
            </motion.div>
          ) : (
            <span aria-hidden="true" />
          )}

          {/* Centerpiece 3D IEEE Global Globe */}
          <motion.div {...fadeUp(0.08)} className="my-auto w-full py-4">
            <IeeeGlobalGlobe onInteract={cancelAutoScroll} />
          </motion.div>

          {/* Bottom Scroll Cue + Hairline 5-Second Progress Indicator */}
          <motion.div
            {...fadeUp(0.2)}
            className="flex flex-col items-center gap-2.5"
          >
            <button
              type="button"
              onClick={scrollToContent}
              className="group inline-flex cursor-pointer flex-col items-center gap-1.5 rounded-sm px-3 py-1 text-white/60 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
            >
              <span className="text-[11px] font-medium tracking-[0.22em] uppercase">
                Scroll to explore
              </span>
              <ChevronDown
                className="h-4 w-4 text-primary-yellow transition-transform duration-200 group-hover:translate-y-0.5 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </button>

            <div
              aria-hidden="true"
              className="h-px w-28 overflow-hidden bg-white/15 motion-reduce:hidden"
            >
              {showCountdownLine && (
                <motion.span
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{
                    duration: INTRO_AUTO_SCROLL_MS / 1000,
                    ease: "linear",
                  }}
                  className="block h-full w-full origin-left bg-gradient-to-r from-primary-blue via-blue-300 to-primary-yellow"
                />
              )}
            </div>
          </motion.div>
        </div>

        {/* ── VIEWPORT 2: Editorial Statement + Cardless Mission & Vision ── */}
        <div
          ref={contentViewportRef}
          id="about-mission-content"
          className="scroll-mt-24 pt-12 pb-16 sm:pt-16 md:pb-24"
        >
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.65,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mx-auto max-w-4xl text-center"
          >
            <p className="text-[11px] font-semibold tracking-[0.22em] text-blue-300/80 uppercase sm:text-xs">
              Connected Worldwide · Rooted in Upper Egypt
            </p>

            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              {content.hero_title_prefix}
              {content.hero_title_highlight && (
                <span className="my-1 block bg-gradient-header bg-clip-text text-transparent sm:mx-3 sm:my-0 sm:inline">
                  {content.hero_title_highlight}
                </span>
              )}
              {content.hero_title_suffix}
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base sm:leading-8">
              {content.hero_description}
            </p>
          </motion.div>

          {/* Hairline Divider */}
          <div
            aria-hidden="true"
            className="mx-auto mt-14 h-px w-full max-w-5xl bg-gradient-to-r from-transparent via-white/15 to-transparent sm:mt-18"
          />

          {/* Cardless, Iconless Editorial Mission & Vision Spread */}
          <div className="mx-auto mt-14 grid w-full max-w-5xl grid-cols-1 gap-12 sm:mt-16 lg:grid-cols-2 lg:gap-16">
            <motion.article
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                duration: 0.6,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="border-l-2 border-primary-blue/75 pl-6 sm:pl-8"
            >
              <p className="text-[11px] font-semibold tracking-[0.22em] text-blue-300/85 uppercase">
                01 · Purpose
              </p>
              <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
                {content.mission_title}
              </h2>
              <p className="mt-4 text-sm leading-7 text-white/75 sm:text-base sm:leading-8">
                {content.mission_description}
              </p>
            </motion.article>

            <motion.article
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                duration: 0.6,
                delay: 0.1,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="border-l-2 border-primary-yellow/75 pl-6 sm:pl-8"
            >
              <p className="text-[11px] font-semibold tracking-[0.22em] text-primary-yellow/90 uppercase">
                02 · Horizon
              </p>
              <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
                {content.vision_title}
              </h2>
              <p className="mt-4 text-sm leading-7 text-white/75 sm:text-base sm:leading-8">
                {content.vision_description}
              </p>
            </motion.article>
          </div>
        </div>
      </div>
    </section>
    </MotionConfig>
  );
}
