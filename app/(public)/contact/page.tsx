import type { Metadata } from "next";
import { Mail } from "lucide-react";
import HeroBackdrop from "@/components/ui/HeroBackdrop";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/site-url";

export const metadata: Metadata = {
    title: "Contact Us",
    description:
        "Reach out to the IEEE South Valley University Student Branch for partnerships, events, or student inquiries.",
    alternates: {
        canonical: "/contact",
    },
};

export default function ContactPage() {
    return (
        <section className="relative -mt-24 flex min-h-[82vh] w-full flex-col items-center justify-center overflow-hidden px-5 pt-28 pb-16 text-center">
            <HeroBackdrop fadeTo="#02040a" />
            <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center">
                <h1 className="text-4xl sm:text-5xl font-bold mb-4 text-transparent bg-clip-text bg-gradient-header">
                    Contact Us
                </h1>
                <p className="text-base sm:text-lg text-white/75">
                    Get in touch with us for any inquiries.
                </p>
                <a
                    href={CONTACT_MAILTO}
                    className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-primary-blue/50 bg-primary-blue/15 px-6 py-3 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-primary-blue/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                >
                    <Mail className="h-4 w-4 text-primary-blue" aria-hidden="true" />
                    {CONTACT_EMAIL}
                </a>
            </div>
        </section>
    );
}
