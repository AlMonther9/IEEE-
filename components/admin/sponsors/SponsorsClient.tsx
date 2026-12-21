"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import type { SponsorApplicationWithReviewer } from "@/services/sponsors.service";
import {
  createPartner,
  createSponsor,
  deletePartner,
  deleteSponsor,
  deleteSponsorApplication,
  reviewSponsorApplication,
  updatePartner,
  updateSponsor,
} from "@/services/sponsors.service";
import {
  getSponsorApplicationFileSignedUrl,
  uploadSiteMedia,
} from "@/services/storage.service";
import { useToast } from "@/hooks/useToast";
import type {
  AppRole,
  Partner,
  Sponsor,
  SponsorApplicationStatus,
  SponsorTier,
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
  type AdminBadgeTone,
} from "@/components/admin/ui/AdminPrimitives";
import { formatAdminDate } from "@/components/admin/recruitment/RecruitmentClient";

type SponsorsTab = "all" | "sponsors" | "partners" | "applications";
type OrgKind = "sponsor" | "partner";

interface UnifiedOrg {
  kind: OrgKind;
  id: string;
  name: string;
  logo_url: string;
  website_url: string | null;
  tier?: SponsorTier;
  is_active: boolean;
  sort_order: number;
}

function getSponsorAppBadge(status: string): {
  label: string;
  tone: AdminBadgeTone;
} {
  switch (status) {
    case "accepted":
      return { label: "Accepted", tone: "success" };
    case "rejected":
      return { label: "Rejected", tone: "danger" };
    case "in_review":
      return { label: "In Review", tone: "warning" };
    case "new":
    default:
      return { label: "Pending", tone: "primary" };
  }
}

export function SponsorsClient({
  role,
  initialTab = "all",
  initialSponsors,
  initialPartners,
  initialApplications,
}: {
  role: AppRole | null;
  initialTab?: SponsorsTab;
  initialSponsors: Sponsor[];
  initialPartners: Partner[];
  initialApplications: SponsorApplicationWithReviewer[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<SponsorsTab>(initialTab);
  const [sponsors, setSponsors] = useState<Sponsor[]>(initialSponsors);
  const [partners, setPartners] = useState<Partner[]>(initialPartners);
  const [applications, setApplications] =
    useState<SponsorApplicationWithReviewer[]>(initialApplications);

  // Add / Edit Organization modal
  const [orgModalOpen, setOrgModalOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<UnifiedOrg | null>(null);
  const [orgKind, setOrgKind] = useState<OrgKind>("sponsor");
  const [orgName, setOrgName] = useState("");
  const [orgTier, setOrgTier] = useState<SponsorTier>("gold");
  const [orgWebsite, setOrgWebsite] = useState("");
  const [orgLogoUrl, setOrgLogoUrl] = useState("");
  const [orgSortOrder, setOrgSortOrder] = useState("1");
  const [orgIsActive, setOrgIsActive] = useState(true);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [isSavingOrg, setIsSavingOrg] = useState(false);

  const [busyOrgKey, setBusyOrgKey] = useState<string | null>(null);
  const [pendingDeleteOrg, setPendingDeleteOrg] = useState<UnifiedOrg | null>(
    null
  );
  const [isDeletingOrg, setIsDeletingOrg] = useState(false);

  // Sponsor Applications tab & detail state
  const [appSearch, setAppSearch] = useState("");
  const [appStatusFilter, setAppStatusFilter] = useState("all");
  const [selectedApp, setSelectedApp] =
    useState<SponsorApplicationWithReviewer | null>(null);
  const [reviewStatus, setReviewStatus] =
    useState<SponsorApplicationStatus>("new");
  const [reviewNotes, setReviewNotes] = useState("");
  const [isSavingApp, setIsSavingApp] = useState(false);
  const [pendingDeleteApp, setPendingDeleteApp] =
    useState<SponsorApplicationWithReviewer | null>(null);
  const [isDeletingApp, setIsDeletingApp] = useState(false);
  const [openingAssetPath, setOpeningAssetPath] = useState<string | null>(null);

  const unifiedListings = useMemo<UnifiedOrg[]>(() => {
    const sponsorItems: UnifiedOrg[] = sponsors.map((s) => ({
      kind: "sponsor",
      id: s.id,
      name: s.name,
      logo_url: s.logo_url,
      website_url: s.website_url,
      tier: s.tier,
      is_active: s.is_active,
      sort_order: s.sort_order,
    }));
    const partnerItems: UnifiedOrg[] = partners.map((p) => ({
      kind: "partner",
      id: p.id,
      name: p.name,
      logo_url: p.logo_url,
      website_url: p.website_url,
      is_active: p.is_active,
      sort_order: p.sort_order,
    }));

    const combined =
      activeTab === "sponsors"
        ? sponsorItems
        : activeTab === "partners"
          ? partnerItems
          : [...partnerItems, ...sponsorItems];

    return combined.sort((a, b) => a.sort_order - b.sort_order);
  }, [activeTab, partners, sponsors]);

  const filteredApplications = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    return applications.filter((app) => {
      if (appStatusFilter !== "all" && app.status !== appStatusFilter) {
        return false;
      }
      if (q) {
        const hay = `${app.company_name} ${app.headquarters_address} ${app.contact_email} ${app.contact_phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [appSearch, appStatusFilter, applications]);

  const openAddModal = (prefillName = "", defaultKind: OrgKind = "sponsor") => {
    setEditingOrg(null);
    setOrgKind(defaultKind);
    setOrgName(prefillName);
    setOrgTier("gold");
    setOrgWebsite("");
    setOrgLogoUrl("");
    setOrgSortOrder(String(unifiedListings.length + 1));
    setOrgIsActive(true);
    setOrgModalOpen(true);
  };

  const openEditModal = (org: UnifiedOrg) => {
    setEditingOrg(org);
    setOrgKind(org.kind);
    setOrgName(org.name);
    setOrgTier(org.tier ?? "gold");
    setOrgWebsite(org.website_url ?? "");
    setOrgLogoUrl(org.logo_url);
    setOrgSortOrder(String(org.sort_order));
    setOrgIsActive(org.is_active);
    setOrgModalOpen(true);
  };

  const handleUploadOrgLogo = async (file: File | null) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "error",
        title: "Logo too large",
        description: "Logo images must be 5 MB or smaller.",
      });
      return;
    }
    setUploadingLogo(true);
    try {
      const folder = orgKind === "sponsor" ? "sponsors" : "partners";
      const res = await uploadSiteMedia(folder, file);
      if (res.error) {
        toast({
          variant: "error",
          title: "Logo upload failed",
          description: res.error.message,
        });
        return;
      }
      setOrgLogoUrl(res.data.publicUrl);
      toast({ variant: "success", title: "Logo uploaded" });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveOrg = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!orgName.trim() || !orgLogoUrl.trim() || isSavingOrg) return;

    const sortNum = Math.max(0, Number.parseInt(orgSortOrder, 10) || 0);
    const website = orgWebsite.trim() || null;

    setIsSavingOrg(true);
    try {
      if (orgKind === "sponsor") {
        if (editingOrg) {
          const res = await updateSponsor(editingOrg.id, {
            name: orgName.trim(),
            logo_url: orgLogoUrl.trim(),
            website_url: website,
            tier: orgTier,
            sort_order: sortNum,
            is_active: orgIsActive,
          });
          if (res.error) {
            toast({
              variant: "error",
              title: "Couldn't update sponsor",
              description: res.error.message,
            });
            return;
          }
          setSponsors((prev) =>
            prev.map((s) => (s.id === editingOrg.id ? res.data : s))
          );
          toast({ variant: "success", title: "Sponsor updated" });
        } else {
          const res = await createSponsor({
            name: orgName.trim(),
            logo_url: orgLogoUrl.trim(),
            website_url: website,
            tier: orgTier,
            sort_order: sortNum,
            is_active: orgIsActive,
          });
          if (res.error) {
            toast({
              variant: "error",
              title: "Couldn't add sponsor",
              description: res.error.message,
            });
            return;
          }
          setSponsors((prev) => [...prev, res.data]);
          toast({ variant: "success", title: "Sponsor added" });
        }
      } else {
        if (editingOrg) {
          const res = await updatePartner(editingOrg.id, {
            name: orgName.trim(),
            logo_url: orgLogoUrl.trim(),
            website_url: website,
            sort_order: sortNum,
            is_active: orgIsActive,
          });
          if (res.error) {
            toast({
              variant: "error",
              title: "Couldn't update partner",
              description: res.error.message,
            });
            return;
          }
          setPartners((prev) =>
            prev.map((p) => (p.id === editingOrg.id ? res.data : p))
          );
          toast({ variant: "success", title: "Partner updated" });
        } else {
          const res = await createPartner({
            name: orgName.trim(),
            logo_url: orgLogoUrl.trim(),
            website_url: website,
            sort_order: sortNum,
            is_active: orgIsActive,
          });
          if (res.error) {
            toast({
              variant: "error",
              title: "Couldn't add partner",
              description: res.error.message,
            });
            return;
          }
          setPartners((prev) => [...prev, res.data]);
          toast({ variant: "success", title: "Partner added" });
        }
      }

      setOrgModalOpen(false);
      router.refresh();
    } finally {
      setIsSavingOrg(false);
    }
  };

  const handleToggleVisibility = async (org: UnifiedOrg) => {
    const key = `${org.kind}-${org.id}`;
    if (busyOrgKey) return;
    setBusyOrgKey(key);
    try {
      const nextActive = !org.is_active;
      if (org.kind === "sponsor") {
        const res = await updateSponsor(org.id, { is_active: nextActive });
        if (res.error) {
          toast({
            variant: "error",
            title: "Update failed",
            description: res.error.message,
          });
          return;
        }
        setSponsors((prev) =>
          prev.map((s) => (s.id === org.id ? res.data : s))
        );
      } else {
        const res = await updatePartner(org.id, { is_active: nextActive });
        if (res.error) {
          toast({
            variant: "error",
            title: "Update failed",
            description: res.error.message,
          });
          return;
        }
        setPartners((prev) =>
          prev.map((p) => (p.id === org.id ? res.data : p))
        );
      }
      toast({
        variant: "success",
        title: nextActive ? "Organization visible" : "Organization hidden",
        description: org.name,
      });
      router.refresh();
    } finally {
      setBusyOrgKey(null);
    }
  };

  const handleNudgeOrder = async (org: UnifiedOrg, delta: -1 | 1) => {
    const key = `${org.kind}-${org.id}`;
    if (busyOrgKey) return;
    const nextOrder = Math.max(0, org.sort_order + delta);
    if (nextOrder === org.sort_order) return;

    setBusyOrgKey(key);
    try {
      if (org.kind === "sponsor") {
        const res = await updateSponsor(org.id, { sort_order: nextOrder });
        if (!res.error) {
          setSponsors((prev) =>
            prev.map((s) => (s.id === org.id ? res.data : s))
          );
        }
      } else {
        const res = await updatePartner(org.id, { sort_order: nextOrder });
        if (!res.error) {
          setPartners((prev) =>
            prev.map((p) => (p.id === org.id ? res.data : p))
          );
        }
      }
      router.refresh();
    } finally {
      setBusyOrgKey(null);
    }
  };

  const handleConfirmDeleteOrg = async () => {
    if (!pendingDeleteOrg || isDeletingOrg) return;
    setIsDeletingOrg(true);
    try {
      const res =
        pendingDeleteOrg.kind === "sponsor"
          ? await deleteSponsor(pendingDeleteOrg.id)
          : await deletePartner(pendingDeleteOrg.id);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't delete organization",
          description: res.error.message,
        });
        return;
      }

      if (pendingDeleteOrg.kind === "sponsor") {
        setSponsors((prev) => prev.filter((s) => s.id !== pendingDeleteOrg.id));
      } else {
        setPartners((prev) => prev.filter((p) => p.id !== pendingDeleteOrg.id));
      }
      toast({
        variant: "success",
        title: "Organization removed",
        description: pendingDeleteOrg.name,
      });
      setPendingDeleteOrg(null);
      router.refresh();
    } finally {
      setIsDeletingOrg(false);
    }
  };

  // ── Sponsor Application Review handlers ──────────────────────────────────
  const openSponsorAppDetails = (app: SponsorApplicationWithReviewer) => {
    setSelectedApp(app);
    setReviewStatus(app.status as SponsorApplicationStatus);
    setReviewNotes(app.staff_notes ?? "");
  };

  const handleOpenSignedAsset = async (path: string | null) => {
    if (!path || openingAssetPath) return;
    setOpeningAssetPath(path);
    try {
      const res = await getSponsorApplicationFileSignedUrl(path, 300);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't open file",
          description: res.error.message,
        });
        return;
      }
      window.open(res.data, "_blank", "noopener,noreferrer");
    } finally {
      setOpeningAssetPath(null);
    }
  };

  const handleSaveSponsorAppReview = async () => {
    if (!selectedApp || isSavingApp) return;
    setIsSavingApp(true);
    try {
      const res = await reviewSponsorApplication(selectedApp.id, {
        status: reviewStatus,
        staff_notes: reviewNotes.trim() || null,
      });
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't update sponsor application",
          description: res.error.message,
        });
        return;
      }

      const updated: SponsorApplicationWithReviewer = {
        ...selectedApp,
        ...res.data,
      };
      setApplications((prev) =>
        prev.map((a) => (a.id === selectedApp.id ? updated : a))
      );
      setSelectedApp(updated);
      toast({
        variant: "success",
        title: "Sponsor application updated",
        description: `${updated.company_name} marked as ${getSponsorAppBadge(updated.status).label}.`,
      });
      router.refresh();
    } finally {
      setIsSavingApp(false);
    }
  };

  const handleConfirmDeleteApp = async () => {
    if (!pendingDeleteApp || isDeletingApp) return;
    setIsDeletingApp(true);
    try {
      const res = await deleteSponsorApplication(pendingDeleteApp.id);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't delete application",
          description: res.error.message,
        });
        return;
      }
      setApplications((prev) =>
        prev.filter((a) => a.id !== pendingDeleteApp.id)
      );
      if (selectedApp?.id === pendingDeleteApp.id) {
        setSelectedApp(null);
      }
      toast({
        variant: "success",
        title: "Sponsor application deleted",
        description: pendingDeleteApp.company_name,
      });
      setPendingDeleteApp(null);
      router.refresh();
    } finally {
      setIsDeletingApp(false);
    }
  };

  // ── Sponsor Details Sub-View (matches Figma 73:8809) ─────────────────────
  if (activeTab === "applications" && selectedApp) {
    const badge = getSponsorAppBadge(selectedApp.status);
    return (
      <>
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#e2e8f0] bg-white px-5 py-[13px]">
          <div>
            <button
              type="button"
              onClick={() => setSelectedApp(null)}
              className="mb-1.5 inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-[#0917a9] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to sponsor applications
            </button>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[26px] font-bold leading-tight text-[#010318] sm:text-[32px]">
                {selectedApp.company_name}
              </h1>
              <AdminBadge tone={badge.tone}>{badge.label}</AdminBadge>
            </div>
            <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
              Sponsor details · {selectedApp.headquarters_address} · Submitted{" "}
              {formatAdminDate(selectedApp.created_at)}
            </p>
          </div>
          {role && <AdminBadge tone="primary">{role === "super_admin" ? "Super Admin" : "Admin"}</AdminBadge>}
        </header>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex flex-col gap-4">
            {/* Company information (read-only per DB column grants) */}
            <AdminCard className="p-5">
              <h2 className="text-[18px] font-bold text-[#010318]">
                Company information
              </h2>
              <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                Submitted company name, headquarters, and overview.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="block text-[12px] font-semibold text-[#595959]">
                    Company name
                  </span>
                  <div className="mt-1 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5 text-[13px] font-medium text-[#010318]">
                    {selectedApp.company_name}
                  </div>
                </div>
                <div>
                  <span className="block text-[12px] font-semibold text-[#595959]">
                    Headquarters / office addresses
                  </span>
                  <div className="mt-1 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5 text-[13px] font-medium text-[#010318]">
                    {selectedApp.headquarters_address}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <span className="block text-[12px] font-semibold text-[#595959]">
                  Company description
                </span>
                <div className="mt-1 whitespace-pre-wrap rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5 text-[13px] leading-relaxed text-[#010318]">
                  {selectedApp.company_description}
                </div>
              </div>
            </AdminCard>

            {/* Sponsorship details */}
            <AdminCard className="p-5">
              <h2 className="text-[18px] font-bold text-[#010318]">
                Sponsorship details
              </h2>
              <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                What the company will provide and what it expects in return.
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <span className="block text-[12px] font-semibold text-[#595959]">
                    Sponsorship offer
                  </span>
                  <div className="mt-1 whitespace-pre-wrap rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5 text-[13px] leading-relaxed text-[#010318]">
                    {selectedApp.sponsorship_offer}
                  </div>
                </div>
                <div>
                  <span className="block text-[12px] font-semibold text-[#595959]">
                    Expected benefits
                  </span>
                  <div className="mt-1 whitespace-pre-wrap rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5 text-[13px] leading-relaxed text-[#010318]">
                    {selectedApp.expected_benefits}
                  </div>
                </div>
              </div>
            </AdminCard>
          </div>

          <div className="flex flex-col gap-4">
            {/* Contact information */}
            <AdminCard className="p-4">
              <h2 className="text-[16px] font-bold text-[#010318]">
                Contact information
              </h2>
              <div className="mt-3 space-y-3 text-[13px]">
                <div>
                  <span className="block text-[12px] font-semibold text-[#595959]">
                    Contact email address
                  </span>
                  <a
                    href={`mailto:${selectedApp.contact_email}`}
                    className="mt-1 block break-all rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 font-medium text-[#0917a9] hover:underline"
                  >
                    {selectedApp.contact_email}
                  </a>
                </div>
                <div>
                  <span className="block text-[12px] font-semibold text-[#595959]">
                    Contact phone number
                  </span>
                  <div className="mt-1 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 font-medium text-[#010318]">
                    {selectedApp.contact_phone}
                  </div>
                </div>
              </div>
            </AdminCard>

            {/* Brand assets (signed private bucket downloads) */}
            <AdminCard className="p-4">
              <h2 className="text-[16px] font-bold text-[#010318]">
                Brand assets
              </h2>
              <p className="mt-0.5 text-[12px] font-medium text-[#595959]">
                Files uploaded to the private sponsor-applications bucket.
              </p>

              <div className="mt-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2 rounded-[8px] border border-[#e2e8f0] px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[#e7e9fe] text-[#0917a9]">
                      <ImageIcon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[#010318]">
                        Company logo
                      </p>
                      <p className="truncate text-[11px] text-[#595959]">
                        {selectedApp.logo_path.split("/").pop()}
                      </p>
                    </div>
                  </div>
                  <AdminButton
                    variant="secondary"
                    disabled={openingAssetPath === selectedApp.logo_path}
                    onClick={() => handleOpenSignedAsset(selectedApp.logo_path)}
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    View
                  </AdminButton>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-[8px] border border-[#e2e8f0] px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] bg-[#e7e9fe] text-[#0917a9]">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[#010318]">
                        Brand guidelines
                      </p>
                      <p className="truncate text-[11px] text-[#595959]">
                        {selectedApp.brand_guidelines_path
                          ? "brand-guidelines.pdf"
                          : "No file uploaded"}
                      </p>
                    </div>
                  </div>
                  <AdminButton
                    variant="secondary"
                    disabled={
                      !selectedApp.brand_guidelines_path ||
                      openingAssetPath === selectedApp.brand_guidelines_path
                    }
                    onClick={() =>
                      handleOpenSignedAsset(selectedApp.brand_guidelines_path)
                    }
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    PDF
                  </AdminButton>
                </div>
              </div>
            </AdminCard>

            {/* Review decision & staff notes */}
            <AdminCard className="p-4">
              <h2 className="text-[16px] font-bold text-[#010318]">
                Partnership decision
              </h2>
              <div className="mt-3 space-y-3">
                <div>
                  <label
                    htmlFor="sponsor-app-status"
                    className="block text-[12px] font-semibold text-[#010318]"
                  >
                    Partnership status
                  </label>
                  <select
                    id="sponsor-app-status"
                    value={reviewStatus}
                    onChange={(e) =>
                      setReviewStatus(
                        e.target.value as SponsorApplicationStatus
                      )
                    }
                    className="mt-1 h-[38px] w-full cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
                  >
                    <option value="new">Pending (New)</option>
                    <option value="in_review">In Review</option>
                    <option value="accepted">Accepted</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="sponsor-app-notes"
                    className="block text-[12px] font-semibold text-[#010318]"
                  >
                    Internal staff notes
                  </label>
                  <textarea
                    id="sponsor-app-notes"
                    rows={3}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Record outreach notes, agreed deliverables, or rejection reason..."
                    className="mt-1 w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
                  />
                </div>

                {selectedApp.reviewer && (
                  <p className="text-[11px] font-medium text-[#595959]">
                    Last reviewed by {selectedApp.reviewer.full_name} on{" "}
                    {formatAdminDate(selectedApp.updated_at)}
                  </p>
                )}

                {selectedApp.status === "accepted" && (
                  <AdminButton
                    variant="secondary"
                    className="w-full"
                    onClick={() => openAddModal(selectedApp.company_name, "sponsor")}
                  >
                    Add to Public Sponsors
                  </AdminButton>
                )}
              </div>
            </AdminCard>
          </div>
        </div>

        {/* Bottom sticky action bar matching Figma 73:8809 */}
        <AdminCard className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <button
            type="button"
            onClick={() => setPendingDeleteApp(selectedApp)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[13px] font-medium text-[#991b1b] hover:bg-[#fef2f2]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete application
          </button>

          <div className="flex items-center gap-2">
            <AdminButton
              variant="secondary"
              onClick={() => setSelectedApp(null)}
            >
              Cancel
            </AdminButton>
            <AdminButton
              variant="primary"
              disabled={isSavingApp}
              onClick={handleSaveSponsorAppReview}
            >
              {isSavingApp ? "Saving..." : "Save changes"}
            </AdminButton>
          </div>
        </AdminCard>

        <AdminConfirmDialog
          open={Boolean(pendingDeleteApp)}
          onClose={() => setPendingDeleteApp(null)}
          onConfirm={handleConfirmDeleteApp}
          title="Delete sponsor application"
          description={`Permanently delete ${pendingDeleteApp?.company_name ?? "this"} sponsor application?`}
          confirmLabel="Delete"
          variant="danger"
          isLoading={isDeletingApp}
        />
      </>
    );
  }

  return (
    <>
      <AdminPageHeader
        title="Sponsors & partners"
        subtitle="Manage public listings and review sponsor applications."
        role={role}
      />

      <AdminTabBar
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id as SponsorsTab)}
        tabs={[
          {
            id: "all",
            label: "All listings",
            count: sponsors.length + partners.length,
          },
          { id: "sponsors", label: "Sponsors", count: sponsors.length },
          { id: "partners", label: "Partners", count: partners.length },
          {
            id: "applications",
            label: "Sponsor Applications",
            count: applications.length,
          },
        ]}
      />

      {/* ── LISTINGS TABS (All / Sponsors / Partners) ── */}
      {activeTab !== "applications" && (
        <AdminCard className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[20px] font-bold text-[#010318]">
              Organizations
            </h2>
            <AdminButton
              variant="primary"
              onClick={() =>
                openAddModal(
                  "",
                  activeTab === "partners" ? "partner" : "sponsor"
                )
              }
            >
              Add Organization
            </AdminButton>
          </div>

          <div className="mt-4">
            {unifiedListings.length === 0 ? (
              <AdminEmptyState
                title="No organizations listed yet"
                description="Add a sponsor or academic partner to showcase them on the public website."
                action={
                  <AdminButton
                    variant="primary"
                    onClick={() => openAddModal()}
                  >
                    Add Organization
                  </AdminButton>
                }
              />
            ) : (
              <AdminTableContainer ariaLabel="Sponsors and partners directory">
                <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                      <th className="px-4 font-medium">Name</th>
                      <th className="w-36 px-3 font-medium">Type</th>
                      <th className="w-28 px-3 font-medium">Visibility</th>
                      <th className="w-72 px-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {unifiedListings.map((org) => {
                      const key = `${org.kind}-${org.id}`;
                      const busy = busyOrgKey === key;
                      return (
                        <tr key={key} className="bg-white">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#010318]">
                              {org.name}
                            </p>
                            <p className="mt-0.5 text-[12px] font-medium text-[#595959]">
                              Display order{" "}
                              {String(org.sort_order).padStart(2, "0")}
                            </p>
                          </td>
                          <td className="px-3 font-medium capitalize text-[#010318]">
                            {org.kind === "sponsor"
                              ? `Sponsor · ${org.tier ?? "gold"}`
                              : "Partner"}
                          </td>
                          <td className="px-3">
                            <AdminBadge
                              tone={org.is_active ? "success" : "neutral"}
                            >
                              {org.is_active ? "Visible" : "Hidden"}
                            </AdminBadge>
                          </td>
                          <td className="px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busy || org.sort_order <= 0}
                                onClick={() => handleNudgeOrder(org, -1)}
                                aria-label={`Move ${org.name} up`}
                                className="inline-flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[6px] border border-[#e2e8f0] bg-white text-[#0917a9] hover:bg-[#f8fafc] disabled:opacity-40"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleNudgeOrder(org, 1)}
                                aria-label={`Move ${org.name} down`}
                                className="inline-flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[6px] border border-[#e2e8f0] bg-white text-[#0917a9] hover:bg-[#f8fafc] disabled:opacity-40"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <AdminButton
                                variant="secondary"
                                onClick={() => openEditModal(org)}
                              >
                                Edit
                              </AdminButton>
                              <AdminButton
                                variant="secondary"
                                disabled={busy}
                                onClick={() => handleToggleVisibility(org)}
                              >
                                {org.is_active ? "Hide" : "Show"}
                              </AdminButton>
                              {!org.is_active && (
                                <AdminButton
                                  variant="danger"
                                  onClick={() => setPendingDeleteOrg(org)}
                                >
                                  Delete
                                </AdminButton>
                              )}
                            </div>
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
      )}

      {/* ── SPONSOR APPLICATIONS TAB (Figma 55:6786) ── */}
      {activeTab === "applications" && (
        <AdminCard className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-bold text-[#010318]">
                Sponsor applications
              </h2>
              <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                Review submissions from the &ldquo;Become a Sponsor&rdquo; form
                and update each partnership&apos;s status.
              </p>
            </div>
            <AdminBadge tone="neutral">
              {filteredApplications.length} application
              {filteredApplications.length === 1 ? "" : "s"}
            </AdminBadge>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                placeholder="Search company, location, or contact..."
                aria-label="Search sponsor applications"
                className="h-[34px] w-full rounded-[7px] border border-[#e2e8f0] bg-white pr-3 pl-9 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
            </div>

            <select
              aria-label="Filter sponsor applications by status"
              value={appStatusFilter}
              onChange={(e) => setAppStatusFilter(e.target.value)}
              className="h-[34px] cursor-pointer rounded-[7px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#0917a9] focus-visible:border-[#0917a9] focus-visible:outline-none"
            >
              <option value="all">All statuses</option>
              <option value="new">Pending (New)</option>
              <option value="in_review">In Review</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="mt-4">
            {filteredApplications.length === 0 ? (
              <AdminEmptyState
                title="No sponsor applications yet"
                description="Incoming sponsorship proposals submitted on the public site will appear here for review."
              />
            ) : (
              <AdminTableContainer ariaLabel="Sponsor applications list">
                <table className="w-full min-w-[700px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                      <th className="px-4 font-medium">Company Name</th>
                      <th className="px-3 font-medium">Headquarters</th>
                      <th className="px-3 font-medium">Contact Info</th>
                      <th className="w-36 px-3 font-medium">
                        Partnership Status
                      </th>
                      <th className="w-36 px-4 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {filteredApplications.map((app) => {
                      const badge = getSponsorAppBadge(app.status);
                      return (
                        <tr key={app.id} className="bg-white">
                          <td className="px-4 py-3 font-semibold text-[#010318]">
                            {app.company_name}
                          </td>
                          <td className="px-3 font-medium text-[#010318]">
                            {app.headquarters_address}
                          </td>
                          <td className="px-3">
                            <p className="font-medium text-[#010318]">
                              {app.contact_email}
                            </p>
                            <p className="text-[12px] text-[#595959]">
                              {app.contact_phone}
                            </p>
                          </td>
                          <td className="px-3">
                            <AdminBadge tone={badge.tone}>
                              {badge.label}
                            </AdminBadge>
                          </td>
                          <td className="px-4 text-right">
                            <AdminButton
                              variant="secondary"
                              onClick={() => openSponsorAppDetails(app)}
                            >
                              View Details
                            </AdminButton>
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
      )}

      {/* Add / Edit Organization Modal */}
      <AdminModal
        open={orgModalOpen}
        onClose={() => setOrgModalOpen(false)}
        title={editingOrg ? `Edit ${editingOrg.name}` : "Add Organization"}
        description="Manage how this sponsor or partner appears on the public website."
        footer={
          <>
            <AdminButton
              variant="secondary"
              onClick={() => setOrgModalOpen(false)}
              disabled={isSavingOrg}
            >
              Cancel
            </AdminButton>
            <AdminButton
              type="submit"
              form="org-form"
              variant="primary"
              disabled={isSavingOrg || !orgName.trim() || !orgLogoUrl.trim()}
            >
              {isSavingOrg ? "Saving..." : editingOrg ? "Save changes" : "Add Organization"}
            </AdminButton>
          </>
        }
      >
        <form id="org-form" onSubmit={handleSaveOrg} className="space-y-3.5">
          {!editingOrg && (
            <div>
              <span className="block text-[13px] font-semibold text-[#010318]">
                Listing type
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(["sponsor", "partner"] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setOrgKind(kind)}
                    className={`h-[38px] cursor-pointer rounded-[8px] border text-[13px] font-semibold capitalize transition-colors ${
                      orgKind === kind
                        ? "border-[#0917a9] bg-[#e7e9fe] text-[#0917a9]"
                        : "border-[#e2e8f0] bg-white text-[#595959]"
                    }`}
                  >
                    {kind}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="org-name"
              className="block text-[13px] font-semibold text-[#010318]"
            >
              Organization name *
            </label>
            <input
              id="org-name"
              type="text"
              required
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="IEEE Egypt Section"
              className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318] focus-visible:border-[#0917a9] focus-visible:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {orgKind === "sponsor" && (
              <div>
                <label
                  htmlFor="org-tier"
                  className="block text-[13px] font-semibold text-[#010318]"
                >
                  Sponsorship tier
                </label>
                <select
                  id="org-tier"
                  value={orgTier}
                  onChange={(e) => setOrgTier(e.target.value as SponsorTier)}
                  className="mt-1 h-[38px] w-full cursor-pointer rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-[#010318]"
                >
                  <option value="platinum">Platinum (Premium)</option>
                  <option value="gold">Gold</option>
                  <option value="silver">Silver</option>
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor="org-order"
                className="block text-[13px] font-semibold text-[#010318]"
              >
                Display order
              </label>
              <input
                id="org-order"
                type="number"
                min={0}
                value={orgSortOrder}
                onChange={(e) => setOrgSortOrder(e.target.value)}
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="org-website"
              className="block text-[13px] font-semibold text-[#010318]"
            >
              Website URL{" "}
              <span className="font-normal text-[#595959]">Optional</span>
            </label>
            <input
              id="org-website"
              type="url"
              value={orgWebsite}
              onChange={(e) => setOrgWebsite(e.target.value)}
              placeholder="https://example.com"
              className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
            />
          </div>

          <div>
            <label
              htmlFor="org-logo-url"
              className="block text-[13px] font-semibold text-[#010318]"
            >
              Logo URL *
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="org-logo-url"
                type="url"
                required
                value={orgLogoUrl}
                onChange={(e) => setOrgLogoUrl(e.target.value)}
                placeholder="https://... or upload image"
                className="h-[38px] flex-1 rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
              <label className="inline-flex h-[38px] cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 text-[12px] font-semibold text-[#0917a9] hover:bg-[#e7e9fe]">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {uploadingLogo ? "..." : "Upload"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) =>
                    void handleUploadOrgLogo(e.target.files?.[0] ?? null)
                  }
                />
              </label>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#010318]">
            <input
              type="checkbox"
              checked={orgIsActive}
              onChange={(e) => setOrgIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#0917a9]"
            />
            Visible on the public website
          </label>
        </form>
      </AdminModal>

      {/* Delete Organization Confirm */}
      <AdminConfirmDialog
        open={Boolean(pendingDeleteOrg)}
        onClose={() => setPendingDeleteOrg(null)}
        onConfirm={handleConfirmDeleteOrg}
        title="Delete organization"
        description={`Permanently delete "${pendingDeleteOrg?.name ?? ""}" from public listings?`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeletingOrg}
      />
    </>
  );
}
