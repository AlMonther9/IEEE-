import Image from "next/image";
import Link from "next/link";
import { Info, Zap } from "lucide-react";
import CreateAccountForm from "@/components/auth/CreateAccountForm";

function getSafeNextPath(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed || !trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return null;
  }
  return trimmed;
}

export default async function CreateAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string }>;
}) {
  const query = await searchParams;
  const safeNext = getSafeNextPath(query.next);
  const isTeamApplyPrompt = query.reason === "team" || safeNext === "/join";
  const signInHref = safeNext
    ? `/login?next=${encodeURIComponent(safeNext)}`
    : "/login";

  return (
    <section className="relative -mt-24 isolate min-h-screen overflow-hidden bg-gradient-main px-4 py-12 sm:px-6 sm:py-16 lg:px-10">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-8 top-8 h-72 w-72 rounded-full bg-primary-blue/20 blur-3xl" />
        <div className="absolute bottom-8 right-8 h-72 w-72 rounded-full bg-primary-yellow/10 blur-3xl" />
        <Image
          src="/Frame.svg"
          alt=""
          aria-hidden="true"
          width={173}
          height={173}
          className="absolute left-10 top-24 hidden opacity-75 lg:block"
        />
        <Image
          src="/Frame%20(1).svg"
          alt=""
          aria-hidden="true"
          width={162}
          height={162}
          className="absolute bottom-20 right-10 hidden opacity-80 lg:block"
        />
      </div>

      <div className="relative pt-12 mx-auto flex min-h-[calc(100vh-6rem)] w-full max-w-6xl items-center justify-center">
        <div className="relative w-full max-w-md">
          <div className="mb-7 text-center">
            <span className="mx-auto mb-5 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-yellow-cta text-slate-900 shadow-lg sm:h-20 sm:w-20">
              <Zap className="h-8 w-8 fill-current" />
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Create Account
            </h1>
            <p className="mt-3 text-base text-slate-300 sm:text-lg">
              Join the IEEE student community
            </p>
          </div>

          {isTeamApplyPrompt && (
            <div
              role="note"
              className="mb-5 flex items-start gap-3 rounded-2xl border border-primary-blue/45 bg-primary-blue/15 px-4 py-3.5 text-left text-sm leading-relaxed text-blue-100 backdrop-blur-md"
            >
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-primary-yellow"
                aria-hidden="true"
              />
              <p>
                <span className="font-semibold text-white">
                  Account required to apply:
                </span>{" "}
                Create your IEEE SVU SB account first in order to apply for the
                team. Already have one?{" "}
                <Link
                  href={signInHref}
                  className="font-semibold text-primary-yellow underline-offset-2 hover:underline"
                >
                  Sign in here
                </Link>
                .
              </p>
            </div>
          )}

          <CreateAccountForm nextUrl={safeNext ?? undefined} />

          <p className="mt-6 text-center text-base text-slate-300">
            Already have an account?{" "}
            <Link
              href={signInHref}
              className="font-semibold text-primary-yellow transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-yellow"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
