import { File } from "expo-file-system";

import type { ImageFileAsset } from "@/src/types/imagePicker";

export const readImageFile = async (
  asset: ImageFileAsset,
  maximumBytes: number,
) => {
  const file = new File(asset.uri);
  const size = file.size;

  if (!Number.isFinite(size) || size <= 0)
    throw new Error("The selected image could not be read.");

  if (size > maximumBytes)
    throw new Error(
      `Choose an image up to ${maximumBytes / (1024 * 1024)} MB.`,
    );

  return file.base64();
};
