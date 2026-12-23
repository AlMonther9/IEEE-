import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import AuthProvider from "@/providers/authProvider";
import ToastProvider from "@/providers/toastProvider";
import { CONTACT_EMAIL, getSiteUrl } from "@/lib/site-url";

const CLARITY_PROJECT_ID =
  process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID?.trim() || "zwrajhaxtm";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

const siteUrl = getSiteUrl();

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "EducationalOrganization",
      "@id": `${siteUrl}/#organization`,
      name: "IEEE SVU Student Branch",
      alternateName: [
        "IEEE SVU SB",
        "IEEE South Valley University Student Branch",
      ],
      url: siteUrl,
      logo: `${siteUrl}/images/og-emblem.jpg`,
      image: `${siteUrl}/opengraph-image`,
      email: CONTACT_EMAIL,
      foundingDate: "2013-11",
      description:
        "The official student branch of IEEE at South Valley University in Qena, Egypt, empowering future engineers through technical workshops, competitions, hackathons, and leadership committees.",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Qena",
        addressCountry: "EG",
      },
      parentOrganization: {
        "@type": "Organization",
        name: "IEEE Egypt Section",
        url: "https://ieee.org.eg/",
      },
      sameAs: [
        "https://www.facebook.com/IEEEQUSB",
        "https://x.com/IEEESVUSB",
        "https://www.instagram.com/ieeesvusb/",
        "https://www.linkedin.com/company/ieeesvusb/",
        "https://www.tiktok.com/@ieee.svu.sb",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: "IEEE SVU SB",
      description:
        "Official platform for IEEE South Valley University Student Branch.",
      publisher: {
        "@id": `${siteUrl}/#organization`,
      },
      inLanguage: "en-US",
    },
  ],
};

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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
        {process.env.NODE_ENV === "production" && CLARITY_PROJECT_ID && (
          <Script id="microsoft-clarity" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", ${JSON.stringify(CLARITY_PROJECT_ID)});`}
          </Script>
        )}
      </body>
    </html>
  );
}
