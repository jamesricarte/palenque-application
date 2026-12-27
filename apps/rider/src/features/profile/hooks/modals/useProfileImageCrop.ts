import { useEffect, useMemo, useRef, useState } from "react";
import { Image, PanResponder, useWindowDimensions } from "react-native";

import type {
  CropImage,
  SelectedImage,
} from "@/src/features/profile/types/profileImage";
import {
  clampCropPosition,
  cropProfileImage,
  getCropDisplay,
  type CropDimensions,
  type CropPosition,
} from "@/src/features/profile/utils/profileImageCrop";

type Options = {
  image: CropImage | null;
  onCancel: () => void;
  onCrop: (image: SelectedImage) => void;
};

export const useProfileImageCrop = (options: Options) => {
  const window = useWindowDimensions();
  const viewport = Math.max(
    1,
    Math.min(window.width - 80, window.height - 290, 340),
  );

  const [dimensions, setDimensions] = useState<CropDimensions | null>(null);
  const [position, setPosition] = useState<CropPosition>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const positionRef = useRef(position);
  const dragStart = useRef(position);
  const dimensionsRef = useRef(dimensions);
  const zoomRef = useRef(zoom);
  const viewportRef = useRef(viewport);
  const currentImage = useRef(options.image);
  const cropRequest = useRef<object | null>(null);

  positionRef.current = position;
  dimensionsRef.current = dimensions;
  zoomRef.current = zoom;
  viewportRef.current = viewport;
  currentImage.current = options.image;

  useEffect(() => {
    setDimensions(null);
    setPosition({ x: 0, y: 0 });
    setZoom(1);
    setError("");
    setSaving(false);

    if (!options.image) return;

    let active = true;
    Image.getSize(
      options.image.uri,
      (width, height) => {
        if (!active) return;

        if (
          !Number.isFinite(width) ||
          !Number.isFinite(height) ||
          width <= 0 ||
          height <= 0
        ) {
          setError("Unable to open this image for cropping.");
          return;
        }

        setDimensions({ width, height });
      },
      () => {
        if (active) setError("Unable to open this image for cropping.");
      },
    );

    return () => {
      active = false;
      cropRequest.current = null;
    };
  }, [options.image]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          dragStart.current = positionRef.current;
        },
        onPanResponderMove: (_event, gesture) => {
          const currentDimensions = dimensionsRef.current;
          if (!currentDimensions) return;

          const display = getCropDisplay(
            currentDimensions,
            viewportRef.current,
            zoomRef.current,
          );
          setPosition(
            clampCropPosition(
              {
                x: dragStart.current.x + gesture.dx,
                y: dragStart.current.y + gesture.dy,
              },
              display,
              viewportRef.current,
            ),
          );
        },
      }),
    [],
  );

  const changeZoom = (direction: number) => {
    if (!dimensions) return;
    const nextZoom = Math.max(1, Math.min(3, zoom + direction * 0.25));
    const display = getCropDisplay(dimensions, viewport, nextZoom);
    setZoom(nextZoom);
    setPosition(clampCropPosition(position, display, viewport));
  };

  const cancel = () => {
    cropRequest.current = null;
    options.onCancel();
  };

  const crop = async () => {
    const image = options.image;

    if (!image || !dimensions || cropRequest.current) return;

    const request = {};
    const isCurrentRequest = () =>
      cropRequest.current === request && currentImage.current === image;

    cropRequest.current = request;
    setSaving(true);
    setError("");

    try {
      const result = await cropProfileImage(
        image,
        dimensions,
        viewport,
        zoom,
        position,
      );

      if (isCurrentRequest()) options.onCrop(result);
    } catch (failure) {
      if (isCurrentRequest()) {
        setError(
          failure instanceof Error
            ? failure.message
            : "Unable to crop this image.",
        );
      }
    } finally {
      if (isCurrentRequest()) {
        cropRequest.current = null;
        setSaving(false);
      }
    }
  };

  return {
    viewport,
    display: dimensions ? getCropDisplay(dimensions, viewport, zoom) : null,
    position,
    zoom,
    saving,
    error,
    panHandlers: panResponder.panHandlers,
    changeZoom,
    cancel,
    crop,
  };
};
