export type VendorProductStatus =
  "active" | "disabled" | "suspended" | "deleted";

export type VendorProduct = {
  id: number;
  vendor_id: number;
  name: string;
  description: string | null;
  allows_portions: boolean;
  category: number;
  category_name: string;
  price: number;
  unit: number;
  unit_name: string;
  stock: number;
  status: VendorProductStatus;
  image_path: string | null;
  image_paths?: string[] | null;
  imageUrls?: string[];
  created_at: string;
  imageUrl: string | null;
};

export type UpdateVendorProductInput = {
  productId: number;
  name: string;
  description?: string | null;
  allowsPortions?: boolean;
  category: number;
  price: number;
  unit: number;
  stock: number;
  expectedStock?: number;
  status: "active" | "disabled";
  images?: ({ path: string } | { base64: string; contentType: "image/jpeg" | "image/png" | "image/webp" })[];
  image?: {
    base64: string;
    contentType: "image/jpeg" | "image/png" | "image/webp";
  };
};

export type ProductOption = { id: number; name: string };

export type VendorProductOptions = {
  categories: ProductOption[];
  units: ProductOption[];
};
export type VendorProductDetail = VendorProductOptions & {
  product: VendorProduct;
};
export type VendorProductList = VendorProductOptions & {
  products: VendorProduct[];
  hasMore: boolean;
};
export type VendorProductListOptions = {
  category?: number;
  beforeId?: number;
  beforeCreatedAt?: string;
  offset?: number;
  limit?: number;
};

export type CreateVendorProductInput = Omit<
  UpdateVendorProductInput,
  "productId" | "status" | "image" | "expectedStock"
> & {
  image?: NonNullable<UpdateVendorProductInput["image"]>;
};
