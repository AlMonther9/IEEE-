import {
  Building2,
  CalendarDays,
  Camera,
  Code2,
  Cpu,
  HandCoins,
  Megaphone,
  Users,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { Committee } from "@/types/database.types";

/**
 * Returns the canonical Lucide icon for each IEEE SVU SB committee,
 * matching Figma node 116:7383 (Committee Selection).
 */
export function getCommitteeIcon(
  committee: Pick<Committee, "name" | "full_name">
): LucideIcon {
  const combined = `${committee.name} ${committee.full_name ?? ""}`
    .trim()
    .toUpperCase();
  const code = committee.name.trim().toUpperCase();

  if (code === "DP" || code === "WEB" || combined.includes("DIGITAL PRODUCT")) {
    return Code2;
  }
  if (code === "MEDIA" || code === "SM" || combined.includes("SOCIAL MEDIA")) {
    return Camera;
  }
  if (code === "PR" || combined.includes("PUBLIC RELATION")) {
    return Megaphone;
  }
  if (code === "HR" || combined.includes("HUMAN RESOURCE")) {
    return Users;
  }
  if (code === "FR" || combined.includes("FUNDRAIS")) {
    return HandCoins;
  }
  if (code === "OC" || combined.includes("ORGANIZ")) {
    return CalendarDays;
  }
  if (code === "CIVIL" || combined.includes("CIVIL")) {
    return Building2;
  }
  if (code === "POWER" || combined.includes("POWER")) {
    return Zap;
  }
  if (code === "COMM" || combined.includes("COMMUNICATION")) {
    return Wifi;
  }
  if (code === "MECH" || combined.includes("MECHANIC")) {
    return Wrench;
  }
  return Cpu;
}

