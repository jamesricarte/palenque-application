import type { ImageSource } from "@/src/features/profile/types/profileImage";

export const maximumProfileImageBytes = 50 * 1024 * 1024;

export const imageSources: { id: ImageSource; label: string }[] = [
  { id: "gallery", label: "Photo gallery" },
  { id: "files", label: "Browse files" },
];
