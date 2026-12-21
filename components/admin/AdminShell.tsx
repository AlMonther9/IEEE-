"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import type { MyAccessContext } from "@/services/auth.service";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import {
  AdminBadge,
  formatRoleLabel,
} from "@/components/admin/ui/AdminPrimitives";

const SIDEBAR_STORAGE_KEY = "ieee-admin-sidebar-collapsed";
const sidebarListeners = new Set<() => void>();

function subscribeSidebarState(listener: () => void): () => void {
  sidebarListeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === SIDEBAR_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    sidebarListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getSidebarSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getSidebarServerSnapshot(): boolean {
  return false;
}

function setSidebarCollapsed(next: boolean): void {
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
  } catch {
    // Ignore storage quota/privacy-mode errors.
  }
  sidebarListeners.forEach((listener) => listener());
}

export function AdminShell({
  access,
  children,
}: {
  access: MyAccessContext;
  children: ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileDialogRef = useRef<HTMLDialogElement | null>(null);

  const isCollapsed = useSyncExternalStore(
    subscribeSidebarState,
    getSidebarSnapshot,
    getSidebarServerSnapshot
  );

  const handleToggleCollapse = useCallback(() => {
    setSidebarCollapsed(!getSidebarSnapshot());
  }, []);

  useEffect(() => {
    const dialog = mobileDialogRef.current;
    if (!dialog) return;

    if (mobileMenuOpen && !dialog.open) {
      dialog.showModal();
    } else if (!mobileMenuOpen && dialog.open) {
      dialog.close();
    }
  }, [mobileMenuOpen]);

  return (
    <div className="flex min-h-screen w-full bg-[#e7e9fe] text-[#010318]">
      {/* Fixed collapsible desktop navy sidebar */}
      <aside className="sticky top-0 z-20 hidden h-screen shrink-0 lg:block">
        <AdminSidebar
          access={access}
          collapsed={isCollapsed}
          onToggleCollapse={handleToggleCollapse}
        />
      </aside>

      {/* Mobile / tablet navigation drawer using native modal <dialog> */}
      <dialog
        ref={mobileDialogRef}
        aria-label="Dashboard navigation drawer"
        onClose={() => setMobileMenuOpen(false)}
        onClick={(event) => {
          if (event.target === mobileDialogRef.current) {
            setMobileMenuOpen(false);
          }
        }}
        className="m-0 h-screen max-h-none w-fit max-w-none border-0 bg-transparent p-0 backdrop:bg-[#010318]/60 lg:hidden"
      >
        <div className="relative h-full">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            autoFocus
            className="absolute top-5 right-3 z-10 cursor-pointer rounded-md p-1.5 text-[#bfbfbf] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <AdminSidebar
            access={access}
            onNavigate={() => setMobileMenuOpen(false)}
          />
        </div>
      </dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact mobile top bar (<lg only) */}
        <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/10 bg-[#010318] px-4 py-3 text-white lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="cursor-pointer rounded-md p-1.5 text-[#bfbfbf] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <Image
              src="/admin/ieee-logo.png"
              alt="IEEE SVU SB Logo"
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 object-cover"
            />
            <span className="text-[15px] font-medium">IEEE SVU SB</span>
          </div>
          <AdminBadge tone="primary">{formatRoleLabel(access.role)}</AdminBadge>
        </div>

        {/* Light workspace canvas */}
        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-[18px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
