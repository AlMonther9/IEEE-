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
  Trash2,
  Upload,
} from "lucide-react";
import {
  createAboutMilestone,
  createBoardLeader,
  deleteAboutMilestone,
  deleteBoardLeader,
  parseActionTracks,
  parseImpactStats,
  updateAboutMilestone,
  updateAboutPageContent,
  updateBoardLeader,
  type AboutActionTrack,
  type AboutImpactStat,
} from "@/services/about.service";
import { uploadSiteMedia } from "@/services/storage.service";
import { useToast } from "@/hooks/useToast";
import type {
  AboutMilestone,
  AboutMilestoneCategory,
  AboutPageContent,
  BoardLeader,
  BoardLeaderTier,
  BoardSlotKey,
  Json,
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
import AvatarCropperModal from "@/components/ui/AvatarCropperModal";

type AboutSubTab = "copy" | "timeline" | "board";

const CANONICAL_BOARD_SLOTS: Array<{
  slotKey: BoardSlotKey;
  label: string;
  tier: BoardLeaderTier;
  order: number;
}> = [
  { slotKey: "chairman", label: "Chairman", tier: "chairman", order: 1 },
  {
    slotKey: "vice_technical",
    label: "Vice Technical",
    tier: "executive",
    order: 2,
  },
  {
    slotKey: "vice_non_technical",
    label: "Vice Non-Technical",
    tier: "executive",
    order: 3,
  },
  { slotKey: "web_master", label: "Web Master", tier: "executive", order: 4 },
  { slotKey: "secretary", label: "Secretary", tier: "executive", order: 5 },
  { slotKey: "treasurer", label: "Treasurer", tier: "executive", order: 6 },
];

function isValidOptionalUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  return /^https?:\/\//i.test(trimmed);
}

export function AboutUsCmsPanel({
  initialContent,
  initialMilestones,
  initialLeaders,
  schemaReady,
}: {
  initialContent: AboutPageContent;
  initialMilestones: AboutMilestone[];
  initialLeaders: BoardLeader[];
  schemaReady: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [subTab, setSubTab] = useState<AboutSubTab>("copy");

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

  // Story & departments
  const [storyEyebrow, setStoryEyebrow] = useState(initialContent.story_eyebrow);
  const [storyTitle, setStoryTitle] = useState(initialContent.story_title);
  const [storyDesc, setStoryDesc] = useState(initialContent.story_description);
  const [storyDeptsText, setStoryDeptsText] = useState(
    Array.isArray(initialContent.story_departments)
      ? initialContent.story_departments.join(", ")
      : ""
  );

  // Impact stats & action tracks
  const [impactStats, setImpactStats] = useState<AboutImpactStat[]>(() =>
    parseImpactStats(initialContent.impact_stats)
  );
  const [actionTracks, setActionTracks] = useState<AboutActionTrack[]>(() =>
    parseActionTracks(initialContent.action_tracks)
  );

  // Spotlight section (About 9)
  const [spotlightTitle, setSpotlightTitle] = useState(
    initialContent.spotlight_title
  );
  const [spotlightDesc, setSpotlightDesc] = useState(
    initialContent.spotlight_description
  );
  const [spotlightImgUrl, setSpotlightImgUrl] = useState(
    initialContent.spotlight_image_url ?? ""
  );
  const [spotlightVideoUrl, setSpotlightVideoUrl] = useState(
    initialContent.spotlight_video_url ?? ""
  );
  const [spotlightVideoLabel, setSpotlightVideoLabel] = useState(
    initialContent.spotlight_video_label
  );
  const [spotlightVideoDuration, setSpotlightVideoDuration] = useState(
    initialContent.spotlight_video_duration
  );
  const [uploadingSpotlightImg, setUploadingSpotlightImg] = useState(false);

  // Architecture & CTA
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

  // ── Timeline milestones state ────────────────────────────────────────────
  const [milestones, setMilestones] =
    useState<AboutMilestone[]>(initialMilestones);
  const [busyMilestoneId, setBusyMilestoneId] = useState<string | null>(null);
  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] =
    useState<AboutMilestone | null>(null);
  const [msYear, setMsYear] = useState("");
  const [msTitle, setMsTitle] = useState("");
  const [msDesc, setMsDesc] = useState("");
  const [msCategory, setMsCategory] =
    useState<AboutMilestoneCategory>("event");
  const [msAttendees, setMsAttendees] = useState("");
  const [msTeams, setMsTeams] = useState("");
  const [msTagsText, setMsTagsText] = useState("");
  const [msImageUrl, setMsImageUrl] = useState("");
  const [msOrder, setMsOrder] = useState("1");
  const [msActive, setMsActive] = useState(true);
  const [uploadingMsImg, setUploadingMsImg] = useState(false);
  const [isSavingMs, setIsSavingMs] = useState(false);
  const [pendingDeleteMs, setPendingDeleteMs] =
    useState<AboutMilestone | null>(null);

  // ── Board leaders state ──────────────────────────────────────────────────
  const [leaders, setLeaders] = useState<BoardLeader[]>(initialLeaders);
  const [busyLeaderId, setBusyLeaderId] = useState<string | null>(null);
  const [leaderModalOpen, setLeaderModalOpen] = useState(false);
  const [editingLeader, setEditingLeader] = useState<BoardLeader | null>(null);
  const [leaderName, setLeaderName] = useState("");
  const [leaderRoleTitle, setLeaderRoleTitle] = useState("");
  const [leaderTier, setLeaderTier] = useState<BoardLeaderTier>("executive");
  const [leaderSlotKey, setLeaderSlotKey] = useState<string>("");
  const [leaderAvatarUrl, setLeaderAvatarUrl] = useState("");
  const [leaderLinkedin, setLeaderLinkedin] = useState("");
  const [leaderOrder, setLeaderOrder] = useState("1");
  const [leaderActive, setLeaderActive] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [pendingLeaderCrop, setPendingLeaderCrop] = useState<File | null>(null);
  const [isSavingLeader, setIsSavingLeader] = useState(false);
  const [pendingDeleteLeader, setPendingDeleteLeader] =
    useState<BoardLeader | null>(null);

  const sortedMilestones = [...milestones].sort(
    (a, b) => a.sort_order - b.sort_order
  );

  const sortedLeaders = [...leaders].sort((a, b) => {
    if (a.tier !== b.tier) return a.tier === "chairman" ? -1 : 1;
    return a.sort_order - b.sort_order;
  });

  // ── Upload helpers ───────────────────────────────────────────────────────
  const uploadAsset = async (
    folder: string,
    file: File | null,
    setBusy: (v: boolean) => void,
    onSuccess: (url: string) => void
  ) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "error",
        title: "Image too large",
        description: "Images must be 5 MB or smaller.",
      });
      return;
    }
    setBusy(true);
    try {
      const res = await uploadSiteMedia(folder, file);
      if (res.error) {
        toast({
          variant: "error",
          title: "Upload failed",
          description: res.error.message,
        });
        return;
      }
      onSuccess(res.data.publicUrl);
      toast({ variant: "success", title: "Image uploaded" });
    } finally {
      setBusy(false);
    }
  };

  const handleLeaderAvatarUpload = async (file: File | null): Promise<boolean> => {
    if (!file || uploadingAvatar) return false;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "error",
        title: "Image too large",
        description: "Images must be 5 MB or smaller.",
      });
      return false;
    }
    setUploadingAvatar(true);
    try {
      const res = await uploadSiteMedia("board", file);
      if (res.error) {
        toast({
          variant: "error",
          title: "Upload failed",
          description: res.error.message,
        });
        return false;
      }

      const nextUrl = res.data.publicUrl;
      setLeaderAvatarUrl(nextUrl);

      if (editingLeader) {
        const saveRes = await updateBoardLeader(editingLeader.id, {
          avatar_url: nextUrl,
        });
        if (saveRes.error) {
          toast({
            variant: "error",
            title: "Photo uploaded, couldn't save board leader",
            description: saveRes.error.message,
          });
          return false;
        }
        setEditingLeader(saveRes.data);
        setLeaders((prev) =>
          prev.map((l) => (l.id === editingLeader.id ? saveRes.data : l))
        );
        router.refresh();
        toast({
          variant: "success",
          title: "Board leader photo saved",
          description: "Now live on the public About Us page.",
        });
        return true;
      }

      toast({
        variant: "success",
        title: "Portrait uploaded",
        description: "Click Save officer below to finish saving.",
      });
      return true;
    } finally {
      setUploadingAvatar(false);
    }
  };

  // ── Save Page Copy ───────────────────────────────────────────────────────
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
    if (
      !isValidOptionalUrl(ctaBgUrl) ||
      !isValidOptionalUrl(spotlightImgUrl)
    ) {
      toast({
        variant: "error",
        title: "Invalid image URL",
        description: "Upload an image or paste a valid https:// or / path.",
      });
      return;
    }
    if (
      spotlightVideoUrl.trim() &&
      !/^https?:\/\//i.test(spotlightVideoUrl.trim())
    ) {
      toast({
        variant: "error",
        title: "Invalid video URL",
        description: "Video URLs must start with https:// or http://.",
      });
      return;
    }

    const parsedDepts = storyDeptsText
      .split(/,|\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);

    const cleanStats = impactStats
      .map((s) => ({ value: s.value.trim(), label: s.label.trim() }))
      .filter((s) => s.value && s.label);

    const cleanTracks = actionTracks
      .map((t) => ({
        title: t.title.trim(),
        sessions: t.sessions.trim(),
        trainees: t.trainees.trim(),
        topics: t.topics.trim(),
      }))
      .filter((t) => t.title);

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
        story_eyebrow: storyEyebrow.trim(),
        story_title: storyTitle.trim(),
        story_description: storyDesc.trim(),
        story_departments: parsedDepts,
        impact_stats: cleanStats as unknown as Json,
        action_tracks: cleanTracks as unknown as Json,
        spotlight_title: spotlightTitle.trim(),
        spotlight_description: spotlightDesc.trim(),
        spotlight_image_url: spotlightImgUrl.trim() || null,
        spotlight_video_url: spotlightVideoUrl.trim() || null,
        spotlight_video_label: spotlightVideoLabel.trim(),
        spotlight_video_duration: spotlightVideoDuration.trim(),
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

  // ── Timeline handlers ────────────────────────────────────────────────────
  const openNewMilestone = () => {
    setEditingMilestone(null);
    setMsYear("");
    setMsTitle("");
    setMsDesc("");
    setMsCategory("plus");
    setMsAttendees("");
    setMsTeams("");
    setMsTagsText("");
    setMsImageUrl("");
    setMsOrder(String(milestones.length + 1));
    setMsActive(true);
    setMilestoneModalOpen(true);
  };

  const openEditMilestone = (m: AboutMilestone) => {
    setEditingMilestone(m);
    setMsYear(m.year_label);
    setMsTitle(m.title);
    setMsDesc(m.description);
    setMsCategory(
      (m.category as AboutMilestoneCategory) || "event"
    );
    setMsAttendees(m.attendees_label ?? "");
    setMsTeams(m.teams_label ?? "");
    setMsTagsText(Array.isArray(m.tags) ? m.tags.join(", ") : "");
    setMsImageUrl(m.image_url ?? "");
    setMsOrder(String(m.sort_order));
    setMsActive(m.is_active);
    setMilestoneModalOpen(true);
  };

  const handleSaveMilestone = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!msYear.trim() || !msTitle.trim() || !msDesc.trim() || isSavingMs) {
      return;
    }

    const parsedTags = msTagsText
      .split(/,|\r?\n/)
      .map((t) => t.trim())
      .filter(Boolean);
    const sortNum = Math.max(0, Number.parseInt(msOrder, 10) || 0);

    setIsSavingMs(true);
    try {
      const payload = {
        year_label: msYear.trim(),
        title: msTitle.trim(),
        description: msDesc.trim(),
        category: msCategory,
        attendees_label: msAttendees.trim() || null,
        teams_label: msTeams.trim() || null,
        tags: parsedTags,
        image_url: msImageUrl.trim() || null,
        sort_order: sortNum,
        is_active: msActive,
      };

      if (editingMilestone) {
        const res = await updateAboutMilestone(editingMilestone.id, payload);
        if (res.error) {
          toast({
            variant: "error",
            title: "Couldn't update milestone",
            description: res.error.message,
          });
          return;
        }
        setMilestones((prev) =>
          prev.map((m) => (m.id === editingMilestone.id ? res.data : m))
        );
        toast({ variant: "success", title: "Milestone updated" });
      } else {
        const res = await createAboutMilestone(payload);
        if (res.error) {
          toast({
            variant: "error",
            title: "Couldn't add milestone",
            description: res.error.message,
          });
          return;
        }
        setMilestones((prev) => [...prev, res.data]);
        toast({ variant: "success", title: "Milestone added" });
      }

      setMilestoneModalOpen(false);
      router.refresh();
    } finally {
      setIsSavingMs(false);
    }
  };

  const handleToggleMilestoneActive = async (m: AboutMilestone) => {
    if (busyMilestoneId) return;
    setBusyMilestoneId(m.id);
    try {
      const res = await updateAboutMilestone(m.id, { is_active: !m.is_active });
      if (!res.error) {
        setMilestones((prev) =>
          prev.map((item) => (item.id === m.id ? res.data : item))
        );
        router.refresh();
      }
    } finally {
      setBusyMilestoneId(null);
    }
  };

  const handleNudgeMilestone = async (m: AboutMilestone, delta: -1 | 1) => {
    if (busyMilestoneId) return;
    const nextOrder = Math.max(0, m.sort_order + delta);
    if (nextOrder === m.sort_order) return;
    setBusyMilestoneId(m.id);
    try {
      const res = await updateAboutMilestone(m.id, { sort_order: nextOrder });
      if (!res.error) {
        setMilestones((prev) =>
          prev.map((item) => (item.id === m.id ? res.data : item))
        );
        router.refresh();
      }
    } finally {
      setBusyMilestoneId(null);
    }
  };

  const handleConfirmDeleteMilestone = async () => {
    if (!pendingDeleteMs || isSavingMs) return;
    setIsSavingMs(true);
    try {
      const res = await deleteAboutMilestone(pendingDeleteMs.id);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't delete milestone",
          description: res.error.message,
        });
        return;
      }
      setMilestones((prev) =>
        prev.filter((item) => item.id !== pendingDeleteMs.id)
      );
      setPendingDeleteMs(null);
      toast({ variant: "success", title: "Milestone removed" });
      router.refresh();
    } finally {
      setIsSavingMs(false);
    }
  };

  // ── Board leaders handlers ───────────────────────────────────────────────
  const openNewLeader = (preset?: {
    slotKey: BoardSlotKey;
    label: string;
    tier: BoardLeaderTier;
    order: number;
  }) => {
    setEditingLeader(null);
    setLeaderName("");
    setLeaderRoleTitle(preset?.label ?? "");
    setLeaderTier(preset?.tier ?? "executive");
    setLeaderSlotKey(preset?.slotKey ?? "");
    setLeaderAvatarUrl("");
    setLeaderLinkedin("");
    setLeaderOrder(String(preset?.order ?? leaders.length + 1));
    setLeaderActive(true);
    setLeaderModalOpen(true);
  };

  const openEditLeader = (leader: BoardLeader) => {
    setEditingLeader(leader);
    setLeaderName(leader.full_name);
    setLeaderRoleTitle(leader.role_title);
    setLeaderTier(leader.tier === "chairman" ? "chairman" : "executive");
    setLeaderSlotKey(leader.slot_key ?? "");
    setLeaderAvatarUrl(leader.avatar_url ?? "");
    setLeaderLinkedin(leader.linkedin_url ?? "");
    setLeaderOrder(String(leader.sort_order));
    setLeaderActive(leader.is_active);
    setLeaderModalOpen(true);
  };

  const handleSaveLeader = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!leaderName.trim() || !leaderRoleTitle.trim() || isSavingLeader) return;

    const rawLinkedin = leaderLinkedin.trim();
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

    const sortNum = Math.max(0, Number.parseInt(leaderOrder, 10) || 0);
    const resolvedSlot = (leaderSlotKey || null) as BoardSlotKey | null;
    const resolvedTier: BoardLeaderTier =
      resolvedSlot === "chairman" ? "chairman" : leaderTier;

    setIsSavingLeader(true);
    try {
      const payload = {
        full_name: leaderName.trim(),
        role_title: leaderRoleTitle.trim(),
        tier: resolvedTier,
        slot_key: resolvedSlot,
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
              in your Supabase SQL Editor to enable saving About Us copy, branch
              timeline milestones, Executive Board officers, and enriched
              committees.
            </p>
          </div>
        </div>
      )}

      {/* Sub-navigation bar + Live /about link */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#e2e8f0] bg-white px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "copy", label: "Page copy & stats" },
              {
                id: "timeline",
                label: `Legacy timeline (${milestones.length})`,
              },
              {
                id: "board",
                label: `Executive board (${leaders.length})`,
              },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`cursor-pointer rounded-[7px] px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                subTab === item.id
                  ? "bg-[#e7e9fe] text-[#0917a9]"
                  : "text-[#595959] hover:bg-[#f8fafc] hover:text-[#010318]"
              }`}
            >
              {item.label}
            </button>
          ))}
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

      {/* ── SUB-TAB 1: PAGE COPY, STATS & SPOTLIGHT ── */}
      {subTab === "copy" && (
        <AdminCard className="p-5">
          <h2 className="text-[20px] font-bold text-[#010318]">
            About Us page copy &amp; metrics
          </h2>
          <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
            Every headline, mission/vision card, story section, impact stat,
            technical track, spotlight banner, and CTA on <code>/about</code>.
          </p>

          <form onSubmit={handleSaveCopy} className="mt-5 space-y-6">
            {/* Hero */}
            <div className="space-y-3.5">
              <h3 className="text-[12px] font-bold tracking-wider text-[#0917a9] uppercase">
                1. Hero section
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
                <input
                  type="text"
                  required
                  aria-label="Mission title"
                  value={missionTitle}
                  onChange={(e) => setMissionTitle(e.target.value)}
                  className="h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
                <textarea
                  rows={3}
                  required
                  aria-label="Mission statement"
                  value={missionDesc}
                  onChange={(e) => setMissionDesc(e.target.value)}
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] text-[#010318]"
                />
              </div>

              <div className="space-y-3">
                <h3 className="text-[12px] font-bold tracking-wider text-[#0917a9] uppercase">
                  Vision card
                </h3>
                <input
                  type="text"
                  required
                  aria-label="Vision title"
                  value={visionTitle}
                  onChange={(e) => setVisionTitle(e.target.value)}
                  className="h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
                <textarea
                  rows={3}
                  required
                  aria-label="Vision statement"
                  value={visionDesc}
                  onChange={(e) => setVisionDesc(e.target.value)}
                  className="w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] text-[#010318]"
                />
              </div>
            </div>

            {/* Branch Story & Departments */}
            <div className="space-y-3.5 border-t border-[#e2e8f0] pt-5">
              <h3 className="text-[12px] font-bold tracking-wider text-[#0917a9] uppercase">
                2. Branch story &amp; departments (Timeline left column)
              </h3>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-[13px] font-semibold text-[#010318]">
                    Eyebrow pill
                  </label>
                  <input
                    type="text"
                    value={storyEyebrow}
                    onChange={(e) => setStoryEyebrow(e.target.value)}
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#010318]">
                    Story headline *
                  </label>
                  <input
                    type="text"
                    required
                    value={storyTitle}
                    onChange={(e) => setStoryTitle(e.target.value)}
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Story description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={storyDesc}
                  onChange={(e) => setStoryDesc(e.target.value)}
                  className="mt-1 w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] text-[#010318]"
                />
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Department pills (comma-separated)
                </label>
                <input
                  type="text"
                  value={storyDeptsText}
                  onChange={(e) => setStoryDeptsText(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                />
              </div>
            </div>

            {/* Technical Action Tracks */}
            <div className="space-y-3 border-t border-[#e2e8f0] pt-5">
              <div className="flex items-center justify-between">
                <h3 className="text-[12px] font-bold tracking-wider text-[#0917a9] uppercase">
                  Technical action tracks (workshops &amp; seminars)
                </h3>
                <AdminButton
                  variant="secondary"
                  onClick={() =>
                    setActionTracks((prev) => [
                      ...prev,
                      { title: "", sessions: "", trainees: "", topics: "" },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add track
                </AdminButton>
              </div>
              <div className="space-y-2.5">
                {actionTracks.map((track, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-3 md:grid-cols-[1.2fr_90px_90px_2fr_auto]"
                  >
                    <input
                      type="text"
                      value={track.title}
                      onChange={(e) =>
                        setActionTracks((prev) =>
                          prev.map((t, i) =>
                            i === idx ? { ...t, title: e.target.value } : t
                          )
                        )
                      }
                      placeholder="Track name"
                      className="h-[36px] rounded-[7px] border border-[#e2e8f0] bg-white px-2.5 text-[13px]"
                    />
                    <input
                      type="text"
                      value={track.sessions}
                      onChange={(e) =>
                        setActionTracks((prev) =>
                          prev.map((t, i) =>
                            i === idx ? { ...t, sessions: e.target.value } : t
                          )
                        )
                      }
                      placeholder="85+"
                      className="h-[36px] rounded-[7px] border border-[#e2e8f0] bg-white px-2.5 text-[13px]"
                    />
                    <input
                      type="text"
                      value={track.trainees}
                      onChange={(e) =>
                        setActionTracks((prev) =>
                          prev.map((t, i) =>
                            i === idx ? { ...t, trainees: e.target.value } : t
                          )
                        )
                      }
                      placeholder="80+"
                      className="h-[36px] rounded-[7px] border border-[#e2e8f0] bg-white px-2.5 text-[13px]"
                    />
                    <input
                      type="text"
                      value={track.topics}
                      onChange={(e) =>
                        setActionTracks((prev) =>
                          prev.map((t, i) =>
                            i === idx ? { ...t, topics: e.target.value } : t
                          )
                        )
                      }
                      placeholder="Key topics..."
                      className="h-[36px] rounded-[7px] border border-[#e2e8f0] bg-white px-2.5 text-[13px]"
                    />
                    <button
                      type="button"
                      aria-label="Remove track"
                      onClick={() =>
                        setActionTracks((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      className="inline-flex h-[36px] w-[36px] cursor-pointer items-center justify-center rounded-[7px] border border-[#e2e8f0] bg-white text-[#991b1b] hover:bg-[#fef2f2]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Spotlight & 3-Stat Bar (About 9) */}
            <div className="space-y-3.5 border-t border-[#e2e8f0] pt-5">
              <h3 className="text-[12px] font-bold tracking-wider text-[#0917a9] uppercase">
                3. Branch spotlight &amp; 3-column impact stats
              </h3>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-[13px] font-semibold text-[#010318]">
                    Spotlight heading *
                  </label>
                  <input
                    type="text"
                    required
                    value={spotlightTitle}
                    onChange={(e) => setSpotlightTitle(e.target.value)}
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#010318]">
                    Spotlight image
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="text"
                      value={spotlightImgUrl}
                      onChange={(e) => setSpotlightImgUrl(e.target.value)}
                      className="h-[38px] min-w-0 flex-1 rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                    />
                    <label className="inline-flex h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 text-[12px] font-semibold text-[#0917a9] hover:bg-[#e7e9fe]">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      {uploadingSpotlightImg ? "..." : "Upload"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(e) =>
                          void uploadAsset(
                            "about",
                            e.target.files?.[0] ?? null,
                            setUploadingSpotlightImg,
                            setSpotlightImgUrl
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Spotlight description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={spotlightDesc}
                  onChange={(e) => setSpotlightDesc(e.target.value)}
                  className="mt-1 w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px] text-[#010318]"
                />
              </div>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div>
                  <label className="block text-[13px] font-semibold text-[#010318]">
                    Highlight video URL{" "}
                    <span className="font-normal text-[#595959]">Optional</span>
                  </label>
                  <input
                    type="url"
                    value={spotlightVideoUrl}
                    onChange={(e) => setSpotlightVideoUrl(e.target.value)}
                    placeholder="YouTube embed or MP4 URL"
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#010318]">
                    Pill label
                  </label>
                  <input
                    type="text"
                    value={spotlightVideoLabel}
                    onChange={(e) => setSpotlightVideoLabel(e.target.value)}
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#010318]">
                    Duration badge
                  </label>
                  <input
                    type="text"
                    value={spotlightVideoDuration}
                    onChange={(e) => setSpotlightVideoDuration(e.target.value)}
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                  />
                </div>
              </div>

              {/* 3 Impact Stats */}
              <div className="space-y-2 pt-1">
                <p className="text-[12px] font-semibold text-[#595959]">
                  3-Column Impact Stats (under Spotlight banner)
                </p>
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                  {impactStats.slice(0, 3).map((stat, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] p-3"
                    >
                      <input
                        type="text"
                        value={stat.value}
                        onChange={(e) =>
                          setImpactStats((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, value: e.target.value } : s
                            )
                          )
                        }
                        placeholder="e.g. 2013"
                        className="h-[34px] w-full rounded-[7px] border border-[#e2e8f0] bg-white px-2.5 text-[14px] font-bold"
                      />
                      <textarea
                        rows={2}
                        value={stat.label}
                        onChange={(e) =>
                          setImpactStats((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, label: e.target.value } : s
                            )
                          )
                        }
                        placeholder="Context sentence..."
                        className="w-full rounded-[7px] border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-[12px]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Architecture Heading & Bottom CTA */}
            <div className="space-y-3.5 border-t border-[#e2e8f0] pt-5">
              <h3 className="text-[12px] font-bold tracking-wider text-[#0917a9] uppercase">
                4. Architecture heading &amp; bottom CTA
              </h3>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-[13px] font-semibold text-[#010318]">
                    Architecture title *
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
                    Architecture subtitle *
                  </label>
                  <input
                    type="text"
                    required
                    value={archSubtitle}
                    onChange={(e) => setArchSubtitle(e.target.value)}
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                  />
                </div>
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
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold text-[#010318]">
                    CTA background image
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="text"
                      value={ctaBgUrl}
                      onChange={(e) => setCtaBgUrl(e.target.value)}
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
                          void uploadAsset(
                            "about",
                            e.target.files?.[0] ?? null,
                            setUploadingCtaBg,
                            setCtaBgUrl
                          )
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
      )}

      {/* ── SUB-TAB 2: LEGACY TIMELINE MILESTONES ── */}
      {subTab === "timeline" && (
        <AdminCard className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-bold text-[#010318]">
                Branch legacy timeline
              </h2>
              <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                Chronological milestones and flagship events shown on the right
                spine of <code>/about</code>.
              </p>
            </div>
            <AdminButton variant="primary" onClick={openNewMilestone}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add milestone
            </AdminButton>
          </div>

          <div className="mt-4">
            {sortedMilestones.length === 0 ? (
              <AdminEmptyState
                title="No timeline milestones yet"
                description="Run the SQL migration to seed the 2013–2024 branch history or add your first milestone."
                action={
                  <AdminButton variant="primary" onClick={openNewMilestone}>
                    Add milestone
                  </AdminButton>
                }
              />
            ) : (
              <AdminTableContainer ariaLabel="Branch timeline milestones">
                <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                      <th className="px-4 font-medium">Milestone</th>
                      <th className="w-28 px-3 font-medium">Category</th>
                      <th className="w-28 px-3 font-medium">Visibility</th>
                      <th className="w-64 px-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {sortedMilestones.map((m) => {
                      const busy = busyMilestoneId === m.id;
                      return (
                        <tr key={m.id} className="bg-white">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#010318]">
                              {m.year_label} · {m.title}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-[12px] text-[#595959]">
                              {[m.attendees_label, m.teams_label, m.description]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          </td>
                          <td className="px-3">
                            <AdminBadge
                              tone={m.category === "plus" ? "primary" : "neutral"}
                            >
                              {m.category}
                            </AdminBadge>
                          </td>
                          <td className="px-3">
                            <AdminBadge
                              tone={m.is_active ? "success" : "neutral"}
                            >
                              {m.is_active ? "Visible" : "Hidden"}
                            </AdminBadge>
                          </td>
                          <td className="px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busy || m.sort_order <= 0}
                                onClick={() => handleNudgeMilestone(m, -1)}
                                aria-label={`Move ${m.title} up`}
                                className="inline-flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[6px] border border-[#e2e8f0] bg-white text-[#0917a9] hover:bg-[#f8fafc] disabled:opacity-40"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleNudgeMilestone(m, 1)}
                                aria-label={`Move ${m.title} down`}
                                className="inline-flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[6px] border border-[#e2e8f0] bg-white text-[#0917a9] hover:bg-[#f8fafc] disabled:opacity-40"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <AdminButton
                                variant="secondary"
                                onClick={() => openEditMilestone(m)}
                              >
                                Edit
                              </AdminButton>
                              <AdminButton
                                variant="secondary"
                                disabled={busy}
                                onClick={() => handleToggleMilestoneActive(m)}
                              >
                                {m.is_active ? "Hide" : "Show"}
                              </AdminButton>
                              <AdminButton
                                variant="danger"
                                onClick={() => setPendingDeleteMs(m)}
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
        </AdminCard>
      )}

      {/* ── SUB-TAB 3: EXECUTIVE BOARD (5 CANONICAL SLOTS + FULL CRUD) ── */}
      {subTab === "board" && (
        <div className="flex flex-col gap-4">
          {/* Canonical 6-slot Quick-Assign Card */}
          <AdminCard className="p-5">
            <h2 className="text-[18px] font-bold text-[#010318]">
              Team tree structure
            </h2>
            <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
              Chairman → Vice Technical, Vice Non-Technical, Web Master,
              Secretary, Treasurer → Committees. Assign each board seat below.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {CANONICAL_BOARD_SLOTS.map((slot) => {
                const assigned =
                  leaders.find((l) => l.slot_key === slot.slotKey) ?? null;
                return (
                  <div
                    key={slot.slotKey}
                    className="flex flex-col justify-between gap-3 rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] p-3.5"
                  >
                    <div>
                      <AdminBadge
                        tone={slot.tier === "chairman" ? "primary" : "neutral"}
                      >
                        {slot.label}
                      </AdminBadge>
                      <p className="mt-2 truncate text-[14px] font-bold text-[#010318]">
                        {assigned ? assigned.full_name : "Unassigned"}
                      </p>
                      <p className="truncate text-[12px] text-[#595959]">
                        {assigned
                          ? assigned.is_active
                            ? "Visible on /about"
                            : "Hidden"
                          : "Click to assign officer"}
                      </p>
                    </div>
                    <AdminButton
                      variant={assigned ? "secondary" : "primary"}
                      className="w-full"
                      onClick={() =>
                        assigned
                          ? openEditLeader(assigned)
                          : openNewLeader(slot)
                      }
                    >
                      {assigned ? "Edit officer" : "Assign"}
                    </AdminButton>
                  </div>
                );
              })}
            </div>
          </AdminCard>

          {/* All Board Leaders Table */}
          <AdminCard className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[20px] font-bold text-[#010318]">
                  All board leaders
                </h2>
                <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
                  Reorder, hide, edit, or add additional Executive Board
                  officers.
                </p>
              </div>
              <AdminButton variant="primary" onClick={() => openNewLeader()}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add leader
              </AdminButton>
            </div>

            <div className="mt-4">
              {sortedLeaders.length === 0 ? (
                <AdminEmptyState
                  title="No board leaders assigned yet"
                  description="Use the 5 quick-assign seat cards above to assign your Chairman, Vice Technical, Vice Non-Technical, Web Master, and Secretary."
                />
              ) : (
                <AdminTableContainer ariaLabel="Executive Board leaders">
                  <table className="w-full min-w-[660px] border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                        <th className="px-4 font-medium">Leader</th>
                        <th className="w-40 px-3 font-medium">Tree slot</th>
                        <th className="w-28 px-3 font-medium">Visibility</th>
                        <th className="w-64 px-4 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0]">
                      {sortedLeaders.map((leader) => {
                        const busy = busyLeaderId === leader.id;
                        const slotMeta = CANONICAL_BOARD_SLOTS.find(
                          (s) => s.slotKey === leader.slot_key
                        );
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
                                  leader.tier === "chairman"
                                    ? "primary"
                                    : "neutral"
                                }
                              >
                                {slotMeta?.label ??
                                  (leader.tier === "chairman"
                                    ? "Chairman"
                                    : "Executive")}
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
                                  onClick={() =>
                                    handleNudgeLeaderOrder(leader, -1)
                                  }
                                  aria-label={`Move ${leader.full_name} up`}
                                  className="inline-flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[6px] border border-[#e2e8f0] bg-white text-[#0917a9] hover:bg-[#f8fafc] disabled:opacity-40"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    handleNudgeLeaderOrder(leader, 1)
                                  }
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
                                  onClick={() =>
                                    handleToggleLeaderActive(leader)
                                  }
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
          </AdminCard>
        </div>
      )}

      {/* ── MODAL: ADD / EDIT MILESTONE ── */}
      <AdminModal
        open={milestoneModalOpen}
        onClose={() => setMilestoneModalOpen(false)}
        title={
          editingMilestone ? `Edit ${editingMilestone.title}` : "Add milestone"
        }
        description="Appears on the chronological legacy spine on /about."
        maxWidthClass="max-w-xl"
        footer={
          <>
            <AdminButton
              variant="secondary"
              onClick={() => setMilestoneModalOpen(false)}
              disabled={isSavingMs}
            >
              Cancel
            </AdminButton>
            <AdminButton
              type="submit"
              form="milestone-form"
              variant="primary"
              disabled={
                isSavingMs || !msYear.trim() || !msTitle.trim() || !msDesc.trim()
              }
            >
              {isSavingMs ? "Saving..." : "Save milestone"}
            </AdminButton>
          </>
        }
      >
        <form
          id="milestone-form"
          onSubmit={handleSaveMilestone}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Year / Season *
              </label>
              <input
                type="text"
                required
                value={msYear}
                onChange={(e) => setMsYear(e.target.value)}
                placeholder="e.g. 2024 / 2025"
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Category
              </label>
              <AdminSelect
                size="md"
                ariaLabel="Milestone category"
                value={msCategory}
                onValueChange={(next) =>
                  setMsCategory(next as AboutMilestoneCategory)
                }
                options={[
                  { value: "milestone", label: "Branch Milestone" },
                  { value: "robotics", label: "Robotics Era" },
                  { value: "plus", label: "PLUS! Edition" },
                  { value: "event", label: "Flagship Event" },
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
                value={msOrder}
                onChange={(e) => setMsOrder(e.target.value)}
                className="mt-1 h-[40px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#010318]">
              Title *
            </label>
            <input
              type="text"
              required
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              placeholder="e.g. PLUS! — 4th Edition"
              className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#010318]">
              Description *
            </label>
            <textarea
              rows={3}
              required
              value={msDesc}
              onChange={(e) => setMsDesc(e.target.value)}
              className="mt-1 w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 text-[13px]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Attendees badge
              </label>
              <input
                type="text"
                value={msAttendees}
                onChange={(e) => setMsAttendees(e.target.value)}
                placeholder="e.g. 400 Attendees"
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Teams badge
              </label>
              <input
                type="text"
                value={msTeams}
                onChange={(e) => setMsTeams(e.target.value)}
                placeholder="e.g. 48 Teams"
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#010318]">
              Track tags (comma-separated)
            </label>
            <input
              type="text"
              value={msTagsText}
              onChange={(e) => setMsTagsText(e.target.value)}
              placeholder="Robotics, Classic Control, Civil & Arch"
              className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#010318]">
              Event photo{" "}
              <span className="font-normal text-[#595959]">Optional</span>
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="url"
                value={msImageUrl}
                onChange={(e) => setMsImageUrl(e.target.value)}
                placeholder="https://... or upload photo"
                className="h-[38px] flex-1 rounded-[8px] border border-[#e2e8f0] px-3 text-[13px]"
              />
              <label className="inline-flex h-[38px] cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 text-[12px] font-semibold text-[#0917a9] hover:bg-[#e7e9fe]">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {uploadingMsImg ? "..." : "Upload"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) =>
                    void uploadAsset(
                      "milestones",
                      e.target.files?.[0] ?? null,
                      setUploadingMsImg,
                      setMsImageUrl
                    )
                  }
                />
              </label>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#010318]">
            <input
              type="checkbox"
              checked={msActive}
              onChange={(e) => setMsActive(e.target.checked)}
              className="h-4 w-4 accent-[#0917a9]"
            />
            Visible on the public About Us timeline
          </label>
        </form>
      </AdminModal>

      {/* ── MODAL: ADD / EDIT LEADER ── */}
      <AdminModal
        open={leaderModalOpen}
        onClose={() => setLeaderModalOpen(false)}
        title={
          editingLeader ? `Edit ${editingLeader.full_name}` : "Assign board leader"
        }
        description="Appears in the Chairman → Executive Board tree on /about."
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
                  : "Save officer"}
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
                placeholder="e.g. Vice Technical, Web Master"
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Team tree seat
              </label>
              <AdminSelect
                size="md"
                ariaLabel="Team tree seat"
                value={leaderSlotKey}
                onValueChange={(next) => {
                  setLeaderSlotKey(next);
                  const matched = CANONICAL_BOARD_SLOTS.find(
                    (s) => s.slotKey === next
                  );
                  if (matched) {
                    setLeaderTier(matched.tier);
                    if (!leaderRoleTitle.trim()) {
                      setLeaderRoleTitle(matched.label);
                    }
                    setLeaderOrder(String(matched.order));
                  }
                }}
                options={[
                  { value: "", label: "Additional Executive Officer" },
                  { value: "chairman", label: "Chairman (Top node)" },
                  { value: "vice_technical", label: "Vice Technical" },
                  { value: "vice_non_technical", label: "Vice Non-Technical" },
                  { value: "web_master", label: "Web Master" },
                  { value: "secretary", label: "Secretary" },
                  { value: "treasurer", label: "Treasurer" },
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

          <div className="space-y-2">
            <label className="block text-[13px] font-semibold text-[#010318]">
              Portrait photo{" "}
              <span className="font-normal text-[#595959]">Optional</span>
            </label>
            <div className="flex items-center gap-3 rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] p-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#cbd5e1] bg-[#010318] text-xs font-bold text-white">
                {leaderAvatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={leaderAvatarUrl}
                    alt={leaderName || "Board leader portrait"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>
                    {(leaderName || leaderRoleTitle || "BL")
                      .trim()
                      .slice(0, 2)
                      .toUpperCase()}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#cbd5e1] bg-white px-3 text-[12px] font-semibold text-[#0917a9] hover:bg-[#e7e9fe]">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    {uploadingAvatar
                      ? "Saving..."
                      : leaderAvatarUrl
                        ? "Change Photo"
                        : "Upload Photo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        const picked = e.target.files?.[0] ?? null;
                        if (picked) setPendingLeaderCrop(picked);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>
                  {leaderAvatarUrl && (
                    <button
                      type="button"
                      onClick={() => setLeaderAvatarUrl("")}
                      className="cursor-pointer text-[12px] font-medium text-[#991b1b] hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  value={leaderAvatarUrl}
                  onChange={(e) => setLeaderAvatarUrl(e.target.value)}
                  placeholder="https://... or upload photo"
                  className="h-[34px] w-full rounded-[8px] border border-[#e2e8f0] bg-white px-2.5 text-[12px] text-[#595959]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#010318]">
              LinkedIn URL{" "}
              <span className="font-normal text-[#595959]">Optional</span>
            </label>
            <input
              type="text"
              inputMode="url"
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

      <AdminConfirmDialog
        open={Boolean(pendingDeleteMs)}
        onClose={() => setPendingDeleteMs(null)}
        onConfirm={handleConfirmDeleteMilestone}
        title="Delete timeline milestone"
        description={`Remove "${pendingDeleteMs?.title ?? ""}" from the About Us timeline?`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={isSavingMs}
      />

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

      <AvatarCropperModal
        file={pendingLeaderCrop}
        tone="light"
        title="Crop Board Leader Portrait"
        onCancel={() => setPendingLeaderCrop(null)}
        onConfirm={async (croppedFile) => {
          const saved = await handleLeaderAvatarUpload(croppedFile);
          if (saved) {
            setPendingLeaderCrop(null);
          }
        }}
      />
    </div>
  );
}
