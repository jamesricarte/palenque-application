import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";

import { supabase } from "@/src/config/supabaseClient";
import { useAuth } from "@/src/hooks/useAuth";
import type { ProductOption } from "@/src/features/app/vendor-products/types";
import { createVendorProduct } from "@/src/features/app/vendor-products/api";
import {
  isPortionUnit,
  validateProductStock,
  type ProductImage,
} from "@/src/features/app/vendor-products/formHelpers";
import {
  getProductImageByteLength,
  getProductImageContentType,
  maximumProductImageBytes,
} from "@/src/features/app/vendor-products/imageHelpers";
import { getErrorMessage } from "@/src/utils/getErrorMessage";

export const useAddProduct = () => {
  const auth = useAuth();
  const savingLock = useRef(false);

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

  const [categoryOptions, setCategoryOptions] = useState<ProductOption[]>([]);
  const [unitOptions, setUnitOptions] = useState<ProductOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState("");

  const canOfferPortions = isPortionUnit(unit?.name);

  const fetchOptions = useCallback(async () => {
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
      setLoadingOptions(false);
    }
  }, []);

  useEffect(() => {
    void fetchOptions();
  }, [fetchOptions]);

  const handleBack = () => {
    if (savingLock.current) return;

    if (router.canGoBack()) router.back();
  };

  const handleSelectImage = async () => {
    if (savingLock.current) return;

    try {
      const permissionResult =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        Alert.alert(
          "Permission required",
          "Please allow access to your photo library to select a product image.",
        );
        return;
      }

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

      if (!asset?.uri || !asset.base64 || !contentType) {
        throw new Error("Choose a JPEG, PNG, or WebP product image.");
      }

      if (getProductImageByteLength(asset.base64) > maximumProductImageBytes) {
        throw new Error("Choose an image smaller than 5 MB.");
      }

      setSelectedImage({ uri: asset.uri, base64: asset.base64, contentType });
    } catch (error) {
      console.error(error);
      Alert.alert(
        "Image selection failed",
        getErrorMessage(
          error,
          "Something went wrong while selecting the image.",
        ),
      );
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
    if (savingLock.current) return;

    try {
      const vendorId = auth.vendorData?.id;

      if (!vendorId) {
        Alert.alert(
          "Session required",
          "Unable to get your account session. Please log in again.",
        );
        return;
      }

      if (!selectedImage) {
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
        image: {
          base64: selectedImage.base64,
          contentType: selectedImage.contentType,
        },
      });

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
    productName,
    description,
    allowsPortions,
    canOfferPortions,
    category: category?.name ?? "",
    price,
    stock,
    selectedCategory: category,
    selectedUnit: unit,
    categoryOpen,
    unitOpen,
    unit: unit?.name ?? "",
    selectedImage: selectedImage?.uri ?? null,
    categoryOptions,
    unitOptions,
    isSaving,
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
    handleSelectCategory,
    handleSelectUnit,
    handleSaveProduct,
  };
};
