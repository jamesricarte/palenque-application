import { UserRound } from "lucide-react";
import { getInitials } from "@palenque/shared-utils";

export function ApplicantAvatar({
  name,
  large = false,
}: {
  name: string | null;
  large?: boolean;
}) {
  const nameParts = name?.trim().split(/\s+/).slice(0, 2);
  const initials = nameParts?.length
    ? getInitials(nameParts[0] ?? "", nameParts[1] ?? "")
    : "";

  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-brand-tint font-semibold text-brand-strong ${large ? "size-13 text-lg" : "size-9 text-xs"}`}
    >
      {initials || <UserRound className={large ? "size-5" : "size-4"} />}
    </span>
  );
}
