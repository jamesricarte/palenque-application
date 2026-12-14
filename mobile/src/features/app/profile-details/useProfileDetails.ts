import { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { router } from "expo-router";

import { supabase } from "@/src/config/supabaseClient";
import { useAuth } from "@/src/hooks/useAuth";
import { pickImage } from "@/src/utils/pickImage";
import { getErrorMessage } from "@/src/utils/getErrorMessage";
import type { ImageSource, SelectedImage } from "@/src/types/imagePicker";

export const useProfileDetails = () => {
  const auth = useAuth();
  const imageSelectionLock = useRef(false);
  const mounted = useRef(true);

  const [isUpdatingProfileImage, setIsUpdatingProfileImage] = useState(false);
  const [imageSourceOpen, setImageSourceOpen] = useState(false);
  const [pendingImage, setPendingImage] = useState<SelectedImage | null>(null);
  const [cropInput, setCropInput] = useState<SelectedImage | null>(null);
  const [deleteImageOpen, setDeleteImageOpen] = useState(false);
  const [imageError, setImageError] = useState("");

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const fullName =
    `${auth.user?.first_name ?? ""} ${auth.user?.last_name ?? ""}`.trim();
  const initials =
    `${auth.user?.first_name?.[0] ?? ""}${auth.user?.last_name?.[0] ?? ""}`.toUpperCase();
  const profileSections = [
    {
      title: "Personal information",
      items: [
        {
          label: "First name",
          value: auth.user?.first_name || "Not provided",
          icon: "person-outline" as const,
        },
        {
          label: "Last name",
          value: auth.user?.last_name || "Not provided",
          icon: "people-outline" as const,
        },
      ],
    },
    {
      title: "Contact details",
      items: [
        {
          label: "Email address",
          value: auth.user?.email || "Not provided",
          icon: "mail-outline" as const,
        },
        {
          label: "Phone number",
          value: auth.user?.phone || "Not provided",
          icon: "call-outline" as const,
        },
        {
          label: "Delivery address",
          value: auth.user?.delivery_address || "Not provided",
          icon: "location-outline" as const,
        },
      ],
    },
  ];

  const handleBack = () => {
    if (isUpdatingProfileImage) return;

    setPendingImage(null);
    setCropInput(null);
    setImageSourceOpen(false);
    setDeleteImageOpen(false);

    if (router.canGoBack()) router.back();
    else router.replace("/(app)/(consumer-tabs)/profile");
  };

  const handleSelectProfileImage = () => {
    if (imageSelectionLock.current || isUpdatingProfileImage) return;

    if (!auth.session?.user.id) {
      Alert.alert(
        "Session required",
        "Unable to get your account session. Please log in again.",
      );
      return;
    }

    setImageSourceOpen(true);
  };

  const handleSelectImageSource = async (source: ImageSource) => {
    if (imageSelectionLock.current || isUpdatingProfileImage) return;

    imageSelectionLock.current = true;
    setImageSourceOpen(false);
    setImageError("");

    try {
      const image = await pickImage(source, {
        aspect: [1, 1],
        kind: "profile",
      });
      if (image && mounted.current) setCropInput(image);
    } catch (error) {
      if (mounted.current)
        setImageError(getErrorMessage(error, "Unable to select this image."));
    } finally {
      imageSelectionLock.current = false;
    }
  };

  const handleApproveImage = async () => {
    if (!pendingImage || isUpdatingProfileImage || imageSelectionLock.current)
      return;

    const session = auth.session;
    const userId = session?.user.id;

    if (!userId || !session) {
      setImageError("Please sign in again to update your photo.");
      return;
    }

    setIsUpdatingProfileImage(true);
    setImageError("");

    try {
      const bytes = Uint8Array.from(atob(pendingImage.base64), (character) =>
        character.charCodeAt(0),
      );
      const extension =
        pendingImage.contentType.split("/")[1]?.split("+")[0] || "jpg";
      const filePath = `profile-images/${userId}/${Date.now()}.${extension}`;
      const previousPath = auth.user?.profile_image_path;
      const uploadResult = await supabase.storage
        .from("users")
        .upload(filePath, bytes, {
          contentType: pendingImage.contentType,
          upsert: false,
        });

      if (uploadResult.error) throw new Error(uploadResult.error.message);

      const updateResult = await supabase
        .from("users")
        .update({ profile_image_path: filePath })
        .eq("user_id", userId);

      if (updateResult.error) {
        await supabase.storage.from("users").remove([filePath]);
        throw new Error(updateResult.error.message);
      }

      if (previousPath) {
        const removal = await supabase.storage
          .from("users")
          .remove([previousPath]);
        if (removal.error) console.error(removal.error);
      }

      await auth.fetchUserData(session);
      if (mounted.current) setPendingImage(null);
    } catch (error) {
      if (mounted.current)
        setImageError(
          getErrorMessage(error, "Unable to update your profile photo."),
        );
    } finally {
      if (mounted.current) setIsUpdatingProfileImage(false);
    }
  };

  const handleDeleteImage = async () => {
    if (isUpdatingProfileImage) return;

    const session = auth.session;
    const userId = session?.user.id;
    const imagePath = auth.user?.profile_image_path;

    if (!userId || !session || !imagePath) return;

    setIsUpdatingProfileImage(true);
    setImageError("");

    try {
      const updateResult = await supabase
        .from("users")
        .update({ profile_image_path: null })
        .eq("user_id", userId);
      if (updateResult.error) throw new Error(updateResult.error.message);

      const removal = await supabase.storage.from("users").remove([imagePath]);
      if (removal.error) {
        const restoration = await supabase
          .from("users")
          .update({ profile_image_path: imagePath })
          .eq("user_id", userId);
        if (restoration.error) console.error(restoration.error);
        throw new Error(removal.error.message);
      }

      await auth.fetchUserData(session);
      if (mounted.current) setDeleteImageOpen(false);
    } catch (error) {
      if (mounted.current)
        setImageError(
          getErrorMessage(error, "Unable to remove your profile photo."),
        );
    } finally {
      if (mounted.current) setIsUpdatingProfileImage(false);
    }
  };

  return {
    user: auth.user,
    isLoading: auth.isLoading,
    fullName: fullName || "My Profile",
    initials: initials || "MP",
    profileSections,
    isUpdatingProfileImage,
    imageSourceOpen,
    pendingImage,
    cropInput,
    cancelCrop: () => setCropInput(null),
    handleCropImage: (image: SelectedImage) => {
      setCropInput(null);
      setPendingImage(image);
    },
    imageUri: pendingImage?.uri ?? auth.user?.profile_image_url ?? null,
    imageError,
    deleteImageOpen,
    hasProfileImage: Boolean(auth.user?.profile_image_path),
    closeImageSource: () => setImageSourceOpen(false),
    cancelPendingImage: () => {
      setPendingImage(null);
      setImageError("");
    },
    showDeleteImage: () => {
      setImageError("");
      setDeleteImageOpen(true);
    },
    closeDeleteImage: () => setDeleteImageOpen(false),
    handleSelectImageSource,
    handleApproveImage,
    handleDeleteImage,
    handleBack,
    handleSelectProfileImage,
  };
};
