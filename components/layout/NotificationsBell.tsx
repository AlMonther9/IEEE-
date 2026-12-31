"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  CheckCheck,
  ExternalLink,
  Video,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createClient } from "@/lib/supabase";
import {
  getMyNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
  type UserNotification,
} from "@/services/notifications.service";

export const NOTIFICATIONS_UPDATED_EVENT = "ieee:notifications-updated";

export function notifyBellRefresh(sourceId?: string): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(NOTIFICATIONS_UPDATED_EVENT, {
        detail: { sourceId },
      })
    );
  }
}

function getSafeTargetUrl(raw: string | null | undefined): {
  href: string;
  isExternal: boolean;
} | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { href: trimmed, isExternal: false };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return { href: trimmed, isExternal: true };
  }
  return null;
}

function isMeetingNotification(notif: UserNotification): boolean {
  const text = `${notif.title} ${notif.target_url ?? ""}`;
  return /meeting link|meet\.google|zoom\.us|teams\.microsoft|teams\.live|webex/i.test(
    text
  );
}

function formatRelativeTime(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(ts));
}

export default function NotificationsBell({
  userId,
  buttonSizeClass = "h-10 w-10",
  surfaceClass = "border-white/20 bg-[#060f28]/65 hover:border-white/35 hover:bg-white/12",
}: {
  userId: string;
  buttonSizeClass?: string;
  surfaceClass?: string;
}) {
  const router = useRouter();
  const instanceId = useId();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const hasLoadedListRef = useRef(false);

  const loadUnreadCount = useCallback(async () => {
    const res = await getUnreadNotificationCount();
    if (!res.error) {
      setUnreadCount(res.data);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const [listRes, countRes] = await Promise.all([
        getMyNotifications({ limit: 15 }),
        getUnreadNotificationCount(),
      ]);
      if (!listRes.error) {
        setNotifications(listRes.data);
        hasLoadedListRef.current = true;
      }
      if (!countRes.error) {
        setUnreadCount(countRes.data);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial load + live Supabase Realtime subscription + local event listener
  useEffect(() => {
    if (!userId) return;
    let active = true;

    void loadUnreadCount();

    const handleLocalRefresh = (event: Event) => {
      if (!active) return;
      const sourceId = (event as CustomEvent<{ sourceId?: string }>).detail
        ?.sourceId;
      if (sourceId && sourceId === instanceId) return;
      void loadNotifications();
    };
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleLocalRefresh);

    const supabase = createClient();
    const channel = supabase
      .channel(`user-notifications-${userId}-${instanceId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notification_recipients",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          if (!active) return;
          void loadNotifications();
        }
      )
      .subscribe();

    return () => {
      active = false;
      window.removeEventListener(
        NOTIFICATIONS_UPDATED_EVENT,
        handleLocalRefresh
      );
      void supabase.removeChannel(channel);
    };
  }, [userId, instanceId, loadUnreadCount, loadNotifications]);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      void loadNotifications();
    }
  };

  const handleOpenNotification = async (notif: UserNotification) => {
    if (!notif.read_at) {
      const nowIso = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((item) =>
          item.notification_id === notif.notification_id
            ? { ...item, read_at: nowIso }
            : item
        )
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      void markNotificationRead(notif.notification_id).then(() => {
        notifyBellRefresh(instanceId);
      });
    }

    const target = getSafeTargetUrl(notif.target_url);
    setOpen(false);
    if (!target) {
      router.push("/profile?tab=notifications");
      return;
    }
    if (target.isExternal) {
      window.open(target.href, "_blank", "noopener,noreferrer");
    } else {
      router.push(target.href);
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      const res = await markAllNotificationsRead();
      if (!res.error) {
        const nowIso = new Date().toISOString();
        setNotifications((prev) =>
          prev.map((n) => (n.read_at ? n : { ...n, read_at: nowIso }))
        );
        setUnreadCount(0);
        notifyBellRefresh(instanceId);
      }
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange} tone="dark">
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={
            unreadCount > 0
              ? `Notifications (${unreadCount} unread)`
              : "Notifications"
          }
          className={`relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border text-white/90 backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-[#02040a] ${buttonSizeClass} ${surfaceClass}`}
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 flex min-h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#fdc700] px-1 text-[10px] font-bold leading-none tabular-nums text-[#02040a] shadow-[0_0_12px_rgba(253,199,0,0.6)] ring-2 ring-[#030b22]"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={10}
        className="w-[calc(100vw-2rem)] max-w-[360px] p-0"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/12 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-white">
              Notifications
            </span>
            {unreadCount > 0 && (
              <span className="border-l border-white/20 pl-2 text-[11px] font-semibold tabular-nums text-primary-yellow">
                {unreadCount} new
              </span>
            )}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              disabled={markingAll}
              onClick={() => void handleMarkAllRead()}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-blue-300 transition hover:text-white disabled:opacity-50"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark all read
            </button>
          )}
        </div>

        {/* Notifications List */}
        <div className="max-h-[360px] overflow-y-auto divide-y divide-white/[0.08]">
          {isLoading && !hasLoadedListRef.current ? (
            <div className="px-4 py-8 text-center text-xs text-white/55">
              Loading notifications...
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-9 text-center">
              <Bell className="h-6 w-6 text-white/30" aria-hidden="true" />
              <p className="mt-2.5 text-xs font-semibold text-white/85">
                You&apos;re all caught up
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-white/50">
                Online event meeting links, interview updates, and branch
                announcements will show up here.
              </p>
            </div>
          ) : (
            notifications.map((notif) => {
              const isUnread = !notif.read_at;
              const target = getSafeTargetUrl(notif.target_url);
              const isMeeting = isMeetingNotification(notif);

              return (
                <button
                  key={notif.notification_id}
                  type="button"
                  onClick={() => void handleOpenNotification(notif)}
                  className={`group flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.08] focus-visible:bg-white/[0.1] focus-visible:outline-none ${
                    isUnread ? "bg-primary-blue/[0.1]" : ""
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      isUnread
                        ? "bg-primary-yellow shadow-[0_0_8px_rgba(253,199,0,0.75)]"
                        : "bg-white/15"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold leading-snug text-white">
                        {notif.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-white/45">
                        {formatRelativeTime(notif.created_at)}
                      </span>
                    </div>

                    {notif.body && (
                      <p className="mt-1 line-clamp-3 break-words whitespace-pre-line text-[11px] leading-relaxed text-white/70">
                        {notif.body}
                      </p>
                    )}

                    {target && (
                      <span className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-300 underline decoration-blue-400/50 underline-offset-4 group-hover:text-white">
                        {isMeeting ? (
                          <>
                            <Video className="h-3 w-3" aria-hidden="true" />
                            Join Online Meeting
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </>
                        ) : target.isExternal ? (
                          <>
                            Open link
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </>
                        ) : (
                          <>
                            View details
                            <ArrowRight
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </>
                        )}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-white/12 px-4 py-2.5">
          <Link
            href="/profile?tab=notifications"
            onClick={() => setOpen(false)}
            className="flex w-full items-center justify-between text-xs font-medium text-blue-200 transition hover:text-white"
          >
            <span>View all notifications</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
