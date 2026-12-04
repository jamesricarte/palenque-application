export type VendorProductStatus =
  "active" | "disabled" | "suspended" | "deleted";

export type VendorProduct = {
  id: number;
  vendor_id: number;
  name: string;
  category: string;
  price: number;
  unit: string;
  stock: number;
  status: VendorProductStatus;
  image_path: string | null;
  created_at: string;
  imageUrl: string | null;
};

export type UpdateVendorProductInput = {
  productId: number;
  name: string;
  category: string;
  price: number;
  unit: string;
  stock: number;
  status: "active" | "disabled";
  image?: {
    base64: string;
    contentType: "image/jpeg" | "image/png" | "image/webp";
  };
};

export type VendorProductOptions = { categories: string[]; units: string[] };
export type VendorProductDetail = VendorProductOptions & {
  product: VendorProduct;
};
export type VendorProductList = VendorProductOptions & {
  products: VendorProduct[];
  hasMore: boolean;
};
export type VendorProductListOptions = {
  category?: string;
  offset?: number;
  limit?: number;
};
