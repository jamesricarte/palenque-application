import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";

import { supabase } from "@/src/config/supabaseClient";
import { useAuth } from "@/src/hooks/useAuth";
import type { ProductOption } from "@/src/features/app/vendor-products/types";

export const useAddProduct = () => {
    const { vendorData } = useAuth();

    const [productName, setProductName] = useState("");
    const [category, setCategory] = useState<ProductOption | null>(null);
    const [price, setPrice] = useState("");
    const [unit, setUnit] = useState<ProductOption | null>(null);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const [categoryOptions, setCategoryOptions] = useState<ProductOption[]>([]);
    const [unitOptions, setUnitOptions] = useState<ProductOption[]>([]);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [optionsError, setOptionsError] = useState("");

    const fetchOptions = useCallback(async () => {
        setOptionsError("");

        try {
            const [categoryResult, unitResult] = await Promise.all([
                supabase
                    .from("categories")
                    .select("id, name")
                    .order("name")
                    .limit(200),
                supabase
                    .from("units")
                    .select("id, name")
                    .order("name")
                    .limit(200),
            ]);

            if (categoryResult.error) throw categoryResult.error;
            if (unitResult.error) throw unitResult.error;

            setCategoryOptions(categoryResult.data ?? []);
            setUnitOptions(unitResult.data ?? []);
        } catch {
            setOptionsError(
                "Unable to load categories and units. Please try again.",
            );
        } finally {
            setLoadingOptions(false);
        }
    }, []);

    useEffect(() => {
        void fetchOptions();
    }, [fetchOptions]);

    const handleBack = () => {
        if (router.canGoBack()) router.back();
    };

    const handleSelectImage = async () => {
        try {
            const permissionResult = await ImagePicker
                .requestMediaLibraryPermissionsAsync();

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
            });

            if (result.canceled) return;

            const asset = result.assets?.[0];

            if (!asset?.uri) {
                Alert.alert(
                    "Image selection failed",
                    "Unable to get the selected image.",
                );
                return;
            }

            setSelectedImage(asset.uri);
        } catch (error) {
            console.error(error);
            Alert.alert(
                "Image selection failed",
                "Something went wrong while selecting the image.",
            );
        }
    };

    const handleSelectCategory = () => {
        if (!categoryOptions.length) return;

        const currentIndex = categoryOptions.findIndex((item) =>
            item.id === category?.id
        );
        const nextIndex =
            currentIndex === -1 || currentIndex === categoryOptions.length - 1
                ? 0
                : currentIndex + 1;

        setCategory(categoryOptions[nextIndex]);
    };

    const handleSelectUnit = () => {
        if (!unitOptions.length) return;

        const currentIndex = unitOptions.findIndex((item) =>
            item.id === unit?.id
        );
        const nextIndex =
            currentIndex === -1 || currentIndex === unitOptions.length - 1
                ? 0
                : currentIndex + 1;

        setUnit(unitOptions[nextIndex]);
    };

    const handleSaveProduct = async () => {
        try {
            if (isSaving) return;

            const vendorId = vendorData?.id;

            if (!vendorId) {
                Alert.alert(
                    "Session required",
                    "Unable to get your account session. Please log in again.",
                );
                return;
            }

            if (!selectedImage) {
                Alert.alert(
                    "Image required",
                    "Please select a product image.",
                );
                return;
            }

            if (!productName.trim()) {
                Alert.alert(
                    "Product name required",
                    "Please enter the product name.",
                );
                return;
            }

            if (!category) {
                Alert.alert(
                    "Category required",
                    "Please select a product category.",
                );
                return;
            }

            if (!price.trim()) {
                Alert.alert(
                    "Price required",
                    "Please enter the product price.",
                );
                return;
            }

            const numericPrice = Number(price);

            if (Number.isNaN(numericPrice) || numericPrice <= 0) {
                Alert.alert(
                    "Invalid price",
                    "Please enter a valid price greater than 0.",
                );
                return;
            }

            if (!unit) {
                Alert.alert(
                    "Unit required",
                    "Please select a unit.",
                );
                return;
            }

            setIsSaving(true);

            const fileNameFromUri = selectedImage.split("/").pop() ||
                `product-image-${Date.now()}.jpg`;
            const sanitizedFileName = fileNameFromUri.replace(
                /[^a-zA-Z0-9._-]/g,
                "_",
            );
            const imagePath =
                `product-images/vendor-${vendorId}/${sanitizedFileName}`;

            const imageResponse = await fetch(selectedImage);
            const imageArrayBuffer = await imageResponse.arrayBuffer();

            const { error: uploadError } = await supabase.storage
                .from("products")
                .upload(imagePath, imageArrayBuffer, {
                    upsert: false,
                    contentType: "image/jpeg",
                });

            if (uploadError) {
                throw new Error(uploadError.message);
            }

            const { error: insertError } = await supabase
                .from("products")
                .insert({
                    vendor_id: vendorId,
                    name: productName.trim(),
                    category: category.id,
                    price: numericPrice,
                    unit: unit.id,
                    image_path: imagePath,
                    stock: 50,
                });

            if (insertError) throw new Error(insertError.message);

            Alert.alert(
                "Product saved",
                "Your product has been saved successfully.",
            );

            setProductName("");
            setCategory(null);
            setPrice("");
            setUnit(null);
            setSelectedImage(null);

            if (router.canGoBack()) router.back();
        } catch (error) {
            console.error(error);

            Alert.alert(
                "Save failed",
                error instanceof Error
                    ? error.message
                    : "Something went wrong while saving the product.",
            );
        } finally {
            setIsSaving(false);
        }
    };

    return {
        productName,
        category: category?.name ?? "",
        price,
        unit: unit?.name ?? "",
        selectedImage,
        categoryOptions,
        unitOptions,
        isSaving,
        loadingOptions,
        optionsError,
        fetchOptions,
        handleBack,
        setProductName,
        setPrice,
        handleSelectImage,
        handleSelectCategory,
        handleSelectUnit,
        handleSaveProduct,
    };
};
