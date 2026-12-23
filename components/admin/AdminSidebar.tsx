"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Images, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type { MyAccessContext } from "@/services/auth.service";
import { signOut } from "@/services/auth.service";

interface SidebarNavItem {
  label: string;
  href: string;
  iconSrc?: string;
  iconWidth: number;
  iconHeight: number;
  isOverview?: boolean;
  isGallery?: boolean;
  exact?: boolean;
  minRole: "staff" | "admin" | "super_admin";
}

function OverviewIcon({ active }: { active: boolean }) {
  const fillColor = active ? "currentColor" : "none";
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className={`block shrink-0 text-white transition-[opacity,fill] duration-150 ${
        active ? "opacity-100" : "opacity-75"
      }`}
    >
      <path
        d="M7 1H2C1.44772 1 1 1.44772 1 2V9C1 9.55229 1.44772 10 2 10H7C7.55228 10 8 9.55229 8 9V2C8 1.44772 7.55228 1 7 1Z"
        fill={fillColor}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18 1H13C12.4477 1 12 1.44772 12 2V5C12 5.55228 12.4477 6 13 6H18C18.5523 6 19 5.55228 19 5V2C19 1.44772 18.5523 1 18 1Z"
        fill={fillColor}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18 10H13C12.4477 10 12 10.4477 12 11V18C12 18.5523 12.4477 19 13 19H18C18.5523 19 19 18.5523 19 18V11C19 10.4477 18.5523 10 18 10Z"
        fill={fillColor}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7 14H2C1.44772 14 1 14.4477 1 15V18C1 18.5523 1.44772 19 2 19H7C7.55228 19 8 18.5523 8 18V15C8 14.4477 7.55228 14 7 14Z"
        fill={fillColor}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const SIDEBAR_ITEMS: SidebarNavItem[] = [
  {
    label: "Overview",
    href: "/admin",
    iconSrc: "/admin/icons/overview-outline.svg",
    iconWidth: 20,
    iconHeight: 20,
    isOverview: true,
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
    label: "Gallery",
    href: "/admin/gallery",
    iconWidth: 20,
    iconHeight: 20,
    isGallery: true,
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
  collapsed = false,
  onToggleCollapse,
  onNavigate,
}: {
  access: MyAccessContext;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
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
    <div
      className={`flex h-full shrink-0 flex-col gap-4 bg-[#010318] py-6 text-white transition-[width,padding] duration-200 ease-out motion-reduce:transition-none ${
        collapsed ? "w-[76px] items-center px-3" : "w-[248px] px-4"
      }`}
    >
      {/* Brand header + desktop collapse trigger */}
      <div
        className={`flex w-full items-center ${
          collapsed ? "flex-col gap-3" : "justify-between gap-2"
        }`}
      >
        <Link
          href="/"
          onClick={onNavigate}
          title={collapsed ? "IEEE SVU SB — Go to homepage" : undefined}
          className={`flex items-center gap-2 rounded-[10px] p-0.5 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
            collapsed ? "justify-center" : "min-w-0"
          }`}
        >
          <Image
            src="/admin/ieee-logo.png"
            alt="IEEE SVU SB Logo"
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 object-cover"
            priority
          />
          {!collapsed && (
            <span className="truncate text-[16px] font-medium leading-normal text-white whitespace-nowrap">
              IEEE SVU SB
            </span>
          )}
        </Link>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-[#bfbfbf] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Navigation items */}
      <nav
        aria-label="Dashboard navigation"
        className={`flex w-full flex-col gap-1 ${
          collapsed ? "items-center" : ""
        }`}
      >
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
              aria-label={collapsed ? item.label : undefined}
              title={collapsed ? item.label : undefined}
              className={`group relative flex h-[44px] items-center rounded-[10px] text-[16px] font-medium leading-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                collapsed ? "w-[44px] justify-center px-0" : "w-full gap-3 px-3"
              } ${
                isActive
                  ? "bg-[#0917a9] text-white"
                  : "text-[#bfbfbf] hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="flex size-6 shrink-0 items-center justify-center">
                {item.isOverview ? (
                  <OverviewIcon active={isActive} />
                ) : item.isGallery ? (
                  <Images
                    className={`h-5 w-5 shrink-0 text-white transition-opacity ${
                      isActive ? "opacity-100" : "opacity-75"
                    }`}
                    aria-hidden="true"
                  />
                ) : (
                  <Image
                    src={item.iconSrc!}
                    alt=""
                    aria-hidden="true"
                    width={item.iconWidth}
                    height={item.iconHeight}
                    unoptimized
                    className={`block shrink-0 brightness-0 invert transition-opacity ${
                      isActive ? "opacity-100" : "opacity-75"
                    }`}
                  />
                )}
              </span>
              {!collapsed && <span className="truncate">{item.label}</span>}

              {/* Floating label tooltip when collapsed */}
              {collapsed && (
                <span
                  role="tooltip"
                  className="pointer-events-none absolute left-[calc(100%+12px)] z-50 rounded-[7px] border border-white/10 bg-[#010318] px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  {item.label}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom logout action */}
      <div
        className={`mt-auto w-full pt-4 ${
          collapsed ? "flex justify-center" : ""
        }`}
      >
        <button
          type="button"
          onClick={handleLogout}
          disabled={isSigningOut}
          aria-label={collapsed ? "Logout" : undefined}
          title={collapsed ? "Logout" : undefined}
          className={`group relative flex h-[44px] cursor-pointer items-center rounded-[10px] text-left text-[16px] font-medium leading-normal text-[#bfbfbf] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:cursor-not-allowed disabled:opacity-60 ${
            collapsed ? "w-[44px] justify-center px-0" : "w-full gap-3 px-3"
          }`}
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
          {!collapsed && (
            <span>{isSigningOut ? "Signing out..." : "Logout"}</span>
          )}
          {collapsed && (
            <span
              role="tooltip"
              className="pointer-events-none absolute left-[calc(100%+12px)] z-50 rounded-[7px] border border-white/10 bg-[#010318] px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              {isSigningOut ? "Signing out..." : "Logout"}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
