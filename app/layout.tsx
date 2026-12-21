import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import AuthProvider from "@/providers/authProvider";
import ToastProvider from "@/providers/toastProvider";
import { getSiteUrl } from "@/lib/site-url";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  applicationName: "IEEE SVU SB",
  title: {
    default: "IEEE SVU SB | South Valley University Student Branch",
    template: "%s | IEEE SVU SB",
  },
  description:
    "The official platform for the IEEE South Valley University Student Branch. Empowering future engineers through workshops, hackathons, and a thriving technical community.",
  keywords: [
    "IEEE",
    "SVU",
    "South Valley University",
    "Student Branch",
    "Engineering",
    "Technology",
    "Hackathon",
    "Egypt",
    "Qena",
  ],
  authors: [{ name: "IEEE SVU SB Web Committee", url: siteUrl }],
  creator: "IEEE SVU SB",
  publisher: "IEEE SVU Student Branch",
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "IEEE SVU SB | South Valley University Student Branch",
    description:
      "Empowering future engineers through workshops, hackathons, and a thriving technical community.",
    url: "/",
    siteName: "IEEE SVU SB",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "IEEE SVU SB | South Valley University Student Branch",
    description:
      "Empowering future engineers through workshops, hackathons, and a thriving technical community.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${jakarta.variable} ${jakarta.className} antialiased bg-gradient-main`}
      >
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
