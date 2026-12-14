import React from "react";

import { OptionBottomSheet } from "@/src/components/ui/OptionBottomSheet";
import { imageSources } from "@/src/constants/imageSources";
import { useImageSourceBottomSheet } from "@/src/hooks/modals/useImageSourceBottomSheet";
import type { ImageSource } from "@/src/types/imagePicker";

type ImageSourceBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSelect: (source: ImageSource) => void | Promise<void>;
};

export const ImageSourceBottomSheet = (props: ImageSourceBottomSheetProps) => {
  const sheet = useImageSourceBottomSheet(props);

  return (
    <OptionBottomSheet
      visible={props.visible}
      title="Choose image source"
      items={imageSources}
      onClose={sheet.handleClose}
      onDismiss={sheet.handleDismiss}
      onSelect={(source) => sheet.handleSelect(source.id)}
      keyExtractor={(source) => source.id}
      labelExtractor={(source) => source.label}
    />
  );
};
