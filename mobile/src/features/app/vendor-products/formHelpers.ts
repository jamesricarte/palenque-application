import type { VendorProduct } from "@/src/features/app/vendor-products/types";

export type ProductForm = {
  name: string;
  category: string;
  price: string;
  unit: string;
  stock: string;
  status: "active" | "disabled";
};

export type ProductImage = {
  uri: string;
  base64: string;
  contentType: "image/jpeg" | "image/png" | "image/webp";
};

export const getProductForm = (product: VendorProduct): ProductForm => ({
  name: product.name,
  category: product.category,
  price: String(product.price),
  unit: product.unit,
  stock: String(product.stock),
  status: product.status === "active" ? "active" : "disabled",
});

export const hasProductChanges = (
  form: ProductForm,
  product: VendorProduct,
  hasReplacementImage: boolean,
) =>
  hasReplacementImage ||
  form.name.trim() !== product.name.trim() ||
  form.category !== product.category ||
  Number(form.price) !== Number(product.price) ||
  form.unit !== product.unit ||
  Number(form.stock) !== Number(product.stock) ||
  form.status !== product.status;

export const validateProductForm = (
  form: ProductForm,
  categories: string[],
  units: string[],
): string => {
  if (!form.name.trim()) return "Enter a product name.";
  if (form.name.trim().length > 120)
    return "Keep the product name within 120 characters.";
  if (!categories.includes(form.category))
    return "Choose an available category.";
  if (
    !form.price.trim() ||
    !Number.isFinite(Number(form.price)) ||
    Number(form.price) <= 0
  ) {
    return "Enter a price greater than zero.";
  }
  if (!units.includes(form.unit)) return "Choose an available unit.";
  if (
    !/^\d+$/.test(form.stock.trim()) ||
    !Number.isSafeInteger(Number(form.stock))
  ) {
    return "Enter stock as a whole number, starting at zero.";
  }

  return "";
};

export const getProductStatusLabel = (product: VendorProduct) => {
  if (product.status === "suspended") return "Suspended";
  if (product.status === "disabled") return "Hidden";
  if (product.status === "deleted") return "Deleted";
  if (product.stock === 0) return "Out of stock";

  return "Available";
};

export const formatProductPrice = (
  product: Pick<VendorProduct, "price" | "unit">,
) =>
  `₱ ${Number(product.price).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/${product.unit}`;

export const formatProductDate = (value: string) => {
  const date = new Date(
    value.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}Z`,
  );

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};
