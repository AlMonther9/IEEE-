"use client";

import dynamic from "next/dynamic";

const HeroBackground = dynamic(
  () => import("@/components/landing/HeroBackground"),
  { ssr: false }
);

interface HeroBackdropProps {
  /** Bottom fade target hex/color so the hero blends seamlessly into the section below. */
  fadeTo?: string;
}

export default function HeroBackdrop({
  fadeTo = "#030b22",
}: HeroBackdropProps) {
  return (
    <>
      {/* Deep space gradient base */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#020818] via-[#030d2e] to-[#030b22]"
      />

      {/* Radial glow at center */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 50% 50%, rgba(28, 78, 216, 0.15) 0%, transparent 70%)",
        }}
      />

      {/* 3D particle canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
      >
        <HeroBackground />
      </div>

      {/* Subtle vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 50%, rgba(2, 4, 10, 0.6) 100%)",
        }}
      />

      {/* Bottom gradient fade into next section */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 right-0 z-[3] h-32"
        style={{
          background: `linear-gradient(to top, ${fadeTo}, transparent)`,
        }}
      />
    </>
  );
}

