"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Copy, Plus, Search, Trash2, Upload } from "lucide-react";
import type { MyAccessContext } from "@/services/auth.service";
import {
  createCommittee,
  deleteCommittee,
  getCommitteeViceHeads,
  updateCommittee,
} from "@/services/committees.service";
import {
  createNewsPost,
  deleteNewsPost,
  updateNewsPost,
} from "@/services/news.service";
import {
  createEmailTemplate,
  deleteEmailSubscriber,
  deleteEmailTemplate,
  setSubscriberStatus,
  updateEmailTemplate,
} from "@/services/newsletter.service";
import type { SiteMediaFile } from "@/services/storage.service";
import {
  deleteStorageFile,
  uploadSiteMedia,
} from "@/services/storage.service";
import { useToast } from "@/hooks/useToast";
import type {
  AboutMilestone,
  AboutPageContent,
  BoardLeader,
  Committee,
  EmailLog,
  EmailSubscriber,
  EmailTemplate,
  Json,
  NewsPost,
  NewsStatus,
} from "@/types/database.types";
import { AboutUsCmsPanel } from "@/components/admin/settings/AboutUsCmsPanel";
import MarkdownEditor from "@/components/admin/ui/MarkdownEditor";
import AvatarCropperModal from "@/components/ui/AvatarCropperModal";
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminConfirmDialog,
  AdminEmptyState,
  AdminModal,
  AdminPageHeader,
  AdminSelect,
  AdminTabBar,
  AdminTableContainer,
  type AdminBadgeTone,
} from "@/components/admin/ui/AdminPrimitives";
import { formatAdminDate } from "@/components/admin/recruitment/RecruitmentClient";

type SettingsTab = "subscribers" | "logs" | "templates" | "content" | "about";
type ContentFilter = "all" | "news" | "committees" | "media";

interface ViceHeadDraft {
  id: string;
  name: string;
  avatar_url: string;
  linkedin_url: string;
}

type CommCropTarget =
  | { role: "head" }
  | { role: "vice"; index: number };

function createViceDraft(
  init?: Partial<Omit<ViceHeadDraft, "id">>
): ViceHeadDraft {
  return {
    id: `vice-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: init?.name ?? "",
    avatar_url: init?.avatar_url ?? "",
    linkedin_url: init?.linkedin_url ?? "",
  };
}

function normalizeOptionalExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return null;
}

function getEmailLogBadge(status: string): {
  label: string;
  tone: AdminBadgeTone;
} {
  if (status === "sent") return { label: "Delivered", tone: "success" };
  if (status === "failed") return { label: "Failed", tone: "danger" };
  return { label: "Queued", tone: "primary" };
}

function getNewsBadge(status: NewsStatus): {
  label: string;
  tone: AdminBadgeTone;
} {
  if (status === "published") return { label: "Published", tone: "success" };
  if (status === "archived") return { label: "Archived", tone: "warning" };
  return { label: "Draft", tone: "neutral" };
}

export function SettingsClient({
  access,
  initialTab = "subscribers",
  initialSubscribers,
  initialLogs,
  initialTemplates,
  initialNews,
  initialCommittees,
  initialMedia,
  initialAboutContent,
  initialAboutMilestones,
  initialBoardLeaders,
  aboutSchemaReady,
}: {
  access: MyAccessContext;
  initialTab?: SettingsTab;
  initialSubscribers: EmailSubscriber[];
  initialLogs: EmailLog[];
  initialTemplates: EmailTemplate[];
  initialNews: NewsPost[];
  initialCommittees: Committee[];
  initialMedia: SiteMediaFile[];
  initialAboutContent: AboutPageContent;
  initialAboutMilestones: AboutMilestone[];
  initialBoardLeaders: BoardLeader[];
  aboutSchemaReady: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const safeInitialTab: SettingsTab =
    (initialTab === "content" || initialTab === "about") && !access.isAdmin
      ? "subscribers"
      : initialTab;
  const [activeTab, setActiveTab] = useState<SettingsTab>(safeInitialTab);

  // ── Subscribers state ────────────────────────────────────────────────────
  const [subscribers, setSubscribers] =
    useState<EmailSubscriber[]>(initialSubscribers);
  const [subSearch, setSubSearch] = useState("");
  const [subStatusFilter, setSubStatusFilter] = useState("all");
  const [managingSub, setManagingSub] = useState<EmailSubscriber | null>(null);
  const [isUpdatingSub, setIsUpdatingSub] = useState(false);
  const [pendingDeleteSub, setPendingDeleteSub] =
    useState<EmailSubscriber | null>(null);

  // ── Delivery logs state ──────────────────────────────────────────────────
  const [logSearch, setLogSearch] = useState("");
  const [logOutcomeFilter, setLogOutcomeFilter] = useState("all");
  const [viewingLog, setViewingLog] = useState<EmailLog | null>(null);

  // ── Email templates state ────────────────────────────────────────────────
  const [templates, setTemplates] = useState<EmailTemplate[]>(initialTemplates);
  const [previewTemplate, setPreviewTemplate] = useState<EmailTemplate | null>(
    null
  );
  const [tplModalOpen, setTplModalOpen] = useState(false);
  const [editingTpl, setEditingTpl] = useState<EmailTemplate | null>(null);
  const [tplKey, setTplKey] = useState("");
  const [tplSubject, setTplSubject] = useState("");
  const [tplHtmlBody, setTplHtmlBody] = useState("");
  const [tplActive, setTplActive] = useState(true);
  const [isSavingTpl, setIsSavingTpl] = useState(false);
  const [pendingDeleteTpl, setPendingDeleteTpl] =
    useState<EmailTemplate | null>(null);

  // ── Website content state (Admin+) ───────────────────────────────────────
  const [contentFilter, setContentFilter] = useState<ContentFilter>("all");
  const [newsPosts, setNewsPosts] = useState<NewsPost[]>(initialNews);
  const [committees, setCommittees] = useState<Committee[]>(initialCommittees);
  const [mediaFiles, setMediaFiles] = useState<SiteMediaFile[]>(initialMedia);
  const [busyContentKey, setBusyContentKey] = useState<string | null>(null);

  // News modal
  const [newsModalOpen, setNewsModalOpen] = useState(false);
  const [editingNews, setEditingNews] = useState<NewsPost | null>(null);
  const [newsTitle, setNewsTitle] = useState("");
  const [newsContent, setNewsContent] = useState("");
  const [newsCoverUrl, setNewsCoverUrl] = useState("");
  const [newsStatus, setNewsStatus] = useState<NewsStatus>("draft");
  const [isSavingNews, setIsSavingNews] = useState(false);
  const [pendingDeleteNews, setPendingDeleteNews] = useState<NewsPost | null>(
    null
  );

  // Committee modal
  const [commModalOpen, setCommModalOpen] = useState(false);
  const [editingComm, setEditingComm] = useState<Committee | null>(null);
  const [commName, setCommName] = useState("");
  const [commFullName, setCommFullName] = useState("");
  const [commDesc, setCommDesc] = useState("");
  const [commIconUrl, setCommIconUrl] = useState("");
  const [commMemberCount, setCommMemberCount] = useState("0");
  const [commStatLabel, setCommStatLabel] = useState("");
  const [commStatValue, setCommStatValue] = useState("");
  const [commWhatWeDoText, setCommWhatWeDoText] = useState("");
  const [commWhoCanJoin, setCommWhoCanJoin] = useState("");
  const [commWhatYouLearnText, setCommWhatYouLearnText] = useState("");
  const [commActivitiesText, setCommActivitiesText] = useState("");
  const [commCareerGrowth, setCommCareerGrowth] = useState("");
  const [commSortOrder, setCommSortOrder] = useState("0");
  const [commAccepting, setCommAccepting] = useState(true);
  const [commHeadName, setCommHeadName] = useState("");
  const [commHeadAvatar, setCommHeadAvatar] = useState("");
  const [commHeadLinkedin, setCommHeadLinkedin] = useState("");
  const [commViceHeads, setCommViceHeads] = useState<ViceHeadDraft[]>(() => [
    createViceDraft(),
  ]);
  const [uploadingCommIcon, setUploadingCommIcon] = useState(false);
  const [uploadingCommPhoto, setUploadingCommPhoto] = useState<string | null>(
    null
  );
  const [pendingCommCrop, setPendingCommCrop] = useState<{
    target: CommCropTarget;
    file: File;
  } | null>(null);
  const [isSavingComm, setIsSavingComm] = useState(false);
  const [pendingDeleteComm, setPendingDeleteComm] = useState<Committee | null>(
    null
  );

  // Media preview & upload
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [viewingMedia, setViewingMedia] = useState<SiteMediaFile | null>(null);
  const [pendingDeleteMedia, setPendingDeleteMedia] =
    useState<SiteMediaFile | null>(null);

  // ── Filtered lists ───────────────────────────────────────────────────────
  const filteredSubscribers = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    return subscribers.filter((s) => {
      if (subStatusFilter === "subscribed" && !s.is_subscribed) return false;
      if (subStatusFilter === "unsubscribed" && s.is_subscribed) return false;
      if (q && !s.email.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [subSearch, subStatusFilter, subscribers]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return initialLogs.filter((l) => {
      if (logOutcomeFilter !== "all" && l.status !== logOutcomeFilter) {
        return false;
      }
      if (q) {
        const hay = `${l.recipient_email} ${l.subject ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialLogs, logOutcomeFilter, logSearch]);

  // ── Subscribers actions ──────────────────────────────────────────────────
  const handleToggleSubscriber = async (sub: EmailSubscriber) => {
    if (isUpdatingSub) return;
    setIsUpdatingSub(true);
    try {
      const nextState = !sub.is_subscribed;
      const res = await setSubscriberStatus(sub.id, nextState);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't update subscriber",
          description: res.error.message,
        });
        return;
      }
      setSubscribers((prev) =>
        prev.map((item) => (item.id === sub.id ? res.data : item))
      );
      setManagingSub(res.data);
      toast({
        variant: "success",
        title: nextState ? "Subscriber reactivated" : "Subscriber unsubscribed",
        description: sub.email,
      });
      router.refresh();
    } finally {
      setIsUpdatingSub(false);
    }
  };

  const handleConfirmDeleteSub = async () => {
    if (!pendingDeleteSub || isUpdatingSub) return;
    setIsUpdatingSub(true);
    try {
      const res = await deleteEmailSubscriber(pendingDeleteSub.id);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't delete subscriber",
          description: res.error.message,
        });
        return;
      }
      setSubscribers((prev) =>
        prev.filter((s) => s.id !== pendingDeleteSub.id)
      );
      setManagingSub(null);
      setPendingDeleteSub(null);
      toast({ variant: "success", title: "Subscriber removed" });
      router.refresh();
    } finally {
      setIsUpdatingSub(false);
    }
  };

  // ── Templates actions ────────────────────────────────────────────────────
  const openNewTemplate = () => {
    setEditingTpl(null);
    setTplKey("");
    setTplSubject("");
    setTplHtmlBody("");
    setTplActive(true);
    setTplModalOpen(true);
  };

  const openEditTemplate = (tpl: EmailTemplate) => {
    setEditingTpl(tpl);
    setTplKey(tpl.template_key);
    setTplSubject(tpl.subject);
    setTplHtmlBody(tpl.html_body);
    setTplActive(tpl.is_active);
    setTplModalOpen(true);
  };

  const handleSaveTemplate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!tplKey.trim() || !tplSubject.trim() || !tplHtmlBody.trim() || isSavingTpl) {
      return;
    }
    setIsSavingTpl(true);
    try {
      if (editingTpl) {
        const res = await updateEmailTemplate(editingTpl.id, {
          template_key: tplKey.trim(),
          subject: tplSubject.trim(),
          html_body: tplHtmlBody,
          is_active: tplActive,
        });
        if (res.error) {
          toast({
            variant: "error",
            title: "Couldn't update template",
            description: res.error.message,
          });
          return;
        }
        setTemplates((prev) =>
          prev.map((t) => (t.id === editingTpl.id ? res.data : t))
        );
        toast({ variant: "success", title: "Template updated" });
      } else {
        const res = await createEmailTemplate({
          template_key: tplKey.trim(),
          subject: tplSubject.trim(),
          html_body: tplHtmlBody,
          is_active: tplActive,
        });
        if (res.error) {
          toast({
            variant: "error",
            title: "Couldn't create template",
            description: res.error.message,
          });
          return;
        }
        setTemplates((prev) => [...prev, res.data]);
        toast({ variant: "success", title: "Template created" });
      }
      setTplModalOpen(false);
      router.refresh();
    } finally {
      setIsSavingTpl(false);
    }
  };

  const handleConfirmDeleteTpl = async () => {
    if (!pendingDeleteTpl || isSavingTpl) return;
    setIsSavingTpl(true);
    try {
      const res = await deleteEmailTemplate(pendingDeleteTpl.id);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't delete template",
          description: res.error.message,
        });
        return;
      }
      setTemplates((prev) => prev.filter((t) => t.id !== pendingDeleteTpl.id));
      setPendingDeleteTpl(null);
      toast({ variant: "success", title: "Template deleted" });
      router.refresh();
    } finally {
      setIsSavingTpl(false);
    }
  };

  // ── Website Content: News actions ────────────────────────────────────────
  const openNewArticle = () => {
    setEditingNews(null);
    setNewsTitle("");
    setNewsContent("");
    setNewsCoverUrl("");
    setNewsStatus("draft");
    setNewsModalOpen(true);
  };

  const openEditArticle = (post: NewsPost) => {
    setEditingNews(post);
    setNewsTitle(post.title);
    setNewsContent(post.content);
    setNewsCoverUrl(post.cover_image_url ?? "");
    setNewsStatus(post.status);
    setNewsModalOpen(true);
  };

  const handleSaveNews = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newsTitle.trim() || !newsContent.trim() || isSavingNews) return;
    setIsSavingNews(true);
    try {
      const payload = {
        title: newsTitle.trim(),
        content: newsContent.trim(),
        cover_image_url: newsCoverUrl.trim() || null,
        status: newsStatus,
        published_at:
          newsStatus === "published" ? new Date().toISOString() : undefined,
      };
      if (editingNews) {
        const res = await updateNewsPost(editingNews.id, payload);
        if (res.error) {
          toast({
            variant: "error",
            title: "Couldn't update article",
            description: res.error.message,
          });
          return;
        }
        setNewsPosts((prev) =>
          prev.map((p) => (p.id === editingNews.id ? res.data : p))
        );
        toast({ variant: "success", title: "Article saved" });
      } else {
        const res = await createNewsPost(payload);
        if (res.error) {
          toast({
            variant: "error",
            title: "Couldn't create article",
            description: res.error.message,
          });
          return;
        }
        setNewsPosts((prev) => [res.data, ...prev]);
        toast({ variant: "success", title: "Article created" });
      }
      setNewsModalOpen(false);
      router.refresh();
    } finally {
      setIsSavingNews(false);
    }
  };

  const handleQuickNewsStatus = async (
    post: NewsPost,
    nextStatus: NewsStatus
  ) => {
    const key = `news-${post.id}`;
    if (busyContentKey) return;
    setBusyContentKey(key);
    try {
      const res = await updateNewsPost(post.id, {
        status: nextStatus,
        published_at:
          nextStatus === "published" ? new Date().toISOString() : undefined,
      });
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't update article",
          description: res.error.message,
        });
        return;
      }
      setNewsPosts((prev) =>
        prev.map((p) => (p.id === post.id ? res.data : p))
      );
      toast({
        variant: "success",
        title: `Article ${nextStatus}`,
        description: post.title,
      });
      router.refresh();
    } finally {
      setBusyContentKey(null);
    }
  };

  const handleConfirmDeleteNews = async () => {
    if (!pendingDeleteNews || isSavingNews) return;
    setIsSavingNews(true);
    try {
      const res = await deleteNewsPost(pendingDeleteNews.id);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't delete article",
          description: res.error.message,
        });
        return;
      }
      setNewsPosts((prev) => prev.filter((p) => p.id !== pendingDeleteNews.id));
      setPendingDeleteNews(null);
      toast({ variant: "success", title: "Article deleted" });
      router.refresh();
    } finally {
      setIsSavingNews(false);
    }
  };

  // ── Website Content: Committees actions ──────────────────────────────────
  const openNewCommittee = () => {
    setEditingComm(null);
    setCommName("");
    setCommFullName("");
    setCommDesc("");
    setCommIconUrl("");
    setCommMemberCount("0");
    setCommStatLabel("");
    setCommStatValue("");
    setCommWhatWeDoText("");
    setCommWhoCanJoin("");
    setCommWhatYouLearnText("");
    setCommActivitiesText("");
    setCommCareerGrowth("");
    setCommSortOrder(String(committees.length + 1));
    setCommAccepting(true);
    setCommHeadName("");
    setCommHeadAvatar("");
    setCommHeadLinkedin("");
    setCommViceHeads([createViceDraft()]);
    setCommModalOpen(true);
  };

  const openEditCommittee = (c: Committee) => {
    setEditingComm(c);
    setCommName(c.name);
    setCommFullName(c.full_name ?? "");
    setCommDesc(c.description ?? "");
    setCommIconUrl(c.icon_url ?? "");
    setCommMemberCount(String(c.member_count ?? 0));
    setCommStatLabel(c.stat_label ?? "");
    setCommStatValue(c.stat_value ?? "");
    const existingWhatWeDo =
      Array.isArray(c.what_we_do) && c.what_we_do.length > 0
        ? c.what_we_do
        : Array.isArray(c.tasks)
          ? c.tasks
          : [];
    setCommWhatWeDoText(existingWhatWeDo.join("\n"));
    setCommWhoCanJoin(c.who_can_join ?? "");
    setCommWhatYouLearnText(
      Array.isArray(c.what_you_learn) ? c.what_you_learn.join("\n") : ""
    );
    setCommActivitiesText(
      Array.isArray(c.activities_experience)
        ? c.activities_experience.join("\n")
        : ""
    );
    setCommCareerGrowth(c.career_growth ?? "");
    setCommSortOrder(String(c.sort_order ?? 0));
    setCommAccepting(c.accepting_members);
    setCommHeadName(c.head_name ?? "");
    setCommHeadAvatar(c.head_avatar_url ?? "");
    setCommHeadLinkedin(c.head_linkedin_url ?? "");
    const existingVices = getCommitteeViceHeads(c);
    setCommViceHeads(
      existingVices.length > 0
        ? existingVices.map((v) =>
            createViceDraft({
              name: v.name,
              avatar_url: v.avatar_url ?? "",
              linkedin_url: v.linkedin_url ?? "",
            })
          )
        : [createViceDraft()]
    );
    setCommModalOpen(true);
  };

  const updateViceHeadField = (
    index: number,
    field: "name" | "avatar_url" | "linkedin_url",
    value: string
  ) => {
    setCommViceHeads((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  };

  const handleUploadCommLeaderPhoto = async (
    target: CommCropTarget,
    file: File | null
  ): Promise<boolean> => {
    if (!file || uploadingCommPhoto) return false;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "error",
        title: "Photo too large",
        description: "Profile photos must be 5 MB or smaller.",
      });
      return false;
    }
    const uploadKey =
      target.role === "head" ? "head" : `vice-${target.index}`;
    setUploadingCommPhoto(uploadKey);
    try {
      const res = await uploadSiteMedia("committees", file);
      if (res.error) {
        toast({
          variant: "error",
          title: "Photo upload failed",
          description: res.error.message,
        });
        return false;
      }

      const nextUrl = res.data.publicUrl;
      let nextVicesSnapshot = commViceHeads;
      if (target.role === "head") {
        setCommHeadAvatar(nextUrl);
      } else {
        nextVicesSnapshot = commViceHeads.map((v, idx) =>
          idx === target.index ? { ...v, avatar_url: nextUrl } : v
        );
        setCommViceHeads(nextVicesSnapshot);
      }

      // Immediately persist the cropped photo when editing an existing committee
      // so it appears on the public About Us page right after clicking "Save Photo".
      if (editingComm) {
        const isMissingCol = (msg: string) =>
          /column .* does not exist|could not find the .* column/i.test(msg);

        let saveRes;
        if (target.role === "head") {
          saveRes = await updateCommittee(editingComm.id, {
            head_avatar_url: nextUrl,
          });
        } else {
          const serializedVices = nextVicesSnapshot
            .map((v) => ({
              name: v.name.trim(),
              avatar_url: v.avatar_url.trim() || null,
              linkedin_url: normalizeOptionalExternalUrl(v.linkedin_url),
            }))
            .filter((v) => v.name || v.avatar_url || v.linkedin_url);
          const primaryVice = serializedVices[0] ?? null;

          saveRes = await updateCommittee(editingComm.id, {
            vice_heads: serializedVices as unknown as Json,
            vice_name: primaryVice?.name || null,
            vice_avatar_url: primaryVice?.avatar_url ?? null,
            vice_linkedin_url: primaryVice?.linkedin_url ?? null,
          });
          if (saveRes.error && isMissingCol(saveRes.error.message)) {
            if (target.index === 0) {
              saveRes = await updateCommittee(editingComm.id, {
                vice_avatar_url: nextUrl,
              });
            } else {
              toast({
                variant: "error",
                title: "Photo uploaded — migration needed for multiple Vice Heads",
                description:
                  "Run supabase/migrations/20260425_committee_multiple_vice_heads.sql in Supabase SQL Editor to save additional Vice Heads.",
              });
              return true;
            }
          }
        }

        if (saveRes.error) {
          toast({
            variant: "error",
            title: "Photo uploaded, couldn't save committee",
            description: saveRes.error.message,
          });
          return false;
        }
        setEditingComm(saveRes.data);
        setCommittees((prev) =>
          prev.map((c) => (c.id === editingComm.id ? saveRes.data : c))
        );
        router.refresh();
        toast({
          variant: "success",
          title:
            target.role === "head"
              ? "Committee head photo saved"
              : `Vice head ${target.index > 0 ? `#${target.index + 1} ` : ""}photo saved`,
          description: "Now live on the public About Us page.",
        });
        return true;
      }

      toast({
        variant: "success",
        title:
          target.role === "head"
            ? "Committee head photo uploaded"
            : "Vice head photo uploaded",
        description: "Click Create committee below to finish saving.",
      });
      return true;
    } finally {
      setUploadingCommPhoto(null);
    }
  };

  const handleUploadCommIcon = async (file: File | null) => {
    if (!file || uploadingCommIcon) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "error",
        title: "Icon too large",
        description: "Committee icons must be 5 MB or smaller.",
      });
      return;
    }
    setUploadingCommIcon(true);
    try {
      const res = await uploadSiteMedia("committees", file);
      if (res.error) {
        toast({
          variant: "error",
          title: "Icon upload failed",
          description: res.error.message,
        });
        return;
      }
      setCommIconUrl(res.data.publicUrl);
      toast({ variant: "success", title: "Committee icon uploaded" });
    } finally {
      setUploadingCommIcon(false);
    }
  };

  const handleToggleCommitteeIntake = async (c: Committee) => {
    const key = `comm-${c.id}`;
    if (busyContentKey) return;
    setBusyContentKey(key);
    try {
      const nextAccepting = !c.accepting_members;
      const res = await updateCommittee(c.id, {
        accepting_members: nextAccepting,
      });
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't update committee",
          description: res.error.message,
        });
        return;
      }
      setCommittees((prev) =>
        prev.map((item) => (item.id === c.id ? res.data : item))
      );
      toast({
        variant: "success",
        title: nextAccepting ? "Committee intake opened" : "Committee intake closed",
        description: c.name,
      });
      router.refresh();
    } finally {
      setBusyContentKey(null);
    }
  };

  const handleSaveCommittee = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!commName.trim() || isSavingComm) return;
    setIsSavingComm(true);
    try {
      const parseLines = (raw: string) =>
        raw
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean);
      const parsedWhatWeDo = parseLines(commWhatWeDoText);
      const parsedWhatYouLearn = parseLines(commWhatYouLearnText);
      const parsedActivities = parseLines(commActivitiesText);
      const parsedMembers = Math.max(
        0,
        Number.parseInt(commMemberCount, 10) || 0
      );
      const parsedOrder = Math.max(0, Number.parseInt(commSortOrder, 10) || 0);

      const cleanViceHeads = commViceHeads
        .map((v) => ({
          name: v.name.trim(),
          avatar_url: v.avatar_url.trim() || null,
          linkedin_url: normalizeOptionalExternalUrl(v.linkedin_url),
        }))
        .filter((v) => v.name || v.avatar_url || v.linkedin_url);
      const primaryVice = cleanViceHeads[0] ?? null;

      const basePayload = {
        name: commName.trim(),
        description: commDesc.trim() || null,
        accepting_members: commAccepting,
      };
      const legacyExtendedPayload = {
        ...basePayload,
        full_name: commFullName.trim() || null,
        icon_url: commIconUrl.trim() || null,
        member_count: parsedMembers,
        stat_label: commStatLabel.trim() || null,
        stat_value: commStatValue.trim() || null,
        tasks: parsedWhatWeDo,
        sort_order: parsedOrder,
        head_name: commHeadName.trim() || null,
        head_avatar_url: commHeadAvatar.trim() || null,
        head_linkedin_url: normalizeOptionalExternalUrl(commHeadLinkedin),
        vice_name: primaryVice?.name || null,
        vice_avatar_url: primaryVice?.avatar_url ?? null,
        vice_linkedin_url: primaryVice?.linkedin_url ?? null,
      };
      const richWithoutMultiVicePayload = {
        ...legacyExtendedPayload,
        what_we_do: parsedWhatWeDo,
        who_can_join: commWhoCanJoin.trim() || null,
        what_you_learn: parsedWhatYouLearn,
        activities_experience: parsedActivities,
        career_growth: commCareerGrowth.trim() || null,
      };
      const extendedPayload = {
        ...richWithoutMultiVicePayload,
        vice_heads: cleanViceHeads as unknown as Json,
      };
      const isMissingColumnError = (msg: string) =>
        /column .* does not exist|could not find the .* column/i.test(msg);

      let usedLegacyViceFallback = false;
      if (editingComm) {
        let res = await updateCommittee(editingComm.id, extendedPayload);
        if (res.error && isMissingColumnError(res.error.message)) {
          usedLegacyViceFallback = true;
          res = await updateCommittee(
            editingComm.id,
            richWithoutMultiVicePayload
          );
        }
        if (res.error && isMissingColumnError(res.error.message)) {
          res = await updateCommittee(editingComm.id, legacyExtendedPayload);
        }
        if (res.error && isMissingColumnError(res.error.message)) {
          res = await updateCommittee(editingComm.id, basePayload);
        }
        if (res.error) {
          toast({
            variant: "error",
            title: "Couldn't update committee",
            description: res.error.message,
          });
          return;
        }
        setCommittees((prev) =>
          prev
            .map((c) => (c.id === editingComm.id ? res.data : c))
            .sort(
              (a, b) =>
                (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
                a.name.localeCompare(b.name)
            )
        );
        toast({
          variant:
            usedLegacyViceFallback && cleanViceHeads.length > 1
              ? "error"
              : "success",
          title:
            usedLegacyViceFallback && cleanViceHeads.length > 1
              ? "Committee saved (migration needed for extra Vice Heads)"
              : "Committee saved",
          description:
            usedLegacyViceFallback && cleanViceHeads.length > 1
              ? "Run 20260425_committee_multiple_vice_heads.sql in Supabase to store more than one Vice Head."
              : undefined,
        });
      } else {
        let res = await createCommittee(extendedPayload);
        if (res.error && isMissingColumnError(res.error.message)) {
          usedLegacyViceFallback = true;
          res = await createCommittee(richWithoutMultiVicePayload);
        }
        if (res.error && isMissingColumnError(res.error.message)) {
          res = await createCommittee(legacyExtendedPayload);
        }
        if (res.error && isMissingColumnError(res.error.message)) {
          res = await createCommittee(basePayload);
        }
        if (res.error) {
          toast({
            variant: "error",
            title: "Couldn't create committee",
            description: res.error.message,
          });
          return;
        }
        setCommittees((prev) =>
          [...prev, res.data].sort(
            (a, b) =>
              (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
              a.name.localeCompare(b.name)
          )
        );
        toast({ variant: "success", title: "Committee created" });
      }
      setCommModalOpen(false);
      router.refresh();
    } finally {
      setIsSavingComm(false);
    }
  };

  const handleConfirmDeleteCommittee = async () => {
    if (!pendingDeleteComm || isSavingComm) return;
    setIsSavingComm(true);
    try {
      const res = await deleteCommittee(pendingDeleteComm.id);
      if (res.error) {
        toast({
          variant: "error",
          title: "Couldn't delete committee",
          description: res.error.message,
        });
        return;
      }
      setCommittees((prev) =>
        prev.filter((c) => c.id !== pendingDeleteComm.id)
      );
      setCommModalOpen(false);
      setPendingDeleteComm(null);
      toast({ variant: "success", title: "Committee deleted" });
      router.refresh();
    } finally {
      setIsSavingComm(false);
    }
  };

  // ── Website Content: Site Media actions ──────────────────────────────────
  const handleUploadSiteImage = async (file: File | null) => {
    if (!file || uploadingMedia) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "error",
        title: "Image too large",
        description: "Site images must be 5 MB or smaller.",
      });
      return;
    }
    setUploadingMedia(true);
    try {
      const res = await uploadSiteMedia("general", file);
      if (res.error) {
        toast({
          variant: "error",
          title: "Upload failed",
          description: res.error.message,
        });
        return;
      }
      const newEntry: SiteMediaFile = {
        name: res.data.path.split("/").pop() ?? file.name,
        path: res.data.path,
        publicUrl: res.data.publicUrl,
        createdAt: new Date().toISOString(),
        size: file.size,
      };
      setMediaFiles((prev) => [newEntry, ...prev]);
      toast({
        variant: "success",
        title: "Image uploaded to site-media",
        description: newEntry.name,
      });
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleConfirmDeleteMedia = async () => {
    if (!pendingDeleteMedia) return;
    const res = await deleteStorageFile("site-media", pendingDeleteMedia.path);
    if (res.error) {
      toast({
        variant: "error",
        title: "Couldn't delete image",
        description: res.error.message,
      });
      return;
    }
    setMediaFiles((prev) =>
      prev.filter((m) => m.path !== pendingDeleteMedia.path)
    );
    setViewingMedia(null);
    setPendingDeleteMedia(null);
    toast({ variant: "success", title: "Image removed from site-media" });
  };

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast({ variant: "success", title: "Public URL copied" });
    } catch {
      toast({ variant: "error", title: "Couldn't copy URL" });
    }
  };

  const headerCopy = {
    subscribers: {
      title: "Email operations",
      subtitle: "Manage newsletter subscriptions and inspect email delivery.",
    },
    logs: {
      title: "Email delivery logs",
      subtitle: "Inspect delivery status and provider responses.",
    },
    templates: {
      title: "Email templates",
      subtitle: access.isAdmin
        ? "Browse, create, and update reusable branch email templates."
        : "Browse reusable branch email templates (read-only for HR / Staff).",
    },
    content: {
      title: "Website content",
      subtitle: "Manage public news, committees, and website media.",
    },
    about: {
      title: "About Us page",
      subtitle:
        "Manage the public About Us page copy and Executive Board leadership.",
    },
  }[activeTab];

  const tabs = [
    { id: "subscribers", label: "Subscribers", count: subscribers.length },
    { id: "logs", label: "Delivery logs", count: initialLogs.length },
    { id: "templates", label: "Email templates", count: templates.length },
    ...(access.isAdmin
      ? [
          { id: "content", label: "Website content" },
          { id: "about", label: "About Us page" },
        ]
      : []),
  ];

  return (
    <>
      <AdminPageHeader
        title={headerCopy.title}
        subtitle={headerCopy.subtitle}
        role={access.role}
      />

      <AdminTabBar
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id as SettingsTab)}
        tabs={tabs}
      />

      {/* ── TAB 1: SUBSCRIBERS ── */}
      {activeTab === "subscribers" && (
        <AdminCard className="p-5">
          <h2 className="text-[20px] font-bold text-[#010318]">
            Newsletter subscribers
          </h2>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="Search by email"
                aria-label="Search subscribers by email"
                className="h-[34px] w-full rounded-[7px] border border-[#e2e8f0] bg-white pr-3 pl-9 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
            </div>

            <AdminSelect
              size="sm"
              variant="accent"
              ariaLabel="Filter subscribers by status"
              value={subStatusFilter}
              onValueChange={setSubStatusFilter}
              options={[
                { value: "all", label: "All statuses" },
                { value: "subscribed", label: "Subscribed" },
                { value: "unsubscribed", label: "Unsubscribed" },
              ]}
              className="w-auto min-w-[150px]"
            />
          </div>

          <div className="mt-4">
            {filteredSubscribers.length === 0 ? (
              <AdminEmptyState
                title="No newsletter subscribers found"
                description="Visitors who subscribe via the footer form appear here."
              />
            ) : (
              <AdminTableContainer ariaLabel="Newsletter subscribers">
                <table className="w-full min-w-[580px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                      <th className="px-4 font-medium">Email</th>
                      <th className="w-40 px-3 font-medium">Source</th>
                      <th className="w-36 px-3 font-medium">Status</th>
                      <th className="w-32 px-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {filteredSubscribers.map((sub) => (
                      <tr key={sub.id} className="bg-white">
                        <td className="px-4 py-3 font-semibold text-[#010318]">
                          {sub.email}
                        </td>
                        <td className="px-3 font-medium text-[#010318]">
                          {sub.user_id ? "Signed-in account" : "Public website"}
                        </td>
                        <td className="px-3">
                          <AdminBadge
                            tone={sub.is_subscribed ? "success" : "neutral"}
                          >
                            {sub.is_subscribed ? "Subscribed" : "Unsubscribed"}
                          </AdminBadge>
                        </td>
                        <td className="px-4">
                          <AdminButton
                            variant="secondary"
                            onClick={() => setManagingSub(sub)}
                          >
                            Manage
                          </AdminButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </AdminTableContainer>
            )}
          </div>
        </AdminCard>
      )}

      {/* ── TAB 2: DELIVERY LOGS ── */}
      {activeTab === "logs" && (
        <AdminCard className="p-5">
          <h2 className="text-[20px] font-bold text-[#010318]">
            Recent email activity
          </h2>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search recipient or subject"
                aria-label="Search email delivery logs"
                className="h-[34px] w-full rounded-[7px] border border-[#e2e8f0] bg-white pr-3 pl-9 text-[13px] text-[#010318] placeholder:text-[#94a3b8] focus-visible:border-[#0917a9] focus-visible:outline-none"
              />
            </div>

            <AdminSelect
              size="sm"
              variant="accent"
              ariaLabel="Filter email logs by outcome"
              value={logOutcomeFilter}
              onValueChange={setLogOutcomeFilter}
              options={[
                { value: "all", label: "All outcomes" },
                { value: "sent", label: "Delivered" },
                { value: "queued", label: "Queued" },
                { value: "failed", label: "Failed" },
              ]}
              className="w-auto min-w-[150px]"
            />
          </div>

          <div className="mt-4">
            {filteredLogs.length === 0 ? (
              <AdminEmptyState
                title="No email logs found"
                description="Outbound branch emails and provider delivery statuses appear here."
              />
            ) : (
              <AdminTableContainer ariaLabel="Email delivery logs">
                <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                      <th className="px-4 font-medium">Message</th>
                      <th className="w-36 px-3 font-medium">Sent</th>
                      <th className="w-32 px-3 font-medium">Status</th>
                      <th className="w-36 px-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {filteredLogs.map((log) => {
                      const badge = getEmailLogBadge(log.status);
                      return (
                        <tr key={log.id} className="bg-white">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#010318]">
                              {log.subject ?? "Untitled email"}
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#595959]">
                              {log.recipient_email}
                            </p>
                          </td>
                          <td className="px-3 font-medium text-[#010318] whitespace-nowrap">
                            {formatAdminDate(log.sent_at ?? log.created_at)}
                          </td>
                          <td className="px-3">
                            <AdminBadge tone={badge.tone}>
                              {badge.label}
                            </AdminBadge>
                          </td>
                          <td className="px-4">
                            <AdminButton
                              variant="secondary"
                              onClick={() => setViewingLog(log)}
                            >
                              View details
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

      {/* ── TAB 3: EMAIL TEMPLATES ── */}
      {activeTab === "templates" && (
        <AdminCard className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[20px] font-bold text-[#010318]">
              Reusable templates
            </h2>
            {access.isAdmin && (
              <AdminButton variant="primary" onClick={openNewTemplate}>
                New template
              </AdminButton>
            )}
          </div>

          <div className="mt-4">
            {templates.length === 0 ? (
              <AdminEmptyState
                title="No email templates yet"
                description={
                  access.isAdmin
                    ? "Create a reusable HTML template for newsletters, event follow-ups, or onboarding."
                    : "Email templates created by Admins will appear here for read-only reference."
                }
                action={
                  access.isAdmin ? (
                    <AdminButton variant="primary" onClick={openNewTemplate}>
                      New template
                    </AdminButton>
                  ) : undefined
                }
              />
            ) : (
              <AdminTableContainer ariaLabel="Email templates">
                <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                      <th className="px-4 font-medium">Template</th>
                      <th className="w-32 px-3 font-medium">Status</th>
                      <th className="w-36 px-3 font-medium">Updated</th>
                      <th className="w-52 px-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    {templates.map((tpl) => (
                      <tr key={tpl.id} className="bg-white">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#010318]">
                            {tpl.subject}
                          </p>
                          <p className="mt-0.5 font-mono text-[12px] text-[#595959]">
                            {tpl.template_key}
                          </p>
                        </td>
                        <td className="px-3">
                          <AdminBadge
                            tone={tpl.is_active ? "success" : "neutral"}
                          >
                            {tpl.is_active ? "Active" : "Inactive"}
                          </AdminBadge>
                        </td>
                        <td className="px-3 font-medium text-[#010318] whitespace-nowrap">
                          {formatAdminDate(tpl.updated_at)}
                        </td>
                        <td className="px-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <AdminButton
                              variant="secondary"
                              onClick={() => setPreviewTemplate(tpl)}
                            >
                              Preview
                            </AdminButton>
                            {access.isAdmin && (
                              <>
                                <AdminButton
                                  variant="secondary"
                                  onClick={() => openEditTemplate(tpl)}
                                >
                                  Edit
                                </AdminButton>
                                <AdminButton
                                  variant="danger"
                                  onClick={() => setPendingDeleteTpl(tpl)}
                                >
                                  Delete
                                </AdminButton>
                              </>
                            )}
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
      )}

      {/* ── TAB 4: WEBSITE CONTENT (Admin+ ONLY, Figma 3:4911) ── */}
      {activeTab === "content" && access.isAdmin && (
        <AdminCard className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[20px] font-bold text-[#010318]">
              Publishing tools
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#0917a9] transition-colors hover:bg-[#f8fafc]">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {uploadingMedia ? "Uploading..." : "Upload image"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) =>
                    void handleUploadSiteImage(e.target.files?.[0] ?? null)
                  }
                />
              </label>
              <AdminButton
                variant="secondary"
                onClick={() => router.push("/admin/team?tab=officers")}
              >
                Executive Officers ({initialBoardLeaders.length})
              </AdminButton>
              <AdminButton variant="secondary" onClick={openNewCommittee}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                New committee
              </AdminButton>
              <AdminButton variant="primary" onClick={openNewArticle}>
                New article
              </AdminButton>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "All content" },
                { id: "news", label: `News (${newsPosts.length})` },
                { id: "committees", label: `Committees (${committees.length})` },
                { id: "media", label: `Media (${mediaFiles.length})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setContentFilter(f.id)}
                className={`cursor-pointer rounded-[6px] px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                  contentFilter === f.id
                    ? "bg-[#e7e9fe] text-[#0917a9]"
                    : "bg-[#f8fafc] text-[#595959] hover:text-[#010318]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="mt-4">
            {((contentFilter === "all" &&
              newsPosts.length === 0 &&
              committees.length === 0 &&
              mediaFiles.length === 0) ||
              (contentFilter === "news" && newsPosts.length === 0) ||
              (contentFilter === "committees" && committees.length === 0) ||
              (contentFilter === "media" && mediaFiles.length === 0)) ? (
              <AdminEmptyState
                title="No content items yet"
                description="Create a news article, add a committee, or upload a site image using the actions above."
              />
            ) : (
            <AdminTableContainer ariaLabel="Public website content">
              <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="h-[36px] bg-[#f8fafc] text-[#595959]">
                    <th className="px-4 font-medium">Content</th>
                    <th className="w-32 px-3 font-medium">Type</th>
                    <th className="w-32 px-3 font-medium">State</th>
                    <th className="w-64 px-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2e8f0]">
                  {(contentFilter === "all" || contentFilter === "news") &&
                    newsPosts.map((post) => {
                      const badge = getNewsBadge(post.status);
                      const busy = busyContentKey === `news-${post.id}`;
                      return (
                        <tr key={`news-${post.id}`} className="bg-white">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#010318]">
                              {post.title}
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#595959]">
                              {post.status === "published"
                                ? "Live news article"
                                : post.status === "archived"
                                  ? "Archived news article"
                                  : "Draft news article"}
                            </p>
                          </td>
                          <td className="px-3 font-medium text-[#010318]">
                            News
                          </td>
                          <td className="px-3">
                            <AdminBadge tone={badge.tone}>
                              {badge.label}
                            </AdminBadge>
                          </td>
                          <td className="px-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <AdminButton
                                variant="secondary"
                                onClick={() => openEditArticle(post)}
                              >
                                Edit
                              </AdminButton>
                              {post.status !== "published" ? (
                                <AdminButton
                                  variant="primary"
                                  disabled={busy}
                                  onClick={() =>
                                    handleQuickNewsStatus(post, "published")
                                  }
                                >
                                  Publish
                                </AdminButton>
                              ) : (
                                <AdminButton
                                  variant="secondary"
                                  disabled={busy}
                                  onClick={() =>
                                    handleQuickNewsStatus(post, "archived")
                                  }
                                >
                                  Archive
                                </AdminButton>
                              )}
                              <AdminButton
                                variant="danger"
                                onClick={() => setPendingDeleteNews(post)}
                              >
                                Delete
                              </AdminButton>
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                  {(contentFilter === "all" ||
                    contentFilter === "committees") &&
                    committees.map((c) => {
                      const busy = busyContentKey === `comm-${c.id}`;
                      return (
                        <tr key={`comm-${c.id}`} className="bg-white">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#010318]">
                              {c.name}
                            </p>
                            <p className="mt-0.5 text-[12px] text-[#595959]">
                              Public committee listing
                            </p>
                          </td>
                          <td className="px-3 font-medium text-[#010318]">
                            Committee
                          </td>
                          <td className="px-3">
                            <AdminBadge
                              tone={c.accepting_members ? "success" : "neutral"}
                            >
                              {c.accepting_members ? "Recruiting" : "Closed"}
                            </AdminBadge>
                          </td>
                          <td className="px-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <AdminButton
                                variant="secondary"
                                onClick={() => openEditCommittee(c)}
                              >
                                Edit
                              </AdminButton>
                              <AdminButton
                                variant="secondary"
                                disabled={busy}
                                onClick={() => handleToggleCommitteeIntake(c)}
                              >
                                {c.accepting_members
                                  ? "Close intake"
                                  : "Open intake"}
                              </AdminButton>
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                  {(contentFilter === "all" || contentFilter === "media") &&
                    mediaFiles.map((file) => (
                      <tr key={`media-${file.path}`} className="bg-white">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#010318]">
                            {file.name}
                          </p>
                          <p className="mt-0.5 text-[12px] text-[#595959]">
                            Public site image ({file.path})
                          </p>
                        </td>
                        <td className="px-3 font-medium text-[#010318]">
                          Media
                        </td>
                        <td className="px-3">
                          <AdminBadge tone="success">Available</AdminBadge>
                        </td>
                        <td className="px-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <AdminButton
                              variant="secondary"
                              onClick={() => setViewingMedia(file)}
                            >
                              View image
                            </AdminButton>
                            <AdminButton
                              variant="secondary"
                              onClick={() => handleCopyUrl(file.publicUrl)}
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              Copy URL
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

          <p className="mt-3 text-[12px] font-medium text-[#595959]">
            Committee deletion is available from the committee detail modal.
          </p>
        </AdminCard>
      )}

      {/* ── TAB 5: ABOUT US CMS (Admin+ ONLY) ── */}
      {activeTab === "about" && access.isAdmin && (
        <AboutUsCmsPanel
          initialContent={initialAboutContent}
          initialMilestones={initialAboutMilestones}
          initialLeaders={initialBoardLeaders}
          schemaReady={aboutSchemaReady}
        />
      )}

      {/* ── MODALS ── */}
      {/* Manage Subscriber */}
      <AdminModal
        open={Boolean(managingSub)}
        onClose={() => setManagingSub(null)}
        title="Manage subscriber"
        description={managingSub?.email}
        maxWidthClass="max-w-md"
        footer={
          managingSub && (
            <div className="flex w-full items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteSub(managingSub)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[13px] font-medium text-[#991b1b] hover:bg-[#fef2f2]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
              <div className="flex items-center gap-2">
                <AdminButton
                  variant="secondary"
                  onClick={() => setManagingSub(null)}
                >
                  Close
                </AdminButton>
                <AdminButton
                  variant="primary"
                  disabled={isUpdatingSub}
                  onClick={() => handleToggleSubscriber(managingSub)}
                >
                  {managingSub.is_subscribed
                    ? "Mark Unsubscribed"
                    : "Mark Subscribed"}
                </AdminButton>
              </div>
            </div>
          )
        }
      >
        {managingSub && (
          <div className="space-y-2 text-[13px]">
            <p className="text-[#595959]">
              Subscribed on:{" "}
              <strong className="text-[#010318]">
                {formatAdminDate(managingSub.subscribed_at)}
              </strong>
            </p>
            <p className="text-[#595959]">
              Status:{" "}
              <strong className="text-[#010318]">
                {managingSub.is_subscribed ? "Subscribed" : "Unsubscribed"}
              </strong>
            </p>
          </div>
        )}
      </AdminModal>

      {/* Email Log Details */}
      <AdminModal
        open={Boolean(viewingLog)}
        onClose={() => setViewingLog(null)}
        title="Delivery details"
        description={viewingLog?.subject ?? "Outbound email log"}
        footer={
          <AdminButton variant="secondary" onClick={() => setViewingLog(null)}>
            Close
          </AdminButton>
        }
      >
        {viewingLog && (
          <div className="divide-y divide-[#e2e8f0] rounded-[8px] border border-[#e2e8f0] text-[13px]">
            <div className="grid grid-cols-[140px_1fr] gap-2 px-3 py-2">
              <span className="text-[#595959]">Recipient</span>
              <span className="font-medium text-[#010318]">
                {viewingLog.recipient_email}
              </span>
            </div>
            <div className="grid grid-cols-[140px_1fr] gap-2 px-3 py-2">
              <span className="text-[#595959]">Status</span>
              <span className="font-medium capitalize text-[#010318]">
                {viewingLog.status}
              </span>
            </div>
            <div className="grid grid-cols-[140px_1fr] gap-2 px-3 py-2">
              <span className="text-[#595959]">Provider ID</span>
              <span className="break-all font-mono text-[12px] text-[#010318]">
                {viewingLog.provider_message_id ?? "—"}
              </span>
            </div>
            <div className="grid grid-cols-[140px_1fr] gap-2 px-3 py-2">
              <span className="text-[#595959]">Error message</span>
              <span className="text-[#991b1b]">
                {viewingLog.error_message ?? "None"}
              </span>
            </div>
          </div>
        )}
      </AdminModal>

      {/* Template Preview (sandboxed iframe prevents script execution) */}
      <AdminModal
        open={Boolean(previewTemplate)}
        onClose={() => setPreviewTemplate(null)}
        title={previewTemplate?.subject ?? "Template preview"}
        description={previewTemplate?.template_key}
        maxWidthClass="max-w-2xl"
        footer={
          <AdminButton
            variant="secondary"
            onClick={() => setPreviewTemplate(null)}
          >
            Close
          </AdminButton>
        }
      >
        {previewTemplate && (
          <iframe
            title={`Preview of ${previewTemplate.template_key}`}
            sandbox=""
            srcDoc={previewTemplate.html_body}
            className="h-[380px] w-full rounded-[8px] border border-[#e2e8f0] bg-white"
          />
        )}
      </AdminModal>

      {/* Create / Edit Template */}
      <AdminModal
        open={tplModalOpen}
        onClose={() => setTplModalOpen(false)}
        title={editingTpl ? "Edit email template" : "New email template"}
        maxWidthClass="max-w-xl"
        footer={
          <>
            <AdminButton
              variant="secondary"
              onClick={() => setTplModalOpen(false)}
            >
              Cancel
            </AdminButton>
            <AdminButton
              type="submit"
              form="tpl-form"
              variant="primary"
              disabled={isSavingTpl}
            >
              {isSavingTpl ? "Saving..." : "Save template"}
            </AdminButton>
          </>
        }
      >
        <form id="tpl-form" onSubmit={handleSaveTemplate} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Template key *
              </label>
              <input
                type="text"
                required
                value={tplKey}
                onChange={(e) => setTplKey(e.target.value)}
                placeholder="Enter template key"
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 font-mono text-[13px] text-[#010318]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Subject *
              </label>
              <input
                type="text"
                required
                value={tplSubject}
                onChange={(e) => setTplSubject(e.target.value)}
                placeholder="Enter email subject"
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[13px] font-semibold text-[#010318]">
              HTML body *
            </label>
            <textarea
              required
              rows={7}
              value={tplHtmlBody}
              onChange={(e) => setTplHtmlBody(e.target.value)}
              placeholder="Enter HTML email body..."
              className="mt-1 w-full rounded-[8px] border border-[#e2e8f0] px-3 py-2 font-mono text-[12px] text-[#010318]"
            />
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#010318]">
            <input
              type="checkbox"
              checked={tplActive}
              onChange={(e) => setTplActive(e.target.checked)}
              className="h-4 w-4 accent-[#0917a9]"
            />
            Template is active
          </label>
        </form>
      </AdminModal>

      {/* Create / Edit News Article */}
      <AdminModal
        open={newsModalOpen}
        onClose={() => setNewsModalOpen(false)}
        title={editingNews ? "Edit news article" : "New news article"}
        maxWidthClass="max-w-xl"
        footer={
          <>
            <AdminButton
              variant="secondary"
              onClick={() => setNewsModalOpen(false)}
            >
              Cancel
            </AdminButton>
            <AdminButton
              type="submit"
              form="news-form"
              variant="primary"
              disabled={isSavingNews}
            >
              {isSavingNews ? "Saving..." : "Save article"}
            </AdminButton>
          </>
        }
      >
        <form id="news-form" onSubmit={handleSaveNews} className="space-y-3.5">
          <div>
            <label className="block text-[13px] font-semibold text-[#010318]">
              Article title *
            </label>
            <input
              type="text"
              required
              value={newsTitle}
              onChange={(e) => setNewsTitle(e.target.value)}
              placeholder="Enter article title"
              className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Status
              </label>
              <AdminSelect
                size="md"
                ariaLabel="Article status"
                value={newsStatus}
                onValueChange={(next) => setNewsStatus(next as NewsStatus)}
                options={[
                  { value: "draft", label: "Draft" },
                  { value: "published", label: "Published" },
                  { value: "archived", label: "Archived" },
                ]}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Cover image URL (optional)
              </label>
              <input
                type="url"
                value={newsCoverUrl}
                onChange={(e) => setNewsCoverUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="news-article-body"
              className="mb-1.5 block text-[13px] font-semibold text-[#010318]"
            >
              Article body *
            </label>
            <MarkdownEditor
              id="news-article-body"
              required
              rows={6}
              value={newsContent}
              onChange={setNewsContent}
              placeholder="Write the announcement or news recap..."
            />
          </div>
        </form>
      </AdminModal>

      {/* Create / Edit Committee (with About Us drawer details + Delete inside modal) */}
      <AdminModal
        open={commModalOpen}
        onClose={() => setCommModalOpen(false)}
        title={editingComm ? `Edit ${editingComm.name}` : "New committee"}
        description="Controls the public committee listing and its About Us details drawer."
        maxWidthClass="max-w-xl"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            {editingComm ? (
              <button
                type="button"
                onClick={() => setPendingDeleteComm(editingComm)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[13px] font-medium text-[#991b1b] hover:bg-[#fef2f2]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete committee
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <AdminButton
                variant="secondary"
                onClick={() => setCommModalOpen(false)}
              >
                Cancel
              </AdminButton>
              <AdminButton
                type="submit"
                form="comm-form"
                variant="primary"
                disabled={isSavingComm}
              >
                {isSavingComm ? "Saving..." : "Save committee"}
              </AdminButton>
            </div>
          </div>
        }
      >
        <form
          id="comm-form"
          onSubmit={handleSaveCommittee}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Short name / code *
              </label>
              <input
                type="text"
                required
                value={commName}
                onChange={(e) => setCommName(e.target.value)}
                placeholder="e.g. Web, PR, HR"
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Full display name
              </label>
              <input
                type="text"
                value={commFullName}
                onChange={(e) => setCommFullName(e.target.value)}
                placeholder="e.g. Web Development"
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="committee-brief-overview"
              className="mb-1.5 block text-[13px] font-semibold text-[#010318]"
            >
              Brief Overview (Role in IEEE)
            </label>
            <MarkdownEditor
              id="committee-brief-overview"
              rows={4}
              value={commDesc}
              onChange={setCommDesc}
              placeholder="A brief intro explaining the committee's core role inside IEEE SVU SB..."
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Display order
              </label>
              <input
                type="number"
                min={0}
                value={commSortOrder}
                onChange={(e) => setCommSortOrder(e.target.value)}
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Members stat
              </label>
              <input
                type="number"
                min={0}
                value={commMemberCount}
                onChange={(e) => setCommMemberCount(e.target.value)}
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Stat label
              </label>
              <input
                type="text"
                value={commStatLabel}
                onChange={(e) => setCommStatLabel(e.target.value)}
                placeholder="e.g. Projects"
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Stat value
              </label>
              <input
                type="text"
                value={commStatValue}
                onChange={(e) => setCommStatValue(e.target.value)}
                placeholder="e.g. 16 or 50+"
                className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-[#010318]">
              Committee icon URL{" "}
              <span className="font-normal text-[#595959]">Optional</span>
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={commIconUrl}
                onChange={(e) => setCommIconUrl(e.target.value)}
                placeholder="Leave blank for default badge or upload image"
                className="h-[38px] flex-1 rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] text-[#010318]"
              />
              <label className="inline-flex h-[38px] cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc] px-3 text-[12px] font-semibold text-[#0917a9] hover:bg-[#e7e9fe]">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {uploadingCommIcon ? "..." : "Upload"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  className="sr-only"
                  onChange={(e) =>
                    void handleUploadCommIcon(e.target.files?.[0] ?? null)
                  }
                />
              </label>
            </div>
          </div>

          {/* Committee Leadership: Head & Vice Heads PFPs */}
          <div className="rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12px] font-bold tracking-wide text-[#0917a9] uppercase">
                Committee Leadership (Head &amp; Vice Heads)
              </p>
              <button
                type="button"
                onClick={() =>
                  setCommViceHeads((prev) => [...prev, createViceDraft()])
                }
                className="inline-flex h-[30px] cursor-pointer items-center gap-1 rounded-[6px] border border-[#cbd5e1] bg-white px-2.5 text-[12px] font-semibold text-[#0917a9] transition-colors hover:border-[#0917a9] hover:bg-[#e7e9fe]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Vice Head
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-2.5 rounded-[8px] border border-[#e2e8f0] bg-white p-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#cbd5e1] bg-[#010318] text-[11px] font-bold text-white">
                    {commHeadAvatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={commHeadAvatar}
                        alt={commHeadName || "Committee Head"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>
                        {(commHeadName || "HD").trim().slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold text-[#010318]">
                      Committee Head
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <label className="inline-flex h-[30px] cursor-pointer items-center gap-1 rounded-[6px] border border-[#cbd5e1] bg-[#f8fafc] px-2.5 text-[12px] font-semibold text-[#0917a9] hover:bg-[#e7e9fe]">
                        <Upload className="h-3 w-3" aria-hidden="true" />
                        {uploadingCommPhoto === "head"
                          ? "Saving..."
                          : commHeadAvatar
                            ? "Change PFP"
                            : "Upload PFP"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={(e) => {
                            const picked = e.target.files?.[0] ?? null;
                            if (picked) {
                              setPendingCommCrop({
                                target: { role: "head" },
                                file: picked,
                              });
                            }
                            e.currentTarget.value = "";
                          }}
                        />
                      </label>
                      {commHeadAvatar && (
                        <button
                          type="button"
                          onClick={() => setCommHeadAvatar("")}
                          className="cursor-pointer text-[11px] font-medium text-[#991b1b] hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                <input
                  type="text"
                  value={commHeadName}
                  onChange={(e) => setCommHeadName(e.target.value)}
                  placeholder="Head full name"
                  className="h-[36px] w-full rounded-[8px] border border-[#e2e8f0] px-2.5 text-[13px] text-[#010318]"
                />
                <input
                  type="text"
                  value={commHeadAvatar}
                  onChange={(e) => setCommHeadAvatar(e.target.value)}
                  placeholder="Profile photo URL"
                  className="h-[34px] w-full rounded-[8px] border border-[#e2e8f0] px-2.5 text-[12px] text-[#595959]"
                />
                <input
                  type="text"
                  inputMode="url"
                  value={commHeadLinkedin}
                  onChange={(e) => setCommHeadLinkedin(e.target.value)}
                  placeholder="LinkedIn URL (optional)"
                  className="h-[36px] w-full rounded-[8px] border border-[#e2e8f0] px-2.5 text-[12px] text-[#010318]"
                />
              </div>

              {commViceHeads.map((vice, idx) => (
                <div
                  key={vice.id}
                  className="space-y-2.5 rounded-[8px] border border-[#e2e8f0] bg-white p-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#cbd5e1] bg-[#010318] text-[11px] font-bold text-white">
                      {vice.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={vice.avatar_url}
                          alt={vice.name || `Vice Head ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>
                          {(vice.name || "VH").trim().slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[12px] font-semibold text-[#010318]">
                          {commViceHeads.length > 1
                            ? `Vice Head ${idx + 1}`
                            : "Vice Head"}
                        </p>
                        {commViceHeads.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setCommViceHeads((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            aria-label={`Remove Vice Head ${idx + 1}`}
                            className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[#991b1b] hover:bg-[#fef2f2]"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <label className="inline-flex h-[30px] cursor-pointer items-center gap-1 rounded-[6px] border border-[#cbd5e1] bg-[#f8fafc] px-2.5 text-[12px] font-semibold text-[#0917a9] hover:bg-[#e7e9fe]">
                          <Upload className="h-3 w-3" aria-hidden="true" />
                          {uploadingCommPhoto === `vice-${idx}`
                            ? "Saving..."
                            : vice.avatar_url
                              ? "Change PFP"
                              : "Upload PFP"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="sr-only"
                            onChange={(e) => {
                              const picked = e.target.files?.[0] ?? null;
                              if (picked) {
                                setPendingCommCrop({
                                  target: { role: "vice", index: idx },
                                  file: picked,
                                });
                              }
                              e.currentTarget.value = "";
                            }}
                          />
                        </label>
                        {vice.avatar_url && (
                          <button
                            type="button"
                            onClick={() =>
                              updateViceHeadField(idx, "avatar_url", "")
                            }
                            className="cursor-pointer text-[11px] font-medium text-[#991b1b] hover:underline"
                          >
                            Remove photo
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={vice.name}
                    onChange={(e) =>
                      updateViceHeadField(idx, "name", e.target.value)
                    }
                    placeholder="Vice Head full name"
                    className="h-[36px] w-full rounded-[8px] border border-[#e2e8f0] px-2.5 text-[13px] text-[#010318]"
                  />
                  <input
                    type="text"
                    value={vice.avatar_url}
                    onChange={(e) =>
                      updateViceHeadField(idx, "avatar_url", e.target.value)
                    }
                    placeholder="Profile photo URL"
                    className="h-[34px] w-full rounded-[8px] border border-[#e2e8f0] px-2.5 text-[12px] text-[#595959]"
                  />
                  <input
                    type="text"
                    inputMode="url"
                    value={vice.linkedin_url}
                    onChange={(e) =>
                      updateViceHeadField(idx, "linkedin_url", e.target.value)
                    }
                    placeholder="LinkedIn URL (optional)"
                    className="h-[36px] w-full rounded-[8px] border border-[#e2e8f0] px-2.5 text-[12px] text-[#010318]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Structured Committee Sections */}
          <div className="space-y-3 rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
            <p className="text-[12px] font-bold tracking-wide text-[#0917a9] uppercase">
              Committee Details (Public About Us View)
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  What We Do{" "}
                  <span className="font-normal text-[#595959]">(1 point per line)</span>
                </label>
                <textarea
                  rows={4}
                  value={commWhatWeDoText}
                  onChange={(e) => setCommWhatWeDoText(e.target.value)}
                  placeholder="Responsibilities, projects, and value added to the Student Branch..."
                  className="mt-1 w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#010318]"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  What You Will Learn{" "}
                  <span className="font-normal text-[#595959]">(1 skill per line)</span>
                </label>
                <textarea
                  rows={4}
                  value={commWhatYouLearnText}
                  onChange={(e) => setCommWhatYouLearnText(e.target.value)}
                  placeholder="Technical and soft skills members gain..."
                  className="mt-1 w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#010318]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-semibold text-[#010318]">
                Activities &amp; Experience{" "}
                <span className="font-normal text-[#595959]">(1 example per line)</span>
              </label>
              <textarea
                rows={3}
                value={commActivitiesText}
                onChange={(e) => setCommActivitiesText(e.target.value)}
                placeholder="Practical workshops, projects, sessions, and hands-on experiences..."
                className="mt-1 w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#010318]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Who Can Join?
                </label>
                <textarea
                  rows={3}
                  value={commWhoCanJoin}
                  onChange={(e) => setCommWhoCanJoin(e.target.value)}
                  placeholder="Target students, suitable majors/faculties..."
                  className="mt-1 w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#010318]"
                />
              </div>

              <div>
                <label className="block text-[13px] font-semibold text-[#010318]">
                  Opportunities &amp; Career Growth
                </label>
                <textarea
                  rows={3}
                  value={commCareerGrowth}
                  onChange={(e) => setCommCareerGrowth(e.target.value)}
                  placeholder="How this experience helps students build a portfolio and grow professionally..."
                  className="mt-1 w-full rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] text-[#010318]"
                />
              </div>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[#010318]">
            <input
              type="checkbox"
              checked={commAccepting}
              onChange={(e) => setCommAccepting(e.target.checked)}
              className="h-4 w-4 accent-[#0917a9]"
            />
            Currently recruiting (accepting applications)
          </label>
        </form>
      </AdminModal>

      {/* Media Preview Modal */}
      <AdminModal
        open={Boolean(viewingMedia)}
        onClose={() => setViewingMedia(null)}
        title={viewingMedia?.name ?? "Site image"}
        description={viewingMedia?.path}
        maxWidthClass="max-w-xl"
        footer={
          viewingMedia && (
            <div className="flex w-full items-center justify-between gap-2">
              <AdminButton
                variant="danger"
                onClick={() => setPendingDeleteMedia(viewingMedia)}
              >
                Delete image
              </AdminButton>
              <div className="flex items-center gap-2">
                <AdminButton
                  variant="secondary"
                  onClick={() => handleCopyUrl(viewingMedia.publicUrl)}
                >
                  Copy URL
                </AdminButton>
                <AdminButton
                  variant="primary"
                  onClick={() => setViewingMedia(null)}
                >
                  Done
                </AdminButton>
              </div>
            </div>
          )
        }
      >
        {viewingMedia && (
          <div className="relative h-72 w-full overflow-hidden rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc]">
            <Image
              src={viewingMedia.publicUrl}
              alt={viewingMedia.name}
              fill
              unoptimized
              className="object-contain"
            />
          </div>
        )}
      </AdminModal>

      {/* Confirmation Dialogs */}
      <AdminConfirmDialog
        open={Boolean(pendingDeleteSub)}
        onClose={() => setPendingDeleteSub(null)}
        onConfirm={handleConfirmDeleteSub}
        title="Remove subscriber"
        description={`Permanently delete ${pendingDeleteSub?.email ?? ""} from the newsletter list?`}
        confirmLabel="Remove"
        variant="danger"
        isLoading={isUpdatingSub}
      />

      <AdminConfirmDialog
        open={Boolean(pendingDeleteTpl)}
        onClose={() => setPendingDeleteTpl(null)}
        onConfirm={handleConfirmDeleteTpl}
        title="Delete template"
        description={`Delete email template "${pendingDeleteTpl?.template_key ?? ""}"?`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={isSavingTpl}
      />

      <AdminConfirmDialog
        open={Boolean(pendingDeleteNews)}
        onClose={() => setPendingDeleteNews(null)}
        onConfirm={handleConfirmDeleteNews}
        title="Delete article"
        description={`Permanently delete "${pendingDeleteNews?.title ?? ""}"?`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={isSavingNews}
      />

      <AdminConfirmDialog
        open={Boolean(pendingDeleteComm)}
        onClose={() => setPendingDeleteComm(null)}
        onConfirm={handleConfirmDeleteCommittee}
        title="Delete committee"
        description={`Permanently delete the "${pendingDeleteComm?.name ?? ""}" committee?`}
        confirmLabel="Delete committee"
        variant="danger"
        isLoading={isSavingComm}
      />

      <AdminConfirmDialog
        open={Boolean(pendingDeleteMedia)}
        onClose={() => setPendingDeleteMedia(null)}
        onConfirm={handleConfirmDeleteMedia}
        title="Delete public image"
        description={`Remove "${pendingDeleteMedia?.name ?? ""}" from site-media? Any page referencing its URL will lose the image.`}
        confirmLabel="Delete image"
        variant="danger"
      />

      <AvatarCropperModal
        file={pendingCommCrop?.file ?? null}
        tone="light"
        title={
          pendingCommCrop?.target.role === "head"
            ? "Crop Committee Head Photo"
            : pendingCommCrop?.target.role === "vice" &&
                commViceHeads.length > 1
              ? `Crop Vice Head ${pendingCommCrop.target.index + 1} Photo`
              : "Crop Committee Vice Head Photo"
        }
        onCancel={() => setPendingCommCrop(null)}
        onConfirm={async (croppedFile) => {
          const target: CommCropTarget = pendingCommCrop?.target ?? {
            role: "head",
          };
          const saved = await handleUploadCommLeaderPhoto(target, croppedFile);
          if (saved) {
            setPendingCommCrop(null);
          }
        }}
      />
    </>
  );
}

