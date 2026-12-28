import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/src/config/supabaseClient";
import { useProductGallery } from "@/src/features/app/vendor-screens/vendor-products/useProductGallery";
import { useAuth } from "@/src/hooks/useAuth";
import type { ProductOption } from "@/src/features/app/vendor-screens/vendor-products/types";
import { createVendorProduct } from "@/src/features/app/vendor-screens/vendor-products/api";
import { invalidateVendorProducts } from "@/src/features/app/vendor-screens/vendor-products/vendorProductQueries";
import {
  isPortionUnit,
  validateProductStock,
  type ProductImage,
} from "@/src/features/app/vendor-screens/vendor-products/formHelpers";
import { pickImage } from "@/src/utils/pickImage";
import type { ImageSource } from "@/src/types/imagePicker";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export const useAddProduct = (accessLoading = false) => {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const gallery = useProductGallery();
  const waitingForAccess = accessLoading || auth.isLoading;
  const savingLock = useRef(false);
  const imageSelectionLock = useRef(false);

  const [productName, setProductName] = useState("");
  const [description, setDescription] = useState("");
  const [allowsPortions, setAllowsPortions] = useState(false);
  const [category, setCategory] = useState<ProductOption | null>(null);
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [unit, setUnit] = useState<ProductOption | null>(null);
  const [selectedImage, setSelectedImage] = useState<ProductImage | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [unitOpen, setUnitOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [imageSourceOpen, setImageSourceOpen] = useState(false);

  const [categoryOptions, setCategoryOptions] = useState<ProductOption[]>([]);
  const [unitOptions, setUnitOptions] = useState<ProductOption[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState("");

  const canOfferPortions = isPortionUnit(unit?.name);
  const loadingOptions = waitingForAccess || optionsLoading;
  const fieldsDisabled = waitingForAccess || isSaving;

  const fetchOptions = useCallback(async () => {
    if (waitingForAccess) return;

    setOptionsError("");

    try {
      const [categoryResult, unitResult] = await Promise.all([
        supabase.from("categories").select("id, name").order("name").limit(200),
        supabase.from("units").select("id, name").order("name").limit(200),
      ]);

      if (categoryResult.error) throw categoryResult.error;
      if (unitResult.error) throw unitResult.error;

      setCategoryOptions(categoryResult.data ?? []);
      setUnitOptions(unitResult.data ?? []);
    } catch {
      setOptionsError("Unable to load categories and units. Please try again.");
    } finally {
      setOptionsLoading(false);
    }
  }, [waitingForAccess]);

  useEffect(() => {
    void fetchOptions();
  }, [fetchOptions]);

  const handleBack = () => {
    if (savingLock.current) return;

    if (router.canGoBack()) router.back();
  };

  const handleSelectImage = () => {
    if (waitingForAccess || savingLock.current || imageSelectionLock.current)
      return;

    setCategoryOpen(false);
    setUnitOpen(false);
    setImageSourceOpen(true);
  };

  const handleSelectImageSource = async (source: ImageSource) => {
    if (waitingForAccess || savingLock.current || imageSelectionLock.current)
      return;

    imageSelectionLock.current = true;
    setImageSourceOpen(false);

    try {
      const image = await pickImage(source, {
        aspect: [4, 3],
        kind: "product",
      });

      if (image) setSelectedImage(image);
    } catch (error) {
      console.error(error);
      Alert.alert(
        "Image selection failed",
        getErrorMessage(
          error,
          "Something went wrong while selecting the image.",
        ),
      );
    } finally {
      imageSelectionLock.current = false;
    }
  };

  const openCategory = () => {
    if (savingLock.current || loadingOptions || optionsError) return;

    setUnitOpen(false);
    setCategoryOpen(true);
  };

  const openUnit = () => {
    if (savingLock.current || loadingOptions || optionsError) return;

    setCategoryOpen(false);
    setUnitOpen(true);
  };

  const handleSelectCategory = (option: ProductOption) => {
    if (
      savingLock.current ||
      !categoryOptions.some((item) => item.id === option.id)
    )
      return;

    setCategory(option);
    setCategoryOpen(false);
  };

  const handleSelectUnit = (option: ProductOption) => {
    if (
      savingLock.current ||
      !unitOptions.some((item) => item.id === option.id)
    )
      return;

    setUnit(option);
    if (!isPortionUnit(option.name)) setAllowsPortions(false);
    setUnitOpen(false);
  };

  const handleSaveProduct = async () => {
    if (waitingForAccess || savingLock.current || imageSelectionLock.current)
      return;

    try {
      const vendorId = auth.vendorData?.id;

      if (!vendorId) {
        Alert.alert(
          "Session required",
          "Unable to get your account session. Please log in again.",
        );
        return;
      }

      if (!gallery.images.length && !selectedImage) {
        Alert.alert("Image required", "Please select a product image.");
        return;
      }

      if (!productName.trim()) {
        Alert.alert("Product name required", "Please enter the product name.");
        return;
      }

      if (description.trim().length > 1000) {
        Alert.alert(
          "Invalid description",
          "Keep the description within 1,000 characters.",
        );
        return;
      }

      if (
        !category ||
        !categoryOptions.some((option) => option.id === category.id)
      ) {
        Alert.alert("Category required", "Please select a product category.");
        return;
      }

      if (!price.trim()) {
        Alert.alert("Price required", "Please enter the product price.");
        return;
      }

      const numericPrice = Number(price);

      if (
        !Number.isFinite(numericPrice) ||
        numericPrice <= 0 ||
        numericPrice > 99999999.99 ||
        Math.abs(numericPrice * 100 - Math.round(numericPrice * 100)) > 0.00001
      ) {
        Alert.alert(
          "Invalid price",
          "Enter a price greater than zero, up to ₱99,999,999.99, with at most two decimal places.",
        );
        return;
      }

      if (!unit || !unitOptions.some((option) => option.id === unit.id)) {
        Alert.alert("Unit required", "Please select a unit.");
        return;
      }

      const stockError = validateProductStock(stock, canOfferPortions);

      if (stockError) {
        Alert.alert("Invalid stock", stockError);
        return;
      }

      savingLock.current = true;
      setIsSaving(true);
      setImageSourceOpen(false);
      setCategoryOpen(false);
      setUnitOpen(false);

      await createVendorProduct({
        name: productName.trim(),
        description: description.trim() || null,
        allowsPortions: canOfferPortions && allowsPortions,
        category: category.id,
        price: numericPrice,
        unit: unit.id,
        stock: Number(stock),
        ...(gallery.images.length
          ? { images: gallery.requestImages() }
          : selectedImage
            ? {
                image: {
                  base64: selectedImage.base64,
                  contentType: selectedImage.contentType,
                },
              }
            : {}),
      });

      void invalidateVendorProducts(queryClient, auth.session?.user.id ?? null);
      Alert.alert("Product saved", "Your product has been saved successfully.");

      setProductName("");
      setDescription("");
      setAllowsPortions(false);
      setCategory(null);
      setPrice("");
      setStock("");
      setUnit(null);
      setSelectedImage(null);

      if (router.canGoBack()) router.back();
    } catch (error) {
      console.error(error);

      Alert.alert(
        "Save failed",
        getErrorMessage(
          error,
          "Something went wrong while saving the product.",
        ),
      );
    } finally {
      savingLock.current = false;
      setIsSaving(false);
    }
  };

  return {
    gallery,
    productName,
    description,
    allowsPortions,
    canOfferPortions,
    category: category?.name ?? "",
    price,
    stock,
    selectedCategory: category,
    selectedUnit: unit,
    categoryOpen: !waitingForAccess && categoryOpen,
    unitOpen: !waitingForAccess && unitOpen,
    unit: unit?.name ?? "",
    selectedImage: selectedImage?.uri ?? null,
    categoryOptions,
    unitOptions,
    isSaving,
    fieldsDisabled,
    imageSourceOpen: !waitingForAccess && imageSourceOpen,
    loadingOptions,
    optionsError,
    fetchOptions,
    handleBack,
    setProductName,
    setDescription,
    setAllowsPortions,
    setPrice,
    setStock,
    openCategory,
    openUnit,
    closeCategory: () => setCategoryOpen(false),
    closeUnit: () => setUnitOpen(false),
    handleSelectImage,
    handleSelectImageSource,
    closeImageSource: () => setImageSourceOpen(false),
    handleSelectCategory,
    handleSelectUnit,
    handleSaveProduct,
  };
};
