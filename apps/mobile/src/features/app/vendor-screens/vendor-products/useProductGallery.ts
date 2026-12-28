import { useCallback, useRef, useState } from "react";
import { Alert } from "react-native";

import type { ProductImage } from "@/src/features/app/vendor-screens/vendor-products/formHelpers";
import type { ImageSource } from "@/src/types/imagePicker";
import { pickImage } from "@/src/utils/pickImage";

export type GalleryImage = { path: string; uri: string } | ProductImage;

export const useProductGallery = () => {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [sourceOpen, setSourceOpen] = useState(false);
  const picking = useRef(false);
  const initialPaths = useRef<string[]>([]);

  const initialize = useCallback((paths: string[], urls: string[]) => {
    initialPaths.current = paths;
    setImages(paths.map((path, index) => ({ path, uri: urls[index] })));
  }, []);

  const select = async (source: ImageSource) => {
    if (picking.current || images.length >= 5) return;
    picking.current = true;
    setSourceOpen(false);
    try {
      const image = await pickImage(source, {
        aspect: [4, 3],
        kind: "product",
      });
      if (image)
        setImages((current) =>
          current.length < 5 ? [...current, image] : current,
        );
    } catch {
      Alert.alert("Photo selection failed", "Please try again.");
    } finally {
      picking.current = false;
    }
  };

  return {
    images,
    initialize,
    sourceOpen,
    open: () => {
      if (images.length < 5) setSourceOpen(true);
    },
    close: () => setSourceOpen(false),
    select,
    remove: (index: number) =>
      setImages((current) =>
        current.length > 1
          ? current.filter((_, position) => position !== index)
          : current,
      ),
    cover: (index: number) =>
      setImages((current) =>
        index > 0 && current[index]
          ? [
              current[index],
              ...current.filter((_, position) => position !== index),
            ]
          : current,
      ),
    requestImages: () =>
      images.map((image) =>
        "path" in image
          ? { path: image.path }
          : { base64: image.base64, contentType: image.contentType },
      ),
    changed:
      images.some(
        (image, index) =>
          !("path" in image) || image.path !== initialPaths.current[index],
      ) || images.length !== initialPaths.current.length,
  };
};
