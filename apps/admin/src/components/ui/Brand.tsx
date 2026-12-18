import { Link } from "react-router-dom";

export function Brand() {
  return (
    <Link
      to="/"
      className="inline-flex min-h-11 items-center gap-2 rounded-lg sm:gap-2.5"
    >
      <span
        aria-hidden="true"
        className="size-7 shrink-0 rounded-full bg-brand sm:size-8"
      />
      <span className="text-base font-bold tracking-tight sm:text-xl">
        Palenque
      </span>
      <span className="rounded-full border border-brand-line bg-brand-tint px-2.5 py-0.5 text-xs font-medium text-brand-strong">
        Admin
      </span>
    </Link>
  );
}
