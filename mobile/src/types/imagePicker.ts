export type ImageSource = "gallery" | "files";

export type SelectedImage = {
  uri: string;
  base64: string;
  contentType: string;
  fileName?: string;
};

export type ImagePickerOptions = {
  aspect: [number, number];
  kind: "product" | "profile";
};

export type ImageFileAsset = {
  uri: string;
  file?: {
    size: number;
    arrayBuffer: () => Promise<ArrayBuffer>;
  };
};
