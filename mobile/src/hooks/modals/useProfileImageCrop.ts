import { useEffect, useMemo, useRef, useState } from "react";
import { Image, PanResponder, useWindowDimensions } from "react-native";

import type { SelectedImage } from "@/src/types/imagePicker";
import {
  clampCropPosition,
  cropProfileImage,
  getCropDisplay,
  type CropDimensions,
  type CropPosition,
} from "@/src/utils/profileImageCrop";

type Options = {
  image: SelectedImage | null;
  onCrop: (image: SelectedImage) => void;
};

export const useProfileImageCrop = (options: Options) => {
  const window = useWindowDimensions();
  const viewport = Math.min(window.width - 48, 340);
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

  positionRef.current = position;
  dimensionsRef.current = dimensions;
  zoomRef.current = zoom;
  viewportRef.current = viewport;

  useEffect(() => {
    setDimensions(null);
    setPosition({ x: 0, y: 0 });
    setZoom(1);
    setError("");

    if (!options.image) return;

    let active = true;
    Image.getSize(
      options.image.uri,
      (width, height) => {
        if (active) setDimensions({ width, height });
      },
      () => {
        if (active) setError("Unable to open this image for cropping.");
      },
    );

    return () => {
      active = false;
    };
  }, [options.image?.uri]);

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

  const crop = async () => {
    if (!options.image || !dimensions || saving) return;

    setSaving(true);
    setError("");

    try {
      options.onCrop(
        await cropProfileImage(
          options.image,
          dimensions,
          viewport,
          zoom,
          position,
        ),
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to crop this image.",
      );
    } finally {
      setSaving(false);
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
    crop,
  };
};
