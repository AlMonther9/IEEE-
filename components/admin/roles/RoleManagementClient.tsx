"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Search } from "lucide-react";
import type { ProfileWithCommittee } from "@/services/profiles.service";
import { setUserRole } from "@/services/profiles.service";
import { useToast } from "@/hooks/useToast";
import type { AppRole } from "@/types/database.types";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminModal,
  AdminPageHeader,
  AdminTableContainer,
  formatRoleLabel,
  getRoleBadgeTone,
} from "@/components/admin/ui/AdminPrimitives";

const ALL_ROLES: AppRole[] = ["user", "member", "hr", "admin", "super_admin"];

function describeRoleImpact(firstName: string, nextRole: AppRole): string {
  switch (nextRole) {
    case "super_admin":
      return `${firstName} gains full Admin permissions plus exclusive Role Management access. Your own Super Admin role stays locked.`;
    case "admin":
      return `${firstName} gains full website publishing, events creation, committees, sponsors, and email templates management alongside all HR / Staff tools.`;
    case "hr":
      return `${firstName} gets staff tools for recruitment, branch members, events check-in, certificates, and notifications, without public website publishing.`;
    case "member":
      return `${firstName} becomes a Branch Member with access to the Member Hub and internal announcements. Staff dashboard access is removed.`;
    case "user":
    default:
      return `${firstName} will have standard Registered User access only (events registration, profile, and certificates). Branch Member and Staff access are removed.`;
  }
}

export function RoleManagementClient({
  currentUserId,
  initialProfiles,
}: {
  currentUserId: string;
  initialProfiles: ProfileWithCommittee[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [profiles, setProfiles] =
    useState<ProfileWithCommittee[]>(initialProfiles);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  // Modal state (matches Figma 68:12535 Confirm role change)
  const [targetProfile, setTargetProfile] =
    useState<ProfileWithCommittee | null>(null);
  const [selectedNextRole, setSelectedNextRole] = useState<AppRole>("hr");
  const [isUpdating, setIsUpdating] = useState(false);

  // Explicit inline feedback banner (matches Figma 68:12672 & 68:12780)
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    title: string;
    message: string;
  } | null>(null);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...profiles]
      .filter((p) => {
        if (roleFilter !== "all" && p.role !== roleFilter) return false;
        if (q) {
          const hay = `${p.full_name} ${p.email} ${p.committees?.name ?? ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.id === currentUserId) return -1;
        if (b.id === currentUserId) return 1;
        return a.full_name.localeCompare(b.full_name);
      });
  }, [currentUserId, profiles, roleFilter, searchQuery]);

  const openChangeRoleModal = (profile: ProfileWithCommittee) => {
    setTargetProfile(profile);
    const defaultAlternative =
      ALL_ROLES.find((r) => r !== profile.role) ?? "member";
    setSelectedNextRole(defaultAlternative);
  };

  const handleConfirmChange = async () => {
    if (!targetProfile || isUpdating) return;
    if (selectedNextRole === targetProfile.role) {
      setTargetProfile(null);
      return;
    }

    setIsUpdating(true);
    setBanner(null);
    try {
      const res = await setUserRole(targetProfile.id, selectedNextRole);
      if (res.error) {
        setBanner({
          type: "error",
          title: "Role change failed",
          message: res.error.message,
        });
        toast({
          variant: "error",
          title: "Role change failed",
          description: res.error.message,
        });
        return;
      }

      setProfiles((prev) =>
        prev.map((p) =>
          p.id === targetProfile.id ? { ...p, role: selectedNextRole } : p
        )
      );
      setBanner({
        type: "success",
        title: "Role updated",
        message: `${targetProfile.full_name} is now ${formatRoleLabel(selectedNextRole)}.`,
      });
      toast({
        variant: "success",
        title: "Role updated",
        description: `${targetProfile.full_name} is now ${formatRoleLabel(selectedNextRole)}.`,
      });
      setTargetProfile(null);
      router.refresh();
    } finally {
      setIsUpdating(false);
    }
  };

  const targetFirstName =
    targetProfile?.full_name.split(/\s+/)[0] || "This user";

  return (
    <>
      <AdminPageHeader
        title="Role Management"
        subtitle="Change another user's access level. Your own role is protected."
        role="super_admin"
      />

      {banner && (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          className={`flex items-start justify-between gap-3 rounded-[10px] border px-4 py-3 text-[13px] ${
            banner.type === "success"
              ? "border-[#86efac] bg-[#e9f9ef] text-[#0f592a]"
              : "border-[#fca5a5] bg-[#fef2f2] text-[#991b1b]"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {banner.type === "success" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <div>
              <p className="font-semibold">{banner.title}</p>
              <p className="mt-0.5 font-medium opacity-90">{banner.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="cursor-pointer text-[12px] font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_302px]">
        {/* Left: User accounts card */}
        <AdminCard className="p-5">
          <h2 className="text-[20px] font-bold text-[#010318]">
            User accounts
          </h2>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for an account"
                aria-label="Search for an account"
                className="h-[34px] w-full rounded-[7px] border border-[#e2e8f0] bg-white pr-3 pl-9 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
            </div>

            <select
              aria-label="Filter accounts by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-[34px] cursor-pointer rounded-[7px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#0917a9] focus-visible:border-[#0917a9] focus-visible:outline-none"
            >
              <option value="all">All roles</option>
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {formatRoleLabel(r)}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4">
            {filteredProfiles.length === 0 ? (
              <AdminEmptyState
                title="No matching accounts"
                description="Try clearing the search query or role filter."
              />
            ) : (
              <AdminTableContainer ariaLabel="User accounts and roles">
                <table className="w-full min-w-[620px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                      <th className="px-4 font-medium">Account</th>
                      <th className="w-36 px-3 font-medium">Current role</th>
                      <th className="w-36 px-3 font-medium">Account scope</th>
                      <th className="w-36 px-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {filteredProfiles.map((profile) => {
                      const isSelf = profile.id === currentUserId;
                      return (
                        <tr key={profile.id} className="bg-white">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#010318]">
                              {profile.full_name}
                            </p>
                            <p className="mt-0.5 text-[12px] font-medium text-[#595959]">
                              {isSelf ? "Signed in as you" : profile.email}
                            </p>
                          </td>
                          <td className="px-3">
                            <AdminBadge tone={getRoleBadgeTone(profile.role)}>
                              {formatRoleLabel(profile.role)}
                            </AdminBadge>
                          </td>
                          <td className="px-3 font-medium text-[#010318]">
                            {isSelf ? "Current account" : "Other account"}
                          </td>
                          <td className="px-4">
                            {isSelf ? (
                              <AdminButton variant="muted" disabled>
                                Change role
                              </AdminButton>
                            ) : (
                              <AdminButton
                                variant="secondary"
                                onClick={() => openChangeRoleModal(profile)}
                              >
                                Change role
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
          </div>
        </AdminCard>

        {/* Right: Change role guidance card (matches Figma 68:12431) */}
        <AdminCard className="h-fit p-4">
          <h2 className="text-[16px] font-bold text-[#010318]">Change role</h2>
          <div className="mt-3 space-y-2.5 text-[13px]">
            <div className="rounded-[8px] bg-[#f8fafc] px-3 py-2.5">
              <p className="font-semibold text-[#010318]">Available roles</p>
              <p className="mt-0.5 text-[12px] font-medium text-[#595959]">
                Registered User, Branch Member, HR / Staff, Admin, and Super
                Admin.
              </p>
            </div>
            <div className="rounded-[8px] bg-[#f8fafc] px-3 py-2.5">
              <p className="font-semibold text-[#010318]">Self-change blocked</p>
              <p className="mt-0.5 text-[12px] font-medium text-[#595959]">
                You cannot change your own role.
              </p>
            </div>
            <div className="rounded-[8px] bg-[#f8fafc] px-3 py-2.5">
              <p className="font-semibold text-[#010318]">Confirm changes</p>
              <p className="mt-0.5 text-[12px] font-medium text-[#595959]">
                Review the new access level before saving.
              </p>
            </div>
          </div>
        </AdminCard>
      </div>

      {/* Confirm Role Change Modal (exact match to Figma 68:12535) */}
      <AdminModal
        open={Boolean(targetProfile)}
        onClose={() => setTargetProfile(null)}
        title="Confirm role change"
        description="Review what will change for this account before saving."
        maxWidthClass="max-w-lg"
        footer={
          <>
            <AdminButton
              variant="secondary"
              onClick={() => setTargetProfile(null)}
              disabled={isUpdating}
            >
              Cancel
            </AdminButton>
            <AdminButton
              variant="primary"
              disabled={
                isUpdating ||
                !targetProfile ||
                selectedNextRole === targetProfile.role
              }
              onClick={handleConfirmChange}
            >
              {isUpdating ? "Updating..." : "Change role"}
            </AdminButton>
          </>
        }
      >
        {targetProfile && (
          <div className="space-y-4">
            <p className="text-[11px] font-bold tracking-wider text-[#0917a9] uppercase">
              ACCESS CHANGE
            </p>

            <div className="divide-y divide-[#e2e8f0] rounded-[8px] border border-[#e2e8f0] text-[13px]">
              <div className="grid grid-cols-[120px_1fr] items-center gap-2 px-3.5 py-2.5">
                <span className="text-[#595959]">Account</span>
                <span className="font-bold text-[#010318]">
                  {targetProfile.full_name}
                </span>
              </div>
              <div className="grid grid-cols-[120px_1fr] items-center gap-2 px-3.5 py-2.5">
                <span className="text-[#595959]">Current role</span>
                <div>
                  <AdminBadge tone={getRoleBadgeTone(targetProfile.role)}>
                    {formatRoleLabel(targetProfile.role)}
                  </AdminBadge>
                </div>
              </div>
              <div className="grid grid-cols-[120px_1fr] items-center gap-2 px-3.5 py-2.5">
                <label htmlFor="modal-next-role" className="text-[#595959]">
                  New role
                </label>
                <select
                  id="modal-next-role"
                  value={selectedNextRole}
                  onChange={(e) =>
                    setSelectedNextRole(e.target.value as AppRole)
                  }
                  className="h-[36px] cursor-pointer rounded-[7px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-semibold text-[#0917a9] focus-visible:border-[#0917a9] focus-visible:outline-none"
                >
                  {ALL_ROLES.map((r) => (
                    <option
                      key={r}
                      value={r}
                      disabled={r === targetProfile.role}
                    >
                      {formatRoleLabel(r)}
                      {r === targetProfile.role ? " (current)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-[8px] bg-[#e7e9fe]/75 px-4 py-3">
              <p className="text-[13px] font-bold text-[#0917a9]">
                Access after this change
              </p>
              <p className="mt-1 text-[12px] font-medium leading-relaxed text-[#010318]">
                {describeRoleImpact(targetFirstName, selectedNextRole)}
              </p>
            </div>
          </div>
        )}
      </AdminModal>
    </>
  );
}
