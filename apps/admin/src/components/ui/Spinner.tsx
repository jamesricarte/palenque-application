import { LoaderCircle } from "lucide-react";

export function Spinner({ className = "size-4" }: { className?: string }) {
  return (
    <LoaderCircle
      aria-hidden="true"
      className={`${className} shrink-0 motion-safe:animate-spin`}
    />
  );
}
