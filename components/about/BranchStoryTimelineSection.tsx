"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import type { AboutMilestone, AboutPageContent } from "@/types/database.types";

interface SpineGeometry {
  top: number;
  height: number;
  nodeThresholds: number[];
}

export function BranchStoryTimelineSection({
  content,
  milestones,
}: {
  content: AboutPageContent;
  milestones: AboutMilestone[];
}) {
  const prefersReducedMotion = useReducedMotion();

  const timelineRef = useRef<HTMLDivElement | null>(null);
  const spineRef = useRef<HTMLDivElement | null>(null);
  const desktopDotRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const mobileDotRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const [spine, setSpine] = useState<SpineGeometry>({
    top: 16,
    height: 1,
    nodeThresholds: [],
  });
  const [progress, setProgress] = useState(prefersReducedMotion ? 1 : 0);

  const { scrollYProgress } = useScroll({
    target: spineRef,
    offset: ["start 58%", "end 58%"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    mass: 0.25,
  });

  useMotionValueEvent(smoothProgress, "change", (latest) => {
    if (!prefersReducedMotion) {
      setProgress(latest);
    }
  });

  // Measure first-dot-to-last-dot geometry so the center/left spine starts
  // cleanly at the first circle and terminates cleanly at the last circle.
  useEffect(() => {
    const container = timelineRef.current;
    if (!container || milestones.length === 0) return;

    const measure = () => {
      const containerRect = container.getBoundingClientRect();
      const isDesktop = window.matchMedia("(min-width: 768px)").matches;
      const dotList = isDesktop
        ? desktopDotRefs.current
        : mobileDotRefs.current;

      const ys: number[] = [];
      for (let i = 0; i < milestones.length; i += 1) {
        const dot = dotList[i];
        if (dot) {
          const r = dot.getBoundingClientRect();
          ys.push(r.top - containerRect.top + r.height / 2);
        }
      }

      if (ys.length === 0) return;
      const firstY = ys[0];
      const lastY = ys[ys.length - 1];
      const span = Math.max(0, lastY - firstY);

      const thresholds = ys.map((y, i) => {
        if (i === 0) return 0;
        if (span <= 1) return 1;
        return Math.min(1, Math.max(0, (y - firstY) / span));
      });

      setSpine({ top: firstY, height: span, nodeThresholds: thresholds });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [milestones]);

  if (milestones.length === 0) return null;

  const effectiveProgress = prefersReducedMotion ? 1 : progress;

  return (
    <section className="relative bg-gradient-main px-5 py-20 text-white sm:px-8 md:py-28 lg:px-0">
      <div className="mx-auto w-full max-w-6xl">
        {/* ── Top-Left Editorial Header (exact Timeline 1 placement) ── */}
        <header className="max-w-2xl text-left">
          {content.story_eyebrow && (
            <div className="inline-flex items-center gap-3">
              <span
                aria-hidden="true"
                className="h-px w-8 bg-primary-blue"
              />
              <p className="text-xs font-semibold tracking-[0.18em] text-blue-300/90 uppercase">
                {content.story_eyebrow}
              </p>
            </div>
          )}
          <h2 className="mt-3 text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-[46px]">
            {content.story_title}
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-white/60 sm:text-base">
            {content.story_description}
          </p>
        </header>

        {/* ── Scroll-Drawn Center Spine Timeline (Desktop) / Left-Rail (Mobile) ── */}
        <div
          ref={timelineRef}
          className="relative mt-16 md:mt-24"
        >
          {/* Two-layer vertical spine: faint track + bright scroll-drawn progress stroke */}
          <div
            ref={spineRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-[5px] w-px md:left-1/2 md:-translate-x-1/2"
            style={{
              top: spine.top,
              height: Math.max(1, spine.height),
              opacity: spine.height > 1 ? 1 : 0,
            }}
          >
            {/* Unreached background track */}
            <div className="absolute inset-0 bg-white/15" />
            {/* Scroll-drawn active progress stroke */}
            <motion.div
              className="absolute inset-0 origin-top bg-gradient-to-b from-white via-white to-blue-300 shadow-[0_0_8px_rgba(37,55,243,0.45)]"
              style={{
                scaleY: prefersReducedMotion ? 1 : smoothProgress,
              }}
            />
          </div>

          <ol className="relative space-y-14 md:space-y-24">
            {milestones.map((item, idx) => {
              const isYearLeft = idx % 2 === 0;
              const threshold = spine.nodeThresholds[idx] ?? idx / Math.max(1, milestones.length - 1);
              const isReached =
                prefersReducedMotion ||
                idx === 0 ||
                effectiveProgress >= threshold - 0.015;

              const metricParts = [
                item.attendees_label?.trim(),
                item.teams_label?.trim(),
              ].filter(Boolean);
              const metricCaption = metricParts.join(" · ");
              const tagsLine =
                Array.isArray(item.tags) && item.tags.length > 0
                  ? item.tags.filter((t) => t.trim().length > 0).join(" · ")
                  : "";
              const photoCaption = metricCaption || tagsLine;

              return (
                <li key={item.id} className="relative">
                  {/* ── MOBILE LAYOUT (<md): Left-rail spine, stacked content right ── */}
                  <div
                    className={`relative pl-8 transition-opacity duration-500 md:hidden ${
                      isReached ? "opacity-100" : "opacity-40"
                    }`}
                  >
                    <span
                      ref={(el) => {
                        mobileDotRefs.current[idx] = el;
                      }}
                      aria-hidden="true"
                      className={`absolute top-2 left-0 z-10 h-[11px] w-[11px] rounded-full border transition-all duration-300 ${
                        isReached
                          ? "border-white bg-white shadow-[0_0_10px_rgba(255,255,255,0.55)]"
                          : "border-white/30 bg-[#020510]"
                      }`}
                    />

                    <p className="text-2xl font-semibold leading-none tracking-tight tabular-nums text-white">
                      {item.year_label}
                    </p>
                    <h3 className="mt-2.5 text-[17px] font-semibold leading-snug text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-white/60">
                      {item.description}
                    </p>
                    {metricCaption && !item.image_url?.trim() && (
                      <p className="mt-2 text-xs font-medium text-white/45">
                        {metricCaption}
                      </p>
                    )}
                    {item.image_url?.trim() && (
                      <figure className="mt-4">
                        <div className="relative aspect-[4/3] w-full max-w-[360px] overflow-hidden rounded-[14px]">
                          <Image
                            src={item.image_url}
                            alt={item.title}
                            fill
                            unoptimized={item.image_url.startsWith("http")}
                            className="object-cover"
                          />
                        </div>
                        {photoCaption && (
                          <figcaption className="mt-2 text-xs text-white/45">
                            {photoCaption}
                          </figcaption>
                        )}
                      </figure>
                    )}
                  </div>

                  {/* ── DESKTOP LAYOUT (md+): Exact Timeline 1 Alternating Center-Spine ── */}
                  <div
                    className={`hidden md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-start transition-opacity duration-500 ${
                      isReached ? "opacity-100" : "opacity-35"
                    }`}
                  >
                    {/* LEFT HALF (right-aligned against the center spine) */}
                    <div className="pr-10 text-right lg:pr-14">
                      {isYearLeft ? (
                        <p className="text-3xl font-semibold leading-none tracking-tight tabular-nums text-white lg:text-[40px]">
                          {item.year_label}
                        </p>
                      ) : (
                        <div className="ml-auto max-w-md">
                          <h3 className="text-[17px] font-semibold leading-snug text-white lg:text-[18px]">
                            {item.title}
                          </h3>
                          <p className="mt-1.5 text-[14px] leading-relaxed text-white/60 lg:text-[15px]">
                            {item.description}
                          </p>
                          {metricCaption && !item.image_url?.trim() && (
                            <p className="mt-2 text-xs font-medium text-white/45">
                              {metricCaption}
                            </p>
                          )}
                          {item.image_url?.trim() && (
                            <figure className="mt-5">
                              <div className="relative ml-auto aspect-[4/3] w-full max-w-[360px] overflow-hidden rounded-[14px]">
                                <Image
                                  src={item.image_url}
                                  alt={item.title}
                                  fill
                                  unoptimized={item.image_url.startsWith("http")}
                                  className="object-cover"
                                />
                              </div>
                              {photoCaption && (
                                <figcaption className="mt-2 text-right text-xs text-white/45">
                                  {photoCaption}
                                </figcaption>
                              )}
                            </figure>
                          )}
                        </div>
                      )}
                    </div>

                    {/* CENTER SPINE NODE */}
                    <div className="relative z-10 flex justify-center pt-[6px]">
                      <span
                        ref={(el) => {
                          desktopDotRefs.current[idx] = el;
                        }}
                        aria-hidden="true"
                        className={`h-[11px] w-[11px] rounded-full border transition-all duration-300 ${
                          isReached
                            ? "border-white bg-white shadow-[0_0_10px_rgba(255,255,255,0.55)]"
                            : "border-white/30 bg-[#020510]"
                        }`}
                      />
                    </div>

                    {/* RIGHT HALF (left-aligned against the center spine) */}
                    <div className="pl-10 text-left lg:pl-14">
                      {isYearLeft ? (
                        <div className="max-w-md">
                          <h3 className="text-[17px] font-semibold leading-snug text-white lg:text-[18px]">
                            {item.title}
                          </h3>
                          <p className="mt-1.5 text-[14px] leading-relaxed text-white/60 lg:text-[15px]">
                            {item.description}
                          </p>
                          {metricCaption && !item.image_url?.trim() && (
                            <p className="mt-2 text-xs font-medium text-white/45">
                              {metricCaption}
                            </p>
                          )}
                          {item.image_url?.trim() && (
                            <figure className="mt-5">
                              <div className="relative aspect-[4/3] w-full max-w-[360px] overflow-hidden rounded-[14px]">
                                <Image
                                  src={item.image_url}
                                  alt={item.title}
                                  fill
                                  unoptimized={item.image_url.startsWith("http")}
                                  className="object-cover"
                                />
                              </div>
                              {photoCaption && (
                                <figcaption className="mt-2 text-left text-xs text-white/45">
                                  {photoCaption}
                                </figcaption>
                              )}
                            </figure>
                          )}
                        </div>
                      ) : (
                        <p className="text-3xl font-semibold leading-none tracking-tight tabular-nums text-white lg:text-[40px]">
                          {item.year_label}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
