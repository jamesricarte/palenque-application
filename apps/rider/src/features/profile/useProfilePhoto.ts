import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";

import {
  ProfilePhotoChangedError,
  removeProfilePhoto,
  saveProfilePhoto,
} from "@/src/features/profile/profilePhotoStorage";
import type {
  CropImage,
  ImageSource,
  SelectedImage,
} from "@/src/features/profile/types/profileImage";
import { pickProfileImage } from "@/src/features/profile/utils/pickProfileImage";
import useAuth from "@/src/hooks/useAuth";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export function useProfilePhoto() {
  const auth = useAuth();
  const activeVisit = useRef<object | null>(null);
  const selecting = useRef(false);
  const updating = useRef(false);

  const [sourceOpen, setSourceOpen] = useState(false);
  const [cropInput, setCropInput] = useState<CropImage | null>(null);
  const [pendingImage, setPendingImage] = useState<SelectedImage | null>(null);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const userId = auth.session?.user.id;
  const previousPath = auth.rider.profileImagePath;

  useFocusEffect(
    useCallback(() => {
      activeVisit.current = {};

      return () => {
        activeVisit.current = null;
        setSourceOpen(false);
        setCropInput(null);
        setPendingImage(null);
        setRemoveOpen(false);
        setError("");
      };
    }, [userId]),
  );

  const openSource = () => {
    if (selecting.current || updating.current || pendingImage) return;

    setError("");
    setSourceOpen(true);
  };

  const selectSource = async (source: ImageSource) => {
    const visit = activeVisit.current;

    if (!visit || selecting.current || updating.current) return;

    selecting.current = true;

    try {
      const image = await pickProfileImage(source);

      if (image && activeVisit.current === visit) setCropInput(image);
    } catch (failure) {
      if (activeVisit.current === visit) {
        setError(getErrorMessage(failure, "Unable to select this image."));
      }
    } finally {
      selecting.current = false;
    }
  };

  const updatePhoto = async (
    update: () => Promise<unknown>,
    onSuccess: () => void,
    fallback: string,
  ) => {
    const visit = activeVisit.current;

    if (!visit || selecting.current || updating.current) return;

    updating.current = true;
    setBusy(true);
    setError("");

    try {
      await update();
      await auth.refreshProfile();

      if (activeVisit.current === visit) onSuccess();
    } catch (failure) {
      if (failure instanceof ProfilePhotoChangedError) {
        await auth.refreshProfile();

        if (activeVisit.current === visit) setRemoveOpen(false);
      }

      if (activeVisit.current === visit) {
        setError(getErrorMessage(failure, fallback));
      }
    } finally {
      updating.current = false;
      setBusy(false);
    }
  };

  const approvePhoto = () => {
    if (!userId || !pendingImage) return;

    void updatePhoto(
      () => saveProfilePhoto(userId, previousPath, pendingImage.base64),
      () => setPendingImage(null),
      "Unable to update your profile photo.",
    );
  };

  const removePhoto = () => {
    if (!userId || !previousPath) return;

    void updatePhoto(
      () => removeProfilePhoto(userId, previousPath),
      () => setRemoveOpen(false),
      "Unable to remove your profile photo.",
    );
  };

  return {
    imageUri: pendingImage?.uri ?? auth.rider.avatar,
    hasPhoto: Boolean(previousPath),
    sourceOpen,
    cropInput,
    hasPreview: Boolean(pendingImage),
    removeOpen,
    busy,
    error,
    openSource,
    closeSource: () => setSourceOpen(false),
    selectSource,
    cancelCrop: () => setCropInput(null),
    acceptCrop: (image: SelectedImage) => {
      if (!activeVisit.current) return;

      setCropInput(null);
      setPendingImage(image);
    },
    cancelPreview: () => {
      setPendingImage(null);
      setError("");
    },
    openRemove: () => {
      if (selecting.current || updating.current) return;

      setError("");
      setRemoveOpen(true);
    },
    closeRemove: () => {
      setRemoveOpen(false);
      setError("");
    },
    approvePhoto,
    removePhoto,
  };
}
