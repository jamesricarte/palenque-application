import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

import { maximumProfileImageBytes } from "@/src/features/profile/constants/profileImage";
import type {
  CropImage,
  SelectedImage,
} from "@/src/features/profile/types/profileImage";

export type CropPosition = { x: number; y: number };
export type CropDimensions = { width: number; height: number };

export const getCropDisplay = (
  dimensions: CropDimensions,
  viewport: number,
  zoom: number,
) => {
  const scale =
    (viewport / Math.min(dimensions.width, dimensions.height)) * zoom;

  return {
    width: dimensions.width * scale,
    height: dimensions.height * scale,
    scale,
  };
};

export const clampCropPosition = (
  position: CropPosition,
  display: CropDimensions,
  viewport: number,
): CropPosition => ({
  x: Math.max(
    (viewport - display.width) / 2,
    Math.min((display.width - viewport) / 2, position.x),
  ),
  y: Math.max(
    (viewport - display.height) / 2,
    Math.min((display.height - viewport) / 2, position.y),
  ),
});

export const getCropRectangle = (
  dimensions: CropDimensions,
  viewport: number,
  zoom: number,
  position: CropPosition,
) => {
  const display = getCropDisplay(dimensions, viewport, zoom);
  const cropSize = Math.max(
    1,
    Math.floor(
      Math.min(dimensions.width, dimensions.height, viewport / display.scale),
    ),
  );
  const centerOffsetX = (display.width - viewport) / 2 - position.x;
  const centerOffsetY = (display.height - viewport) / 2 - position.y;

  return {
    originX: Math.max(
      0,
      Math.min(
        dimensions.width - cropSize,
        Math.round(centerOffsetX / display.scale),
      ),
    ),
    originY: Math.max(
      0,
      Math.min(
        dimensions.height - cropSize,
        Math.round(centerOffsetY / display.scale),
      ),
    ),
    width: cropSize,
    height: cropSize,
  };
};

export const cropProfileImage = async (
  image: CropImage,
  dimensions: CropDimensions,
  viewport: number,
  zoom: number,
  position: CropPosition,
): Promise<SelectedImage> => {
  const context = ImageManipulator.manipulate(image.uri);
  context.crop(getCropRectangle(dimensions, viewport, zoom, position));

  const rendered = await context.renderAsync();
  const result = await rendered.saveAsync({
    base64: true,
    compress: 0.8,
    format: SaveFormat.JPEG,
  });

  const base64 = result.base64;

  if (!base64) throw new Error("Unable to read the cropped image.");

  const padding = base64.endsWith("==") ? 2 : Number(base64.endsWith("="));
  const size = (base64.length * 3) / 4 - padding;

  if (size > maximumProfileImageBytes) {
    throw new Error("The cropped image must be smaller than 50 MB.");
  }

  return {
    uri: result.uri,
    base64,
  };
};
