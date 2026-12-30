import { connection } from "next/server";
import Image from "next/image";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getActivePartners,
  getActiveSponsors,
} from "@/services/sponsors.service";

type MarqueeItem = {
  id: string;
  name: string;
  logoUrl: string;
  websiteUrl: string | null;
};

function getSafeExternalUrl(url: string | null | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

export default async function Sponsors() {
  await connection();
  let sponsorsData: MarqueeItem[] = [];
  let partnersData: MarqueeItem[] = [];

  try {
    const supabase = await createServerSupabaseClient();
    const [sponsorsResult, partnersResult] = await Promise.all([
      getActiveSponsors(undefined, supabase),
      getActivePartners(supabase),
    ]);

    if (!sponsorsResult.error) {
      sponsorsData = sponsorsResult.data.map((sponsor) => ({
        id: `sponsor-${sponsor.id}`,
        name: sponsor.name,
        logoUrl: sponsor.logo_url,
        websiteUrl: getSafeExternalUrl(sponsor.website_url),
      }));
    }
    if (!partnersResult.error) {
      partnersData = partnersResult.data.map((partner) => ({
        id: `partner-${partner.id}`,
        name: partner.name,
        logoUrl: partner.logo_url,
        websiteUrl: getSafeExternalUrl(partner.website_url),
      }));
    }
  } catch {
    // Degrade gracefully so the home page never crashes on a transient DB error.
  }

  const items: MarqueeItem[] = [...sponsorsData, ...partnersData];
  const duplicatedSponsors = [...items, ...items];

  return (
    <section className="relative bg-gradient-main py-20 overflow-hidden">
      <div className="text-center mb-14 px-4">
        <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
          Our Sponsors &{" "}
          <span className="bg-gradient-header bg-clip-text text-transparent">
            Partners
          </span>
        </h2>

        <p className="text-foreground/70 text-sm md:text-base">
          Backed by industry leaders who believe in the next generation of
          engineers.
        </p>
      </div>

      <div className="relative w-full overflow-hidden">
        {duplicatedSponsors.length > 0 ? (
          <>
            <div className="absolute left-0 top-0 h-full z-10 pointer-events-none w-[clamp(80px,12vw,220px)] bg-[linear-gradient(to_right,#030B22_5%,transparent)]" />
            <div className="absolute right-0 top-0 h-full z-10 pointer-events-none w-[clamp(80px,12vw,220px)] bg-[linear-gradient(to_left,#030B22_5%,transparent)]" />
            <div
              className="flex w-max items-center animate-scroll whitespace-nowrap motion-reduce:animate-none"
              style={{
                gap: "clamp(1.25rem, 3vw, 2.5rem)",
                animationDuration: `${Math.max(24, items.length * 2.2)}s`,
              }}
            >
              {duplicatedSponsors.map((sponsor, index) => {
                const content = (
                  <div className="flex h-16 w-32 items-center justify-center rounded-xl bg-white/95 px-3.5 py-2.5 shadow-[0_8px_24px_rgba(2,4,10,0.4)] ring-1 ring-white/15 transition-transform duration-300 hover:scale-[1.04]">
                    {sponsor.logoUrl ? (
                      <Image
                        src={sponsor.logoUrl}
                        alt={sponsor.name}
                        width={112}
                        height={48}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="truncate text-xs font-semibold text-[#010318]">
                        {sponsor.name}
                      </span>
                    )}
                  </div>
                );

                return (
                  <div key={`${sponsor.id}-${index}`} className="shrink-0">
                    {sponsor.websiteUrl ? (
                      <a
                        href={sponsor.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={sponsor.name}
                        className="inline-flex items-center"
                      >
                        {content}
                      </a>
                    ) : (
                      <div className="inline-flex items-center">
                        {content}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <p className="text-center text-foreground/50 text-sm">
            Our sponsors and partners will be announced soon.
          </p>
        )}
      </div>
    </section>
  );
}
