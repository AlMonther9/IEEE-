"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Plus,
  Upload,
} from "lucide-react";
import {
  createBoardLeader,
  deleteBoardLeader,
  updateAboutPageContent,
  updateBoardLeader,
} from "@/services/about.service";
import { uploadSiteMedia } from "@/services/storage.service";
import { useToast } from "@/hooks/useToast";
import type {
  AboutPageContent,
  BoardLeader,
  BoardLeaderTier,
} from "@/types/database.types";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminConfirmDialog,
  AdminEmptyState,
  AdminModal,
  AdminSelect,
  AdminTableContainer,
} from "@/components/admin/ui/AdminPrimitives";

function isValidOptionalUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  return /^https?:\/\//i.test(trimmed);
}

export function AboutUsCmsPanel({
  initialContent,
  initialLeaders,
  schemaReady,
}: {
  initialContent: AboutPageContent;
  initialLeaders: BoardLeader[];
  schemaReady: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();

  // ── Page copy state ──────────────────────────────────────────────────────
  const [heroBadge, setHeroBadge] = useState(initialContent.hero_badge);
  const [heroPrefix, setHeroPrefix] = useState(initialContent.hero_title_prefix);
  const [heroHighlight, setHeroHighlight] = useState(
    initialContent.hero_title_highlight
  );
  const [heroSuffix, setHeroSuffix] = useState(initialContent.hero_title_suffix);
  const [heroDesc, setHeroDesc] = useState(initialContent.hero_description);
  const [missionTitle, setMissionTitle] = useState(initialContent.mission_title);
  const [missionDesc, setMissionDesc] = useState(
    initialContent.mission_description
  );
  const [visionTitle, setVisionTitle] = useState(initialContent.vision_title);
  const [visionDesc, setVisionDesc] = useState(
    initialContent.vision_description
  );
  const [archTitle, setArchTitle] = useState(initialContent.architecture_title);
  const [archSubtitle, setArchSubtitle] = useState(
    initialContent.architecture_subtitle
  );
  const [ctaLine1, setCtaLine1] = useState(initialContent.cta_title_line1);
  const [ctaLine2, setCtaLine2] = useState(initialContent.cta_title_line2);
  const [ctaDesc, setCtaDesc] = useState(initialContent.cta_description);
  const [ctaBtnLabel, setCtaBtnLabel] = useState(
    initialContent.cta_button_label
  );
  const [ctaBtnHref, setCtaBtnHref] = useState(initialContent.cta_button_href);
  const [ctaBgUrl, setCtaBgUrl] = useState(
    initialContent.cta_background_url ?? ""
  );
  const [uploadingCtaBg, setUploadingCtaBg] = useState(false);
  const [isSavingCopy, setIsSavingCopy] = useState(false);

  // ── Board leaders state ──────────────────────────────────────────────────
  const [leaders, setLeaders] = useState<BoardLeader[]>(initialLeaders);
  const [busyLeaderId, setBusyLeaderId] = useState<string | null>(null);
  const [leaderModalOpen, setLeaderModalOpen] = useState(false);
  const [editingLeader, setEditingLeader] = useState<BoardLeader | null>(null);
  const [leaderName, setLeaderName] = useState("");
  const [leaderRoleTitle, setLeaderRoleTitle] = useState("");
  const [leaderTier, setLeaderTier] = useState<BoardLeaderTier>("executive");
  const [leaderAvatarUrl, setLeaderAvatarUrl] = useState("");
  const [leaderLinkedin, setLeaderLinkedin] = useState("");
  const [leaderOrder, setLeaderOrder] = useState("1");
  const [leaderActive, setLeaderActive] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [isSavingLeader, setIsSavingLeader] = useState(false);
  const [pendingDeleteLeader, setPendingDeleteLeader] =
    useState<BoardLeader | null>(null);

  const sortedLeaders = [...leaders].sort((a, b) => {
    if (a.tier !== b.tier) return a.tier === "chairman" ? -1 : 1;
    return a.sort_order - b.sort_order;
  });

  // ── Handlers: Page copy ──────────────────────────────────────────────────
  const handleUploadCtaBg = async (file: File | null) => {
    if (!file || uploadingCtaBg) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "error",
        title: "Image too large",
        description: "Background images must be 5 MB or smaller.",
      });
      return;
    }
    setUploadingCtaBg(true);
    try {
      const res = await uploadSiteMedia("about", file);
      if (res.error) {
        toast({
          variant: "error",
          title: "Upload failed",
          description: res.error.message,
        });
        return;
      }
      setCtaBgUrl(res.data.publicUrl);
      toast({ variant: "success", title: "CTA background uploaded" });
    } finally {
      setUploadingCtaBg(false);
    }
  };

  const handleSaveCopy = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSavingCopy) return;

    if (!isValidOptionalUrl(ctaBtnHref)) {
      toast({
        variant: "error",
        title: "Invalid CTA link",
        description: "Use a relative path (e.g. /join) or an https:// URL.",
      });
      return;
    }
    if (!isValidOptionalUrl(ctaBgUrl)) {
      toast({
        variant: "error",
        title: "Invalid background image URL",
        description: "Upload an image or paste a valid https:// or / path.",
      });
      return;
    }

    setIsSavingCopy(true);
    try {
      const res = await updateAboutPageContent({
        hero_badge: heroBadge.trim(),
        hero_title_prefix: heroPrefix.trim(),
        hero_title_highlight: heroHighlight.trim(),
        hero_title_suffix: heroSuffix.trim(),
        hero_description: heroDesc.trim(),
        mission_title: missionTitle.trim(),
        mission_description: missionDesc.trim(),
        vision_title: visionTitle.trim(),
        vision_description: visionDesc.trim(),
        architecture_title: archTitle.trim(),
        architecture_subtitle: archSubtitle.trim(),
        cta_title_line1: ctaLine1.trim(),
        cta_title_line2: ctaLine2.trim(),
        cta_description: ctaDesc.trim(),
        cta_button_label: ctaBtnLabel.trim(),
        cta_button_href: ctaBtnHref.trim() || "/join",
        cta_background_url: ctaBgUrl.trim() || null,
      });

      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't save About Us content",
          description: res.error.message,
        });
        return;
      }

      toast({
        variant: "success",
        title: "About Us page updated",
        description: "Changes are now live on /about.",
      });
      router.refresh();
    } finally {
      setIsSavingCopy(false);
    }
  };

  // ── Handlers: Board leaders ──────────────────────────────────────────────
  const openNewLeader = () => {
    setEditingLeader(null);
    setLeaderName("");
    setLeaderRoleTitle("");
    setLeaderTier(leaders.some((l) => l.tier === "chairman") ? "executive" : "chairman");
    setLeaderAvatarUrl("");
    setLeaderLinkedin("");
    setLeaderOrder(String(leaders.length + 1));
    setLeaderActive(true);
    setLeaderModalOpen(true);
  };

  const openEditLeader = (leader: BoardLeader) => {
    setEditingLeader(leader);
    setLeaderName(leader.full_name);
    setLeaderRoleTitle(leader.role_title);
    setLeaderTier(leader.tier === "chairman" ? "chairman" : "executive");
    setLeaderAvatarUrl(leader.avatar_url ?? "");
    setLeaderLinkedin(leader.linkedin_url ?? "");
    setLeaderOrder(String(leader.sort_order));
    setLeaderActive(leader.is_active);
    setLeaderModalOpen(true);
  };

  const handleUploadLeaderAvatar = async (file: File | null) => {
    if (!file || uploadingAvatar) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "error",
        title: "Photo too large",
        description: "Leader photos must be 5 MB or smaller.",
      });
      return;
    }
    setUploadingAvatar(true);
    try {
      const res = await uploadSiteMedia("board", file);
      if (res.error) {
        toast({
          variant: "error",
          title: "Photo upload failed",
          description: res.error.message,
        });
        return;
      }
      setLeaderAvatarUrl(res.data.publicUrl);
      toast({ variant: "success", title: "Portrait uploaded" });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveLeader = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!leaderName.trim() || !leaderRoleTitle.trim() || isSavingLeader) return;

    const cleanLinkedin = leaderLinkedin.trim();
    if (cleanLinkedin && !/^https?:\/\//i.test(cleanLinkedin)) {
      toast({
        variant: "error",
        title: "Invalid LinkedIn URL",
        description: "LinkedIn links must start with https:// or http://.",
      });
      return;
    }

    const sortNum = Math.max(0, Number.parseInt(leaderOrder, 10) || 0);
    setIsSavingLeader(true);
    try {
      const payload = {
        full_name: leaderName.trim(),
        role_title: leaderRoleTitle.trim(),
        tier: leaderTier,
        avatar_url: leaderAvatarUrl.trim() || null,
        linkedin_url: cleanLinkedin || null,
        sort_order: sortNum,
        is_active: leaderActive,
      };

      if (editingLeader) {
        const res = await updateBoardLeader(editingLeader.id, payload);
        if (res.error) {
          toast({
            variant: "error",
            title: "Couldn't update leader",
            description: res.error.message,
          });
          return;
        }
        setLeaders((prev) =>
          prev.map((l) => (l.id === editingLeader.id ? res.data : l))
        );
        toast({ variant: "success", title: "Board leader updated" });
      } else {
        const res = await createBoardLeader(payload);
        if (res.error) {
          toast({
            variant: "error",
            title: "Couldn't add leader",
            description: res.error.message,
          });
          return;
        }
        setLeaders((prev) => [...prev, res.data]);
        toast({ variant: "success", title: "Board leader added" });
      }

      setLeaderModalOpen(false);
      router.refresh();
    } finally {
      setIsSavingLeader(false);
    }
  };

  const handleToggleLeaderActive = async (leader: BoardLeader) => {
    if (busyLeaderId) return;
    setBusyLeaderId(leader.id);
    try {
      const nextActive = !leader.is_active;
      const res = await updateBoardLeader(leader.id, { is_active: nextActive });
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't update visibility",
          description: res.error.message,
        });
        return;
      }
      setLeaders((prev) =>
        prev.map((l) => (l.id === leader.id ? res.data : l))
      );
      toast({
        variant: "success",
        title: nextActive ? "Leader visible on /about" : "Leader hidden",
      });
      router.refresh();
    } finally {
      setBusyLeaderId(null);
    }
  };

  const handleNudgeLeaderOrder = async (leader: BoardLeader, delta: -1 | 1) => {
    if (busyLeaderId) return;
    const nextOrder = Math.max(0, leader.sort_order + delta);
    if (nextOrder === leader.sort_order) return;
    setBusyLeaderId(leader.id);
    try {
      const res = await updateBoardLeader(leader.id, { sort_order: nextOrder });
      if (!res.error) {
        setLeaders((prev) =>
          prev.map((l) => (l.id === leader.id ? res.data : l))
        );
        router.refresh();
      }
    } finally {
      setBusyLeaderId(null);
    }
  };

  const handleConfirmDeleteLeader = async () => {
    if (!pendingDeleteLeader || isSavingLeader) return;
    setIsSavingLeader(true);
    try {
      const res = await deleteBoardLeader(pendingDeleteLeader.id);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't remove leader",
          description: res.error.message,
        });
        return;
      }
      setLeaders((prev) => prev.filter((l) => l.id !== pendingDeleteLeader.id));
      setPendingDeleteLeader(null);
      toast({ variant: "success", title: "Board leader removed" });
      router.refresh();
    } finally {
      setIsSavingLeader(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {!schemaReady && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[10px] border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] text-amber-900"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">
              Run the About Us database migration first
            </p>
            <p className="mt-0.5 font-medium opacity-90">
              Execute{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 text-[12px]">
                supabase/migrations/20260421_about_page_cms.sql
              </code>{" "}
              in your Supabase SQL Editor to enable saving About Us page copy,
              Executive Board leaders, and full committee drawer details.
            </p>
          </div>
        </div>
      )}

      {/* Card 1: About Us Page Copy */}
      <AdminCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-bold text-[#010318]">
              About Us page copy
            </h2>
            <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
              Edit the Hero headline, Mission &amp; Vision cards, Organizational
              Architecture intro, and bottom CTA on <code>/about</code>.
            </p>
          </div>
          <Link
            href="/about"
            target="_blank"
            className="inline-flex h-[34px] items-center gap-1.5 rounded-[6px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#0917a9] transition-colors hover:bg-[#f8fafc]"
          >
            View /about
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <form onSubmit={handleSaveCopy} className="mt-5 space-y-6">
          {/* Hero */}
          <div className="space-y-3.5">
            <h3 className="text-[12px] font-bold tracking-wider text-[#0917a9] uppercase">
              Hero section
            </h3>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Top badge
                </label>
                <input
                  type="text"
                  value={heroBadge}
                  onChange={(e) => setHeroBadge(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Headline prefix *
                </label>
                <input
                  type="text"
                  required
                  value={heroPrefix}
                  onChange={(e) => setHeroPrefix(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Highlighted word
                </label>
                <input
                  type="text"
                  value={heroHighlight}
                  onChange={(e) => setHeroHighlight(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Headline suffix
                </label>
                <input
                  type="text"
                  value={heroSuffix}
                  onChange={(e) => setHeroSuffix(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Branch introduction *
              </label>
              <textarea
                rows={3}
                required
                value={heroDesc}
                onChange={(e) => setHeroDesc(e.target.value)}
                className="mt-1 w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] text-[#010318]"
              />
            </div>
          </div>

          {/* Mission & Vision */}
          <div className="grid grid-cols-1 gap-4 border-t border-[#e2e8f0] pt-5 lg:grid-cols-2">
            <div className="space-y-3">
              <h3 className="text-[12px] font-bold tracking-wider text-[#0917a9] uppercase">
                Mission card
              </h3>
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Mission title *
                </label>
                <input
                  type="text"
                  required
                  value={missionTitle}
                  onChange={(e) => setMissionTitle(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Mission statement *
                </label>
                <textarea
                  rows={3}
                  required
                  value={missionDesc}
                  onChange={(e) => setMissionDesc(e.target.value)}
                  className="mt-1 w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] text-[#010318]"
                />
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-[12px] font-bold tracking-wider text-[#0917a9] uppercase">
                Vision card
              </h3>
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Vision title *
                </label>
                <input
                  type="text"
                  required
                  value={visionTitle}
                  onChange={(e) => setVisionTitle(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Vision statement *
                </label>
                <textarea
                  rows={3}
                  required
                  value={visionDesc}
                  onChange={(e) => setVisionDesc(e.target.value)}
                  className="mt-1 w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] text-[#010318]"
                />
              </div>
            </div>
          </div>

          {/* Architecture Heading */}
          <div className="space-y-3 border-t border-[#e2e8f0] pt-5">
            <h3 className="text-[12px] font-bold tracking-wider text-[#0917a9] uppercase">
              Organizational Architecture heading
            </h3>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Section title *
                </label>
                <input
                  type="text"
                  required
                  value={archTitle}
                  onChange={(e) => setArchTitle(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Section subtitle *
                </label>
                <input
                  type="text"
                  required
                  value={archSubtitle}
                  onChange={(e) => setArchSubtitle(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
              </div>
            </div>
          </div>

          {/* Bottom CTA */}
          <div className="space-y-3.5 border-t border-[#e2e8f0] pt-5">
            <h3 className="text-[12px] font-bold tracking-wider text-[#0917a9] uppercase">
              Bottom CTA banner
            </h3>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  CTA heading line 1 *
                </label>
                <input
                  type="text"
                  required
                  value={ctaLine1}
                  onChange={(e) => setCtaLine1(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  CTA heading line 2
                </label>
                <input
                  type="text"
                  value={ctaLine2}
                  onChange={(e) => setCtaLine2(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
              </div>
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                CTA description *
              </label>
              <textarea
                rows={2}
                required
                value={ctaDesc}
                onChange={(e) => setCtaDesc(e.target.value)}
                className="mt-1 w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] text-[#010318]"
              />
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Button label *
                </label>
                <input
                  type="text"
                  required
                  value={ctaBtnLabel}
                  onChange={(e) => setCtaBtnLabel(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Button link *
                </label>
                <input
                  type="text"
                  required
                  value={ctaBtnHref}
                  onChange={(e) => setCtaBtnHref(e.target.value)}
                  placeholder="/join"
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Background image
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={ctaBgUrl}
                    onChange={(e) => setCtaBgUrl(e.target.value)}
                    placeholder="/about/about-cta-section.jpg"
                    className="h-[38px] min-w-0 flex-1 rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                  />
                  <label className="inline-flex h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 text-[12px] font-semibold text-[#0917a9] hover:bg-[#e7e9fe]">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    {uploadingCtaBg ? "..." : "Upload"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) =>
                        void handleUploadCtaBg(e.target.files?.[0] ?? null)
                      }
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-[#e2e8f0] pt-4">
            <AdminButton
              type="submit"
              variant="primary"
              disabled={isSavingCopy}
            >
              {isSavingCopy ? "Saving..." : "Save About Us content"}
            </AdminButton>
          </div>
        </form>
      </AdminCard>

      {/* Card 2: Executive Board Leaders */}
      <AdminCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-bold text-[#010318]">
              Executive Board leadership
            </h2>
            <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
              Manage the Chairman and Executive Board members shown in the
              Organizational Architecture tree on <code>/about</code>.
            </p>
          </div>
          <AdminButton variant="primary" onClick={openNewLeader}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add leader
          </AdminButton>
        </div>

        <div className="mt-4">
          {sortedLeaders.length === 0 ? (
            <AdminEmptyState
              title="No board leaders added yet"
              description="Add your Chairman and Executive Board officers (Vice Tech, Vice Non-Tech, Secretary, Treasurer, etc.) to display them on /about."
              action={
                <AdminButton variant="primary" onClick={openNewLeader}>
                  Add leader
                </AdminButton>
              }
            />
          ) : (
            <AdminTableContainer ariaLabel="Executive Board leaders">
              <table className="w-full min-w-[660px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                    <th className="px-4 font-medium">Leader</th>
                    <th className="w-36 px-3 font-medium">Tier</th>
                    <th className="w-28 px-3 font-medium">Visibility</th>
                    <th className="w-64 px-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2e8f0]">
                  {sortedLeaders.map((leader) => {
                    const busy = busyLeaderId === leader.id;
                    return (
                      <tr key={leader.id} className="bg-white">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#010318]">
                            {leader.full_name}
                          </p>
                          <p className="mt-0.5 text-[12px] text-[#595959]">
                            {leader.role_title} · Order{" "}
                            {String(leader.sort_order).padStart(2, "0")}
                          </p>
                        </td>
                        <td className="px-3">
                          <AdminBadge
                            tone={
                              leader.tier === "chairman" ? "primary" : "neutral"
                            }
                          >
                            {leader.tier === "chairman"
                              ? "Chairman"
                              : "Executive"}
                          </AdminBadge>
                        </td>
                        <td className="px-3">
                          <AdminBadge
                            tone={leader.is_active ? "success" : "neutral"}
                          >
                            {leader.is_active ? "Visible" : "Hidden"}
                          </AdminBadge>
                        </td>
                        <td className="px-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy || leader.sort_order <= 0}
                              onClick={() => handleNudgeLeaderOrder(leader, -1)}
                              aria-label={`Move ${leader.full_name} up`}
                              className="inline-flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[6px] border border-[#e2e8f0] bg-white text-[#0917a9] hover:bg-[#f8fafc] disabled:opacity-40"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleNudgeLeaderOrder(leader, 1)}
                              aria-label={`Move ${leader.full_name} down`}
                              className="inline-flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[6px] border border-[#e2e8f0] bg-white text-[#0917a9] hover:bg-[#f8fafc] disabled:opacity-40"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <AdminButton
                              variant="secondary"
                              onClick={() => openEditLeader(leader)}
                            >
                              Edit
                            </AdminButton>
                            <AdminButton
                              variant="secondary"
                              disabled={busy}
                              onClick={() => handleToggleLeaderActive(leader)}
                            >
                              {leader.is_active ? "Hide" : "Show"}
                            </AdminButton>
                            <AdminButton
                              variant="danger"
                              onClick={() => setPendingDeleteLeader(leader)}
                            >
                              Delete
                            </AdminButton>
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

        <p className="mt-3 text-[12px] font-medium text-[#595959]">
          To edit committee descriptions, member counts, tasks, or achievements
          shown in the About Us drawer, open the{" "}
          <strong>Website content</strong> tab → <strong>Committees</strong>.
        </p>
      </AdminCard>

      {/* Add / Edit Leader Modal */}
      <AdminModal
        open={leaderModalOpen}
        onClose={() => setLeaderModalOpen(false)}
        title={
          editingLeader ? `Edit ${editingLeader.full_name}` : "Add board leader"
        }
        description="Appears in the Organizational Architecture section on /about."
        footer={
          <>
            <AdminButton
              variant="secondary"
              onClick={() => setLeaderModalOpen(false)}
              disabled={isSavingLeader}
            >
              Cancel
            </AdminButton>
            <AdminButton
              type="submit"
              form="board-leader-form"
              variant="primary"
              disabled={
                isSavingLeader || !leaderName.trim() || !leaderRoleTitle.trim()
              }
            >
              {isSavingLeader
                ? "Saving..."
                : editingLeader
                  ? "Save leader"
                  : "Add leader"}
            </AdminButton>
          </>
        }
      >
        <form
          id="board-leader-form"
          onSubmit={handleSaveLeader}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Full name *
              </label>
              <input
                type="text"
                required
                value={leaderName}
                onChange={(e) => setLeaderName(e.target.value)}
                placeholder="Enter full name"
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Role title *
              </label>
              <input
                type="text"
                required
                value={leaderRoleTitle}
                onChange={(e) => setLeaderRoleTitle(e.target.value)}
                placeholder="e.g. Chairman, Vice Tech, Secretary"
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Hierarchy tier
              </label>
              <AdminSelect
                size="md"
                ariaLabel="Hierarchy tier"
                value={leaderTier}
                onValueChange={(next) => setLeaderTier(next as BoardLeaderTier)}
                options={[
                  { value: "chairman", label: "Chairman (Top node)" },
                  { value: "executive", label: "Executive Board (Second row)" },
                ]}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Display order
              </label>
              <input
                type="number"
                min={0}
                value={leaderOrder}
                onChange={(e) => setLeaderOrder(e.target.value)}
                className="mt-1 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#010318]">
              Portrait photo URL{" "}
              <span className="font-normal text-[#595959]">Optional</span>
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="url"
                value={leaderAvatarUrl}
                onChange={(e) => setLeaderAvatarUrl(e.target.value)}
                placeholder="https://... or upload photo"
                className="h-[38px] flex-1 rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
              <label className="inline-flex h-[38px] cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 text-[12px] font-semibold text-[#0917a9] hover:bg-[#e7e9fe]">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {uploadingAvatar ? "..." : "Upload"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) =>
                    void handleUploadLeaderAvatar(e.target.files?.[0] ?? null)
                  }
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#010318]">
              LinkedIn URL{" "}
              <span className="font-normal text-[#595959]">Optional</span>
            </label>
            <input
              type="url"
              value={leaderLinkedin}
              onChange={(e) => setLeaderLinkedin(e.target.value)}
              placeholder="https://linkedin.com/in/..."
              className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#010318]">
            <input
              type="checkbox"
              checked={leaderActive}
              onChange={(e) => setLeaderActive(e.target.checked)}
              className="h-4 w-4 accent-[#0917a9]"
            />
            Visible on the public About Us page
          </label>
        </form>
      </AdminModal>

      {/* Confirm Delete Leader */}
      <AdminConfirmDialog
        open={Boolean(pendingDeleteLeader)}
        onClose={() => setPendingDeleteLeader(null)}
        onConfirm={handleConfirmDeleteLeader}
        title="Remove board leader"
        description={`Remove ${pendingDeleteLeader?.full_name ?? "this leader"} from the About Us page?`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={isSavingLeader}
      />
    </div>
  );
}

