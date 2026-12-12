import { useCallback, useEffect, useRef, useState } from "react";
import { router, useLocalSearchParams, type Href } from "expo-router";
import * as ImagePicker from "expo-image-picker";

import { useAuth } from "@/src/hooks/useAuth";
import {
  getVendorProduct,
  updateVendorProduct,
} from "@/src/features/app/vendor-products/api";
import type { ProductOption, VendorProduct } from "@/src/features/app/vendor-products/types";
import {
  getProductForm,
  hasProductChanges,
  isPortionUnit,
  validateProductForm,
  type ProductForm,
  type ProductImage,
} from "@/src/features/app/vendor-products/formHelpers";
import {
  getProductImageByteLength,
  getProductImageContentType,
  maximumProductImageBytes,
} from "@/src/features/app/vendor-products/imageHelpers";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

const emptyForm: ProductForm = {
  name: "",
  description: "",
  allowsPortions: false,
  category: null,
  price: "",
  unit: null,
  stock: "",
  status: "active",
};

export const useEditVendorProduct = () => {
  const auth = useAuth();
  const params = useLocalSearchParams<{ productId?: string | string[] }>();
  const productId = Number(
    Array.isArray(params.productId) ? params.productId[0] : params.productId,
  );
  const requestVersion = useRef(0);
  const savingLock = useRef(false);
  const [product, setProduct] = useState<VendorProduct | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [categories, setCategories] = useState<ProductOption[]>([]);
  const [units, setUnits] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [pendingImage, setPendingImage] = useState<ProductImage | null>(null);
  const [approvedImage, setApprovedImage] = useState<ProductImage | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [unitOpen, setUnitOpen] = useState(false);

  const canManage =
    product?.status === "active" || product?.status === "disabled";
  const selectedUnit = units.find((unit) => unit.id === form.unit) ?? null;
  const canOfferPortions = isPortionUnit(selectedUnit?.name);
  const hasChanges =
    !!product && hasProductChanges(form, product, !!approvedImage);
  const validationError = validateProductForm(form, categories, units);
  const canSave =
    canManage && hasChanges && !validationError && !pendingImage && !saving;

  const fetchProduct = useCallback(async () => {
    const requestId = ++requestVersion.current;

    setLoadError("");

    try {
      if (!auth.session)
        throw new Error("Sign in with your vendor account to edit products.");
      if (!Number.isSafeInteger(productId) || productId <= 0)
        throw new Error("This product could not be found.");

      const response = await getVendorProduct(productId);

      if (requestId !== requestVersion.current) return;

      setProduct(response.product);
      setForm(getProductForm(response.product));
      setCategories(response.categories);
      setUnits(response.units);
      setApprovedImage(null);
      setPendingImage(null);
    } catch (failure) {
      if (requestId === requestVersion.current) {
        setProduct(null);
        setLoadError(
          getErrorMessage(
            failure,
            "Unable to load this product. Please try again.",
          ),
        );
      }
    } finally {
      if (requestId === requestVersion.current) setLoading(false);
    }
  }, [auth.session?.user.id, productId]);

  useEffect(() => {
    if (!auth.isLoading) void fetchProduct();

    return () => {
      requestVersion.current += 1;
    };
  }, [auth.isLoading, fetchProduct]);

  const updateField = <Field extends keyof ProductForm>(
    field: Field,
    value: ProductForm[Field],
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const handlePickImage = async () => {
    if (savingLock.current) return;

    setError("");

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted)
        throw new Error(
          "Allow photo library access to choose a product image.",
        );

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (result.canceled) return;

      const asset = result.assets?.[0];
      const contentType = asset?.base64
        ? getProductImageContentType(asset.base64)
        : null;

      if (!asset?.uri || !asset.base64 || !contentType)
        throw new Error("Choose a JPEG, PNG, or WebP product image.");
      if (getProductImageByteLength(asset.base64) > maximumProductImageBytes)
        throw new Error("Choose an image smaller than 5 MB.");

      setPendingImage({ uri: asset.uri, base64: asset.base64, contentType });
    } catch (failure) {
      setError(
        getErrorMessage(
          failure,
          "Unable to select this image. Please try again.",
        ),
      );
    }
  };

  const handleBack = () => {
    if (savingLock.current) return;

    setPendingImage(null);
    setApprovedImage(null);

    if (router.canGoBack()) router.back();
    else router.replace(`/(app)/vendor-products/${productId}` as Href);
  };

  const handleSave = async () => {
    if (savingLock.current || !product || !canManage) return;
    if (pendingImage) {
      setError("Approve or cancel the photo preview before saving.");
      return;
    }
    if (validationError) {
      setError(validationError);
      return;
    }
    if (!hasChanges) return;

    savingLock.current = true;
    setSaving(true);
    setError("");

    try {
      const response = await updateVendorProduct({
        productId: product.id,
        name: form.name.trim(),
        description: form.description.trim() || null,
        allowsPortions: form.allowsPortions,
        category: form.category!,
        price: Number(form.price),
        unit: form.unit!,
        stock: Number(form.stock),
        expectedStock: Number(product.stock),
        status: form.status,
        ...(approvedImage
          ? {
              image: {
                base64: approvedImage.base64,
                contentType: approvedImage.contentType,
              },
            }
          : {}),
      });

      setProduct(response.product);
      setForm(getProductForm(response.product));
      setApprovedImage(null);

      if (router.canGoBack()) router.back();
      else router.replace(`/(app)/vendor-products/${productId}` as Href);
    } catch (failure) {
      setError(
        getErrorMessage(
          failure,
          "Unable to save this product. Please try again.",
        ),
      );
    } finally {
      savingLock.current = false;
      setSaving(false);
    }
  };

  return {
    product,
    form,
    categories,
    units,
    selectedCategory: categories.find((category) => category.id === form.category) ?? null,
    selectedUnit,
    canOfferPortions,
    loading,
    saving,
    loadError,
    error,
    validationMessage: hasChanges ? validationError : "",
    pendingImage,
    approvedImage,
    categoryOpen,
    unitOpen,
    canManage,
    hasChanges,
    canSave,
    imageUri:
      pendingImage?.uri ?? approvedImage?.uri ?? product?.imageUrl ?? null,
    fetchProduct,
    handleBack,
    handlePickImage,
    handleSave,
    handleNameChange: (value: string) => updateField("name", value),
    handleDescriptionChange: (value: string) =>
      updateField("description", value),
    handlePortionsChange: (value: boolean) =>
      updateField("allowsPortions", value),
    handlePriceChange: (value: string) => updateField("price", value),
    handleStockChange: (value: string) => updateField("stock", value),
    handleStatusChange: (value: boolean) =>
      updateField("status", value ? "active" : "disabled"),
    handleToggleCategory: () => {
      setCategoryOpen((current) => !current);
      setUnitOpen(false);
    },
    handleToggleUnit: () => {
      setUnitOpen((current) => !current);
      setCategoryOpen(false);
    },
    handleSelectCategory: (value: ProductOption) => {
      updateField("category", value.id);
      setCategoryOpen(false);
    },
    handleSelectUnit: (value: ProductOption) => {
      setForm((current) => ({
        ...current,
        unit: value.id,
        allowsPortions: isPortionUnit(value.name) && current.allowsPortions,
      }));
      setError("");
      setUnitOpen(false);
    },
    handleApproveImage: () => {
      setApprovedImage(pendingImage);
      setPendingImage(null);
    },
    handleCancelImage: () => setPendingImage(null),
    handleRestoreImage: () => {
      setApprovedImage(null);
      setPendingImage(null);
    },
  };
};
