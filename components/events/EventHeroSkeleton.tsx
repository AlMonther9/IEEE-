const EventHeroSkeleton = () => {
  return (
    <div className="-mt-24 min-h-screen bg-gradient-to-b from-[#030B22] via-[#020818] to-[#02040A] pb-16 text-white sm:pb-20">
      <div className="mx-auto w-full animate-pulse">
        <section className="relative overflow-hidden border-b border-white/10 bg-[#020818]">
          <div className="relative z-10 mx-auto flex min-h-[300px] max-w-6xl flex-col justify-between px-4 pb-10 pt-24 sm:min-h-[380px] sm:px-8 sm:pb-14 sm:pt-28 lg:px-12">
            <div className="flex items-center justify-between">
              <div className="h-10 w-20 rounded-full bg-white/10" />
              <div className="h-10 w-10 rounded-full bg-white/10" />
            </div>

            <div className="mt-10 max-w-3xl space-y-4 sm:mt-16">
              <div className="h-4 w-28 rounded bg-white/10" />
              <div className="h-8 w-4/5 rounded-md bg-white/15 sm:h-11" />
              <div className="h-8 w-3/5 rounded-md bg-white/15 sm:h-11" />
            </div>
          </div>
        </section>

        <div className="relative z-20 mx-auto -mt-4 grid max-w-6xl gap-6 px-4 sm:-mt-8 sm:gap-8 sm:px-8 lg:grid-cols-[1.45fr_0.85fr] lg:gap-10 lg:px-12">
          <div className="space-y-6 sm:space-y-8">
            <article className="rounded-2xl border border-white/12 bg-white/[0.04] p-5 sm:p-7">
              <div className="h-6 w-36 rounded-md bg-white/15" />
              <div className="mt-4 space-y-2">
                <div className="h-4 w-full rounded-md bg-white/10" />
                <div className="h-4 w-11/12 rounded-md bg-white/10" />
                <div className="h-4 w-9/12 rounded-md bg-white/10" />
              </div>
            </article>

            <section>
              <div className="h-7 w-40 rounded-md bg-white/15" />
              <div className="mt-5 space-y-3 sm:mt-6 sm:space-y-4">
                {Array.from({ length: 3 }).map((_, index) => (
                  <article
                    key={`schedule-${index}`}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                  >
                    <div className="space-y-2">
                      <div className="h-3.5 w-28 rounded bg-white/10" />
                      <div className="h-5 w-3/4 rounded bg-white/15" />
                      <div className="h-4 w-full rounded bg-white/10" />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>

          <aside className="order-first h-fit rounded-2xl border border-white/12 bg-[#060f28]/90 p-5 sm:p-6 lg:order-last">
            <div className="space-y-4 sm:space-y-6">
              {Array.from({ length: 3 }).map((_, index) => (
                <div className="flex items-center gap-3.5 sm:gap-4" key={`meta-${index}`}>
                  <div className="h-11 w-11 shrink-0 rounded-xl bg-white/10 sm:h-12 sm:w-12" />
                  <div className="space-y-2">
                    <div className="h-3.5 w-16 rounded bg-white/10" />
                    <div className="h-4 w-36 rounded bg-white/15" />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 border-t border-white/10 pt-5 sm:mt-6">
              <div className="flex items-baseline justify-between">
                <div className="h-4 w-24 rounded bg-white/10" />
                <div className="h-5 w-12 rounded bg-white/15" />
              </div>
              <div className="mt-4 h-12 w-full rounded-xl bg-white/15" />
              <div className="mx-auto mt-4 h-3.5 w-28 rounded bg-white/10" />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default EventHeroSkeleton;
