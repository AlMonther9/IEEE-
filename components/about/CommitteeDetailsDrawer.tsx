"use client";

import { useEffect, type JSX } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  CheckCircle2,
  Trophy,
  Users,
  Handshake,
  CalendarCheck,
  Globe,
  FileEdit,
  TrendingUp,
  Pencil,
  Wrench,
  Zap,
  Radio,
  type LucideIcon,
} from "lucide-react";
import MarkdownContent from "@/components/ui/MarkdownContent";
import type { Committee } from "@/types/database.types";

type CommitteeDetailsDrawerProps = {
  committee: Committee | null;
  isMember: boolean;
  isAuthenticated: boolean;
  onClose: () => void;
};

type StatCardProps = {
  label: string;
  value: number | string;
  icon: JSX.Element;
};

const secondaryIconMap: Record<string, LucideIcon> = {
  PR: Handshake,
  OC: CalendarCheck,
  WEB: Globe,
  HR: FileEdit,
  FR: Handshake,
  SM: TrendingUp,
  CIVIL: Pencil,
  MECH: Wrench,
  POWER: Zap,
  COMM: Radio,
};

function StatCard({ label, value, icon }: StatCardProps): JSX.Element {
  return (
    <article className="rounded-xl border border-white/10 bg-white/5 p-3">
      <div className="mb-2 flex items-center gap-2 text-sm">
        <span className="inline-flex text-[#F6BE00]">{icon}</span>
        <span>{label}</span>
      </div>
      <strong className="text-xl font-semibold leading-none">{value}</strong>
    </article>
  );
}

function ListRow({ text, icon }: { text: string; icon: JSX.Element }): JSX.Element {
  return (
    <li className="flex items-start gap-3 text-base leading-relaxed text-white/95">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span>{text}</span>
    </li>
  );
}

export function CommitteeDetailsDrawer({
  committee,
  isMember,
  isAuthenticated,
  onClose,
}: CommitteeDetailsDrawerProps): JSX.Element {
  const router = useRouter();
  const isOpen = Boolean(committee);

  const overlayStateClass = isOpen
    ? "opacity-100 pointer-events-auto"
    : "opacity-0 pointer-events-none";
  const drawerStateClass = isOpen ? "translate-x-0" : "translate-x-full";

  const acceptingMembers = committee?.accepting_members ?? false;
  const isJoinDisabled = !acceptingMembers || isMember;
  const joinLabel = !acceptingMembers
    ? "Applications Closed"
    : isMember
      ? "Already a Member"
      : "Join us";

  const codeKey = (committee?.name ?? "").trim().toUpperCase();
  const SecondaryIcon = secondaryIconMap[codeKey] || Handshake;

  const memberCount = committee?.member_count ?? 0;
  const hasSecondaryStat = Boolean(
    committee?.stat_label?.trim() && committee?.stat_value?.trim()
  );
  const tasks = Array.isArray(committee?.tasks)
    ? committee.tasks.filter((t) => t.trim().length > 0)
    : [];
  const achievements = Array.isArray(committee?.achievements)
    ? committee.achievements.filter((a) => a.trim().length > 0)
    : [];

  useEffect((): (() => void) | undefined => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return (): void => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  return (
    <>
      <button
        type="button"
        className={`fixed inset-0 z-50 cursor-pointer border-0 bg-black/70 transition-opacity duration-300 ${overlayStateClass}`}
        onClick={onClose}
        aria-label="Close committee drawer"
        tabIndex={isOpen ? 0 : -1}
      />

      <aside
        className={`fixed right-0 top-0 z-50 h-screen w-full max-w-lg rounded-l-xl border-l border-white/10 bg-gradient-main shadow-lg transition-transform duration-300 ${drawerStateClass}`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!isOpen}
        aria-label={committee ? `${committee.name} committee details` : "Committee details"}
      >
        {committee && (
          <div className="flex h-full flex-col px-4 pb-4 pt-4">
            <header className="mb-4 flex items-start justify-between gap-3 border-b border-white/15 pb-4">
              <div>
                <h2 className="text-3xl font-semibold leading-tight sm:text-4xl">
                  {committee.name}
                </h2>
                {committee.full_name &&
                  committee.full_name.trim().toLowerCase() !==
                    committee.name.trim().toLowerCase() && (
                    <p className="mt-1 text-sm text-white/65">
                      {committee.full_name}
                    </p>
                  )}
              </div>
              <button
                type="button"
                aria-label="Close drawer"
                className="cursor-pointer border-0 bg-transparent text-white/55 transition hover:text-white"
                onClick={onClose}
              >
                <X size={22} strokeWidth={1.8} />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto pr-1">
              <section className="mb-7">
                <h3 className="mb-2.5 text-xs font-semibold tracking-wider text-white/65 uppercase">
                  About this committee
                </h3>
                <MarkdownContent
                  content={committee.description}
                  fallback="Committee overview will be updated soon."
                  tone="dark"
                />
              </section>

              {(memberCount > 0 || hasSecondaryStat) && (
                <section
                  className={`mb-7 grid gap-3 ${
                    memberCount > 0 && hasSecondaryStat
                      ? "grid-cols-2"
                      : "grid-cols-1"
                  }`}
                >
                  {memberCount > 0 && (
                    <StatCard
                      label="Members"
                      value={memberCount}
                      icon={<Users size={22} strokeWidth={1.8} />}
                    />
                  )}
                  {hasSecondaryStat && (
                    <StatCard
                      label={committee.stat_label!}
                      value={committee.stat_value!}
                      icon={<SecondaryIcon size={22} strokeWidth={1.8} />}
                    />
                  )}
                </section>
              )}

              {tasks.length > 0 && (
                <section className="mb-7">
                  <h3 className="mb-3 text-xs font-bold tracking-wider text-white/65 uppercase">
                    Main tasks
                  </h3>
                  <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                    {tasks.map((task) => (
                      <ListRow
                        key={task}
                        text={task}
                        icon={
                          <CheckCircle2
                            size={20}
                            strokeWidth={1.8}
                            color="#2F73FF"
                          />
                        }
                      />
                    ))}
                  </ul>
                </section>
              )}

              {achievements.length > 0 && (
                <section className="mb-7">
                  <h3 className="mb-3 text-xs font-bold tracking-wider text-white/65 uppercase">
                    Achievements
                  </h3>
                  <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                    {achievements.map((achievement) => (
                      <ListRow
                        key={achievement}
                        text={achievement}
                        icon={
                          <Trophy size={20} strokeWidth={1.8} color="#F6BE00" />
                        }
                      />
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <button
              type="button"
              disabled={isJoinDisabled}
              onClick={() => {
                const targetJoinPath = `/join?committee=${encodeURIComponent(committee.id)}`;
                router.push(
                  isAuthenticated
                    ? targetJoinPath
                    : `/create-account?next=${encodeURIComponent(targetJoinPath)}&reason=team`
                );
              }}
              className="mt-4 h-12 cursor-pointer rounded-md border-0 bg-gradient-yellow-cta text-lg font-semibold text-[#111827] shadow-md transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-65"
            >
              {joinLabel}
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
