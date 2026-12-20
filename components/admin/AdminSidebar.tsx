"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { MyAccessContext } from "@/services/auth.service";
import { signOut } from "@/services/auth.service";

interface SidebarNavItem {
  label: string;
  href: string;
  iconSrc: string;
  iconWidth: number;
  iconHeight: number;
  exact?: boolean;
  minRole: "staff" | "admin" | "super_admin";
}

const SIDEBAR_ITEMS: SidebarNavItem[] = [
  {
    label: "Overview",
    href: "/admin",
    iconSrc: "/admin/icons/overview.svg",
    iconWidth: 20,
    iconHeight: 20,
    exact: true,
    minRole: "staff",
  },
  {
    label: "Recruitment",
    href: "/admin/recruitment",
    iconSrc: "/admin/icons/recruitment.svg",
    iconWidth: 22,
    iconHeight: 21,
    minRole: "staff",
  },
  {
    label: "Team & Comms",
    href: "/admin/team",
    iconSrc: "/admin/icons/team.svg",
    iconWidth: 22,
    iconHeight: 20,
    minRole: "staff",
  },
  {
    label: "Events Hub",
    href: "/admin/events",
    iconSrc: "/admin/icons/events.svg",
    iconWidth: 20,
    iconHeight: 21,
    minRole: "staff",
  },
  {
    label: "Sponsors",
    href: "/admin/sponsors",
    iconSrc: "/admin/icons/sponsors.svg",
    iconWidth: 22,
    iconHeight: 20,
    minRole: "admin",
  },
  {
    label: "Role Management",
    href: "/admin/roles",
    iconSrc: "/admin/icons/recruitment.svg",
    iconWidth: 22,
    iconHeight: 21,
    minRole: "super_admin",
  },
  {
    label: "Settings",
    href: "/admin/settings",
    iconSrc: "/admin/icons/settings.svg",
    iconWidth: 20,
    iconHeight: 22,
    minRole: "staff",
  },
];

function isItemAllowed(item: SidebarNavItem, access: MyAccessContext): boolean {
  if (item.minRole === "super_admin") return access.isSuperAdmin;
  if (item.minRole === "admin") return access.isAdmin;
  return access.isStaff;
}

export function AdminSidebar({
  access,
  onNavigate,
}: {
  access: MyAccessContext;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const visibleItems = SIDEBAR_ITEMS.filter((item) =>
    isItemAllowed(item, access)
  );

  const handleLogout = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut();
      onNavigate?.();
      router.replace("/login");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className="flex h-full w-[248px] shrink-0 flex-col gap-4 bg-[#010318] px-4 py-6 text-white">
      <Link
        href="/"
        onClick={onNavigate}
        className="flex items-center gap-2 rounded-[10px] px-1 py-0.5 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        <Image
          src="/admin/ieee-logo.png"
          alt="IEEE SVU SB Logo"
          width={36}
          height={36}
          className="h-9 w-9 shrink-0 object-cover"
          priority
        />
        <span className="text-[16px] font-medium leading-normal text-white whitespace-nowrap">
          IEEE SVU SB
        </span>
      </Link>

      <nav aria-label="Dashboard navigation" className="flex flex-col gap-0.5">
        {visibleItems.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={`flex h-[44px] w-full items-center gap-3 rounded-[10px] px-3 text-[16px] font-medium leading-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                isActive
                  ? "bg-[#0917a9] text-white"
                  : "text-[#bfbfbf] hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="flex size-6 shrink-0 items-center justify-center">
                <Image
                  src={item.iconSrc}
                  alt=""
                  aria-hidden="true"
                  width={item.iconWidth}
                  height={item.iconHeight}
                  unoptimized
                  className={`block shrink-0 brightness-0 invert transition-opacity ${
                    isActive ? "opacity-100" : "opacity-75"
                  }`}
                />
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto pt-4">
        <button
          type="button"
          onClick={handleLogout}
          disabled={isSigningOut}
          className="flex h-[44px] w-full cursor-pointer items-center gap-3 rounded-[10px] px-3 text-left text-[16px] font-medium leading-normal text-[#bfbfbf] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="flex size-6 shrink-0 items-center justify-center">
            <Image
              src="/admin/icons/logout.svg"
              alt=""
              aria-hidden="true"
              width={24}
              height={24}
              unoptimized
              className="block shrink-0 opacity-75 brightness-0 invert"
            />
          </span>
          <span>{isSigningOut ? "Signing out..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );
}

