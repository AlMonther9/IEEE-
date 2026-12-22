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
              className="flex items-center animate-scroll whitespace-nowrap"
              style={{ gap: "clamp(2rem, 6vw, 6rem)" }}
            >
              {duplicatedSponsors.map((sponsor, index) => {
                const content = (
                  <>
                    {sponsor.logoUrl && (
                      <Image
                        src={sponsor.logoUrl}
                        alt={sponsor.name}
                        width={128}
                        height={64}
                        className="h-12 w-24 object-contain"
                      />
                    )}
                    {/* <span className="text-foreground/50 text-lg sm:text-xl md:text-2xl lg:text-3xl font-semibold tracking-widest uppercase">
                      {sponsor.name}
                    </span> */}
                  </>
                );

                return (
                  <div key={`${sponsor.id}-${index}`} className="shrink-0 px-2">
                    {sponsor.websiteUrl ? (
                      <a
                        href={sponsor.websiteUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-3"
                      >
                        {content}
                      </a>
                    ) : (
                      <div className="inline-flex items-center gap-3">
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
