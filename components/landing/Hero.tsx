"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import HeroBackdrop from "@/components/ui/HeroBackdrop";
import { useAuth } from "@/hooks/useAuth";

export default function Hero() {
  const { user, access } = useAuth();
  const isStaff = Boolean(access?.isStaff);
  const isMember = Boolean(access?.isMember);
  const primaryHref = isStaff
    ? "/admin"
    : isMember
      ? "/profile?tab=membership"
      : user
        ? "/join"
        : "/create-account?next=/join&reason=team";
  const primaryLabel = isStaff
    ? "Admin Dashboard"
    : isMember
      ? "My Membership"
      : "Join IEEE";
  return (
    <section
      id="hero"
      className="relative w-full min-h-[90vh] flex items-center justify-center overflow-hidden -mt-24"
    >
      <HeroBackdrop fadeTo="#030b22" />

      {/* Content */}
      <div className="relative z-10 text-center px-6 max-w-4xl mx-auto pt-24">
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-tight tracking-tight text-white mb-6">
          Empowering Future{" "}
          <span className="bg-gradient-header bg-clip-text text-transparent">
            Engineers
          </span>
          <br />
          Through Technology
        </h1>

        <p className="text-base sm:text-lg md:text-xl text-white/60 max-w-2xl mx-auto mb-10 leading-relaxed">
          IEEE SVU Student Branch connects students
          <br className="hidden sm:block" />
          with innovation, leadership, and global impact
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href={primaryHref}
            className="group inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-gradient-blue-cta text-white font-semibold text-sm sm:text-base shadow-lg shadow-primary-blue/25 hover:shadow-primary-blue/40 hover:scale-105 transition-all duration-300"
          >
            {primaryLabel}
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            href="/events"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full border border-white/20 text-white font-semibold text-sm sm:text-base hover:bg-white/5 hover:border-white/40 transition-all duration-300"
          >
            Explore Events
          </Link>
        </div>
      </div>
    </section>
  );
}
