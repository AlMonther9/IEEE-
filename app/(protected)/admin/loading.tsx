export default function AdminLoading() {
  return (
    <div
      className="space-y-6 animate-pulse"
      role="status"
      aria-label="Loading dashboard section"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-lg bg-[#010318]/10" />
          <div className="h-4 w-80 max-w-full rounded-md bg-[#010318]/5" />
        </div>
        <div className="h-10 w-36 rounded-xl bg-[#010318]/10" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="rounded-2xl border border-[#010318]/8 bg-white p-5 shadow-xs"
          >
            <div className="h-4 w-28 rounded bg-[#010318]/8" />
            <div className="mt-3 h-8 w-20 rounded bg-[#010318]/12" />
            <div className="mt-2 h-3 w-36 rounded bg-[#010318]/6" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[#010318]/8 bg-white p-6 shadow-xs">
        <div className="h-5 w-44 rounded bg-[#010318]/10" />
        <div className="mt-4 space-y-3">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="h-12 w-full rounded-xl bg-[#010318]/5" />
          ))}
        </div>
      </div>
    </div>
  );
}

