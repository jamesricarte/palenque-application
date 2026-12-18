const rows = ["first", "second", "third", "fourth"];

export function ApplicationsSkeleton() {
  return (
    <div
      role="status"
      className="divide-y divide-border border-t border-border"
    >
      <span className="sr-only">Loading vendor applications</span>
      {rows.map((row) => (
        <div
          key={row}
          aria-hidden="true"
          className="flex min-h-19 items-center justify-between gap-4 px-5 py-4 motion-safe:animate-pulse sm:px-6"
        >
          <div className="flex items-center gap-3">
            <span className="size-9 shrink-0 rounded-full bg-surface" />
            <div className="grid gap-2">
              <span className="h-3 w-25 rounded bg-surface sm:w-36" />
              <span className="h-2.5 w-19 rounded bg-surface" />
            </div>
          </div>
          <span className="hidden h-3 w-32 rounded bg-surface md:block" />
          <span className="hidden h-3 w-20 rounded bg-surface md:block" />
          <span className="h-6 w-21 rounded-full bg-surface" />
        </div>
      ))}
    </div>
  );
}
