import type { Metadata } from "next";
import { connection } from "next/server";
import GalleryGrid from "@/components/gallery/GalleryGrid";
import HeroBackdrop from "@/components/ui/HeroBackdrop";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getPublishedGalleryItems,
  type GalleryItem,
} from "@/services/gallery.service";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "Explore photos and videos from IEEE South Valley University Student Branch workshops, competitions, hackathons, and campus memories.",
  alternates: {
    canonical: "/gallery",
  },
};

export default async function GalleryPage() {
  await connection();
  let items: GalleryItem[] = [];

  try {
    const supabase = await createServerSupabaseClient();
    const res = await getPublishedGalleryItems(supabase);
    if (!res.error) {
      items = res.data;
    }
  } catch {
    // Degrade gracefully if gallery table hasn't been migrated yet.
  }

  return (
    <div className="-mt-24 min-h-screen bg-gradient-to-b from-[#030B22] via-[#020818] to-[#02040A] text-white">
      {/* Hero Section */}
      <section className="relative flex min-h-[46vh] flex-col items-center justify-center overflow-hidden px-5 pt-28 pb-14 text-center sm:min-h-[54vh] sm:pt-32">
        <HeroBackdrop fadeTo="#030b22" />
        <div className="relative z-10 mx-auto max-w-3xl">
          <div className="mx-auto flex items-center justify-center gap-3.5 sm:gap-4">
            <span
              aria-hidden="true"
              className="h-px w-8 bg-gradient-to-r from-transparent to-[#8690F8]/75 sm:w-12"
            />
            <p className="border-b border-primary-blue/55 pb-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-200/95">
              Moments &amp; Highlights
            </p>
            <span
              aria-hidden="true"
              className="h-px w-8 bg-gradient-to-l from-transparent to-[#8690F8]/75 sm:w-12"
            />
          </div>

          <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl md:text-6xl">
            Branch{" "}
            <span className="bg-gradient-header bg-clip-text text-transparent">
              Gallery
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/65 sm:text-base">
            Photos and video highlights from IEEE SVU SB workshops,
            competitions, hackathons, and community gatherings.
          </p>
        </div>
      </section>

      {/* Masonry Gallery */}
      <GalleryGrid items={items} />
    </div>
  );
}

