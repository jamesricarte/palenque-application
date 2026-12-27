import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";

import { maximumProfileImageBytes } from "@/src/features/profile/constants/profileImage";
import type {
  CropImage,
  ImageSource,
} from "@/src/features/profile/types/profileImage";

export const pickProfileImage = async (
  source: ImageSource,
): Promise<CropImage | null> => {
  if (source === "gallery" && Platform.OS !== "web") {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      throw new Error(
        "Please allow access to your photo library to choose an image.",
      );
    }
  }

  const result =
    source === "gallery"
      ? await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: false,
          quality: 0.8,
        })
      : await DocumentPicker.getDocumentAsync({
          type: "image/*",
          multiple: false,
          copyToCacheDirectory: true,
          base64: false,
        });

  if (result.canceled) return null;

  const asset = result.assets[0];

  if (!asset?.uri) throw new Error("The selected image could not be read.");

  const size = "name" in asset ? asset.size : asset.fileSize;

  if (size !== undefined) {
    if (!Number.isFinite(size) || size <= 0) {
      throw new Error("The selected image could not be read.");
    }

    if (size > maximumProfileImageBytes) {
      throw new Error("Choose an image up to 50 MB.");
    }
  }

  return { uri: asset.uri };
};
