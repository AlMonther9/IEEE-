"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  LayoutDashboard,
  LogOut,
  User as UserIcon,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import NotificationsBell from "@/components/layout/NotificationsBell";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  getMyProfile,
  type ProfileWithCommittee,
} from "@/services/profiles.service";
import type { AppRole } from "@/types/database.types";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Events", href: "/events" },
  { label: "Gallery", href: "/gallery" },
  { label: "Sponsors", href: "/sponsors" },
];

const mobileNavLinks = [
  ...navLinks,
  { label: "Contact Us", href: "/contact" },
];

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "U";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatRoleBadge(role: AppRole | null | undefined): string | null {
  switch (role) {
    case "super_admin":
      return "Super Admin";
    case "admin":
      return "Admin";
    case "hr":
      return "HR / Staff";
    case "member":
      return "Branch Member";
    default:
      return null;
  }
}

function AvatarCircle({
  avatarUrl,
  displayName,
  sizeClass = "h-10 w-10 text-xs",
}: {
  avatarUrl: string | null;
  displayName: string;
  sizeClass?: string;
}) {
  if (avatarUrl) {
    return (
      <span
        className={`relative inline-flex shrink-0 overflow-hidden rounded-full border border-primary-blue/70 bg-[#061231] ${sizeClass}`}
      >
        <Image
          src={avatarUrl}
          alt={displayName}
          fill
          sizes="44px"
          unoptimized
          className="object-cover"
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-primary-blue/70 bg-gradient-blue-cta font-semibold tracking-wide text-white shadow-md shadow-primary-blue/25 ${sizeClass}`}
    >
      {getInitials(displayName)}
    </span>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, access, isLoading, signOut } = useAuth();
  const { toast } = useToast();
  const reducedMotion = Boolean(useReducedMotion());

  const [profile, setProfile] = useState<ProfileWithCommittee | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    void getMyProfile().then((res) => {
      if (cancelled || res.error) return;
      setProfile(res.data);
    });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const isEventDetailsPage = /^\/events\/[^/]+$/.test(pathname);
  if (isEventDetailsPage) return null;

  const activeProfile =
    profile && userId && profile.id === userId ? profile : null;

  const metadataName =
    typeof user?.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "";
  const metadataAvatar =
    typeof user?.user_metadata?.avatar_url === "string"
      ? user.user_metadata.avatar_url
      : null;

  const displayName =
    activeProfile?.full_name?.trim() ||
    metadataName.trim() ||
    user?.email?.split("@")[0] ||
    "Account";
  const displayEmail = activeProfile?.email || user?.email || "";
  const avatarUrl = activeProfile?.avatar_url?.trim() || metadataAvatar || null;
  const roleBadge = formatRoleBadge(access?.role ?? activeProfile?.role);
  const isStaff = Boolean(access?.isStaff);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      const res = await signOut();
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't sign out",
          description: res.error.message,
        });
        return;
      }
      setProfile(null);
      setMobileOpen(false);
      toast({
        variant: "success",
        title: "Signed out",
        description: "See you soon at IEEE SVU SB.",
      });
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  };

  const renderUserMenu = (avatarSizeClass?: string) => (
    <DropdownMenu tone="dark">
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Open account menu for ${displayName}`}
          className="cursor-pointer rounded-full p-0.5 transition-[box-shadow,filter] duration-150 hover:ring-2 hover:ring-primary-blue/65 hover:brightness-110 data-[state=open]:ring-2 data-[state=open]:ring-primary-blue data-[state=open]:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-[#02040a]"
        >
          <AvatarCircle
            avatarUrl={avatarUrl}
            displayName={displayName}
            sizeClass={avatarSizeClass}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="w-64">
        <DropdownMenuLabel className="normal-case tracking-normal">
          <div className="flex flex-col gap-0.5">
            <span className="truncate text-sm font-semibold text-white">
              {displayName}
            </span>
            {displayEmail && (
              <span className="truncate text-xs font-normal text-slate-300/80">
                {displayEmail}
              </span>
            )}
            {roleBadge && (
              <span className="mt-1.5 inline-flex w-fit border-l-2 border-primary-blue pl-2 text-[11px] font-semibold tracking-wide text-blue-200/90">
                {roleBadge}
              </span>
            )}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile">
            <UserIcon className="h-4 w-4" aria-hidden="true" />
            Profile
          </Link>
        </DropdownMenuItem>
        {isStaff && (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Dashboard
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          destructive
          disabled={isSigningOut}
          onSelect={() => {
            void handleSignOut();
          }}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {isSigningOut ? "Signing out..." : "Sign Out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <>
      <nav
        aria-label="Main Navigation"
        className="fixed top-0 inset-x-0 right-scroll-bar-position z-50 px-4 pt-3 md:px-8 md:py-4 lg:px-12 lg:py-3"
      >
        {/* ── Desktop Bar (md+) ── */}
        <div className="hidden md:flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-gradient-secondary transition-shadow"
            >
              <Image
                src="/logo.svg"
                alt="IEEE SVU SB Logo"
                width={150}
                height={60}
                className="h-16 lg:h-24 w-auto"
              />
            </Link>
          </div>

          {/* Centered Navigation Pill */}
          <div className="flex items-center lg:absolute lg:left-1/2 lg:-translate-x-1/2 px-1.5 lg:px-2 py-1 lg:py-1.5 rounded-full border border-primary-blue/30 bg-gradient-secondary/80 backdrop-blur-md">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`px-3 md:px-4 lg:px-5 py-1.5 lg:py-2 rounded-full text-xs lg:text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-gradient-secondary ${
                    isActive
                      ? "bg-gradient-blue-cta text-white shadow-lg"
                      : "text-white/70 hover:text-white hover:bg-transparent"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Right side actions */}
          <div className="flex items-center gap-2.5 lg:gap-4">
            {isLoading ? (
              <span
                aria-hidden="true"
                className="h-10 w-10 animate-pulse rounded-full border border-white/15 bg-white/10"
              />
            ) : user ? (
              <div className="flex items-center gap-2.5">
                <NotificationsBell userId={user.id} />
                {renderUserMenu("h-10 w-10 text-xs")}
              </div>
            ) : (
              <Link
                href="/create-account"
                className="px-4 lg:px-6 py-2 lg:py-2.5 rounded-full bg-gradient-blue-cta text-white text-xs lg:text-sm font-medium hover:opacity-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-gradient-secondary"
              >
                Sign Up
              </Link>
            )}

            <Link
              href="/contact"
              className="px-4 lg:px-6 py-2 lg:py-2.5 rounded-full border border-primary-blue/60 text-white text-xs lg:text-sm font-medium hover:bg-primary-blue/10 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-gradient-secondary"
            >
              Contact Us
            </Link>
          </div>
        </div>

        {/* ── Mobile Floating Glass Pill (<md) ── */}
        <div className="md:hidden">
          <div className="flex items-center justify-between rounded-full border border-white/15 bg-[#060f28]/70 bg-gradient-to-b from-white/[0.08] to-white/[0.02] px-3.5 py-2 shadow-[0_12px_32px_rgba(2,4,10,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl backdrop-saturate-150">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center rounded-full pl-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
            >
              <Image
                src="/logo.svg"
                alt="IEEE SVU SB Logo"
                width={120}
                height={48}
                className="h-9 w-auto"
              />
            </Link>

            <div className="flex items-center gap-2">
              {!isLoading && user ? (
                <>
                  <NotificationsBell
                    userId={user.id}
                    buttonSizeClass="h-9 w-9"
                    surfaceClass="border-white/15 bg-white/[0.06] hover:bg-white/12"
                  />
                  {renderUserMenu("h-8 w-8 text-[11px]")}
                </>
              ) : !isLoading ? (
                <Link
                  href="/create-account"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-gradient-blue-cta px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-primary-blue/25 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                >
                  Sign Up
                </Link>
              ) : null}

              <button
                type="button"
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav-panel"
                aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
                onClick={() => setMobileOpen((prev) => !prev)}
                className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white transition-colors hover:bg-white/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
              >
                <span className="relative h-3.5 w-4" aria-hidden="true">
                  <span
                    className={`absolute left-0 h-[1.5px] w-4 rounded-full bg-white transition-all duration-200 ease-out motion-reduce:transition-none ${
                      mobileOpen
                        ? "top-[6px] rotate-45"
                        : "top-[3px] rotate-0"
                    }`}
                  />
                  <span
                    className={`absolute left-0 h-[1.5px] w-4 rounded-full bg-white transition-all duration-200 ease-out motion-reduce:transition-none ${
                      mobileOpen
                        ? "top-[6px] -rotate-45"
                        : "top-[10px] rotate-0"
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>

          {/* Floating Frosted-Glass Dropdown Menu */}
          <AnimatePresence>
            {mobileOpen && (
              <motion.div
                id="mobile-nav-panel"
                initial={
                  reducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, y: -8, scale: 0.98 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -6, scale: 0.98 }
                }
                transition={{
                  duration: reducedMotion ? 0 : 0.2,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-2.5 origin-top overflow-hidden rounded-2xl border border-white/20 bg-[#060f28]/85 bg-gradient-to-b from-white/[0.09] via-white/[0.04] to-white/[0.02] p-3 text-white shadow-[0_24px_60px_rgba(2,4,10,0.65),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-2xl backdrop-saturate-150"
              >
                <ul className="divide-y divide-white/[0.08]">
                  {mobileNavLinks.map((link, index) => {
                    const isActive = pathname === link.href;
                    return (
                      <motion.li
                        key={link.href}
                        initial={
                          reducedMotion ? false : { opacity: 0, x: -6 }
                        }
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          duration: reducedMotion ? 0 : 0.18,
                          delay: reducedMotion ? 0 : index * 0.03,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        <Link
                          href={link.href}
                          onClick={() => setMobileOpen(false)}
                          aria-current={isActive ? "page" : undefined}
                          className={`group flex items-center justify-between py-3 pr-2 pl-3 text-[15px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue ${
                            isActive
                              ? "border-l-2 border-primary-blue font-semibold text-white"
                              : "border-l-2 border-transparent font-medium text-white/75 hover:border-white/30 hover:text-white"
                          }`}
                        >
                          <span>{link.label}</span>
                          <ArrowUpRight
                            className={`h-4 w-4 transition-all duration-150 ${
                              isActive
                                ? "text-blue-300 opacity-100"
                                : "text-white/35 opacity-60 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white/80"
                            }`}
                            aria-hidden="true"
                          />
                        </Link>
                      </motion.li>
                    );
                  })}
                </ul>

                {/* Compact Footer Action Strip */}
                <div className="mt-2 flex items-center justify-between gap-3 border-t border-white/10 pt-3 px-1">
                  {user ? (
                    <>
                      <div className="flex items-center gap-3 text-xs font-medium">
                        <Link
                          href="/profile"
                          onClick={() => setMobileOpen(false)}
                          className="text-white/80 transition hover:text-white"
                        >
                          Profile
                        </Link>
                        {isStaff && (
                          <>
                            <span
                              aria-hidden="true"
                              className="h-3 w-px bg-white/15"
                            />
                            <Link
                              href="/admin"
                              onClick={() => setMobileOpen(false)}
                              className="text-blue-300 transition hover:text-blue-200"
                            >
                              Dashboard
                            </Link>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={isSigningOut}
                        onClick={() => void handleSignOut()}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-red-300 transition hover:text-red-200 disabled:opacity-55"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        {isSigningOut ? "Signing out..." : "Sign Out"}
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/login"
                        onClick={() => setMobileOpen(false)}
                        className="text-xs font-medium text-white/75 transition hover:text-white"
                      >
                        Already a member?{" "}
                        <span className="font-semibold text-white">Sign In</span>
                      </Link>
                      <Link
                        href="/create-account"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-full bg-gradient-blue-cta px-4 py-1.5 text-xs font-semibold text-white shadow-md shadow-primary-blue/25 transition hover:brightness-110"
                      >
                        Sign Up
                      </Link>
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>

      {/* Subtle click-outside backdrop for mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.18 }}
            className="fixed inset-0 z-40 bg-[#02040a]/45 backdrop-blur-[2px] md:hidden"
          />
        )}
      </AnimatePresence>
    </>
  );
}
