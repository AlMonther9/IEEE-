"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, User as UserIcon } from "lucide-react";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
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
  { label: "Sponsors", href: "/sponsors" },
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
              <span className="mt-1.5 inline-flex w-fit rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-blue-200 backdrop-blur-md">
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
    <nav
      aria-label="Main Navigation"
      className="fixed top-0 inset-x-0 right-scroll-bar-position z-50 px-6 md:px-8 lg:px-12 py-3 md:py-4 lg:py-3 flex items-center justify-between bg-gradient-secondary/90 backdrop-blur-md md:bg-transparent md:backdrop-blur-none border-b border-primary-blue/20 md:border-none"
    >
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
            className="h-12 md:h-16 lg:h-24 w-auto"
          />
        </Link>
      </div>

      {/* Centered Navigation Pill */}
      <div className="hidden md:flex items-center lg:absolute lg:left-1/2 lg:-translate-x-1/2 px-1.5 lg:px-2 py-1 lg:py-1.5 rounded-full border border-primary-blue/30 bg-gradient-secondary/80 backdrop-blur-md">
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

      {/* Right side actions (Desktop) */}
      <div className="hidden md:flex items-center gap-2.5 lg:gap-4">
        {isLoading ? (
          <span
            aria-hidden="true"
            className="h-10 w-10 animate-pulse rounded-full border border-white/15 bg-white/10"
          />
        ) : user ? (
          renderUserMenu("h-10 w-10 text-xs")
        ) : (
          <Link
            href="/create-account"
            className="px-4 lg:px-6 py-2 lg:py-2.5 rounded-full bg-gradient-blue-cta text-white text-xs lg:text-sm font-medium hover:opacity-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-gradient-secondary"
          >
            Join Us
          </Link>
        )}

        <Link
          href="/contact"
          className="px-4 lg:px-6 py-2 lg:py-2.5 rounded-full border border-primary-blue/60 text-white text-xs lg:text-sm font-medium hover:bg-primary-blue/10 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-gradient-secondary"
        >
          Contact Us
        </Link>
      </div>

      {/* Mobile actions + Sheet menu */}
      <div className="md:hidden flex items-center gap-3">
        {!isLoading && user && renderUserMenu("h-9 w-9 text-[11px]")}

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <button
              className="flex flex-col justify-center w-8 h-8 space-y-1.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-gradient-secondary transition-shadow"
              aria-label="Open secondary menu"
            >
              <span className="w-full h-0.5 bg-white rounded-full"></span>
              <span className="w-full h-0.5 bg-white rounded-full"></span>
              <span className="w-full h-0.5 bg-white rounded-full"></span>
            </button>
          </SheetTrigger>
          <SheetContent
            side="right"
            className="border-l border-primary-blue/30 text-white flex flex-col pt-16 px-6"
          >
            <VisuallyHidden>
              <SheetTitle>Mobile Navigation Menu</SheetTitle>
              <SheetDescription>Mobile navigation options</SheetDescription>
            </VisuallyHidden>

            {user && (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
                <AvatarCircle
                  avatarUrl={avatarUrl}
                  displayName={displayName}
                  sizeClass="h-10 w-10 text-xs"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">
                    {displayName}
                  </p>
                  {displayEmail && (
                    <p className="truncate text-xs text-white/60">
                      {displayEmail}
                    </p>
                  )}
                </div>
              </div>
            )}

            <nav className="flex flex-col gap-6 mt-8">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <div key={link.label} className="relative w-fit">
                    <Link
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={`text-lg font-medium rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1530] transition-colors ${
                        isActive
                          ? "text-white"
                          : "text-gray-300 hover:text-white"
                      }`}
                    >
                      {link.label}
                    </Link>
                    {isActive && (
                      <span className="absolute -bottom-1 left-0 w-full h-0.5 rounded-full bg-gradient-header" />
                    )}
                  </div>
                );
              })}
            </nav>

            <div className="flex flex-col gap-3 mt-8">
              {user ? (
                <>
                  <Link
                    href="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-6 py-3 rounded-full bg-primary-blue text-white font-medium hover:opacity-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1530]"
                  >
                    Profile
                  </Link>
                  {isStaff && (
                    <Link
                      href="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="w-full text-center px-6 py-3 rounded-full border border-primary-blue/70 bg-primary-blue/15 text-white font-medium hover:bg-primary-blue/25 transition-all"
                    >
                      Dashboard
                    </Link>
                  )}
                  <Link
                    href="/contact"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-6 py-3 rounded-full border border-white/20 text-white font-medium hover:bg-white/10 transition-all"
                  >
                    Contact Us
                  </Link>
                  <button
                    type="button"
                    disabled={isSigningOut}
                    onClick={() => void handleSignOut()}
                    className="w-full cursor-pointer text-center px-6 py-3 rounded-full border border-red-400/40 bg-red-500/10 text-red-200 font-medium hover:bg-red-500/20 transition-all disabled:opacity-60"
                  >
                    {isSigningOut ? "Signing out..." : "Sign Out"}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/create-account"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-6 py-3 rounded-full bg-primary-blue text-white font-medium hover:opacity-90 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1530]"
                  >
                    Join Us
                  </Link>
                  <Link
                    href="/contact"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-6 py-3 rounded-full border border-primary-blue text-white font-medium hover:bg-primary-blue/10 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1530]"
                  >
                    Contact Us
                  </Link>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
