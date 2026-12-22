import Hero from "@/components/landing/Hero";
import LatestNews from "@/components/landing/LatestNews";
import Sponsors from "@/components/landing/Sponsors";
import FAQ from "@/components/landing/Faq";
import { faqData } from "@/data/faqData";

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqData.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  })),
};

export default function Home() {
  return (
    <div className="bg-gradient-main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Hero />
      <LatestNews />
      <Sponsors />
      <FAQ />
    </div>
  );
}
