"use client";

import Image from "next/image";
import { useRef } from "react";
import { LaserFlow } from "@/components/ui/laser-flow";
import type { AboutPageContent } from "@/types/database.types";

const frameClass =
  "relative w-full overflow-hidden bg-gradient-main text-white";
const contentClass =
  "relative z-10 mx-auto flex min-h-[826px] w-full max-w-6xl flex-col px-5 pb-12 pt-28 sm:px-8 sm:pt-32 lg:px-0";
const cardClass =
  "mx-auto h-auto min-h-72 w-full max-w-xl rounded-xl border border-[#8690F8]/25 bg-[#030B22]/55 px-8 pb-8 pt-10 shadow-[0_0_40px_rgba(28,78,216,0.16)] backdrop-blur-xl transition-colors duration-300 hover:border-[#8690F8]/45 lg:h-80";

export default function Hero({ content }: { content: AboutPageContent }) {
  const cardsSurfaceRef = useRef<HTMLDivElement | null>(null);

  const cards = [
    {
      title: content.mission_title,
      description: content.mission_description,
      icon: "/Rectangle.svg",
      iconAlt: "Mission icon",
    },
    {
      title: content.vision_title,
      description: content.vision_description,
      icon: "/company-vision%201%20(1).svg",
      iconAlt: "Vision icon",
    },
  ];

  return (
    <section className="-mt-24">
      <div className={frameClass}>
        <LaserFlow
          surfaceRef={cardsSurfaceRef}
          beamPosition={0.5}
          surfaceLevel={0.56}
          color="#2537f3"
          intensity={1.0}
          beamWidth={1.0}
          flare={0.95}
          spread={1.2}
          spill={0.75}
          fog={0.2}
          dust={0.85}
          streaks={0.9}
          pulse={0.85}
          speed={0.9}
          revealOpacity={0.28}
        />

        <div className={contentClass}>
          {content.hero_badge && (
            <div className="mx-auto flex items-center justify-center gap-3.5 sm:gap-4">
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
            </div>
          )}

          <h1 className="mx-auto mt-6 text-center text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            {content.hero_title_prefix}
            {content.hero_title_highlight && (
              <span className="block my-1 bg-gradient-header bg-clip-text text-transparent sm:inline sm:my-0 sm:mx-3">
                {content.hero_title_highlight}
              </span>
            )}
            {content.hero_title_suffix}
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-center text-sm leading-relaxed text-white/80 sm:text-base sm:leading-7">
            {content.hero_description}
          </p>

          <div
            ref={cardsSurfaceRef}
            className="mt-20 grid gap-6 lg:grid-cols-2 lg:gap-7"
          >
            {cards.map((card) => (
              <article key={card.title} className={cardClass}>
                <div className="flex items-center gap-3">
                  <Image
                    src={card.icon}
                    alt={card.iconAlt}
                    width={56}
                    height={56}
                    className="size-14"
                  />
                  <h2 className="text-4xl font-semibold leading-none sm:text-5xl">
                    {card.title}
                  </h2>
                </div>
                <p className="mt-5 text-sm leading-relaxed text-white/80">
                  {card.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
