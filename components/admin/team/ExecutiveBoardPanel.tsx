"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Plus, Trash2, Upload, UserCheck } from "lucide-react";
import {
  createBoardLeader,
  deleteBoardLeader,
  updateBoardLeader,
} from "@/services/about.service";
import { uploadSiteMedia } from "@/services/storage.service";
import { useToast } from "@/hooks/useToast";
import type {
  BoardLeader,
  BoardLeaderTier,
  BoardSlotKey,
} from "@/types/database.types";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminConfirmDialog,
  AdminModal,
  AdminSelect,
  AdminTableContainer,
} from "@/components/admin/ui/AdminPrimitives";
import AvatarCropperModal from "@/components/ui/AvatarCropperModal";

export const CANONICAL_OFFICER_SLOTS: Array<{
  slotKey: BoardSlotKey;
  label: string;
  tier: BoardLeaderTier;
  order: number;
  summary: string;
}> = [
  {
    slotKey: "chairman",
    label: "Chairman",
    tier: "chairman",
    order: 1,
    summary: "Branch Chairman — top of the Org Chart",
  },
  {
    slotKey: "vice_technical",
    label: "Vice Technical",
    tier: "executive",
    order: 2,
    summary: "Technical Operations & Engineering Committees",
  },
  {
    slotKey: "vice_non_technical",
    label: "Vice Non-Technical",
    tier: "executive",
    order: 3,
    summary: "Operations, Outreach & Non-Technical Committees",
  },
  {
    slotKey: "web_master",
    label: "Web Master",
    tier: "executive",
    order: 4,
    summary: "Digital Platform & Web Engineering",
  },
  {
    slotKey: "secretary",
    label: "Secretary",
    tier: "executive",
    order: 5,
    summary: "Governance, Documentation & Records",
  },
  {
    slotKey: "treasurer",
    label: "Treasurer",
    tier: "executive",
    order: 6,
    summary: "Finance, Budgets & Sponsorship Accounts",
  },
];

const SLOT_OPTIONS = [
  { value: "", label: "Custom Executive Officer" },
  ...CANONICAL_OFFICER_SLOTS.map((s) => ({ value: s.slotKey, label: s.label })),
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "OB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ExecutiveBoardPanel({
  initialLeaders,
  canEdit,
  onLeadersChange,
}: {
  initialLeaders: BoardLeader[];
  canEdit: boolean;
  onLeadersChange?: (leaders: BoardLeader[]) => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [leaders, setLeaders] = useState<BoardLeader[]>(initialLeaders);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BoardLeader | null>(null);

  const [fullName, setFullName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [slotKey, setSlotKey] = useState<string>("");
  const [tier, setTier] = useState<BoardLeaderTier>("executive");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [sortOrder, setSortOrder] = useState("1");
  const [isActive, setIsActive] = useState(true);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<BoardLeader | null>(null);

  const syncLeaders = (next: BoardLeader[]) => {
    setLeaders(next);
    onLeadersChange?.(next);
  };

  const sortedLeaders = useMemo(
    () =>
      [...leaders].sort(
        (a, b) => a.sort_order - b.sort_order || a.full_name.localeCompare(b.full_name)
      ),
    [leaders]
  );

  const openAssignSlot = (slot: (typeof CANONICAL_OFFICER_SLOTS)[number]) => {
    const existing = leaders.find((l) => l.slot_key === slot.slotKey) ?? null;
    if (existing) {
      openEditLeader(existing);
      return;
    }
    setEditing(null);
    setFullName("");
    setRoleTitle(slot.label);
    setSlotKey(slot.slotKey);
    setTier(slot.tier);
    setAvatarUrl("");
    setLinkedinUrl("");
    setSortOrder(String(slot.order));
    setIsActive(true);
    setModalOpen(true);
  };

  const openAddCustom = () => {
    setEditing(null);
    setFullName("");
    setRoleTitle("");
    setSlotKey("");
    setTier("executive");
    setAvatarUrl("");
    setLinkedinUrl("");
    setSortOrder(String(leaders.length + 1));
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditLeader = (leader: BoardLeader) => {
    setEditing(leader);
    setFullName(leader.full_name);
    setRoleTitle(leader.role_title);
    setSlotKey(leader.slot_key ?? "");
    setTier(leader.tier === "chairman" ? "chairman" : "executive");
    setAvatarUrl(leader.avatar_url ?? "");
    setLinkedinUrl(leader.linkedin_url ?? "");
    setSortOrder(String(leader.sort_order));
    setIsActive(leader.is_active);
    setModalOpen(true);
  };

  const handleSlotChange = (nextSlot: string) => {
    setSlotKey(nextSlot);
    const preset = CANONICAL_OFFICER_SLOTS.find((s) => s.slotKey === nextSlot);
    if (preset) {
      setTier(preset.tier);
      setSortOrder(String(preset.order));
      if (!roleTitle.trim() || CANONICAL_OFFICER_SLOTS.some((s) => s.label === roleTitle.trim())) {
        setRoleTitle(preset.label);
      }
    } else {
      setTier("executive");
    }
  };

  const handleAvatarUpload = async (file: File | null): Promise<boolean> => {
    if (!file || uploadingAvatar) return false;
    setUploadingAvatar(true);
    try {
      const res = await uploadSiteMedia("board", file);
      if (res.error) {
        toast({
          variant: "error",
          title: "Photo upload failed",
          description: res.error.message,
        });
        return false;
      }

      const nextUrl = res.data.publicUrl;
      setAvatarUrl(nextUrl);

      if (editing) {
        const saveRes = await updateBoardLeader(editing.id, {
          avatar_url: nextUrl,
        });
        if (saveRes.error) {
          toast({
            variant: "error",
            title: "Photo uploaded, couldn't save officer",
            description: saveRes.error.message,
          });
          return false;
        }
        setEditing(saveRes.data);
        syncLeaders(
          leaders.map((l) => (l.id === editing.id ? saveRes.data : l))
        );
        router.refresh();
        toast({
          variant: "success",
          title: "Officer photo saved",
          description: "Now live on the public About Us page.",
        });
        return true;
      }

      toast({
        variant: "success",
        title: "Officer photo uploaded",
        description: "Click Save Officer below to finish saving.",
      });
      return true;
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEdit || isSaving) return;

    if (!fullName.trim() || !roleTitle.trim()) {
      toast({
        variant: "error",
        title: "Name and Role Title are required",
      });
      return;
    }

    const rawLinkedin = linkedinUrl.trim();
    const cleanLinkedin =
      rawLinkedin && !/^https?:\/\//i.test(rawLinkedin)
        ? `https://${rawLinkedin}`
        : rawLinkedin;
    if (
      cleanLinkedin &&
      !/^https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+/i.test(cleanLinkedin)
    ) {
      toast({
        variant: "error",
        title: "Invalid LinkedIn URL",
        description: "Enter a valid LinkedIn URL (e.g. https://linkedin.com/in/...).",
      });
      return;
    }

    const resolvedSlot = (slotKey || null) as BoardSlotKey | null;
    const resolvedTier: BoardLeaderTier =
      resolvedSlot === "chairman" ? "chairman" : tier;
    const orderNum = Math.max(0, Number.parseInt(sortOrder, 10) || 0);

    setIsSaving(true);
    try {
      const payload = {
        full_name: fullName.trim(),
        role_title: roleTitle.trim(),
        tier: resolvedTier,
        slot_key: resolvedSlot,
        avatar_url: avatarUrl.trim() || null,
        linkedin_url: cleanLinkedin || null,
        sort_order: orderNum,
        is_active: isActive,
      };

      if (editing) {
        const res = await updateBoardLeader(editing.id, payload);
        if (res.error) {
          toast({
            variant: "error",
            title: "Couldn't update officer",
            description: res.error.message,
          });
          return;
        }
        syncLeaders(leaders.map((l) => (l.id === editing.id ? res.data : l)));
        toast({
          variant: "success",
          title: "Officer updated",
          description: `${res.data.full_name} (${res.data.role_title})`,
        });
      } else {
        const res = await createBoardLeader(payload);
        if (res.error) {
          toast({
            variant: "error",
            title: "Couldn't add officer",
            description: res.error.message,
          });
          return;
        }
        syncLeaders([...leaders, res.data]);
        toast({
          variant: "success",
          title: "Officer added",
          description: `${res.data.full_name} is now live on the About Us Org Chart.`,
        });
      }

      setModalOpen(false);
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (leader: BoardLeader) => {
    if (!canEdit || busyId) return;
    setBusyId(leader.id);
    try {
      const res = await updateBoardLeader(leader.id, {
        is_active: !leader.is_active,
      });
      if (res.error) {
        toast({
          variant: "error",
          title: "Update failed",
          description: res.error.message,
        });
        return;
      }
      syncLeaders(leaders.map((l) => (l.id === leader.id ? res.data : l)));
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || !canEdit || isSaving) return;
    setIsSaving(true);
    try {
      const res = await deleteBoardLeader(pendingDelete.id);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't remove officer",
          description: res.error.message,
        });
        return;
      }
      syncLeaders(leaders.filter((l) => l.id !== pendingDelete.id));
      toast({ variant: "success", title: "Officer removed" });
      setPendingDelete(null);
      setModalOpen(false);
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 6 Canonical Executive Board Seats */}
      <AdminCard className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-bold text-[#010318]">
              Executive Board &amp; Chairman
            </h2>
            <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
              Assign your Chairman and 5 Executive Officers with their photos.
              Updates appear immediately on the public{" "}
              <Link
                href="/about"
                target="_blank"
                className="inline-flex items-center gap-1 font-semibold text-[#0917a9] hover:underline"
              >
                About Us Org Chart
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
              .
            </p>
          </div>

          {canEdit && (
            <AdminButton variant="primary" onClick={openAddCustom}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Officer
            </AdminButton>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CANONICAL_OFFICER_SLOTS.map((slot) => {
            const assigned =
              leaders.find((l) => l.slot_key === slot.slotKey) ?? null;

            return (
              <div
                key={slot.slotKey}
                className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] p-4 transition-colors hover:border-[#cbd5e1]"
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#cbd5e1] bg-[#010318] text-xs font-bold text-white">
                    {assigned?.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={assigned.avatar_url}
                        alt={assigned.full_name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>
                        {assigned
                          ? getInitials(assigned.full_name)
                          : getInitials(slot.label)}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <AdminBadge
                        tone={slot.tier === "chairman" ? "primary" : "neutral"}
                      >
                        {slot.label}
                      </AdminBadge>
                      {assigned && !assigned.is_active && (
                        <AdminBadge tone="warning">Hidden</AdminBadge>
                      )}
                    </div>
                    <p className="mt-1.5 truncate text-[15px] font-bold text-[#010318]">
                      {assigned ? assigned.full_name : "Unassigned"}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-[12px] text-[#595959]">
                      {assigned ? assigned.role_title : slot.summary}
                    </p>
                  </div>
                </div>

                {canEdit && (
                  <div className="flex items-center gap-2">
                    <AdminButton
                      variant={assigned ? "secondary" : "primary"}
                      className="flex-1 justify-center"
                      onClick={() => openAssignSlot(slot)}
                    >
                      <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      {assigned ? "Edit Officer" : `Assign ${slot.label}`}
                    </AdminButton>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </AdminCard>

      {/* Full Officers Directory Table (including any extra custom officers) */}
      {sortedLeaders.length > 0 && (
        <AdminCard className="p-5">
          <h3 className="text-[16px] font-bold text-[#010318]">
            All Assigned Officers ({sortedLeaders.length})
          </h3>
          <div className="mt-3">
            <AdminTableContainer ariaLabel="Executive officers list">
              <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                    <th className="px-4 font-medium">Officer</th>
                    <th className="w-40 px-3 font-medium">Board Seat</th>
                    <th className="w-28 px-3 font-medium">Status</th>
                    {canEdit && <th className="w-56 px-4 font-medium">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2e8f0]">
                  {sortedLeaders.map((leader) => {
                    const slotLabel =
                      CANONICAL_OFFICER_SLOTS.find(
                        (s) => s.slotKey === leader.slot_key
                      )?.label ?? "Executive";
                    const busy = busyId === leader.id;

                    return (
                      <tr key={leader.id} className="bg-white">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#010318] text-[11px] font-bold text-white">
                              {leader.avatar_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={leader.avatar_url}
                                  alt={leader.full_name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                getInitials(leader.full_name)
                              )}
                            </div>
                            <div>
                              <p className="font-semibold text-[#010318]">
                                {leader.full_name}
                              </p>
                              <p className="text-[12px] text-[#595959]">
                                {leader.role_title}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3">
                          <AdminBadge
                            tone={
                              leader.tier === "chairman" ? "primary" : "neutral"
                            }
                          >
                            {slotLabel}
                          </AdminBadge>
                        </td>
                        <td className="px-3">
                          <AdminBadge
                            tone={leader.is_active ? "success" : "neutral"}
                          >
                            {leader.is_active ? "Visible" : "Hidden"}
                          </AdminBadge>
                        </td>
                        {canEdit && (
                          <td className="px-4">
                            <div className="flex items-center gap-2">
                              <AdminButton
                                variant="secondary"
                                onClick={() => openEditLeader(leader)}
                              >
                                Edit
                              </AdminButton>
                              <AdminButton
                                variant="secondary"
                                disabled={busy}
                                onClick={() => void handleToggleActive(leader)}
                              >
                                {leader.is_active ? "Hide" : "Show"}
                              </AdminButton>
                              <AdminButton
                                variant="danger"
                                onClick={() => setPendingDelete(leader)}
                              >
                                Delete
                              </AdminButton>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </AdminTableContainer>
          </div>
        </AdminCard>
      )}

      {/* Add / Edit Officer Modal */}
      <AdminModal
        open={modalOpen}
        onClose={() => !isSaving && setModalOpen(false)}
        title={editing ? `Edit ${editing.role_title}` : "Assign Executive Officer"}
        description="This officer appears on the About Us Organizational Architecture chart."
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            {editing ? (
              <button
                type="button"
                onClick={() => setPendingDelete(editing)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[13px] font-medium text-[#991b1b] hover:bg-[#fef2f2]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <AdminButton
                variant="secondary"
                disabled={isSaving}
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </AdminButton>
              <AdminButton
                type="submit"
                form="executive-officer-form"
                variant="primary"
                disabled={isSaving || uploadingAvatar}
              >
                {isSaving
                  ? "Saving..."
                  : editing
                    ? "Save Changes"
                    : "Save Officer"}
              </AdminButton>
            </div>
          </div>
        }
      >
        <form
          id="executive-officer-form"
          onSubmit={handleSave}
          className="space-y-4"
        >
          {/* Profile Photo Upload */}
          <div className="flex items-center gap-4 rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#cbd5e1] bg-[#010318] text-sm font-bold text-white">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={fullName || "Officer preview"}
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials(fullName || roleTitle || "OB")
              )}
            </div>
            <div className="flex-1 space-y-1.5">
              <p className="text-[13px] font-semibold text-[#010318]">
                Officer Profile Photo
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const picked = e.target.files?.[0] ?? null;
                    if (picked) setPendingCropFile(picked);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                />
                <AdminButton
                  type="button"
                  variant="secondary"
                  disabled={uploadingAvatar}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {uploadingAvatar ? "Uploading..." : "Upload Photo"}
                </AdminButton>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl("")}
                    className="cursor-pointer text-[12px] font-medium text-[#991b1b] hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="officer-slot"
                className="block text-[13px] font-semibold text-[#010318]"
              >
                Board Position
              </label>
              <AdminSelect
                id="officer-slot"
                size="md"
                value={slotKey}
                onValueChange={handleSlotChange}
                options={SLOT_OPTIONS}
                className="mt-1.5"
              />
            </div>

            <div>
              <label
                htmlFor="officer-role-title"
                className="block text-[13px] font-semibold text-[#010318]"
              >
                Display Title *
              </label>
              <input
                id="officer-role-title"
                type="text"
                required
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="e.g. Branch Chairman"
                className="mt-1.5 h-10 w-full rounded-[8px] border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#010318] outline-none focus:border-[#0917a9]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="officer-full-name"
              className="block text-[13px] font-semibold text-[#010318]"
            >
              Full Name *
            </label>
            <input
              id="officer-full-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Eng. Ahmed Mohamed"
              className="mt-1.5 h-10 w-full rounded-[8px] border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#010318] outline-none focus:border-[#0917a9]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="officer-linkedin"
                className="block text-[13px] font-semibold text-[#010318]"
              >
                LinkedIn URL (optional)
              </label>
              <input
                id="officer-linkedin"
                type="text"
                inputMode="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="mt-1.5 h-10 w-full rounded-[8px] border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#010318] outline-none focus:border-[#0917a9]"
              />
            </div>

            <div>
              <label
                htmlFor="officer-order"
                className="block text-[13px] font-semibold text-[#010318]"
              >
                Display Order
              </label>
              <input
                id="officer-order"
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-[8px] border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#010318] outline-none focus:border-[#0917a9]"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-[13px] font-medium text-[#010318]">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#0917a9]"
            />
            Visible on public About Us Org Chart
          </label>
        </form>
      </AdminModal>

      <AdminConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
        title="Remove officer?"
        description={`Remove ${pendingDelete?.full_name ?? "this officer"} from the Executive Board?`}
        confirmLabel="Remove"
        variant="danger"
        isLoading={isSaving}
      />

      <AvatarCropperModal
        file={pendingCropFile}
        tone="light"
        title="Crop Officer Portrait"
        onCancel={() => setPendingCropFile(null)}
        onConfirm={async (croppedFile) => {
          const saved = await handleAvatarUpload(croppedFile);
          if (saved) {
            setPendingCropFile(null);
          }
        }}
      />
    </div>
  );
}
