import type { Metadata } from "next";
import { BecomeSponsorForm } from "@/components/sponsors/BecomeSponsorForm";

export const metadata: Metadata = {
  title: "Become a Sponsor",
  description:
    "Partner with IEEE SVU Student Branch to support student-led projects, technical workshops, hackathons, and hands-on engineering education.",
};

export default function BecomeSponsorPage() {
  return <BecomeSponsorForm />;
}

