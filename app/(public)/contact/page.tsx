import type { Metadata } from "next";
import { Mail } from "lucide-react";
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
        <div className="min-h-[70vh] p-8 flex flex-col items-center justify-center text-center">
            <h1 className="text-4xl font-bold mb-4 text-transparent bg-clip-text bg-gradient-header">
                Contact Us
            </h1>
            <p className="text-lg text-white/75 max-w-2xl">
                Get in touch with us for any inquiries.
            </p>
            <a
                href={CONTACT_MAILTO}
                className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-primary-blue/50 bg-primary-blue/15 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-primary-blue/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
            >
                <Mail className="h-4 w-4 text-primary-blue" aria-hidden="true" />
                {CONTACT_EMAIL}
            </a>
        </div>
    );
}
