import { UserRound } from "lucide-react";

export function ApplicantAvatar({
  name,
  large = false,
}: {
  name: string | null;
  large?: boolean;
}) {
  const initials = name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toLocaleUpperCase();

  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-brand-tint font-semibold text-brand-strong ${large ? "size-13 text-lg" : "size-9 text-xs"}`}
    >
      {initials || <UserRound className={large ? "size-5" : "size-4"} />}
    </span>
  );
}
