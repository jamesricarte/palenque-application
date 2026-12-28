import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

import type { SelectedImage } from "@/src/types/imagePicker";
import { getProductImageByteLength } from "@/src/features/app/vendor-screens/vendor-products/imageHelpers";
import { maximumProfileImageBytes } from "@/src/constants/imagePicker";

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
  const cropSize = Math.min(
    dimensions.width,
    dimensions.height,
    viewport / display.scale,
  );

  return {
    originX: Math.max(
      0,
      Math.min(
        dimensions.width - cropSize,
        (display.width - viewport) / (2 * display.scale) -
          position.x / display.scale,
      ),
    ),
    originY: Math.max(
      0,
      Math.min(
        dimensions.height - cropSize,
        (display.height - viewport) / (2 * display.scale) -
          position.y / display.scale,
      ),
    ),
    width: cropSize,
    height: cropSize,
  };
};

export const cropProfileImage = async (
  image: SelectedImage,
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

  if (
    !result.base64 ||
    getProductImageByteLength(result.base64) > maximumProfileImageBytes
  ) {
    throw new Error("The cropped image must be smaller than 50 MB.");
  }

  return {
    uri: result.uri,
    base64: result.base64,
    contentType: "image/jpeg",
    fileName: "profile-photo.jpg",
  };
};
