const fields = ["name", "phone", "email", "birthday"];

export function ApplicationDetailSkeleton() {
  return (
    <div role="status" className="grid gap-4">
      <span className="sr-only">Loading application details</span>
      <div
        aria-hidden="true"
        className="flex items-center gap-4 rounded-lg border border-border bg-white p-6 motion-safe:animate-pulse"
      >
        <span className="size-13 rounded-full bg-surface" />
        <div className="grid gap-2.5">
          <span className="h-5 w-39 rounded bg-surface" />
          <span className="h-3 w-26 rounded bg-surface" />
        </div>
      </div>
      <div
        aria-hidden="true"
        className="grid grid-cols-2 gap-6 rounded-lg border border-border bg-white p-6 motion-safe:animate-pulse"
      >
        {fields.map((field) => (
          <div key={field} className="grid gap-2">
            <span className="h-3 w-19 rounded bg-surface" />
            <span className="h-3 rounded bg-surface" />
          </div>
        ))}
      </div>
    </div>
  );
}
