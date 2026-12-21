import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-main px-6 py-20 text-center text-white">
      <div className="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-white/10 bg-[#0b132b]/80 p-8 shadow-2xl backdrop-blur-md sm:p-10">
        <Image
          src="/logo.svg"
          alt="IEEE SVU SB Logo"
          width={140}
          height={56}
          className="mb-6 h-12 w-auto"
        />
        <span className="rounded-full border border-primary-blue/40 bg-primary-blue/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-blue-300">
          404 &middot; Page Not Found
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-white/70 sm:text-base">
          The page you are looking for may have moved, expired, or never
          existed. Head back home or browse our upcoming IEEE SVU SB events.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-gradient-blue-cta px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
          >
            Back to Home
          </Link>
          <Link
            href="/events"
            className="rounded-full border border-white/20 px-6 py-2.5 text-sm font-semibold text-white/90 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
          >
            Explore Events
          </Link>
        </div>
      </div>
    </main>
  );
}

