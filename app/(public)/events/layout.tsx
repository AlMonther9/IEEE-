import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Events & Competitions",
  description:
    "Explore upcoming and past workshops, technical sessions, competitions, and hackathons organized by IEEE South Valley University Student Branch.",
  alternates: {
    canonical: "/events",
  },
};

export default function EventsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

