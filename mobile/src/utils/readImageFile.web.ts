import type { ImageFileAsset } from "@/src/types/imagePicker";

export const readImageFile = async (
  asset: ImageFileAsset,
  maximumBytes: number,
) => {
  const file = asset.file;

  if (!file || !Number.isFinite(file.size) || file.size <= 0)
    throw new Error("The selected image could not be read.");

  if (file.size > maximumBytes)
    throw new Error(
      `Choose an image up to ${maximumBytes / (1024 * 1024)} MB.`,
    );

  const bytes = await file.arrayBuffer();

  if (!bytes.byteLength || bytes.byteLength > maximumBytes)
    throw new Error(
      `Choose a valid image up to ${maximumBytes / (1024 * 1024)} MB.`,
    );

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () =>
      reject(new Error("The selected image could not be read."));
    reader.onabort = () =>
      reject(new Error("Reading the selected image was interrupted."));
    reader.onload = () => {
      const result = reader.result;

      if (typeof result !== "string" || !result.includes(",")) {
        reject(new Error("The selected image could not be read."));
        return;
      }

      resolve(result.slice(result.indexOf(",") + 1));
    };

    reader.readAsDataURL(new Blob([bytes]));
  });
};
