export interface BenefitCard {
  title: string;
  description: string;
  icon: string; // lucide icon name
}

export const benefits: BenefitCard[] = [
  {
    title: "Brand Visibility",
    description:
      "Promote your brand across our events, website, and social media platforms.",
    icon: "Eye",
  },
  {
    title: "Access to Talent",
    description:
      "Direct connection to top engineering students for internships and recruitment.",
    icon: "Users",
  },
  {
    title: "CSR Impact",
    description:
      "Demonstrate your commitment to education and community development.",
    icon: "Heart",
  },
  {
    title: "Community Presence",
    description:
      "Build your presence in the student tech community and local tech ecosystem.",
    icon: "Globe",
  },
  {
    title: "Recruitment Pipeline",
    description:
      "Tap into a talented pool of students for internship and full-time opportunities.",
    icon: "Briefcase",
  },
  {
    title: "Industry Recognition",
    description:
      "Position your brand as an industry leader supporting STEM education and innovation.",
    icon: "Award",
  },
];
