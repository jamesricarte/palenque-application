import { useCallback, useEffect, useRef, useState } from "react";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";

import { useProductGallery } from "@/src/features/app/vendor-screens/vendor-products/useProductGallery";
import { useAuth } from "@/src/hooks/useAuth";
import {
  getVendorProduct,
  updateVendorProduct,
} from "@/src/features/app/vendor-screens/vendor-products/api";
import { invalidateVendorProducts } from "@/src/features/app/vendor-screens/vendor-products/vendorProductQueries";
import type {
  ProductOption,
  VendorProduct,
} from "@/src/features/app/vendor-screens/vendor-products/types";
import {
  getProductForm,
  hasProductChanges,
  isPortionUnit,
  validateProductForm,
  type ProductForm,
  type ProductImage,
} from "@/src/features/app/vendor-screens/vendor-products/formHelpers";
import { pickImage } from "@/src/utils/pickImage";
import type { ImageSource } from "@/src/types/imagePicker";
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

export const useEditVendorProduct = (accessLoading = false) => {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const gallery = useProductGallery();
  const params = useLocalSearchParams<{ productId?: string | string[] }>();
  const waitingForAccess = accessLoading || auth.isLoading;
  const productId = Number(
    Array.isArray(params.productId) ? params.productId[0] : params.productId,
  );
  const productDetailsRoute = {
    pathname: "/(app)/(vendor-screens)/vendor-products/[productId]",
    params: { productId },
  } satisfies Href;
  const requestVersion = useRef(0);
  const savingLock = useRef(false);
  const imageSelectionLock = useRef(false);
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
  const [imageSourceOpen, setImageSourceOpen] = useState(false);

  const canManage =
    product?.status === "active" || product?.status === "disabled";
  const selectedUnit = units.find((unit) => unit.id === form.unit) ?? null;
  const canOfferPortions = isPortionUnit(selectedUnit?.name);
  const hasChanges =
    !!product &&
    hasProductChanges(form, product, !!approvedImage || gallery.changed);
  const validationError = validateProductForm(form, categories, units);
  const canSave =
    !waitingForAccess &&
    canManage &&
    hasChanges &&
    !validationError &&
    !pendingImage &&
    !saving;

  const fetchProduct = useCallback(async () => {
    if (waitingForAccess) return;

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
      gallery.initialize(
        response.product.image_paths?.length
          ? response.product.image_paths
          : response.product.image_path
            ? [response.product.image_path]
            : [],
        response.product.imageUrls ??
          (response.product.imageUrl ? [response.product.imageUrl] : []),
      );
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
  }, [auth.session?.user.id, productId, gallery.initialize, waitingForAccess]);

  useEffect(() => {
    void fetchProduct();

    return () => {
      requestVersion.current += 1;
    };
  }, [fetchProduct]);

  const updateField = <Field extends keyof ProductForm>(
    field: Field,
    value: ProductForm[Field],
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const handlePickImage = () => {
    if (savingLock.current || imageSelectionLock.current) return;

    setCategoryOpen(false);
    setUnitOpen(false);
    setImageSourceOpen(true);
  };

  const handleSelectImageSource = async (source: ImageSource) => {
    if (savingLock.current || imageSelectionLock.current) return;

    imageSelectionLock.current = true;
    setImageSourceOpen(false);
    setError("");

    try {
      const image = await pickImage(source, {
        aspect: [4, 3],
        kind: "product",
      });

      if (image) setPendingImage(image);
    } catch (failure) {
      setError(
        getErrorMessage(
          failure,
          "Unable to select this image. Please try again.",
        ),
      );
    } finally {
      imageSelectionLock.current = false;
    }
  };

  const handleBack = () => {
    if (savingLock.current) return;

    setPendingImage(null);
    setApprovedImage(null);

    if (router.canGoBack()) router.back();
    else router.replace(productDetailsRoute);
  };

  const handleSave = async () => {
    if (
      waitingForAccess ||
      savingLock.current ||
      imageSelectionLock.current ||
      !product ||
      !canManage
    )
      return;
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
    setImageSourceOpen(false);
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
        ...(gallery.changed ? { images: gallery.requestImages() } : {}),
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
      void invalidateVendorProducts(queryClient, auth.session?.user.id ?? null);

      if (router.canGoBack()) router.back();
      else router.replace(productDetailsRoute);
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
    gallery,
    product,
    form,
    categories,
    units,
    selectedCategory:
      categories.find((category) => category.id === form.category) ?? null,
    selectedUnit,
    canOfferPortions,
    loading: waitingForAccess || loading,
    saving,
    loadError,
    error,
    validationMessage: hasChanges ? validationError : "",
    pendingImage,
    approvedImage,
    categoryOpen: !waitingForAccess && categoryOpen,
    unitOpen: !waitingForAccess && unitOpen,
    imageSourceOpen: !waitingForAccess && imageSourceOpen,
    canManage,
    hasChanges,
    canSave,
    imageUri:
      pendingImage?.uri ?? approvedImage?.uri ?? product?.imageUrl ?? null,
    fetchProduct,
    handleBack,
    handlePickImage,
    handleSelectImageSource,
    closeImageSource: () => setImageSourceOpen(false),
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
