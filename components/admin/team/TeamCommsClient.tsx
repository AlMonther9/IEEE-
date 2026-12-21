"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Trash2 } from "lucide-react";
import type {
  AnnouncementWithMeta,
} from "@/services/announcements.service";
import {
  createAnnouncement,
  deleteAnnouncement,
  updateAnnouncement,
} from "@/services/announcements.service";
import type { MemberWithCommittee } from "@/services/membership.service";
import {
  createMember,
  deleteMember,
  updateMember,
} from "@/services/membership.service";
import { sendNotification } from "@/services/notifications.service";
import type { ProfileWithCommittee } from "@/services/profiles.service";
import { updateProfileAsStaff } from "@/services/profiles.service";
import { useToast } from "@/hooks/useToast";
import type {
  AnnouncementAudience,
  AppRole,
  Committee,
  EventRow,
  MemberStatus,
  NotificationAudience,
  NotificationRow,
} from "@/types/database.types";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminConfirmDialog,
  AdminEmptyState,
  AdminModal,
  AdminPageHeader,
  AdminTabBar,
  AdminTableContainer,
} from "@/components/admin/ui/AdminPrimitives";
import { formatAdminDate } from "@/components/admin/recruitment/RecruitmentClient";

type TeamTab = "members" | "announcements" | "notifications";

const POSITION_OPTIONS = [
  "Committee Member",
  "Vice Head",
  "Committee Head",
  "HR Coordinator",
  "Board Member",
  "Branch Chair",
];

function getAudienceLabel(
  ann: AnnouncementWithMeta
): string {
  if (ann.audience === "all") return "All members";
  if (ann.audience === "committee") {
    return ann.committees?.name
      ? `${ann.committees.name} committee`
      : "Committee";
  }
  return "Individual member";
}

export function TeamCommsClient({
  role,
  initialTab = "members",
  initialMembers,
  initialAnnouncements,
  initialNotifications,
  committees,
  events,
  profiles,
}: {
  role: AppRole | null;
  initialTab?: TeamTab;
  initialMembers: MemberWithCommittee[];
  initialAnnouncements: AnnouncementWithMeta[];
  initialNotifications: NotificationRow[];
  committees: Committee[];
  events: EventRow[];
  profiles: ProfileWithCommittee[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<TeamTab>(initialTab);

  // ── Members state ────────────────────────────────────────────────────────
  const [members, setMembers] = useState<MemberWithCommittee[]>(initialMembers);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberCommitteeFilter, setMemberCommitteeFilter] = useState("all");
  const [memberPage, setMemberPage] = useState(1);
  const memberPageSize = 10;

  const [editingMember, setEditingMember] =
    useState<MemberWithCommittee | null>(null);
  const [editCommitteeId, setEditCommitteeId] = useState("");
  const [editRoleTitle, setEditRoleTitle] = useState("Committee Member");
  const [editJoinDate, setEditJoinDate] = useState("");
  const [editStatus, setEditStatus] = useState<MemberStatus>("active");
  const [isSavingMember, setIsSavingMember] = useState(false);

  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberPhone, setNewMemberPhone] = useState("");
  const [newMemberCommitteeId, setNewMemberCommitteeId] = useState(
    committees[0]?.id ?? ""
  );
  const [newMemberRoleTitle, setNewMemberRoleTitle] =
    useState("Committee Member");
  const [newMemberJoinDate, setNewMemberJoinDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [isCreatingMember, setIsCreatingMember] = useState(false);

  const [pendingDeleteMember, setPendingDeleteMember] =
    useState<MemberWithCommittee | null>(null);
  const [isDeletingMember, setIsDeletingMember] = useState(false);

  // ── Announcements state ──────────────────────────────────────────────────
  const [announcements, setAnnouncements] =
    useState<AnnouncementWithMeta[]>(initialAnnouncements);
  const [announcementMode, setAnnouncementMode] = useState<"list" | "compose">(
    "list"
  );
  const [editingAnnouncement, setEditingAnnouncement] =
    useState<AnnouncementWithMeta | null>(null);
  const [annAudience, setAnnAudience] = useState<AnnouncementAudience>("all");
  const [annCommitteeId, setAnnCommitteeId] = useState(committees[0]?.id ?? "");
  const [annMemberId, setAnnMemberId] = useState(initialMembers[0]?.id ?? "");
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [isSavingAnn, setIsSavingAnn] = useState(false);
  const [pendingDeleteAnn, setPendingDeleteAnn] =
    useState<AnnouncementWithMeta | null>(null);
  const [isDeletingAnn, setIsDeletingAnn] = useState(false);

  // ── Broadcast Notifications state ────────────────────────────────────────
  const [recentNotifications, setRecentNotifications] =
    useState<NotificationRow[]>(initialNotifications);
  const [notifAudience, setNotifAudience] =
    useState<NotificationAudience>("event_registrants");
  const [notifEventId, setNotifEventId] = useState(events[0]?.id ?? "");
  const [notifCommitteeId, setNotifCommitteeId] = useState(
    committees[0]?.id ?? ""
  );
  const [notifUserId, setNotifUserId] = useState(profiles[0]?.id ?? "");
  const [notifTitle, setNotifTitle] = useState("");
  const [notifBody, setNotifBody] = useState("");
  const [notifTargetUrl, setNotifTargetUrl] = useState("");
  const [isSendingNotif, setIsSendingNotif] = useState(false);

  // ── Filtered & paginated members ─────────────────────────────────────────
  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return members.filter((m) => {
      if (
        memberCommitteeFilter !== "all" &&
        m.committee_id !== memberCommitteeFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${m.full_name} ${m.email} ${m.role_title ?? ""} ${m.committees?.name ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [memberCommitteeFilter, memberSearch, members]);

  const totalMemberPages = Math.max(
    1,
    Math.ceil(filteredMembers.length / memberPageSize)
  );
  const safeMemberPage = Math.min(memberPage, totalMemberPages);
  const visibleMembers = filteredMembers.slice(
    (safeMemberPage - 1) * memberPageSize,
    safeMemberPage * memberPageSize
  );

  const openEditMember = (member: MemberWithCommittee) => {
    setEditingMember(member);
    setEditCommitteeId(member.committee_id ?? "");
    setEditRoleTitle(member.role_title || "Committee Member");
    setEditJoinDate(member.join_date ? member.join_date.slice(0, 10) : "");
    setEditStatus(member.status);
  };

  const handleSaveMember = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingMember || isSavingMember) return;
    setIsSavingMember(true);
    try {
      const nextCommitteeId = editCommitteeId || null;
      const result = await updateMember(editingMember.id, {
        committee_id: nextCommitteeId,
        role_title: editRoleTitle.trim() || null,
        join_date: editJoinDate || null,
        status: editStatus,
      });

      if (result.error) {
        toast({
          variant: "error",
          title: "Couldn't update member",
          description: result.error.message,
        });
        return;
      }

      // Keep linked profile org fields synchronized if present
      if (editingMember.profile_link) {
        await updateProfileAsStaff(editingMember.profile_link, {
          committee_id: nextCommitteeId,
          position_title: editRoleTitle.trim() || null,
          member_since: editJoinDate || null,
        });
      }

      const matchedCommittee =
        committees.find((c) => c.id === nextCommitteeId) ?? null;

      setMembers((prev) =>
        prev.map((m) =>
          m.id === editingMember.id
            ? {
                ...m,
                ...result.data,
                committees: matchedCommittee
                  ? { id: matchedCommittee.id, name: matchedCommittee.name }
                  : null,
              }
            : m
        )
      );

      toast({
        variant: "success",
        title: "Member updated",
        description: `${editingMember.full_name}'s record has been saved.`,
      });
      setEditingMember(null);
      router.refresh();
    } finally {
      setIsSavingMember(false);
    }
  };

  const handleCreateMember = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberEmail.trim() || isCreatingMember) {
      return;
    }

    setIsCreatingMember(true);
    try {
      const result = await createMember({
        full_name: newMemberName.trim(),
        email: newMemberEmail.trim(),
        phone: newMemberPhone.trim() || null,
        committee_id: newMemberCommitteeId || null,
        role_title: newMemberRoleTitle.trim() || "Committee Member",
        join_date: newMemberJoinDate || null,
        status: "active",
      });

      if (result.error) {
        toast({
          variant: "error",
          title: "Couldn't add member",
          description: result.error.message,
        });
        return;
      }

      const matchedCommittee =
        committees.find((c) => c.id === result.data.committee_id) ?? null;

      setMembers((prev) => [
        {
          ...result.data,
          committees: matchedCommittee
            ? { id: matchedCommittee.id, name: matchedCommittee.name }
            : null,
        },
        ...prev,
      ]);
      setAddMemberOpen(false);
      setNewMemberName("");
      setNewMemberEmail("");
      setNewMemberPhone("");
      toast({
        variant: "success",
        title: "Member added",
        description: `${result.data.full_name} was added to the member directory.`,
      });
      router.refresh();
    } finally {
      setIsCreatingMember(false);
    }
  };

  const handleDeleteMember = async () => {
    if (!pendingDeleteMember || isDeletingMember) return;
    setIsDeletingMember(true);
    try {
      const result = await deleteMember(pendingDeleteMember.id);
      if (result.error) {
        toast({
          variant: "error",
          title: "Couldn't remove member",
          description: result.error.message,
        });
        return;
      }

      setMembers((prev) => prev.filter((m) => m.id !== pendingDeleteMember.id));
      if (editingMember?.id === pendingDeleteMember.id) {
        setEditingMember(null);
      }
      toast({
        variant: "success",
        title: "Member removed",
        description: `${pendingDeleteMember.full_name} was removed from the directory.`,
      });
      setPendingDeleteMember(null);
      router.refresh();
    } finally {
      setIsDeletingMember(false);
    }
  };

  // ── Announcement handlers ────────────────────────────────────────────────
  const openNewAnnouncement = () => {
    setEditingAnnouncement(null);
    setAnnAudience("all");
    setAnnCommitteeId(committees[0]?.id ?? "");
    setAnnMemberId(members[0]?.id ?? "");
    setAnnTitle("");
    setAnnBody("");
    setAnnouncementMode("compose");
  };

  const openEditAnnouncement = (ann: AnnouncementWithMeta) => {
    setEditingAnnouncement(ann);
    setAnnAudience(ann.audience);
    setAnnCommitteeId(ann.committee_id ?? committees[0]?.id ?? "");
    setAnnTitle(ann.title);
    setAnnBody(ann.body);
    setAnnouncementMode("compose");
  };

  const handleSaveAnnouncement = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim() || isSavingAnn) return;

    if (annAudience === "committee" && !annCommitteeId) {
      toast({
        variant: "error",
        title: "Choose a committee",
        description: "Select which committee should see this announcement.",
      });
      return;
    }

    if (
      annAudience === "selected_members" &&
      !editingAnnouncement &&
      !annMemberId
    ) {
      toast({
        variant: "error",
        title: "Choose a member",
        description: "Select which member should receive this announcement.",
      });
      return;
    }

    setIsSavingAnn(true);
    try {
      if (editingAnnouncement) {
        const result = await updateAnnouncement(editingAnnouncement.id, {
          title: annTitle.trim(),
          body: annBody.trim(),
          audience: annAudience,
          committee_id: annAudience === "committee" ? annCommitteeId : null,
        });
        if (result.error) {
          toast({
            variant: "error",
            title: "Couldn't update announcement",
            description: result.error.message,
          });
          return;
        }
        const matchedCommittee =
          annAudience === "committee"
            ? committees.find((c) => c.id === annCommitteeId) ?? null
            : null;
        setAnnouncements((prev) =>
          prev.map((item) =>
            item.id === editingAnnouncement.id
              ? {
                  ...item,
                  ...result.data,
                  committees: matchedCommittee
                    ? { id: matchedCommittee.id, name: matchedCommittee.name }
                    : null,
                }
              : item
          )
        );
        toast({
          variant: "success",
          title: "Announcement updated",
          description: result.data.title,
        });
      } else {
        const result = await createAnnouncement({
          title: annTitle.trim(),
          body: annBody.trim(),
          audience: annAudience,
          committee_id: annAudience === "committee" ? annCommitteeId : null,
          published_at: new Date().toISOString(),
          recipientMemberIds:
            annAudience === "selected_members" && annMemberId
              ? [annMemberId]
              : undefined,
        });

        if (result.error) {
          toast({
            variant: "error",
            title: "Couldn't publish announcement",
            description: result.error.message,
          });
          return;
        }

        const matchedCommittee =
          annAudience === "committee"
            ? committees.find((c) => c.id === annCommitteeId) ?? null
            : null;

        setAnnouncements((prev) => [
          {
            ...result.data,
            committees: matchedCommittee
              ? { id: matchedCommittee.id, name: matchedCommittee.name }
              : null,
            creator: null,
          },
          ...prev,
        ]);
        toast({
          variant: "success",
          title: "Announcement published",
          description: result.data.title,
        });
      }

      setAnnouncementMode("list");
      setEditingAnnouncement(null);
      router.refresh();
    } finally {
      setIsSavingAnn(false);
    }
  };

  const handleDeleteAnnouncement = async () => {
    if (!pendingDeleteAnn || isDeletingAnn) return;
    setIsDeletingAnn(true);
    try {
      const result = await deleteAnnouncement(pendingDeleteAnn.id);
      if (result.error) {
        toast({
          variant: "error",
          title: "Couldn't delete announcement",
          description: result.error.message,
        });
        return;
      }
      setAnnouncements((prev) =>
        prev.filter((a) => a.id !== pendingDeleteAnn.id)
      );
      toast({
        variant: "success",
        title: "Announcement deleted",
        description: pendingDeleteAnn.title,
      });
      setPendingDeleteAnn(null);
      router.refresh();
    } finally {
      setIsDeletingAnn(false);
    }
  };

  // ── Notification broadcast handler ───────────────────────────────────────
  const handleSendNotification = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifBody.trim() || isSendingNotif) return;

    if (notifAudience === "event_registrants" && !notifEventId) {
      toast({
        variant: "error",
        title: "Select an event",
        description: "Choose an event to target its registrants.",
      });
      return;
    }
    if (notifAudience === "committee" && !notifCommitteeId) {
      toast({
        variant: "error",
        title: "Select a committee",
        description: "Choose a committee to target its members.",
      });
      return;
    }
    if (notifAudience === "individual" && !notifUserId) {
      toast({
        variant: "error",
        title: "Select a user account",
        description: "Choose the account that should receive this message.",
      });
      return;
    }

    setIsSendingNotif(true);
    try {
      const result = await sendNotification({
        title: notifTitle.trim(),
        body: notifBody.trim(),
        audience: notifAudience,
        eventId:
          notifAudience === "event_registrants" ? notifEventId : undefined,
        committeeId:
          notifAudience === "committee" ? notifCommitteeId : undefined,
        userIds: notifAudience === "individual" ? [notifUserId] : undefined,
        targetUrl: notifTargetUrl.trim() || undefined,
      });

      if (result.error) {
        toast({
          variant: "error",
          title: "Couldn't send notification",
          description: result.error.message,
        });
        return;
      }

      setRecentNotifications((prev) => [
        {
          id: `local-${Date.now()}`,
          title: notifTitle.trim(),
          body: notifBody.trim(),
          target_url: notifTargetUrl.trim() || null,
          created_by: null,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      setNotifTitle("");
      setNotifBody("");
      setNotifTargetUrl("");
      toast({
        variant: "success",
        title: "Notification sent",
        description: `Delivered to ${result.data} recipient${result.data === 1 ? "" : "s"}.`,
      });
      router.refresh();
    } finally {
      setIsSendingNotif(false);
    }
  };

  // Dynamic recipient preview text for Broadcast Notifications
  const notifRecipientSummary = useMemo(() => {
    if (notifAudience === "event_registrants") {
      const ev = events.find((item) => item.id === notifEventId);
      return {
        title: `Recipients: ${ev?.title ?? "Selected event"} registrants`,
        detail: "The notification goes only to people registered for this event.",
      };
    }
    if (notifAudience === "committee") {
      const comm = committees.find((item) => item.id === notifCommitteeId);
      return {
        title: `Recipients: ${comm?.name ?? "Selected"} committee`,
        detail: "The notification goes only to members of this committee.",
      };
    }
    if (notifAudience === "individual") {
      const prof = profiles.find((item) => item.id === notifUserId);
      return {
        title: `Recipient: ${prof?.full_name ?? "Selected account"}`,
        detail: "Sent privately to this single user's in-app inbox.",
      };
    }
    if (notifAudience === "all_members") {
      return {
        title: "Recipients: All branch members",
        detail: "Sent to every accepted IEEE SVU branch member and staff account.",
      };
    }
    return {
      title: "Recipients: All signed-in accounts",
      detail: "Broadcast to every registered user account on the platform.",
    };
  }, [
    committees,
    events,
    notifAudience,
    notifCommitteeId,
    notifEventId,
    notifUserId,
    profiles,
  ]);

  const annRecipientSummary = useMemo(() => {
    if (annAudience === "all") {
      return {
        title: "Recipients: All branch members",
        detail: "Visible to every signed-in branch member and staff account.",
      };
    }
    if (annAudience === "committee") {
      const comm = committees.find((c) => c.id === annCommitteeId);
      return {
        title: `Recipients: ${comm?.name ?? "Selected"} committee`,
        detail: "Only members of this committee can see the announcement.",
      };
    }
    const mem = members.find((m) => m.id === annMemberId);
    return {
      title: `Recipient: ${mem?.full_name ?? "Selected member"}`,
      detail: "Only the selected member can see this announcement.",
    };
  }, [annAudience, annCommitteeId, annMemberId, committees, members]);

  // ── Editing Member Sub-view (matches Figma 2:10033) ──────────────────────
  if (activeTab === "members" && editingMember) {
    const firstName = editingMember.full_name.split(/\s+/)[0] || "this member";
    return (
      <>
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#e2e8f0] bg-white px-5 py-[13px]">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="mb-1 flex items-center gap-1.5 text-[12px] font-medium text-[#0917a9]"
            >
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="cursor-pointer hover:underline"
              >
                Team &amp; Comms
              </button>
              <span className="text-[#94a3b8]">/</span>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="cursor-pointer hover:underline"
              >
                Member directory
              </button>
              <span className="text-[#94a3b8]">/</span>
              <span className="font-semibold">{editingMember.full_name}</span>
            </nav>
            <h1 className="text-[26px] font-bold leading-tight text-[#010318] sm:text-[32px]">
              Edit member
            </h1>
            <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
              Update {firstName}&apos;s committee assignment, position title, and
              join date.
            </p>
          </div>
          <AdminBadge tone="success">Branch Member</AdminBadge>
        </header>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <AdminCard className="p-5">
            <h2 className="text-[18px] font-bold text-[#010318]">
              Membership details
            </h2>
            <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
              Update member information. Required fields are marked with an
              asterisk.
            </p>

            <form onSubmit={handleSaveMember} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="edit-member-committee"
                    className="block text-[13px] font-semibold text-[#010318]"
                  >
                    Committee *
                  </label>
                  <select
                    id="edit-member-committee"
                    value={editCommitteeId}
                    onChange={(e) => setEditCommitteeId(e.target.value)}
                    className="mt-1.5 h-[40px] w-full cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {committees.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] font-medium text-[#595959]">
                    Choose a branch committee
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="edit-member-title"
                    className="block text-[13px] font-semibold text-[#010318]"
                  >
                    Position title *
                  </label>
                  <input
                    id="edit-member-title"
                    list="position-title-options"
                    required
                    value={editRoleTitle}
                    onChange={(e) => setEditRoleTitle(e.target.value)}
                    placeholder="Committee Member"
                    className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
                  />
                  <datalist id="position-title-options">
                    {POSITION_OPTIONS.map((opt) => (
                      <option key={opt} value={opt} />
                    ))}
                  </datalist>
                  <p className="mt-1 text-[11px] font-medium text-[#595959]">
                    Shown on the member card
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="edit-member-join"
                    className="block text-[13px] font-semibold text-[#010318]"
                  >
                    Join date
                  </label>
                  <input
                    id="edit-member-join"
                    type="date"
                    value={editJoinDate}
                    onChange={(e) => setEditJoinDate(e.target.value)}
                    className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
                  />
                  <p className="mt-1 text-[11px] font-medium text-[#595959]">
                    Choose the membership start date
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="edit-member-status"
                    className="block text-[13px] font-semibold text-[#010318]"
                  >
                    Member status
                  </label>
                  <select
                    id="edit-member-status"
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as MemberStatus)
                    }
                    className="mt-1.5 h-[40px] w-full cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="interviewed">Interviewed</option>
                    <option value="pending_interview">Pending interview</option>
                    <option value="rejected">Inactive / Rejected</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e8f0] pt-4">
                <button
                  type="button"
                  onClick={() => setPendingDeleteMember(editingMember)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[13px] font-medium text-[#991b1b] hover:bg-[#fef2f2]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove member
                </button>
                <div className="flex items-center gap-2">
                  <AdminButton
                    variant="secondary"
                    onClick={() => setEditingMember(null)}
                  >
                    Cancel
                  </AdminButton>
                  <AdminButton
                    type="submit"
                    variant="primary"
                    disabled={isSavingMember}
                  >
                    {isSavingMember ? "Saving..." : "Save changes"}
                  </AdminButton>
                </div>
              </div>
            </form>
          </AdminCard>

          <div className="flex flex-col gap-4">
            <AdminCard className="p-4">
              <h2 className="text-[18px] font-bold text-[#010318]">
                {editingMember.full_name}
              </h2>
              <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                Current membership record
              </p>

              <div className="mt-3 divide-y divide-[#e2e8f0] rounded-[8px] border border-[#e2e8f0] text-[13px]">
                <div className="grid grid-cols-[105px_1fr] gap-2 px-3 py-2">
                  <span className="text-[#595959]">Committee</span>
                  <span className="font-medium text-[#010318]">
                    {editingMember.committees?.name ?? "Unassigned"}
                  </span>
                </div>
                <div className="grid grid-cols-[105px_1fr] gap-2 px-3 py-2">
                  <span className="text-[#595959]">Position</span>
                  <span className="font-medium text-[#010318]">
                    {editingMember.role_title ?? "Committee Member"}
                  </span>
                </div>
                <div className="grid grid-cols-[105px_1fr] gap-2 px-3 py-2">
                  <span className="text-[#595959]">Member since</span>
                  <span className="font-medium text-[#010318]">
                    {formatAdminDate(editingMember.join_date)}
                  </span>
                </div>
                <div className="grid grid-cols-[105px_1fr] gap-2 px-3 py-2">
                  <span className="text-[#595959]">Phone number</span>
                  <span className="font-medium text-[#010318]">
                    {editingMember.phone ?? "—"}
                  </span>
                </div>
              </div>
            </AdminCard>

            <AdminCard className="p-4">
              <h2 className="text-[16px] font-bold text-[#010318]">
                Account role
              </h2>
              <p className="mt-1 text-[13px] font-medium text-[#595959]">
                Saving changes here won&apos;t change {firstName}&apos;s account
                role. Only a Super Admin can change it.
              </p>
              <div className="mt-3">
                <AdminBadge tone="success">Branch Member</AdminBadge>
              </div>
            </AdminCard>
          </div>
        </div>

        <AdminConfirmDialog
          open={Boolean(pendingDeleteMember)}
          onClose={() => setPendingDeleteMember(null)}
          onConfirm={handleDeleteMember}
          title="Remove member"
          description={
            pendingDeleteMember
              ? `Remove ${pendingDeleteMember.full_name} from the branch member directory?`
              : ""
          }
          confirmLabel="Remove member"
          variant="danger"
          isLoading={isDeletingMember}
        />
      </>
    );
  }

  const headerCopy = {
    members: {
      title: "Team & Comms",
      subtitle: "Manage member records and communicate with the branch.",
    },
    announcements: {
      title: "Internal announcements",
      subtitle:
        announcementMode === "compose"
          ? "Create an announcement for a committee, a member, or the whole branch."
          : "Share updates with the branch, a committee, or an individual member.",
    },
    notifications: {
      title: "Broadcast notifications",
      subtitle: "Send an in-app message to the right recipients.",
    },
  }[activeTab];

  return (
    <>
      <AdminPageHeader
        title={headerCopy.title}
        subtitle={headerCopy.subtitle}
        role={role}
      />

      <AdminTabBar
        activeTab={activeTab}
        onChange={(id) => {
          setActiveTab(id as TeamTab);
          setAnnouncementMode("list");
        }}
        tabs={[
          { id: "members", label: "Members", count: members.length },
          {
            id: "announcements",
            label: "Announcements",
            count: announcements.length,
          },
          { id: "notifications", label: "Notifications" },
        ]}
      />

      {/* ── TAB 1: MEMBERS DIRECTORY ── */}
      {activeTab === "members" && (
        <AdminCard className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-bold text-[#010318]">
                Member directory
              </h2>
              <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                {filteredMembers.length} member
                {filteredMembers.length === 1 ? "" : "s"} across branch
                committees
              </p>
            </div>
            <AdminButton
              variant="primary"
              onClick={() => setAddMemberOpen(true)}
            >
              Add member
            </AdminButton>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={memberSearch}
                onChange={(e) => {
                  setMemberSearch(e.target.value);
                  setMemberPage(1);
                }}
                placeholder="Search by name or email"
                aria-label="Search members by name or email"
                className="h-[34px] w-64 rounded-[7px] border border-[#e2e8f0] bg-white pr-3 pl-9 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
            </div>

            <select
              aria-label="Filter members by committee"
              value={memberCommitteeFilter}
              onChange={(e) => {
                setMemberCommitteeFilter(e.target.value);
                setMemberPage(1);
              }}
              className="h-[34px] cursor-pointer rounded-[7px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#0917a9] focus-visible:border-[#0917a9] focus-visible:outline-none"
            >
              <option value="all">All committees</option>
              {committees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4">
            {filteredMembers.length === 0 ? (
              <AdminEmptyState
                title="No members found"
                description="Add a member manually or accept an applicant in Recruitment to populate the directory."
                action={
                  <AdminButton
                    variant="primary"
                    onClick={() => setAddMemberOpen(true)}
                  >
                    Add member
                  </AdminButton>
                }
              />
            ) : (
              <AdminTableContainer ariaLabel="Branch member directory">
                <table className="w-full min-w-[700px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="h-[38px] bg-[#f8fafc] text-[#595959]">
                      <th className="px-4 font-medium">Member</th>
                      <th className="px-3 font-medium">Committee</th>
                      <th className="px-3 font-medium">Position</th>
                      <th className="px-3 font-medium">Member since</th>
                      <th className="w-32 px-4 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {visibleMembers.map((member) => (
                      <tr
                        key={member.id}
                        className="h-[56px] bg-white transition-colors hover:bg-[#e7e9fe]/35"
                      >
                        <td className="px-4 py-2">
                          <p className="font-semibold text-[#010318]">
                            {member.full_name}
                          </p>
                          <p className="text-[12px] font-medium text-[#595959]">
                            {member.email}
                          </p>
                        </td>
                        <td className="px-3 font-medium text-[#010318]">
                          {member.committees?.name ?? "Unassigned"}
                        </td>
                        <td className="px-3 font-medium text-[#010318]">
                          {member.role_title ?? "Committee Member"}
                        </td>
                        <td className="px-3 font-medium text-[#010318] whitespace-nowrap">
                          {formatAdminDate(member.join_date ?? member.created_at)}
                        </td>
                        <td className="px-4 text-right">
                          <AdminButton
                            variant="secondary"
                            onClick={() => openEditMember(member)}
                          >
                            View record
                          </AdminButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </AdminTableContainer>
            )}
          </div>

          {filteredMembers.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[12px] font-medium text-[#595959]">
              <span>
                Showing {(safeMemberPage - 1) * memberPageSize + 1}–
                {Math.min(
                  safeMemberPage * memberPageSize,
                  filteredMembers.length
                )}{" "}
                of {filteredMembers.length} members
              </span>
              <div className="flex items-center gap-1.5">
                <AdminButton
                  variant="secondary"
                  disabled={safeMemberPage <= 1}
                  onClick={() => setMemberPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </AdminButton>
                <span className="inline-flex h-[34px] min-w-[34px] items-center justify-center rounded-[6px] bg-[#0917a9] px-2.5 text-[13px] font-semibold text-white">
                  {safeMemberPage}
                </span>
                <AdminButton
                  variant="secondary"
                  disabled={safeMemberPage >= totalMemberPages}
                  onClick={() =>
                    setMemberPage((p) => Math.min(totalMemberPages, p + 1))
                  }
                >
                  Next
                </AdminButton>
              </div>
            </div>
          )}
        </AdminCard>
      )}

      {/* ── TAB 2: INTERNAL ANNOUNCEMENTS ── */}
      {activeTab === "announcements" && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_302px]">
          {announcementMode === "list" ? (
            <AdminCard className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[18px] font-bold text-[#010318]">
                  Published announcements
                </h2>
                <AdminButton variant="primary" onClick={openNewAnnouncement}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  New announcement
                </AdminButton>
              </div>

              <div className="mt-4">
                {announcements.length === 0 ? (
                  <AdminEmptyState
                    title="No internal announcements yet"
                    description="Create an announcement for all branch members, a single committee, or an individual member."
                    action={
                      <AdminButton
                        variant="primary"
                        onClick={openNewAnnouncement}
                      >
                        New announcement
                      </AdminButton>
                    }
                  />
                ) : (
                  <AdminTableContainer ariaLabel="Internal announcements">
                    <table className="w-full min-w-[580px] border-collapse text-left text-[13px]">
                      <thead>
                        <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                          <th className="px-3 font-medium">Announcement</th>
                          <th className="w-44 px-3 font-medium">Audience</th>
                          <th className="w-32 px-3 font-medium">Published</th>
                          <th className="w-40 px-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e2e8f0]">
                        {announcements.map((ann) => (
                          <tr key={ann.id} className="bg-white">
                            <td className="px-3 py-3">
                              <p className="font-semibold text-[#010318]">
                                {ann.title}
                              </p>
                              <p className="mt-0.5 line-clamp-1 text-[12px] font-medium text-[#595959]">
                                {ann.body}
                              </p>
                            </td>
                            <td className="px-3 font-medium text-[#010318]">
                              {getAudienceLabel(ann)}
                            </td>
                            <td className="px-3 font-medium text-[#010318] whitespace-nowrap">
                              {formatAdminDate(
                                ann.published_at ?? ann.created_at
                              )}
                            </td>
                            <td className="px-3">
                              <div className="flex items-center gap-2">
                                <AdminButton
                                  variant="secondary"
                                  onClick={() => openEditAnnouncement(ann)}
                                >
                                  Edit
                                </AdminButton>
                                <AdminButton
                                  variant="danger"
                                  onClick={() => setPendingDeleteAnn(ann)}
                                >
                                  Delete
                                </AdminButton>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </AdminTableContainer>
                )}
              </div>
            </AdminCard>
          ) : (
            <AdminCard className="p-5">
              <h2 className="text-[18px] font-bold text-[#010318]">
                {editingAnnouncement ? "Edit announcement" : "New announcement"}
              </h2>

              <form onSubmit={handleSaveAnnouncement} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="ann-audience"
                      className="block text-[13px] font-semibold text-[#010318]"
                    >
                      Audience
                    </label>
                    <select
                      id="ann-audience"
                      value={annAudience}
                      onChange={(e) =>
                        setAnnAudience(e.target.value as AnnouncementAudience)
                      }
                      className="mt-1.5 h-[40px] w-full cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
                    >
                      <option value="all">All branch members</option>
                      <option value="committee">Committee</option>
                      <option value="selected_members">Individual member</option>
                    </select>
                  </div>

                  {annAudience === "committee" && (
                    <div>
                      <label
                        htmlFor="ann-committee"
                        className="block text-[13px] font-semibold text-[#010318]"
                      >
                        Committee
                      </label>
                      <select
                        id="ann-committee"
                        value={annCommitteeId}
                        onChange={(e) => setAnnCommitteeId(e.target.value)}
                        className="mt-1.5 h-[40px] w-full cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
                      >
                        {committees.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {annAudience === "selected_members" && !editingAnnouncement && (
                    <div>
                      <label
                        htmlFor="ann-member"
                        className="block text-[13px] font-semibold text-[#010318]"
                      >
                        Member
                      </label>
                      <select
                        id="ann-member"
                        value={annMemberId}
                        onChange={(e) => setAnnMemberId(e.target.value)}
                        className="mt-1.5 h-[40px] w-full cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
                      >
                        {members.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.full_name} ({m.email})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="rounded-[8px] bg-[#e7e9fe]/75 px-4 py-3">
                  <p className="text-[13px] font-semibold text-[#0917a9]">
                    {annRecipientSummary.title}
                  </p>
                  <p className="mt-0.5 text-[12px] font-medium text-[#595959]">
                    {annRecipientSummary.detail}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="ann-title"
                    className="block text-[13px] font-semibold text-[#010318]"
                  >
                    Title
                  </label>
                  <input
                    id="ann-title"
                    type="text"
                    required
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="Digital Products project check-in"
                    className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ann-body"
                    className="block text-[13px] font-semibold text-[#010318]"
                  >
                    Message
                  </label>
                  <textarea
                    id="ann-body"
                    required
                    rows={4}
                    value={annBody}
                    onChange={(e) => setAnnBody(e.target.value)}
                    placeholder="Please update your project notes before our next committee check-in."
                    className="mt-1.5 w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2.5 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <AdminButton
                    variant="secondary"
                    onClick={() => {
                      setAnnouncementMode("list");
                      setEditingAnnouncement(null);
                    }}
                  >
                    Cancel
                  </AdminButton>
                  <AdminButton
                    type="submit"
                    variant="primary"
                    disabled={
                      isSavingAnn || !annTitle.trim() || !annBody.trim()
                    }
                  >
                    {isSavingAnn
                      ? "Saving..."
                      : editingAnnouncement
                        ? "Save changes"
                        : "Publish announcement"}
                  </AdminButton>
                </div>
              </form>
            </AdminCard>
          )}

          {/* Right helper card: Choose an audience */}
          <AdminCard className="h-fit p-4">
            <h2 className="text-[16px] font-bold text-[#010318]">
              Choose an audience
            </h2>
            <div className="mt-3 space-y-2.5 text-[13px]">
              {[
                {
                  id: "all" as const,
                  title: "All branch members",
                  desc: "Visible to signed-in branch members and above.",
                },
                {
                  id: "committee" as const,
                  title: "A committee",
                  desc: "Only the selected committee sees it.",
                },
                {
                  id: "selected_members" as const,
                  title: "An individual",
                  desc: "Only the selected member sees it.",
                },
              ].map((opt) => {
                const highlighted =
                  announcementMode === "compose" && annAudience === opt.id;
                return (
                  <div
                    key={opt.id}
                    className={`rounded-[8px] px-3 py-2.5 ${
                      highlighted ? "bg-[#e7e9fe]" : "bg-[#f8fafc]"
                    }`}
                  >
                    <p className="font-semibold text-[#010318]">{opt.title}</p>
                    <p className="mt-0.5 text-[12px] font-medium text-[#595959]">
                      {opt.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </AdminCard>
        </div>
      )}

      {/* ── TAB 3: BROADCAST NOTIFICATIONS ── */}
      {activeTab === "notifications" && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_302px]">
          <div className="flex flex-col gap-4">
            <AdminCard className="p-5">
              <h2 className="text-[18px] font-bold text-[#010318]">
                New broadcast
              </h2>

              <form
                onSubmit={handleSendNotification}
                className="mt-4 space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="notif-audience"
                      className="block text-[13px] font-semibold text-[#010318]"
                    >
                      Audience
                    </label>
                    <select
                      id="notif-audience"
                      value={notifAudience}
                      onChange={(e) =>
                        setNotifAudience(e.target.value as NotificationAudience)
                      }
                      className="mt-1.5 h-[40px] w-full cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
                    >
                      <option value="event_registrants">Event registrants</option>
                      <option value="committee">Committee</option>
                      <option value="individual">Individual</option>
                      <option value="all_members">All branch members</option>
                      <option value="all_users">All users</option>
                    </select>
                    <p className="mt-1 text-[11px] font-medium text-[#595959]">
                      Choose who receives the notification.
                    </p>
                  </div>

                  {notifAudience === "event_registrants" && (
                    <div>
                      <label
                        htmlFor="notif-event"
                        className="block text-[13px] font-semibold text-[#010318]"
                      >
                        Event{" "}
                        <span className="font-normal text-[#595959]">
                          Required
                        </span>
                      </label>
                      <select
                        id="notif-event"
                        value={notifEventId}
                        onChange={(e) => setNotifEventId(e.target.value)}
                        className="mt-1.5 h-[40px] w-full cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
                      >
                        {events.map((ev) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.title}
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 text-[11px] font-medium text-[#595959]">
                        Required only when targeting event registrants.
                      </p>
                    </div>
                  )}

                  {notifAudience === "committee" && (
                    <div>
                      <label
                        htmlFor="notif-committee"
                        className="block text-[13px] font-semibold text-[#010318]"
                      >
                        Committee{" "}
                        <span className="font-normal text-[#595959]">
                          Required
                        </span>
                      </label>
                      <select
                        id="notif-committee"
                        value={notifCommitteeId}
                        onChange={(e) => setNotifCommitteeId(e.target.value)}
                        className="mt-1.5 h-[40px] w-full cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
                      >
                        {committees.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {notifAudience === "individual" && (
                    <div>
                      <label
                        htmlFor="notif-user"
                        className="block text-[13px] font-semibold text-[#010318]"
                      >
                        Account{" "}
                        <span className="font-normal text-[#595959]">
                          Required
                        </span>
                      </label>
                      <select
                        id="notif-user"
                        value={notifUserId}
                        onChange={(e) => setNotifUserId(e.target.value)}
                        className="mt-1.5 h-[40px] w-full cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
                      >
                        {profiles.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.full_name} ({p.email})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="rounded-[8px] bg-[#e7e9fe]/75 px-4 py-3">
                  <p className="text-[13px] font-semibold text-[#0917a9]">
                    {notifRecipientSummary.title}
                  </p>
                  <p className="mt-0.5 text-[12px] font-medium text-[#595959]">
                    {notifRecipientSummary.detail}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="notif-title"
                    className="block text-[13px] font-semibold text-[#010318]"
                  >
                    Title
                  </label>
                  <input
                    id="notif-title"
                    type="text"
                    required
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    placeholder="Robotics Lab check-in opens at 9:30 AM"
                    className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="notif-body"
                    className="block text-[13px] font-semibold text-[#010318]"
                  >
                    Message
                  </label>
                  <textarea
                    id="notif-body"
                    required
                    rows={3}
                    value={notifBody}
                    onChange={(e) => setNotifBody(e.target.value)}
                    placeholder="Bring your student ID and arrive 15 minutes early."
                    className="mt-1.5 w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2.5 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="notif-url"
                    className="block text-[13px] font-semibold text-[#010318]"
                  >
                    Link URL{" "}
                    <span className="font-normal text-[#595959]">Optional</span>
                  </label>
                  <input
                    id="notif-url"
                    type="text"
                    value={notifTargetUrl}
                    onChange={(e) => setNotifTargetUrl(e.target.value)}
                    placeholder="/events"
                    className="mt-1.5 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <AdminButton
                    variant="secondary"
                    onClick={() => {
                      setNotifTitle("");
                      setNotifBody("");
                      setNotifTargetUrl("");
                    }}
                  >
                    Cancel
                  </AdminButton>
                  <AdminButton
                    type="submit"
                    variant="primary"
                    disabled={
                      isSendingNotif || !notifTitle.trim() || !notifBody.trim()
                    }
                  >
                    {isSendingNotif ? "Sending..." : "Send notification"}
                  </AdminButton>
                </div>
              </form>
            </AdminCard>

            {/* Recent notifications log */}
            <AdminCard className="p-5">
              <h2 className="text-[16px] font-bold text-[#010318]">
                Recent broadcasts
              </h2>
              <div className="mt-3">
                {recentNotifications.length === 0 ? (
                  <p className="text-[13px] font-medium text-[#595959]">
                    Sent notifications will appear here for reference.
                  </p>
                ) : (
                  <AdminTableContainer ariaLabel="Recent sent notifications">
                    <table className="w-full border-collapse text-left text-[13px]">
                      <thead>
                        <tr className="h-[34px] bg-[#f8fafc] text-[#595959]">
                          <th className="px-3 font-medium">Message</th>
                          <th className="w-32 px-3 font-medium">Sent</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e2e8f0]">
                        {recentNotifications.slice(0, 8).map((n) => (
                          <tr key={n.id} className="bg-white">
                            <td className="px-3 py-2.5">
                              <p className="font-semibold text-[#010318]">
                                {n.title}
                              </p>
                              {n.body && (
                                <p className="mt-0.5 line-clamp-1 text-[12px] text-[#595959]">
                                  {n.body}
                                </p>
                              )}
                            </td>
                            <td className="px-3 text-[12px] font-medium text-[#595959] whitespace-nowrap">
                              {formatAdminDate(n.created_at)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </AdminTableContainer>
                )}
              </div>
            </AdminCard>
          </div>

          {/* Right helper card: Audience options */}
          <AdminCard className="h-fit p-4">
            <h2 className="text-[16px] font-bold text-[#010318]">
              Audience options
            </h2>
            <div className="mt-3 space-y-2.5 text-[13px]">
              {[
                {
                  id: "individual" as const,
                  title: "Individual",
                  desc: "Select one account.",
                },
                {
                  id: "committee" as const,
                  title: "Committee",
                  desc: "Select one branch committee.",
                },
                {
                  id: "event_registrants" as const,
                  title: "Event registrants",
                  desc: "Choose an event to reach its registrants.",
                },
                {
                  id: "all_members" as const,
                  title: "All branch members",
                  desc: "Send to accepted branch members.",
                },
                {
                  id: "all_users" as const,
                  title: "All users",
                  desc: "Send to every signed-in account.",
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setNotifAudience(opt.id)}
                  className={`block w-full cursor-pointer rounded-[8px] px-3 py-2.5 text-left transition-colors ${
                    notifAudience === opt.id
                      ? "bg-[#e7e9fe]"
                      : "bg-[#f8fafc] hover:bg-[#f1f5f9]"
                  }`}
                >
                  <p className="font-semibold text-[#010318]">{opt.title}</p>
                  <p className="mt-0.5 text-[12px] font-medium text-[#595959]">
                    {opt.desc}
                  </p>
                </button>
              ))}
            </div>
          </AdminCard>
        </div>
      )}

      {/* Add Member Modal */}
      <AdminModal
        open={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        title="Add branch member"
        description="Create a new member record in the branch directory."
        footer={
          <>
            <AdminButton
              variant="secondary"
              onClick={() => setAddMemberOpen(false)}
              disabled={isCreatingMember}
            >
              Cancel
            </AdminButton>
            <AdminButton
              type="submit"
              form="add-member-form"
              variant="primary"
              disabled={isCreatingMember}
            >
              {isCreatingMember ? "Adding..." : "Add member"}
            </AdminButton>
          </>
        }
      >
        <form
          id="add-member-form"
          onSubmit={handleCreateMember}
          className="space-y-3.5"
        >
          <div>
            <label
              htmlFor="new-member-name"
              className="block text-[13px] font-semibold text-[#010318]"
            >
              Full name *
            </label>
            <input
              id="new-member-name"
              type="text"
              required
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              placeholder="Hana Mahmoud"
              className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-member-email"
                className="block text-[13px] font-semibold text-[#010318]"
              >
                Email *
              </label>
              <input
                id="new-member-email"
                type="email"
                required
                value={newMemberEmail}
                onChange={(e) => setNewMemberEmail(e.target.value)}
                placeholder="member@svu.edu.eg"
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="new-member-phone"
                className="block text-[13px] font-semibold text-[#010318]"
              >
                Phone
              </label>
              <input
                id="new-member-phone"
                type="tel"
                value={newMemberPhone}
                onChange={(e) => setNewMemberPhone(e.target.value)}
                placeholder="+20 100 000 0000"
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-member-committee"
                className="block text-[13px] font-semibold text-[#010318]"
              >
                Committee
              </label>
              <select
                id="new-member-committee"
                value={newMemberCommitteeId}
                onChange={(e) => setNewMemberCommitteeId(e.target.value)}
                className="mt-1 h-[38px] w-full cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
              >
                <option value="">Unassigned</option>
                {committees.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="new-member-role"
                className="block text-[13px] font-semibold text-[#010318]"
              >
                Position title
              </label>
              <input
                id="new-member-role"
                type="text"
                value={newMemberRoleTitle}
                onChange={(e) => setNewMemberRoleTitle(e.target.value)}
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="new-member-join"
              className="block text-[13px] font-semibold text-[#010318]"
            >
              Join date
            </label>
            <input
              id="new-member-join"
              type="date"
              value={newMemberJoinDate}
              onChange={(e) => setNewMemberJoinDate(e.target.value)}
              className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
            />
          </div>
        </form>
      </AdminModal>

      {/* Delete Announcement Confirm */}
      <AdminConfirmDialog
        open={Boolean(pendingDeleteAnn)}
        onClose={() => setPendingDeleteAnn(null)}
        onConfirm={handleDeleteAnnouncement}
        title="Delete announcement"
        description={
          pendingDeleteAnn
            ? `Permanently delete "${pendingDeleteAnn.title}"? Members will no longer see it in Member Hub.`
            : ""
        }
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeletingAnn}
      />
    </>
  );
}
