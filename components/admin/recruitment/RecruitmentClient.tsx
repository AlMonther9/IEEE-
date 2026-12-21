"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  MoreHorizontal,
  Search,
  X,
} from "lucide-react";
import type { ApplicationWithDetails } from "@/services/membership.service";
import { deleteApplication } from "@/services/membership.service";
import { useToast } from "@/hooks/useToast";
import type { AppRole, Committee } from "@/types/database.types";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminConfirmDialog,
  AdminEmptyState,
  AdminPageHeader,
  AdminTableContainer,
  type AdminBadgeTone,
} from "@/components/admin/ui/AdminPrimitives";

type StatusTab = "all" | "pending" | "interviewed" | "approved" | "rejected";
type DateFilter = "all" | "7d" | "30d" | "oldest";

export function formatShortAppId(id: string): string {
  return `APP-${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}

export function formatAdminDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function getRecruitmentStatusMeta(app: ApplicationWithDetails): {
  label: string;
  tone: AdminBadgeTone;
  bucket: Exclude<StatusTab, "all">;
} {
  switch (app.status) {
    case "active_member":
      return { label: "Approved", tone: "success", bucket: "approved" };
    case "rejected":
      return { label: "Rejected", tone: "danger", bucket: "rejected" };
    case "interviewed":
      return { label: "Interviewed", tone: "primary", bucket: "interviewed" };
    case "pending_interview":
    default:
      if (app.interview_at) {
        return { label: "Reviewing", tone: "primary", bucket: "pending" };
      }
      return { label: "Pending", tone: "warning", bucket: "pending" };
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return /[",\r\n]/.test(safe) ? `"${safe}"` : safe;
}

export function RecruitmentClient({
  role,
  initialApplications,
  committees,
}: {
  role: AppRole | null;
  initialApplications: ApplicationWithDetails[];
  committees: Committee[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [applications, setApplications] =
    useState<ApplicationWithDetails[]>(initialApplications);
  const [statusTab, setStatusTab] = useState<StatusTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [committeeFilter, setCommitteeFilter] = useState("all");
  const [universityFilter, setUniversityFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [statusDropdown, setStatusDropdown] = useState("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [pendingDelete, setPendingDelete] =
    useState<ApplicationWithDetails | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const universities = useMemo(() => {
    const set = new Set<string>();
    for (const app of applications) {
      const uni = app.applicant?.university?.trim();
      if (uni) set.add(uni);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [applications]);

  const counts = useMemo(() => {
    let pending = 0;
    let interviewed = 0;
    let approved = 0;
    let rejected = 0;

    for (const app of applications) {
      const meta = getRecruitmentStatusMeta(app);
      if (meta.bucket === "pending") pending += 1;
      else if (meta.bucket === "interviewed") interviewed += 1;
      else if (meta.bucket === "approved") approved += 1;
      else if (meta.bucket === "rejected") rejected += 1;
    }

    return {
      all: applications.length,
      pending,
      interviewed,
      approved,
      rejected,
    };
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();

    const list = applications.filter((app) => {
      const meta = getRecruitmentStatusMeta(app);
      if (statusTab !== "all" && meta.bucket !== statusTab) {
        return false;
      }
      if (statusDropdown !== "all") {
        if (statusDropdown === "reviewing") {
          if (!(app.status === "pending_interview" && app.interview_at)) {
            return false;
          }
        } else if (statusDropdown === "pending_only") {
          if (!(app.status === "pending_interview" && !app.interview_at)) {
            return false;
          }
        } else if (app.status !== statusDropdown) {
          return false;
        }
      }
      if (committeeFilter !== "all" && app.committee_id !== committeeFilter) {
        return false;
      }
      if (
        universityFilter !== "all" &&
        (app.applicant?.university?.trim() ?? "") !== universityFilter
      ) {
        return false;
      }
      if (dateFilter === "7d" || dateFilter === "30d") {
        const createdMs = new Date(app.created_at).getTime();
        const maxAgeMs =
          (dateFilter === "7d" ? 7 : 30) * 24 * 60 * 60 * 1000;
        if (Number.isNaN(createdMs) || now - createdMs > maxAgeMs) {
          return false;
        }
      }
      if (q) {
        const hay = [
          app.applicant?.full_name ?? "",
          app.applicant?.email ?? "",
          app.applicant?.phone ?? "",
          app.applicant?.university ?? "",
          app.committees?.name ?? "",
          formatShortAppId(app.id),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (dateFilter === "oldest") {
      return [...list].sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    }

    return list;
  }, [
    applications,
    committeeFilter,
    dateFilter,
    searchQuery,
    statusDropdown,
    statusTab,
    universityFilter,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredApplications.length / pageSize)
  );
  const currentPage = Math.min(page, totalPages);
  const paginatedApps = filteredApplications.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    committeeFilter !== "all" ||
    universityFilter !== "all" ||
    dateFilter !== "all" ||
    statusDropdown !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setCommitteeFilter("all");
    setUniversityFilter("all");
    setDateFilter("all");
    setStatusDropdown("all");
    setPage(1);
  };

  const allVisibleSelected =
    paginatedApps.length > 0 &&
    paginatedApps.every((app) => selectedIds.has(app.id));

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const app of paginatedApps) next.delete(app.id);
      } else {
        for (const app of paginatedApps) next.add(app.id);
      }
      return next;
    });
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExportCsv = () => {
    const rowsToExport =
      selectedIds.size > 0
        ? filteredApplications.filter((a) => selectedIds.has(a.id))
        : filteredApplications;

    if (rowsToExport.length === 0) {
      toast({
        variant: "info",
        title: "Nothing to export",
        description: "Adjust your filters so at least one applicant matches.",
      });
      return;
    }

    const headers = [
      "Application ID",
      "Applicant",
      "Email",
      "Phone",
      "University",
      "Faculty",
      "Committee",
      "Applied Date",
      "Status",
    ];

    const lines = [
      headers.join(","),
      ...rowsToExport.map((app) => {
        const meta = getRecruitmentStatusMeta(app);
        return [
          formatShortAppId(app.id),
          app.applicant?.full_name ?? "",
          app.applicant?.email ?? "",
          app.applicant?.phone ?? "",
          app.applicant?.university ?? "",
          app.applicant?.faculty ?? "",
          app.committees?.name ?? "",
          formatAdminDate(app.created_at),
          meta.label,
        ]
          .map(escapeCsvCell)
          .join(",");
      }),
    ];

    const blob = new Blob([lines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ieee-svu-applicants-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    toast({
      variant: "success",
      title: "Applicants exported",
      description: `Downloaded ${rowsToExport.length} record${rowsToExport.length === 1 ? "" : "s"} as CSV.`,
    });
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      const result = await deleteApplication(pendingDelete.id);
      if (result.error) {
        toast({
          variant: "error",
          title: "Couldn't delete application",
          description: result.error.message,
        });
        return;
      }

      setApplications((prev) =>
        prev.filter((item) => item.id !== pendingDelete.id)
      );
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(pendingDelete.id);
        return next;
      });
      toast({
        variant: "success",
        title: "Application deleted",
        description: `${pendingDelete.applicant?.full_name ?? "Applicant"}'s application has been removed.`,
      });
      setPendingDelete(null);
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  };

  const statusTabs: { id: StatusTab; label: string; count: number }[] = [
    { id: "all", label: "All Applicants", count: counts.all },
    { id: "pending", label: "Pending", count: counts.pending },
    { id: "interviewed", label: "Interviewed", count: counts.interviewed },
    { id: "approved", label: "Approved", count: counts.approved },
    { id: "rejected", label: "Rejected", count: counts.rejected },
  ];

  const startIdx =
    filteredApplications.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIdx = Math.min(
    currentPage * pageSize,
    filteredApplications.length
  );

  return (
    <>
      <AdminPageHeader
        title="Applications"
        subtitle="Review applications, arrange interviews, and record decisions."
        role={role}
      />

      {/* Workspace sub-tab bar matching Figma */}
      <div className="flex items-center gap-1.5 rounded-[12px] border border-[#e2e8f0] bg-white px-3 py-2">
        <span className="inline-flex items-center rounded-[7px] bg-[#e7e9fe] px-3 py-1.5 text-[13px] font-semibold text-[#0917a9]">
          Applicants
        </span>
      </div>

      {/* Main Applications table card */}
      <AdminCard className="overflow-hidden">
        {/* Status filter underline tabs */}
        <div
          role="tablist"
          aria-label="Filter applicants by status"
          className="flex flex-wrap items-center gap-5 border-b border-[#e2e8f0] px-5 pt-3"
        >
          {statusTabs.map((tab) => {
            const isActive = statusTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => {
                  setStatusTab(tab.id);
                  setPage(1);
                }}
                className={`relative cursor-pointer pb-3 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/50 ${
                  isActive
                    ? "font-semibold text-[#0917a9]"
                    : "text-[#595959] hover:text-[#010318]"
                }`}
              >
                <span>{tab.label}</span>{" "}
                <span
                  className={isActive ? "text-[#0917a9]" : "text-[#94a3b8]"}
                >
                  {tab.count}
                </span>
                {isActive && (
                  <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#0917a9]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Heading + Search + Export bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[18px] font-bold text-[#010318]">Applicants</h2>
            <AdminBadge tone="primary">
              {filteredApplications.length}
            </AdminBadge>
            {selectedIds.size > 0 && (
              <span className="text-[12px] font-medium text-[#595959]">
                ({selectedIds.size} selected)
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search applicants..."
                aria-label="Search applicants"
                className="h-[34px] w-56 rounded-[7px] border border-[#e2e8f0] bg-white pr-3 pl-9 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/20 sm:w-64"
              />
            </div>

            <AdminButton variant="secondary" onClick={handleExportCsv}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export
            </AdminButton>
          </div>
        </div>

        {/* Filter dropdown pills row */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#f1f5f9] px-5 py-3">
          <select
            aria-label="Filter by committee"
            value={committeeFilter}
            onChange={(e) => {
              setCommitteeFilter(e.target.value);
              setPage(1);
            }}
            className="h-[32px] cursor-pointer rounded-[7px] border border-[#e2e8f0] bg-white px-3 text-[12px] font-medium text-[#595959] focus-visible:border-[#0917a9] focus-visible:outline-none"
          >
            <option value="all">Committee: All</option>
            {committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by university"
            value={universityFilter}
            onChange={(e) => {
              setUniversityFilter(e.target.value);
              setPage(1);
            }}
            className="h-[32px] cursor-pointer rounded-[7px] border border-[#e2e8f0] bg-white px-3 text-[12px] font-medium text-[#595959] focus-visible:border-[#0917a9] focus-visible:outline-none"
          >
            <option value="all">University: All</option>
            {universities.map((uni) => (
              <option key={uni} value={uni}>
                {uni}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by application date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value as DateFilter);
              setPage(1);
            }}
            className="h-[32px] cursor-pointer rounded-[7px] border border-[#e2e8f0] bg-white px-3 text-[12px] font-medium text-[#595959] focus-visible:border-[#0917a9] focus-visible:outline-none"
          >
            <option value="all">Application Date: Newest</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="oldest">Oldest first</option>
          </select>

          <select
            aria-label="Filter by detailed status"
            value={statusDropdown}
            onChange={(e) => {
              setStatusDropdown(e.target.value);
              setPage(1);
            }}
            className="h-[32px] cursor-pointer rounded-[7px] border border-[#e2e8f0] bg-white px-3 text-[12px] font-medium text-[#595959] focus-visible:border-[#0917a9] focus-visible:outline-none"
          >
            <option value="all">Status: All</option>
            <option value="pending_only">Pending</option>
            <option value="reviewing">Reviewing (Scheduled)</option>
            <option value="interviewed">Interviewed</option>
            <option value="active_member">Approved (Active Member)</option>
            <option value="rejected">Rejected</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-[32px] cursor-pointer items-center gap-1 rounded-[7px] px-2.5 text-[12px] font-medium text-[#0917a9] hover:bg-[#e7e9fe]/60"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>

        {/* Applicants Table */}
        {filteredApplications.length === 0 ? (
          <div className="px-5 pb-6">
            <AdminEmptyState
              title="No matching applications"
              description={
                applications.length === 0
                  ? "Membership applications submitted via the Join Us page will appear here."
                  : "Try clearing one or more filters to view other applicants."
              }
              action={
                hasActiveFilters ? (
                  <AdminButton onClick={resetFilters}>Clear filters</AdminButton>
                ) : undefined
              }
            />
          </div>
        ) : (
          <AdminTableContainer
            ariaLabel="Membership applications directory"
            className="rounded-none border-x-0 border-b-0"
          >
            <table className="w-full min-w-[920px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="h-[40px] border-b border-[#e2e8f0] bg-[#f8fafc] text-[12px] font-medium text-[#595959]">
                  <th className="w-11 px-4">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      aria-label="Select all visible applicants"
                      className="h-4 w-4 cursor-pointer rounded border-[#cbd5e1] accent-[#0917a9]"
                    />
                  </th>
                  <th className="px-3 font-medium">Applicant</th>
                  <th className="px-3 font-medium">Email</th>
                  <th className="px-3 font-medium">Phone</th>
                  <th className="px-3 font-medium">University</th>
                  <th className="px-3 font-medium">Committee</th>
                  <th className="px-3 font-medium">Applied Date</th>
                  <th className="px-3 font-medium">Status</th>
                  <th className="w-24 px-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0]">
                {paginatedApps.map((app) => {
                  const fullName = app.applicant?.full_name ?? "Applicant";
                  const statusMeta = getRecruitmentStatusMeta(app);
                  const isMenuOpen = openMenuId === app.id;

                  return (
                    <tr
                      key={app.id}
                      className="h-[60px] bg-white transition-colors hover:bg-[#f8fafc]"
                    >
                      <td className="px-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(app.id)}
                          onChange={() => toggleSelectRow(app.id)}
                          aria-label={`Select ${fullName}`}
                          className="h-4 w-4 cursor-pointer rounded border-[#cbd5e1] accent-[#0917a9]"
                        />
                      </td>
                      <td className="px-3">
                        <Link
                          href={`/admin/recruitment/${app.id}`}
                          className="group inline-flex items-center gap-2.5 font-medium text-[#010318] hover:text-[#0917a9]"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e7e9fe] text-[11px] font-bold text-[#0917a9]">
                            {getInitials(fullName)}
                          </span>
                          <span className="truncate font-semibold group-hover:underline">
                            {fullName}
                          </span>
                        </Link>
                      </td>
                      <td className="px-3 text-[#595959]">
                        {app.applicant?.email ?? "—"}
                      </td>
                      <td className="px-3 text-[#595959]">
                        {app.applicant?.phone ?? "—"}
                      </td>
                      <td className="px-3 text-[#595959]">
                        {app.applicant?.university ?? "—"}
                      </td>
                      <td className="px-3 font-medium text-[#010318]">
                        {app.committees?.name ?? "—"}
                      </td>
                      <td className="px-3 text-[#595959] whitespace-nowrap">
                        {formatAdminDate(app.created_at)}
                      </td>
                      <td className="px-3">
                        <AdminBadge tone={statusMeta.tone}>
                          {statusMeta.label}
                        </AdminBadge>
                      </td>
                      <td className="relative px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId(isMenuOpen ? null : app.id)
                          }
                          aria-label={`Actions for ${fullName}`}
                          aria-expanded={isMenuOpen}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] text-[#595959] transition-colors hover:bg-[#e7e9fe] hover:text-[#0917a9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/40"
                        >
                          <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                        </button>

                        {isMenuOpen && (
                          <div
                            onMouseLeave={() => setOpenMenuId(null)}
                            className="absolute right-4 z-20 mt-1 w-44 rounded-[8px] border border-[#e2e8f0] bg-white py-1 text-left shadow-lg"
                          >
                            <Link
                              href={`/admin/recruitment/${app.id}`}
                              onClick={() => setOpenMenuId(null)}
                              className="block px-3 py-1.5 text-[13px] font-medium text-[#010318] hover:bg-[#f8fafc] hover:text-[#0917a9]"
                            >
                              Review application
                            </Link>
                            <Link
                              href={`/admin/recruitment/${app.id}?step=interview`}
                              onClick={() => setOpenMenuId(null)}
                              className="block px-3 py-1.5 text-[13px] font-medium text-[#010318] hover:bg-[#f8fafc] hover:text-[#0917a9]"
                            >
                              Schedule interview
                            </Link>
                            <Link
                              href={`/admin/recruitment/${app.id}?step=decision`}
                              onClick={() => setOpenMenuId(null)}
                              className="block px-3 py-1.5 text-[13px] font-medium text-[#010318] hover:bg-[#f8fafc] hover:text-[#0917a9]"
                            >
                              Record decision
                            </Link>
                            <div className="my-1 border-t border-[#e2e8f0]" />
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setPendingDelete(app);
                              }}
                              className="block w-full cursor-pointer px-3 py-1.5 text-left text-[13px] font-medium text-[#991b1b] hover:bg-[#fef2f2]"
                            >
                              Delete application
                            </button>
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

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e8f0] px-5 py-3.5 text-[12px] font-medium text-[#595959]">
          <span>
            Showing {startIdx}–{endIdx} of {filteredApplications.length}{" "}
            applicants
          </span>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5">
              <span>Rows per page:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="cursor-pointer rounded-[6px] border border-[#e2e8f0] bg-white px-2 py-1 text-[12px] text-[#010318]"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </label>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border border-[#e2e8f0] bg-white text-[#595959] hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-[6px] bg-[#0917a9] px-2 text-[12px] font-semibold text-white">
                {currentPage}
              </span>
              <span className="px-1 text-[#94a3b8]">/ {totalPages}</span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] border border-[#e2e8f0] bg-white text-[#595959] hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </AdminCard>

      <AdminConfirmDialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete application"
        description={
          pendingDelete
            ? `Permanently delete ${pendingDelete.applicant?.full_name ?? "this applicant"}'s application (${formatShortAppId(pendingDelete.id)})? This cannot be undone.`
            : ""
        }
        confirmLabel="Delete application"
        variant="danger"
        isLoading={isDeleting}
      />
    </>
  );
}
