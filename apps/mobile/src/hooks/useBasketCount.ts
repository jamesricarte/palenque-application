import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";

import { supabase } from "@/src/config/supabaseClient";
import { useAuth } from "@/src/hooks/useAuth";

export const useBasketCount = () => {
    const { session } = useAuth();

    const [basketCount, setBasketCount] = useState(0);
    const [isBasketCountLoading, setIsBasketCountLoading] = useState(true);

    const fetchBasketCount = useCallback(async () => {
        const userId = session?.user.id;

        try {
            setIsBasketCountLoading(true);

            if (!userId) {
                setBasketCount(0);
                return;
            }

            const { data: basketData, error: basketError } = await supabase
                .from("carts")
                .select("id")
                .eq("user_id", userId)
                .order("id", { ascending: false })
                .limit(1)
                .maybeSingle();

            if (basketError) throw new Error(basketError.message);

            if (!basketData) {
                setBasketCount(0);
                return;
            }

            const { count, error: countError } = await supabase
                .from("cart_items")
                .select("id", { count: "exact", head: true })
                .eq("cart_id", basketData.id);

            if (countError) throw new Error(countError.message);

            setBasketCount(count ?? 0);
        } catch (error) {
            console.error("Error fetching basket count:", error);
            setBasketCount(0);
        } finally {
            setIsBasketCountLoading(false);
        }
    }, [session?.user.id]);

    useFocusEffect(
        useCallback(() => {
            fetchBasketCount();
        }, [fetchBasketCount]),
    );

    return {
        basketCount,
        isBasketCountLoading,
        fetchBasketCount,
    };
};
