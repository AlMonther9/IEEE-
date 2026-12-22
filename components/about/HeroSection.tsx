import Image from "next/image";
import HeroBackdrop from "@/components/ui/HeroBackdrop";
import type { AboutPageContent } from "@/types/database.types";

const contentClass =
  "relative z-10 mx-auto flex w-full max-w-6xl flex-col px-5 pb-14 pt-32 sm:px-8 sm:pt-36 md:pb-20 lg:px-0";
const cardClass =
  "mx-auto h-auto min-h-72 w-full max-w-xl rounded-xl border border-[#8690F8]/20 bg-white/[0.03] px-8 pb-8 pt-10 shadow-[0_20px_50px_rgba(2,4,10,0.45)] backdrop-blur-md transition-colors duration-300 hover:border-[#8690F8]/40 lg:h-80";

export default function Hero({ content }: { content: AboutPageContent }) {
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
    <section className="relative w-full overflow-hidden text-white">
      <HeroBackdrop fadeTo="#03091d" />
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

        <h1 className="mx-auto mt-6 text-center text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
          {content.hero_title_prefix}
          {content.hero_title_highlight && (
            <span className="block my-1 bg-gradient-header bg-clip-text text-transparent sm:inline sm:my-0 sm:mx-3">
              {content.hero_title_highlight}
            </span>
          )}
          {content.hero_title_suffix}
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-center text-sm leading-relaxed text-white/75 sm:text-base sm:leading-7">
          {content.hero_description}
        </p>

        <div className="mt-16 grid gap-6 md:mt-20 lg:grid-cols-2 lg:gap-7">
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
    </section>
  );
}
