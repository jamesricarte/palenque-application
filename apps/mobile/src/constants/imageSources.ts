import type { ImageSource } from "@/src/types/imagePicker";

export const imageSources: { id: ImageSource; label: string }[] = [
  { id: "gallery", label: "Photo gallery" },
  { id: "files", label: "Browse files" },
];
