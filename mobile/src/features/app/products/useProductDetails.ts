import { supabase } from "@/src/config/supabaseClient";
import { useAuth } from "@/src/hooks/useAuth";
import { getInitials } from "@/src/utils/getInitials";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";

type ProductDetails = {
    id: string;
    name: string;
    category: string;
    price: string;
    priceValue: number;
    stock: number;
    unit: string;
    image: string;
    vendorId: string | null;
    vendorName: string;
    vendorImage: string | null;
    vendorInitials: string;
};

type ModalAction = "cart" | "buy" | null;

export const useProductDetails = (fetchCartCount: () => void) => {
    const { productId } = useLocalSearchParams<{ productId: string }>();
    const { session } = useAuth();

    const [product, setProduct] = useState<ProductDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [quantity, setQuantity] = useState(1);
    const [isQuantityModalVisible, setIsQuantityModalVisible] = useState(false);
    const [modalAction, setModalAction] = useState<ModalAction>(null);
    const [isConfirming, setIsConfirming] = useState<boolean>(false);

    const handleBack = useCallback(() => {
        router.back();
    }, []);

    const fetchProductDetails = useCallback(async () => {
        try {
            setLoading(true);

            if (!productId) throw new Error("Product id is required.");

            const { data: productData, error: productError } = await supabase
                .from("products")
                .select("*, categories(name), units(name)")
                .eq("id", productId)
                .eq("status", "active")
                .maybeSingle();

            if (productError) throw new Error(productError.message);

            if (!productData) throw new Error("Product does not exist.");

            const { data: vendorData, error: vendorError } = await supabase
                .from("vendors")
                .select("id, user_id")
                .eq("id", productData.vendor_id)
                .maybeSingle();

            if (vendorError) throw new Error(vendorError.message);

            let vendorInfo: {
                id: string | null;
                firstName: string;
                lastName: string;
                vendorImagePath: string | null;
            } = {
                id: vendorData?.id || null,
                firstName: "Unknown",
                lastName: "Vendor",
                vendorImagePath: null,
            };

            if (vendorData?.user_id) {
                const { data: userData, error: userError } = await supabase
                    .from("users")
                    .select("first_name, last_name, profile_image_path")
                    .eq("user_id", vendorData.user_id)
                    .maybeSingle();

                if (userError) throw new Error(userError.message);

                if (userData?.first_name || userData?.last_name) {
                    vendorInfo = {
                        id: vendorData.id || null,
                        firstName: userData.first_name,
                        lastName: userData.last_name,
                        vendorImagePath: userData.profile_image_path,
                    };
                }
            }

            const { data: imageData } = supabase.storage
                .from("products")
                .getPublicUrl(productData.image_path);

            const vendorImage = vendorInfo.vendorImagePath
                ? supabase
                    .storage
                    .from("users")
                    .getPublicUrl(vendorInfo.vendorImagePath).data.publicUrl
                : null;

            setProduct({
                id: String(productData.id),
                name: productData.name,
                category: productData.categories?.name ?? "Others",
                price: `₱ ${productData.price}/${productData.units?.name ?? "unit"}`,
                priceValue: Number(productData.price),
                stock: Number(productData.stock ?? 0),
                unit: productData.units?.name ?? "unit",
                image: imageData.publicUrl,
                vendorId: vendorInfo.id,
                vendorName: `${vendorInfo.firstName} ${vendorInfo.lastName}`,
                vendorImage,
                vendorInitials: getInitials(
                    vendorInfo.firstName,
                    vendorInfo.lastName,
                ),
            });
        } catch (error) {
            console.error("Error fetching product details:", error);
            setProduct(null);
        } finally {
            setLoading(false);
        }
    }, [productId]);

    useEffect(() => {
        fetchProductDetails();
    }, [fetchProductDetails]);

    const openQuantityModal = useCallback(
        (action: Exclude<ModalAction, null>) => {
            if (!session) {
                Alert.alert(
                    "Login Required",
                    action === "buy"
                        ? "Please log in to continue with your purchase."
                        : "Please log in to add items to your cart and continue shopping.",
                    [
                        { text: "Cancel", style: "cancel" },
                        {
                            text: "Login",
                            onPress: () => {
                                router.push("/(auth)/login");
                            },
                        },
                    ],
                );
                return;
            }

            setModalAction(action);
            setQuantity(1);
            setIsQuantityModalVisible(true);
        },
        [session],
    );

    const closeQuantityModal = useCallback(() => {
        setIsQuantityModalVisible(false);
        setModalAction(null);
    }, []);

    const increaseQuantity = useCallback(() => {
        setQuantity((prev) => prev + 1);
    }, []);

    const decreaseQuantity = useCallback(() => {
        setQuantity((prev) => {
            if (prev <= 1) return 1;

            return prev - 1;
        });
    }, []);

    const subtotal = useMemo(() => {
        const priceValue = product?.priceValue ?? 0;

        return `₱ ${(priceValue * quantity).toFixed(2)}`;
    }, [product, quantity]);

    const getCurrentProductStock = useCallback(async () => {
        if (!product) throw new Error("Product details are required.");

        const { data: currentProduct, error: currentProductError } =
            await supabase
                .from("products")
                .select("stock")
                .eq("id", Number(product.id))
                .eq("status", "active")
                .maybeSingle();

        if (currentProductError) {
            throw new Error(currentProductError.message);
        }

        if (!currentProduct) {
            throw new Error("Product does not exist.");
        }

        return Number(currentProduct.stock ?? 0);
    }, [product]);

    const handleAddToCart = useCallback(async () => {
        const userId = session?.user.id;

        try {
            setIsConfirming(true);

            if (!product) throw new Error("Product details are required.");

            if (!userId) {
                throw new Error("You must be logged in to add to cart.");
            }

            const { data: existingCart, error: existingCartError } =
                await supabase
                    .from("carts")
                    .select("id")
                    .eq("user_id", userId)
                    .maybeSingle();

            if (existingCartError) throw new Error(existingCartError.message);

            let cartId = existingCart?.id;

            if (!cartId) {
                const { data: newCart, error: createCartError } = await supabase
                    .from("carts")
                    .insert({
                        user_id: userId,
                    })
                    .select("id")
                    .maybeSingle();

                if (createCartError) throw new Error(createCartError.message);

                if (!newCart) throw new Error("Failed to create cart.");

                cartId = newCart.id;
            }

            const { data: existingCartItem, error: existingCartItemError } =
                await supabase
                    .from("cart_items")
                    .select("id, quantity")
                    .eq("cart_id", cartId)
                    .eq("product_id", Number(product.id))
                    .maybeSingle();

            if (existingCartItemError) {
                throw new Error(existingCartItemError.message);
            }

            const currentStock = await getCurrentProductStock();
            const existingQuantity = Number(existingCartItem?.quantity ?? 0);
            const nextQuantity = existingQuantity + quantity;

            if (nextQuantity > currentStock) {
                Alert.alert(
                    "Insufficient Stock",
                    existingQuantity > 0
                        ? `Only ${currentStock} item(s) are available. You already have ${existingQuantity} in your cart.`
                        : `Only ${currentStock} item(s) are available right now.`,
                );
                return;
            }

            if (existingCartItem) {
                const { error: updateCartItemError } = await supabase
                    .from("cart_items")
                    .update({
                        quantity: nextQuantity,
                        unit_price: product.priceValue,
                    })
                    .eq("id", existingCartItem.id);

                if (updateCartItemError) {
                    throw new Error(updateCartItemError.message);
                }
            } else {
                const { error: insertCartItemError } = await supabase
                    .from("cart_items")
                    .insert({
                        cart_id: cartId,
                        product_id: Number(product.id),
                        quantity,
                        unit_price: product.priceValue,
                    });

                if (insertCartItemError) {
                    throw new Error(insertCartItemError.message);
                }
            }

            fetchCartCount();
            closeQuantityModal();
            Alert.alert("Success", "Product added to cart.");
        } catch (error) {
            console.error("Error adding product to cart:", error);
            Alert.alert("Error", "Failed to add product to cart.");
        } finally {
            setIsConfirming(false);
        }
    }, [
        closeQuantityModal,
        getCurrentProductStock,
        product,
        quantity,
        session?.user.id,
    ]);

    const handleConfirmQuantityAction = useCallback(async () => {
        if (!session) {
            closeQuantityModal();
            Alert.alert(
                "Login Required",
                modalAction === "buy"
                    ? "You should be logged in to be able to buy this product now."
                    : "You should be logged in to be able to add this product to your cart.",
                [
                    { text: "Cancel", style: "cancel" },
                    {
                        text: "Login",
                        onPress: () => {
                            router.push("/(auth)/login");
                        },
                    },
                ],
            );
            return;
        }

        if (modalAction === "buy") {
            try {
                setIsConfirming(true);

                if (!product) return;

                const currentStock = await getCurrentProductStock();

                if (quantity > currentStock) {
                    Alert.alert(
                        "Insufficient Stock",
                        `Only ${currentStock} item(s) are available right now.`,
                    );
                    return;
                }

                const checkoutItem = [
                    {
                        productId: product.id,
                        vendorId: product.vendorId,
                        vendorName: product.vendorName,
                        vendorImage: product.vendorImage,
                        vendorInitials: product.vendorInitials,
                        productName: product.name,
                        quantity,
                        unit: product.unit,
                        unitPrice: product.priceValue,
                        category: product.category,
                        subtotal: product.priceValue * quantity,
                        image: product.image,
                    },
                ];

                closeQuantityModal();

                router.push({
                    pathname: "/(app)/checkout",
                    params: {
                        selectedItems: JSON.stringify(checkoutItem),
                    },
                });

                return;
            } catch (error) {
                console.error("Error preparing buy now checkout:", error);
                Alert.alert("Error", "Failed to continue to checkout.");
            } finally {
                setIsConfirming(false);
            }
        }

        if (modalAction === "cart") {
            await handleAddToCart();
            return;
        }
    }, [
        closeQuantityModal,
        getCurrentProductStock,
        handleAddToCart,
        modalAction,
        product,
        quantity,
        session,
    ]);

    return {
        product,
        loading,
        quantity,
        subtotal,
        isQuantityModalVisible,
        modalAction,
        handleBack,
        openQuantityModal,
        closeQuantityModal,
        increaseQuantity,
        decreaseQuantity,
        handleConfirmQuantityAction,
        isConfirming,
    };
};
