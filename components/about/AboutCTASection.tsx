"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type JSX } from "react";
import { Zap } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import type { AboutPageContent } from "@/types/database.types";

function getSafeHref(raw: string | null | undefined): string {
  const trimmed = raw?.trim();
  if (!trimmed) return "/join";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return "/join";
}

function resolveJoinAwareHref(baseHref: string, isSignedIn: boolean): string {
  const isTeamJoinTarget =
    baseHref === "/join" ||
    baseHref.startsWith("/join?") ||
    baseHref === "/create-account";

  if (!isTeamJoinTarget) return baseHref;

  const targetJoinPath = baseHref === "/create-account" ? "/join" : baseHref;
  if (isSignedIn) return targetJoinPath;
  return `/create-account?next=${encodeURIComponent(targetJoinPath)}&reason=team`;
}

export default function AboutUsCtaSection({
  content,
}: {
  content: AboutPageContent;
}): JSX.Element {
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const { user, access } = useAuth();

  const bgUrl =
    content.cta_background_url?.trim() || "/about/about-cta-section.jpg";
  const baseHref = getSafeHref(content.cta_button_href);
  const isJoinTarget =
    baseHref === "/join" ||
    baseHref.startsWith("/join?") ||
    baseHref === "/create-account";
  const isAlreadyMember = Boolean(access?.isMember);
  const ctaHref =
    isJoinTarget && isAlreadyMember
      ? "/events"
      : resolveJoinAwareHref(baseHref, Boolean(user));
  const ctaLabel =
    isJoinTarget && isAlreadyMember
      ? "Explore Upcoming Events"
      : content.cta_button_label;
  const isExternal = /^https?:\/\//i.test(ctaHref);

  return (
    <section className="mx-auto w-full max-w-[1800px] px-5 pb-16 md:px-7 max-sm:px-3.5 max-sm:pb-12">
      <div className="relative mx-auto min-h-[380px] w-full max-w-6xl overflow-hidden rounded-[20px] border border-[#1A3B82]/60 bg-[#020F2F] sm:min-h-[520px] lg:min-h-[600px]">
        <Image
          src={bgUrl}
          alt="CTA Background"
          fill
          unoptimized={bgUrl.startsWith("http")}
          className={`absolute inset-0 scale-[1.03] object-cover object-center opacity-50 transition-all duration-300 ${isHovered ? "blur-none" : "blur-[4px]"}`}
          priority
        />
        <div
          className={`absolute inset-0 bg-black/50 transition-all duration-300 ${isHovered ? "backdrop-blur-none" : "backdrop-blur-xs"}`}
        />

        <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 py-12 text-center sm:px-10 sm:py-16 lg:px-14 lg:py-20">
          <h2 className="mt-4 max-w-[860px] text-[30px] font-semibold leading-[1.18] text-white sm:text-[40px] lg:text-[56px]">
            {content.cta_title_line1}
            {content.cta_title_line2 && (
              <span className="block bg-gradient-header bg-clip-text text-transparent">
                {content.cta_title_line2}
              </span>
            )}
          </h2>

          <p className="mt-4 max-w-3xl text-sm tracking-[0.02em] text-white/60 sm:text-base">
            {content.cta_description}
          </p>

          {isExternal ? (
            <a
              href={ctaHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex h-12 items-center justify-center gap-3 rounded-2xl bg-gradient-yellow-cta px-8 text-[16px] font-semibold text-[#111827] shadow-md transition hover:scale-[1.02] hover:brightness-105"
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
            >
              {ctaLabel}
              <Zap size={20} />
            </a>
          ) : (
            <Link
              href={ctaHref}
              className="mt-8 inline-flex h-12 items-center justify-center gap-3 rounded-2xl bg-gradient-yellow-cta px-8 text-[16px] font-semibold text-[#111827] shadow-md transition hover:scale-[1.02] hover:brightness-105"
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
            >
              {ctaLabel}
              <Zap size={20} />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
