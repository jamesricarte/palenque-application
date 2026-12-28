import { Image, Platform } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";

import {
  maximumProfileImageBytes,
  productImageMimeTypes,
  profileImageMimeTypesByExtension,
} from "@/src/constants/imagePicker";
import type { ProductImage } from "@/src/features/app/vendor-screens/vendor-products/formHelpers";
import {
  getProductImageByteLength,
  getProductImageContentType,
  maximumProductImageBytes,
} from "@/src/features/app/vendor-screens/vendor-products/imageHelpers";
import type {
  ImagePickerOptions,
  ImageSource,
  SelectedImage,
} from "@/src/types/imagePicker";
import { readImageFile } from "@/src/utils/readImageFile";

export type { ImageSource, SelectedImage } from "@/src/types/imagePicker";

let isPickerActive = false;

const validateImageSize = (size: number, maximumBytes: number) => {
  if (!Number.isFinite(size) || size <= 0)
    throw new Error("The selected image could not be read.");

  if (size > maximumBytes)
    throw new Error(
      `Choose an image up to ${maximumBytes / (1024 * 1024)} MB.`,
    );
};

const getProfileContentType = (
  base64: string,
  mimeType?: string | null,
  fileName?: string | null,
) => {
  const productType = getProductImageContentType(base64);

  if (productType) return productType;

  const header = atob(base64.slice(0, 40));

  if (header.startsWith("GIF87a") || header.startsWith("GIF89a"))
    return "image/gif";
  if (header.startsWith("BM")) return "image/bmp";
  if (header.startsWith("II*\x00") || header.startsWith("MM\x00*"))
    return "image/tiff";

  const normalizedMimeType = mimeType?.toLowerCase().split(";")[0].trim();

  if (normalizedMimeType && /^image\/[a-z0-9.+-]+$/.test(normalizedMimeType))
    return normalizedMimeType;

  const extension = fileName?.split(".").pop()?.toLowerCase();
  const extensionMimeType = extension
    ? profileImageMimeTypesByExtension[extension]
    : undefined;

  if (extensionMimeType) return extensionMimeType;

  throw new Error("Choose a valid image for your profile.");
};

const validateProfileImage = (uri: string) =>
  new Promise<void>((resolve, reject) => {
    Image.getSize(
      uri,
      (width, height) => {
        if (
          !Number.isFinite(width) ||
          !Number.isFinite(height) ||
          width <= 0 ||
          height <= 0
        ) {
          reject(new Error("Choose a valid image for your profile."));
          return;
        }

        resolve();
      },
      () => reject(new Error("Choose a valid image for your profile.")),
    );
  });

export function pickImage(
  source: ImageSource,
  options: ImagePickerOptions & { kind: "product" },
): Promise<ProductImage | null>;
export function pickImage(
  source: ImageSource,
  options: ImagePickerOptions,
): Promise<SelectedImage | null>;
export async function pickImage(
  source: ImageSource,
  options: ImagePickerOptions,
): Promise<SelectedImage | null> {
  if (isPickerActive) return null;

  isPickerActive = true;

  try {
    const maximumBytes =
      options.kind === "product"
        ? maximumProductImageBytes
        : maximumProfileImageBytes;

    if (source === "gallery" && Platform.OS !== "web") {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted)
        throw new Error(
          "Please allow access to your photo library to choose an image.",
        );
    }

    const result =
      source === "gallery"
        ? await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsEditing: false,
            quality: 0.8,
            base64: true,
          })
        : await DocumentPicker.getDocumentAsync({
            type:
              options.kind === "product" ? productImageMimeTypes : "image/*",
            multiple: false,
            copyToCacheDirectory: true,
            base64: false,
          });

    if (result.canceled) return null;

    const asset = result.assets?.[0];

    if (!asset?.uri) throw new Error("The selected image could not be read.");

    const metadataSize =
      "fileSize" in asset
        ? asset.fileSize
        : "size" in asset
          ? asset.size
          : undefined;

    if (metadataSize !== undefined)
      validateImageSize(metadataSize, maximumBytes);

    const base64 = asset.base64 || (await readImageFile(asset, maximumBytes));

    if (base64.length % 4 !== 0 || !/^[a-zA-Z0-9+/]+={0,2}$/.test(base64))
      throw new Error("The selected image could not be read.");

    validateImageSize(getProductImageByteLength(base64), maximumBytes);

    const fileName = "name" in asset ? asset.name : asset.fileName;
    const contentType =
      options.kind === "product"
        ? getProductImageContentType(base64)
        : getProfileContentType(base64, asset.mimeType, fileName);

    if (!contentType)
      throw new Error("Choose a JPEG, PNG, or WebP product image.");

    if (options.kind === "profile") await validateProfileImage(asset.uri);

    return {
      uri: asset.uri,
      base64,
      contentType,
      ...(fileName ? { fileName } : {}),
    };
  } finally {
    isPickerActive = false;
  }
}
