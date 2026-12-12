import type { PortionChoice } from "@/src/features/app/products/types";

export const portionOptions: ReadonlyArray<{
  value: PortionChoice;
  label: string;
}> = [
  { value: 250, label: "250 g" },
  { value: 500, label: "500 g" },
  { value: 1000, label: "1 kg" },
  { value: "custom", label: "Custom" },
];
