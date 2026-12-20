"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import type { MyAccessContext } from "@/services/auth.service";
import type { ApplicationWithDetails } from "@/services/membership.service";
import type { ProfileWithCommittee } from "@/services/profiles.service";
import { setUserRole } from "@/services/profiles.service";
import { updateNewsPost } from "@/services/news.service";
import { useToast } from "@/hooks/useToast";
import type {
  AppRole,
  DashboardStats,
  EventAdminStats,
  EventRow,
  NewsPost,
} from "@/types/database.types";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminConfirmDialog,
  AdminEmptyState,
  AdminKpiCard,
  AdminLinkButton,
  AdminPageHeader,
  AdminTableContainer,
  formatRoleLabel,
  getRoleBadgeTone,
  type AdminBadgeTone,
} from "@/components/admin/ui/AdminPrimitives";

export interface OverviewInitialData {
  currentUserId: string;
  access: MyAccessContext;
  stats: DashboardStats;
  events: EventRow[];
  eventStats: EventAdminStats[];
  applications: ApplicationWithDetails[];
  newsPosts: NewsPost[];
  profiles: ProfileWithCommittee[];
}

const ASSIGNABLE_ROLES: AppRole[] = [
  "user",
  "member",
  "hr",
  "admin",
  "super_admin",
];

function getApplicationBadge(app: ApplicationWithDetails): {
  label: string;
  tone: AdminBadgeTone;
  actionLabel: string;
  actionHref: string;
} {
  switch (app.status) {
    case "pending_interview":
      if (app.interview_at) {
        return {
          label: "Reviewing",
          tone: "primary",
          actionLabel: "Schedule interview",
          actionHref: `/admin/recruitment?application=${app.id}`,
        };
      }
      return {
        label: "Pending",
        tone: "warning",
        actionLabel: "Review application",
        actionHref: `/admin/recruitment?application=${app.id}`,
      };
    case "interviewed":
      return {
        label: "Interviewed",
        tone: "primary",
        actionLabel: "Decide outcome",
        actionHref: `/admin/recruitment?application=${app.id}`,
      };
    case "active_member":
      return {
        label: "Active Member",
        tone: "success",
        actionLabel: "View member",
        actionHref: "/admin/team",
      };
    case "rejected":
    default:
      return {
        label: "Rejected",
        tone: "danger",
        actionLabel: "Review application",
        actionHref: `/admin/recruitment?application=${app.id}`,
      };
  }
}

function getHeaderSubtitle(access: MyAccessContext): string {
  if (access.isSuperAdmin) {
    return "Oversee branch operations, public content, and user access.";
  }
  if (access.isAdmin) {
    return "Manage branch operations and publish updates to the website.";
  }
  return "Review applications, run event check-in, and support branch members.";
}

interface WorkspaceTile {
  title: string;
  description: string;
  href: string;
}

function getWorkspaceTiles(access: MyAccessContext): {
  subtitle: string;
  row1: WorkspaceTile[];
  row2: WorkspaceTile[];
} {
  const row1: WorkspaceTile[] = [
    {
      title: "Recruitment",
      description:
        "Review CVs, schedule interviews, and accept or reject applicants.",
      href: "/admin/recruitment",
    },
    {
      title: "Team & Comms",
      description:
        "Manage members and assignments, target announcements, and send notifications.",
      href: "/admin/team",
    },
    {
      title: "Events Hub",
      description:
        "Manage registrations, check attendees in or out, issue PDFs, and view analytics.",
      href: "/admin/events",
    },
    {
      title: "Email operations",
      description:
        "Manage newsletter subscribers and inspect email delivery logs.",
      href: "/admin/settings?tab=subscribers",
    },
  ];

  if (access.isAdmin) {
    return {
      subtitle: "Branch operations plus public website and content management.",
      row1,
      row2: [
        {
          title: "News & website media",
          description:
            "Publish or archive articles and upload public site images.",
          href: "/admin/settings?tab=content",
        },
        {
          title: "Committees",
          description:
            "Manage public listings and open or close committee recruitment.",
          href: "/admin/settings?tab=content",
        },
        {
          title: "Sponsors & partners",
          description: "Add, reorder, hide, or remove public listings.",
          href: "/admin/sponsors",
        },
        {
          title: "Email templates",
          description: "View, create, edit, or delete reusable templates.",
          href: "/admin/settings?tab=templates",
        },
      ],
    };
  }

  return {
    subtitle: "Branch operations and read-only access to reusable email templates.",
    row1,
    row2: [
      {
        title: "Email templates",
        description:
          "View reusable templates. Editing is not available to staff.",
        href: "/admin/settings?tab=templates",
      },
      {
        title: "Member Hub",
        description:
          "Read internal announcements and view your own member card.",
        href: "/profile",
      },
    ],
  };
}

export function OverviewClient({ data }: { data: OverviewInitialData }) {
  const router = useRouter();
  const { toast } = useToast();
  const { access, stats, events, eventStats, applications, currentUserId } = data;

  const [newsPosts, setNewsPosts] = useState<NewsPost[]>(data.newsPosts);
  const [profiles, setProfiles] = useState<ProfileWithCommittee[]>(data.profiles);
  const [busyNewsId, setBusyNewsId] = useState<string | null>(null);

  // Super Admin inline role change confirmation state
  const [pendingRoleChange, setPendingRoleChange] = useState<{
    profile: ProfileWithCommittee;
    nextRole: AppRole;
  } | null>(null);
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);

  const eventStatsMap = new Map<string, EventAdminStats>();
  for (const row of eventStats) {
    if (row.event_id) {
      eventStatsMap.set(row.event_id, row);
    }
  }

  // Pick up to 3 representative events for Event operations (published -> completed -> draft/other)
  const featuredEvents = [
    ...events.filter((e) => e.status === "published"),
    ...events.filter((e) => e.status === "completed"),
    ...events.filter((e) => e.status === "draft"),
    ...events.filter((e) => e.status === "cancelled"),
  ].slice(0, 3);

  // Publishing queue for Admin: prioritize drafts first, then published
  type PublishQueueItem =
    | { kind: "event"; id: string; title: string; status: string; createdAt: string }
    | { kind: "news"; id: string; title: string; status: NewsPost["status"]; createdAt: string };

  const publishQueue: PublishQueueItem[] = [
    ...events.map((event) => ({
      kind: "event" as const,
      id: event.id,
      title: event.title,
      status: event.status,
      createdAt: event.created_at,
    })),
    ...newsPosts.map((post) => ({
      kind: "news" as const,
      id: post.id,
      title: post.title,
      status: post.status,
      createdAt: post.created_at,
    })),
  ]
    .filter((item) => item.status === "draft" || item.status === "published")
    .sort((a, b) => {
      if (a.status === "draft" && b.status !== "draft") return -1;
      if (a.status !== "draft" && b.status === "draft") return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    })
    .slice(0, 4);

  // Role management preview for Super Admin: signed-in user first, then up to 4 others
  const sortedProfiles = [...profiles].sort((a, b) => {
    if (a.id === currentUserId) return -1;
    if (b.id === currentUserId) return 1;
    return 0;
  }).slice(0, 5);

  const handleNewsStatusToggle = async (
    postId: string,
    targetStatus: "published" | "archived"
  ) => {
    if (busyNewsId) return;
    setBusyNewsId(postId);
    try {
      const result = await updateNewsPost(postId, {
        status: targetStatus,
        published_at:
          targetStatus === "published" ? new Date().toISOString() : undefined,
      });

      if (result.error) {
        toast({
          variant: "error",
          title: "Couldn't update article",
          description: result.error.message,
        });
        return;
      }

      setNewsPosts((prev) =>
        prev.map((post) => (post.id === postId ? result.data : post))
      );
      toast({
        variant: "success",
        title:
          targetStatus === "published"
            ? "Article published"
            : "Article archived",
        description: result.data.title,
      });
      router.refresh();
    } finally {
      setBusyNewsId(null);
    }
  };

  const handleConfirmRoleChange = async () => {
    if (!pendingRoleChange || isUpdatingRole) return;
    setIsUpdatingRole(true);
    try {
      const { profile, nextRole } = pendingRoleChange;
      const result = await setUserRole(profile.id, nextRole);
      if (result.error) {
        toast({
          variant: "error",
          title: "Role change failed",
          description: result.error.message,
        });
        return;
      }

      setProfiles((prev) =>
        prev.map((item) =>
          item.id === profile.id ? { ...item, role: nextRole } : item
        )
      );
      toast({
        variant: "success",
        title: "Role updated",
        description: `${profile.full_name} is now ${formatRoleLabel(nextRole)}.`,
      });
      setPendingRoleChange(null);
      router.refresh();
    } finally {
      setIsUpdatingRole(false);
    }
  };

  const workspaces = getWorkspaceTiles(access);

  return (
    <>
      <AdminPageHeader
        title="Overview"
        subtitle={getHeaderSubtitle(access)}
        role={access.role}
      />

      {/* 4 Branch KPI cards */}
      <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2 xl:grid-cols-4">
        <AdminKpiCard
          label="Applications"
          value={stats.applications_total}
          sublabel={`${stats.applications_open} pending review`}
          href="/admin/recruitment"
        />
        <AdminKpiCard
          label="Branch members"
          value={stats.total_members}
          sublabel="Member directory"
          href="/admin/team"
        />
        <AdminKpiCard
          label="Events"
          value={events.length}
          sublabel="Across all event statuses"
          href="/admin/events"
        />
        <AdminKpiCard
          label="Certificates"
          value={stats.certificates_issued}
          sublabel="Issued to attendees"
          href="/admin/events?tab=certificates"
        />
      </div>

      {/* Role Workbench (2-column desktop split) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_426px]">
        {/* Left workbench panel: varies by role */}
        {access.isSuperAdmin ? (
          <AdminCard className="flex flex-col gap-[10px] px-4 py-[14px]">
            <div>
              <h2 className="text-[20px] font-bold leading-snug text-[#010318]">
                Role management
              </h2>
              <p className="mt-1 text-[13px] font-medium text-[#595959]">
                Only Super Admins can change another user&apos;s role.
              </p>
            </div>

            {sortedProfiles.length === 0 ? (
              <AdminEmptyState
                title="No user accounts found"
                description="User profiles will appear here once accounts are registered."
              />
            ) : (
              <AdminTableContainer ariaLabel="User role management">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="h-[34px] bg-[#f8fafc] text-[#595959]">
                      <th className="px-3 font-medium">Account</th>
                      <th className="w-[126px] px-3 font-medium">Current role</th>
                      <th className="w-[152px] px-3 font-medium">Change role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {sortedProfiles.map((profile) => {
                      const isSelf = profile.id === currentUserId;
                      return (
                        <tr key={profile.id} className="min-h-[47px] bg-white">
                          <td className="px-3 py-2">
                            <p className="font-medium text-[#010318]">
                              {profile.full_name}
                            </p>
                            {isSelf && (
                              <p className="text-[12px] font-medium text-[#595959]">
                                Signed in as you
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <AdminBadge tone={getRoleBadgeTone(profile.role)}>
                              {formatRoleLabel(profile.role)}
                            </AdminBadge>
                          </td>
                          <td className="px-3 py-2">
                            {isSelf ? (
                              <AdminButton variant="muted" disabled>
                                Unavailable
                              </AdminButton>
                            ) : (
                              <div className="relative inline-flex items-center">
                                <select
                                  aria-label={`Change role for ${profile.full_name}`}
                                  value=""
                                  onChange={(event) => {
                                    const nextRole = event.target.value as AppRole;
                                    if (!nextRole || nextRole === profile.role) {
                                      return;
                                    }
                                    setPendingRoleChange({ profile, nextRole });
                                  }}
                                  className="h-[34px] cursor-pointer appearance-none rounded-[6px] border border-[#e2e8f0] bg-white pr-8 pl-3 text-[13px] font-medium text-[#0917a9] transition-colors hover:bg-[#f8fafc] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/50"
                                >
                                  <option value="" disabled>
                                    Change role
                                  </option>
                                  {ASSIGNABLE_ROLES.map((roleOption) => (
                                    <option
                                      key={roleOption}
                                      value={roleOption}
                                      disabled={roleOption === profile.role}
                                    >
                                      {formatRoleLabel(roleOption)}
                                      {roleOption === profile.role ? " (current)" : ""}
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown
                                  className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#0917a9]"
                                  aria-hidden="true"
                                />
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </AdminTableContainer>
            )}

            <p className="mt-auto text-[13px] font-medium text-[#595959]">
              You can&apos;t change your own role.{" "}
              <Link
                href="/admin/roles"
                className="text-[#0917a9] hover:underline"
              >
                Open full Role Management →
              </Link>
            </p>
          </AdminCard>
        ) : access.isAdmin ? (
          <AdminCard className="flex flex-col gap-[10px] px-4 py-[14px]">
            <div>
              <h2 className="text-[20px] font-bold leading-snug text-[#010318]">
                Publishing queue
              </h2>
              <p className="mt-1 text-[13px] font-medium text-[#595959]">
                Manage event and news drafts before they appear on the website.
              </p>
            </div>

            {publishQueue.length === 0 ? (
              <AdminEmptyState
                title="Nothing in the publishing queue"
                description="Create a new event or news article to manage drafts and live listings here."
                action={
                  <AdminLinkButton href="/admin/events/new" variant="primary">
                    Create event
                  </AdminLinkButton>
                }
              />
            ) : (
              <AdminTableContainer ariaLabel="Publishing queue">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="h-[34px] bg-[#f8fafc] text-[#595959]">
                      <th className="px-3 font-medium">Title</th>
                      <th className="w-[112px] px-3 font-medium">Status</th>
                      <th className="w-[148px] px-3 font-medium">Next action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {publishQueue.map((item) => {
                      const isPublished = item.status === "published";
                      return (
                        <tr
                          key={`${item.kind}-${item.id}`}
                          className="min-h-[47px] bg-white"
                        >
                          <td className="px-3 py-2">
                            <p className="font-medium text-[#010318]">
                              {item.title}
                            </p>
                            <p className="text-[12px] font-medium text-[#595959]">
                              {item.kind === "event" ? "Event" : "News article"}
                            </p>
                          </td>
                          <td className="px-3 py-2">
                            <AdminBadge tone={isPublished ? "success" : "neutral"}>
                              {isPublished ? "Published" : "Draft"}
                            </AdminBadge>
                          </td>
                          <td className="px-3 py-2">
                            {item.kind === "event" ? (
                              <AdminLinkButton
                                href={`/admin/events?edit=${item.id}`}
                                variant="secondary"
                              >
                                Edit event
                              </AdminLinkButton>
                            ) : isPublished ? (
                              <AdminButton
                                variant="secondary"
                                disabled={busyNewsId === item.id}
                                onClick={() =>
                                  handleNewsStatusToggle(item.id, "archived")
                                }
                              >
                                {busyNewsId === item.id
                                  ? "Archiving..."
                                  : "Archive article"}
                              </AdminButton>
                            ) : (
                              <AdminButton
                                variant="primary"
                                disabled={busyNewsId === item.id}
                                onClick={() =>
                                  handleNewsStatusToggle(item.id, "published")
                                }
                              >
                                {busyNewsId === item.id
                                  ? "Publishing..."
                                  : "Publish article"}
                              </AdminButton>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </AdminTableContainer>
            )}

            <p className="mt-auto text-[13px] font-medium text-[#595959]">
              Draft items stay off the public site until published.
            </p>
          </AdminCard>
        ) : (
          <AdminCard className="flex flex-col gap-[10px] px-4 py-[14px]">
            <div>
              <h2 className="text-[20px] font-bold leading-snug text-[#010318]">
                Recruitment queue
              </h2>
              <p className="mt-1 text-[13px] font-medium text-[#595959]">
                Open an application to review the CV, schedule an interview, or
                update its status.
              </p>
            </div>

            {applications.length === 0 ? (
              <AdminEmptyState
                title="No membership applications yet"
                description="New student join requests will show up here for HR review."
              />
            ) : (
              <AdminTableContainer ariaLabel="Recruitment queue">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="h-[34px] bg-[#f8fafc] text-[#595959]">
                      <th className="px-3 font-medium">Applicant</th>
                      <th className="w-[122px] px-3 font-medium">Status</th>
                      <th className="w-[152px] px-3 font-medium">Next action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {applications.slice(0, 4).map((app) => {
                      const badge = getApplicationBadge(app);
                      return (
                        <tr key={app.id} className="min-h-[47px] bg-white">
                          <td className="px-3 py-2">
                            <p className="font-medium text-[#010318]">
                              {app.applicant?.full_name ?? "Applicant"}
                            </p>
                            <p className="text-[12px] font-medium text-[#595959]">
                              {app.committees?.name
                                ? `${app.committees.name} committee`
                                : "Unassigned committee"}
                            </p>
                          </td>
                          <td className="px-3 py-2">
                            <AdminBadge tone={badge.tone}>{badge.label}</AdminBadge>
                          </td>
                          <td className="px-3 py-2">
                            <AdminLinkButton
                              href={badge.actionHref}
                              variant="secondary"
                            >
                              {badge.actionLabel}
                            </AdminLinkButton>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </AdminTableContainer>
            )}

            <p className="mt-auto text-[13px] font-medium text-[#595959]">
              Marking an applicant Active Member creates or updates their member
              record.
            </p>
          </AdminCard>
        )}

        {/* Right workbench panel: Event operations */}
        <AdminCard className="flex flex-col px-4 py-[14px]">
          <div className="pb-[11px]">
            <h2 className="text-[20px] font-bold leading-snug text-[#010318]">
              Event operations
            </h2>
            <p className="mt-1 text-[13px] font-medium text-[#595959]">
              Manage attendees, check-in, certificates, and analytics.
            </p>
          </div>

          <div className="flex flex-1 flex-col divide-y divide-[#e2e8f0] border-t border-[#e2e8f0]">
            {featuredEvents.length === 0 ? (
              <div className="py-6 text-[13px] font-medium text-[#595959]">
                No events found yet.
              </div>
            ) : (
              featuredEvents.map((event) => {
                const stat = eventStatsMap.get(event.id);
                const registered = stat?.total_registrations ?? 0;
                const attended = stat?.attended ?? 0;
                const certificatesReady = Math.max(
                  0,
                  attended - (stat?.certificates_uploaded ?? 0)
                );

                let metaText = "Draft · attendance not open";
                let ctaLabel = "View event";
                let ctaVariant: "primary" | "secondary" = "secondary";
                let ctaHref = `/admin/events?event=${event.id}`;

                if (event.status === "published") {
                  metaText = `${registered} registered · ${attended} checked in`;
                  ctaLabel = "Check in";
                  ctaVariant = "primary";
                  ctaHref = `/admin/events?tab=attendees&event=${event.id}`;
                } else if (event.status === "completed") {
                  metaText =
                    certificatesReady > 0
                      ? `Completed · ${certificatesReady} certificates ready`
                      : `Completed · ${stat?.certificates_uploaded ?? 0} certificates issued`;
                  ctaLabel = "Issue PDFs";
                  ctaVariant = "secondary";
                  ctaHref = `/admin/events?tab=certificates&event=${event.id}`;
                } else if (event.status === "cancelled") {
                  metaText = "Cancelled · attendance closed";
                }

                return (
                  <div
                    key={event.id}
                    className="flex items-center justify-between gap-3 py-[11px]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[16px] font-medium text-[#010318]">
                        {event.title}
                      </p>
                      <p className="mt-0.5 truncate text-[13px] font-medium text-[#595959]">
                        {metaText}
                      </p>
                    </div>
                    <AdminLinkButton href={ctaHref} variant={ctaVariant}>
                      {ctaLabel}
                    </AdminLinkButton>
                  </div>
                );
              })
            )}

            {/* Bottom Event Hub CTA row */}
            <div className="mt-auto flex items-center justify-between gap-3 pt-[11px]">
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-medium text-[#010318]">
                  {access.isAdmin
                    ? "Events Hub"
                    : "Attendees & event analytics"}
                </p>
                <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                  {access.isAdmin
                    ? "Create, edit, publish, cancel, or delete events."
                    : "Includes draft, cancelled, and completed events."}
                </p>
              </div>
              {access.isAdmin ? (
                <AdminLinkButton href="/admin/events/new" variant="primary">
                  Create event
                </AdminLinkButton>
              ) : (
                <AdminLinkButton href="/admin/events" variant="secondary">
                  View events
                </AdminLinkButton>
              )}
            </div>
          </div>
        </AdminCard>
      </div>

      {/* Bottom Workspaces quick-access section */}
      <AdminCard className="flex flex-col gap-[10px] px-4 py-[14px]">
        <div>
          <h2 className="text-[20px] font-bold leading-snug text-[#010318]">
            Workspaces
          </h2>
          <p className="mt-1 text-[13px] font-medium text-[#595959]">
            {workspaces.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-[10px] sm:grid-cols-2 lg:grid-cols-4">
          {workspaces.row1.map((tile) => (
            <Link
              key={tile.title}
              href={tile.href}
              className="flex min-h-[76px] flex-col gap-[3px] rounded-[7px] bg-[#f8fafc] px-[10px] py-[8px] text-[13px] font-medium transition-colors hover:bg-[#eef2ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/50"
            >
              <span className="text-[#0917a9]">{tile.title}</span>
              <span className="leading-snug text-[#595959]">
                {tile.description}
              </span>
            </Link>
          ))}
        </div>

        <div
          className={`grid grid-cols-1 gap-[10px] sm:grid-cols-2 ${
            workspaces.row2.length > 2 ? "lg:grid-cols-4" : "lg:grid-cols-2"
          }`}
        >
          {workspaces.row2.map((tile) => (
            <Link
              key={tile.title}
              href={tile.href}
              className="flex min-h-[76px] flex-col gap-[3px] rounded-[7px] bg-[#f8fafc] px-[10px] py-[8px] text-[13px] font-medium transition-colors hover:bg-[#eef2ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/50"
            >
              <span className="text-[#0917a9]">{tile.title}</span>
              <span className="leading-snug text-[#595959]">
                {tile.description}
              </span>
            </Link>
          ))}
        </div>
      </AdminCard>

      {/* Super Admin Role Change Confirmation Dialog */}
      <AdminConfirmDialog
        open={Boolean(pendingRoleChange)}
        onClose={() => setPendingRoleChange(null)}
        onConfirm={handleConfirmRoleChange}
        title="Confirm role change"
        description={
          pendingRoleChange
            ? `Change ${pendingRoleChange.profile.full_name}'s access level from ${formatRoleLabel(
                pendingRoleChange.profile.role
              )} to ${formatRoleLabel(pendingRoleChange.nextRole)}?`
            : ""
        }
        confirmLabel="Confirm role change"
        variant="primary"
        isLoading={isUpdatingRole}
      />
    </>
  );
}
