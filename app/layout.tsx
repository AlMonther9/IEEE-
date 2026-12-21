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
  title: {
    default: "IEEE SVU SB | South Valley University Student Branch",
    template: "%s | IEEE SVU SB",
  },
  description: "The official platform for the IEEE South Valley University Student Branch. Empowering future engineers through workshops, hackathons, and a thriving technical community.",
  keywords: ["IEEE", "SVU", "South Valley University", "Student Branch", "Engineering", "Technology", "Hackathon", "Egypt", "Qena"],
  authors: [{ name: "IEEE SVU SB Web Committee" }],
  metadataBase: new URL(siteUrl),
  openGraph: {
    title: "IEEE SVU SB | South Valley University",
    description: "Empowering future engineers through workshops, hackathons, and a thriving technical community.",
    url: siteUrl,
    siteName: "IEEE SVU SB",
    locale: "en_US",
    type: "website",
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
