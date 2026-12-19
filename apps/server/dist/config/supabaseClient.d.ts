import type { Database } from "@palenque/database-types";
export declare const supabase: import("@supabase/supabase-js").SupabaseClient<Database, "public", "public", {
    Tables: {
        address_types: {
            Row: {
                applicable_to: string;
                code: string;
                display_name: string;
                id: number;
            };
            ComputedFields: never;
            Insert: {
                applicable_to: string;
                code: string;
                display_name: string;
                id?: number;
            };
            Update: {
                applicable_to?: string;
                code?: string;
                display_name?: string;
                id?: number;
            };
            Relationships: [];
        };
        addresses: {
            Row: {
                address_type_id: number;
                barangay: string;
                city: string;
                coordinates: NonNullable<import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json>;
                created_at: string;
                id: number;
                is_default: boolean;
                owner_id: string;
                owner_type: Database["public"]["Enums"]["owner_type_enum"];
                postal_code: string | null;
                province: string;
                street_address: string;
                updated_at: string;
            };
            ComputedFields: never;
            Insert: {
                address_type_id: number;
                barangay: string;
                city: string;
                coordinates: NonNullable<import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json>;
                created_at?: string;
                id?: number;
                is_default?: boolean;
                owner_id: string;
                owner_type: Database["public"]["Enums"]["owner_type_enum"];
                postal_code?: string | null;
                province: string;
                street_address: string;
                updated_at?: string;
            };
            Update: {
                address_type_id?: number;
                barangay?: string;
                city?: string;
                coordinates?: NonNullable<import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json>;
                created_at?: string;
                id?: number;
                is_default?: boolean;
                owner_id?: string;
                owner_type?: Database["public"]["Enums"]["owner_type_enum"];
                postal_code?: string | null;
                province?: string;
                street_address?: string;
                updated_at?: string;
            };
            Relationships: [{
                foreignKeyName: "addresses_address_type_id_fkey";
                columns: ["address_type_id"];
                isOneToOne: false;
                referencedRelation: "address_types";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "addresses_owner_id_fkey";
                columns: ["owner_id"];
                isOneToOne: false;
                referencedRelation: "users";
                referencedColumns: ["user_id"];
            }];
        };
        cart_items: {
            Row: {
                added_at: string;
                cart_id: number;
                id: number;
                portion_grams: number;
                product_id: number;
                quantity: number;
                unit_price: number;
                updated_at: string;
            };
            ComputedFields: never;
            Insert: {
                added_at?: string;
                cart_id: number;
                id?: number;
                portion_grams?: number;
                product_id: number;
                quantity?: number;
                unit_price: number;
                updated_at?: string;
            };
            Update: {
                added_at?: string;
                cart_id?: number;
                id?: number;
                portion_grams?: number;
                product_id?: number;
                quantity?: number;
                unit_price?: number;
                updated_at?: string;
            };
            Relationships: [{
                foreignKeyName: "cart_items_cart_id_fkey";
                columns: ["cart_id"];
                isOneToOne: false;
                referencedRelation: "carts";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "cart_items_product_id_fkey";
                columns: ["product_id"];
                isOneToOne: false;
                referencedRelation: "products";
                referencedColumns: ["id"];
            }];
        };
        carts: {
            Row: {
                created_at: string;
                id: number;
                status: string | null;
                updated_at: string;
                user_id: string;
            };
            ComputedFields: never;
            Insert: {
                created_at?: string;
                id?: number;
                status?: string | null;
                updated_at?: string;
                user_id?: string;
            };
            Update: {
                created_at?: string;
                id?: number;
                status?: string | null;
                updated_at?: string;
                user_id?: string;
            };
            Relationships: [{
                foreignKeyName: "carts_user_id_fkey";
                columns: ["user_id"];
                isOneToOne: true;
                referencedRelation: "users";
                referencedColumns: ["user_id"];
            }];
        };
        categories: {
            Row: {
                id: number;
                image_path: string | null;
                name: string;
            };
            ComputedFields: never;
            Insert: {
                id?: number;
                image_path?: string | null;
                name: string;
            };
            Update: {
                id?: number;
                image_path?: string | null;
                name?: string;
            };
            Relationships: [];
        };
        country_calling_codes: {
            Row: {
                calling_code: string;
                country_code: string;
                flag_path: string;
                id: number;
            };
            ComputedFields: never;
            Insert: {
                calling_code: string;
                country_code: string;
                flag_path: string;
                id?: number;
            };
            Update: {
                calling_code?: string;
                country_code?: string;
                flag_path?: string;
                id?: number;
            };
            Relationships: [];
        };
        markets: {
            Row: {
                coordinates: NonNullable<import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json>;
                created_at: string;
                id: number;
                image_path: string | null;
                location_name: string | null;
                name: string;
                status: Database["public"]["Enums"]["market_status_enum"];
                updated_at: string;
            };
            ComputedFields: never;
            Insert: {
                coordinates: NonNullable<import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json>;
                created_at?: string;
                id?: number;
                image_path?: string | null;
                location_name?: string | null;
                name: string;
                status: Database["public"]["Enums"]["market_status_enum"];
                updated_at?: string;
            };
            Update: {
                coordinates?: NonNullable<import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json>;
                created_at?: string;
                id?: number;
                image_path?: string | null;
                location_name?: string | null;
                name?: string;
                status?: Database["public"]["Enums"]["market_status_enum"];
                updated_at?: string;
            };
            Relationships: [];
        };
        order_items: {
            Row: {
                category: string;
                created_at: string;
                id: number;
                portion_grams: number;
                product_id: number;
                product_name: string;
                quantity: number;
                unit: string;
                unit_price: number;
                vendor_order_id: number;
            };
            ComputedFields: never;
            Insert: {
                category?: string;
                created_at?: string;
                id?: number;
                portion_grams?: number;
                product_id: number;
                product_name: string;
                quantity?: number;
                unit: string;
                unit_price: number;
                vendor_order_id: number;
            };
            Update: {
                category?: string;
                created_at?: string;
                id?: number;
                portion_grams?: number;
                product_id?: number;
                product_name?: string;
                quantity?: number;
                unit?: string;
                unit_price?: number;
                vendor_order_id?: number;
            };
            Relationships: [{
                foreignKeyName: "order_items_product_id_fkey";
                columns: ["product_id"];
                isOneToOne: false;
                referencedRelation: "products";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "order_items_vendor_order_id_fkey";
                columns: ["vendor_order_id"];
                isOneToOne: false;
                referencedRelation: "vendor_orders";
                referencedColumns: ["id"];
            }];
        };
        orders: {
            Row: {
                checkout_key: string | null;
                created_at: string;
                delivery_address_snapshot: import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json | null;
                delivery_fee: number;
                fulfillment: string;
                id: number;
                order_number: string;
                payment_method: Database["public"]["Enums"]["payment_method_enum"];
                payment_status: Database["public"]["Enums"]["payment_status_enum"];
                pickup_date: string | null;
                pickup_window: string | null;
                pickup_market_name: string | null;
                shipping_address_id: number | null;
                status: Database["public"]["Enums"]["orders_status_enum"];
                total_amount: number;
                user_id: string;
                vendor_name_snapshot: string | null;
            };
            ComputedFields: never;
            Insert: {
                checkout_key?: string | null;
                created_at?: string;
                delivery_address_snapshot?: import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json | null;
                delivery_fee?: number;
                fulfillment?: string;
                id?: number;
                order_number: string;
                payment_method: Database["public"]["Enums"]["payment_method_enum"];
                payment_status: Database["public"]["Enums"]["payment_status_enum"];
                pickup_date?: string | null;
                pickup_window?: string | null;
                pickup_market_name?: string | null;
                shipping_address_id?: number | null;
                status: Database["public"]["Enums"]["orders_status_enum"];
                total_amount: number;
                user_id: string;
                vendor_name_snapshot?: string | null;
            };
            Update: {
                checkout_key?: string | null;
                created_at?: string;
                delivery_address_snapshot?: import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json | null;
                delivery_fee?: number;
                fulfillment?: string;
                id?: number;
                order_number?: string;
                payment_method?: Database["public"]["Enums"]["payment_method_enum"];
                payment_status?: Database["public"]["Enums"]["payment_status_enum"];
                pickup_date?: string | null;
                pickup_window?: string | null;
                pickup_market_name?: string | null;
                shipping_address_id?: number | null;
                status?: Database["public"]["Enums"]["orders_status_enum"];
                total_amount?: number;
                user_id?: string;
                vendor_name_snapshot?: string | null;
            };
            Relationships: [{
                foreignKeyName: "orders_shipping_address_id_fkey";
                columns: ["shipping_address_id"];
                isOneToOne: false;
                referencedRelation: "addresses";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "orders_user_id_fkey";
                columns: ["user_id"];
                isOneToOne: false;
                referencedRelation: "users";
                referencedColumns: ["user_id"];
            }];
        };
        phone_otps: {
            Row: {
                created_at: string;
                expires_at: string;
                id: number;
                otp_hash: string;
                phone: string;
            };
            ComputedFields: never;
            Insert: {
                created_at?: string;
                expires_at: string;
                id?: number;
                otp_hash: string;
                phone: string;
            };
            Update: {
                created_at?: string;
                expires_at?: string;
                id?: number;
                otp_hash?: string;
                phone?: string;
            };
            Relationships: [];
        };
        products: {
            Row: {
                allows_portions: boolean;
                category: number;
                created_at: string;
                description: string | null;
                id: number;
                image_paths: string[];
                image_path: string | null;
                name: string;
                price: number;
                status: Database["public"]["Enums"]["product_status_enum"];
                stock: number;
                unit: number;
                vendor_id: number;
            };
            ComputedFields: never;
            Insert: {
                allows_portions?: boolean;
                category: number;
                created_at?: string;
                description?: string | null;
                id?: number;
                image_paths?: string[];
                image_path?: string | null;
                name: string;
                price: number;
                status?: Database["public"]["Enums"]["product_status_enum"];
                stock: number;
                unit: number;
                vendor_id: number;
            };
            Update: {
                allows_portions?: boolean;
                category?: number;
                created_at?: string;
                description?: string | null;
                id?: number;
                image_paths?: string[];
                image_path?: string | null;
                name?: string;
                price?: number;
                status?: Database["public"]["Enums"]["product_status_enum"];
                stock?: number;
                unit?: number;
                vendor_id?: number;
            };
            Relationships: [{
                foreignKeyName: "products_category_fkey";
                columns: ["category"];
                isOneToOne: false;
                referencedRelation: "categories";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "products_unit_fkey";
                columns: ["unit"];
                isOneToOne: false;
                referencedRelation: "units";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "products_vendor_id_fkey";
                columns: ["vendor_id"];
                isOneToOne: false;
                referencedRelation: "vendors";
                referencedColumns: ["id"];
            }];
        };
        roles: {
            Row: {
                id: number;
                name: string;
            };
            ComputedFields: never;
            Insert: {
                id?: number;
                name: string;
            };
            Update: {
                id?: number;
                name?: string;
            };
            Relationships: [];
        };
        units: {
            Row: {
                id: number;
                name: string;
            };
            ComputedFields: never;
            Insert: {
                id?: number;
                name: string;
            };
            Update: {
                id?: number;
                name?: string;
            };
            Relationships: [];
        };
        user_roles: {
            Row: {
                role_id: number;
                user_id: string;
            };
            ComputedFields: never;
            Insert: {
                role_id: number;
                user_id: string;
            };
            Update: {
                role_id?: number;
                user_id?: string;
            };
            Relationships: [{
                foreignKeyName: "user_roles_role_id_fkey";
                columns: ["role_id"];
                isOneToOne: false;
                referencedRelation: "roles";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "user_roles_user_id_fkey";
                columns: ["user_id"];
                isOneToOne: false;
                referencedRelation: "users";
                referencedColumns: ["user_id"];
            }];
        };
        users: {
            Row: {
                birth_date: string | null;
                delivery_address: string | null;
                email: string | null;
                first_name: string | null;
                last_name: string | null;
                phone: string;
                profile_image_path: string | null;
                status: Database["public"]["Enums"]["status_enum"];
                user_id: string;
            };
            ComputedFields: never;
            Insert: {
                birth_date?: string | null;
                delivery_address?: string | null;
                email?: string | null;
                first_name?: string | null;
                last_name?: string | null;
                phone: string;
                profile_image_path?: string | null;
                status?: Database["public"]["Enums"]["status_enum"];
                user_id?: string;
            };
            Update: {
                birth_date?: string | null;
                delivery_address?: string | null;
                email?: string | null;
                first_name?: string | null;
                last_name?: string | null;
                phone?: string;
                profile_image_path?: string | null;
                status?: Database["public"]["Enums"]["status_enum"];
                user_id?: string;
            };
            Relationships: [];
        };
        vendor_applications: {
            Row: {
                created_at: string;
                description: string | null;
                id: number;
                market_id: number;
                rejected_reason: string | null;
                reviewed_at: string | null;
                status: Database["public"]["Enums"]["application_status_enum"];
                user_id: string;
            };
            ComputedFields: never;
            Insert: {
                created_at?: string;
                description?: string | null;
                id?: number;
                market_id: number;
                rejected_reason?: string | null;
                reviewed_at?: string | null;
                status?: Database["public"]["Enums"]["application_status_enum"];
                user_id: string;
            };
            Update: {
                created_at?: string;
                description?: string | null;
                id?: number;
                market_id?: number;
                rejected_reason?: string | null;
                reviewed_at?: string | null;
                status?: Database["public"]["Enums"]["application_status_enum"];
                user_id?: string;
            };
            Relationships: [{
                foreignKeyName: "vendor_applications_market_id_fkey";
                columns: ["market_id"];
                isOneToOne: false;
                referencedRelation: "markets";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "vendor_applications_user_id_fkey";
                columns: ["user_id"];
                isOneToOne: false;
                referencedRelation: "users";
                referencedColumns: ["user_id"];
            }];
        };
        vendor_orders: {
            Row: {
                created_at: string;
                id: number;
                order_id: number;
                status: Database["public"]["Enums"]["vendor_orders_status_enum"];
                subtotal: number;
                vendor_id: number;
            };
            ComputedFields: never;
            Insert: {
                created_at?: string;
                id?: number;
                order_id: number;
                status: Database["public"]["Enums"]["vendor_orders_status_enum"];
                subtotal: number;
                vendor_id: number;
            };
            Update: {
                created_at?: string;
                id?: number;
                order_id?: number;
                status?: Database["public"]["Enums"]["vendor_orders_status_enum"];
                subtotal?: number;
                vendor_id?: number;
            };
            Relationships: [{
                foreignKeyName: "vendor_orders_order_id_fkey";
                columns: ["order_id"];
                isOneToOne: false;
                referencedRelation: "orders";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "vendor_orders_vendor_id_fkey";
                columns: ["vendor_id"];
                isOneToOne: false;
                referencedRelation: "vendors";
                referencedColumns: ["id"];
            }];
        };
        vendors: {
            Row: {
                approved_at: string | null;
                created_at: string;
                description: string | null;
                id: number;
                market_id: number;
                updated_at: string;
                user_id: string;
                vendor_status: Database["public"]["Enums"]["vendor_status_enum"];
            };
            ComputedFields: never;
            Insert: {
                approved_at?: string | null;
                created_at?: string;
                description?: string | null;
                id?: number;
                market_id: number;
                updated_at?: string;
                user_id: string;
                vendor_status?: Database["public"]["Enums"]["vendor_status_enum"];
            };
            Update: {
                approved_at?: string | null;
                created_at?: string;
                description?: string | null;
                id?: number;
                market_id?: number;
                updated_at?: string;
                user_id?: string;
                vendor_status?: Database["public"]["Enums"]["vendor_status_enum"];
            };
            Relationships: [{
                foreignKeyName: "vendors_market_id_fkey";
                columns: ["market_id"];
                isOneToOne: false;
                referencedRelation: "markets";
                referencedColumns: ["id"];
            }, {
                foreignKeyName: "vendors_user_id_fkey";
                columns: ["user_id"];
                isOneToOne: false;
                referencedRelation: "users";
                referencedColumns: ["user_id"];
            }];
        };
    };
    Views: { [_ in never]: never; };
    Functions: {
        admin_vendor_application: {
            Args: {
                p_actor: string;
                p_application_id: number;
            };
            Returns: import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json;
        };
        admin_vendor_applications: {
            Args: {
                p_actor: string;
                p_page: number;
                p_search: string;
                p_status: string;
                p_suggestions: boolean;
            };
            Returns: import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json;
        };
        admin_vendor_session: {
            Args: {
                p_actor: string;
            };
            Returns: boolean;
        };
        approve_vendor_application: {
            Args: {
                p_actor: string;
                p_application_id: number;
            };
            Returns: import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json;
        };
        can_review_vendor_applications: {
            Args: Record<PropertyKey, never>;
            Returns: boolean;
        };
        change_consumer_cart: {
            Args: {
                requested_cart_item_id?: number;
                requested_grams?: number;
                requested_product_id?: number;
                requested_quantity: number;
                shopper_id: string;
            };
            Returns: import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json;
        };
        complete_phone_profile: {
            Args: {
                email_input?: string;
                first_name_input: string;
                last_name_input: string;
            };
            Returns: undefined;
        };
        get_home_popular_products: {
            Args: {
                consumer_latitude?: number;
                consumer_longitude?: number;
                page_cursor?: string;
                result_limit?: number;
            };
            Returns: {
                cursor: string;
                id: number;
                image_path: string;
                name: string;
                price: number;
                unit: string;
                vendor_first_name: string;
                vendor_last_name: string;
                vendor_profile_image_path: string;
            }[];
        };
        get_my_profile: {
            Args: never;
            Returns: Database["public"]["Tables"]["users"]["Row"][];
        };
        get_top_products_by_category: {
            Args: {
                category_name: string;
                result_limit?: number;
            };
            Returns: {
                category: string;
                id: number;
                image_path: string;
                name: string;
                price: number;
                total_quantity: number;
                unit: string;
                vendor_first_name: string;
                vendor_last_name: string;
                vendor_profile_image_path: string;
            }[];
        };
        get_top_products_by_market: {
            Args: {
                result_limit?: number;
                target_market_id: number;
            };
            Returns: {
                category: string;
                id: number;
                image_path: string;
                name: string;
                price: number;
                total_quantity: number;
                unit: string;
                vendor_first_name: string;
                vendor_last_name: string;
                vendor_profile_image_path: string;
            }[];
        };
        get_top_vendors_by_category: {
            Args: {
                category_name: string;
                result_limit?: number;
            };
            Returns: {
                market_name: string;
                total_quantity: number;
                vendor_description: string;
                vendor_first_name: string;
                vendor_id: number;
                vendor_last_name: string;
                vendor_profile_image_path: string;
            }[];
        };
        get_top_vendors_by_market: {
            Args: {
                result_limit?: number;
                target_market_id: number;
            };
            Returns: {
                total_quantity: number;
                vendor_description: string;
                vendor_first_name: string;
                vendor_id: number;
                vendor_last_name: string;
                vendor_profile_image_path: string;
            }[];
        };
        increment: {
            Args: {
                order_id: string;
            };
            Returns: undefined;
        };
        place_consumer_order: {
            Args: {
                direct_grams?: number;
                direct_product_id?: number;
                direct_quantity?: number;
                expected_quote_key: string;
                requested_address_id: number;
                requested_checkout_key: string;
                requested_fulfillment: string;
                requested_vendor_id: number;
                shopper_id: string;
            } | {
                direct_grams: number;
                direct_product_id: number;
                direct_quantity: number;
                expected_quote_key: string;
                requested_address_id: number;
                requested_checkout_key: string;
                requested_fulfillment: string;
                requested_pickup_date: string;
                requested_vendor_id: number;
                shopper_id: string;
            } | {
                direct_grams: number;
                direct_product_id: number;
                direct_quantity: number;
                expected_quote_key: string;
                requested_address_id: number;
                requested_checkout_key: string;
                requested_fulfillment: string;
                requested_pickup_date: string;
                requested_pickup_window: string;
                requested_vendor_id: number;
                shopper_id: string;
            };
            Returns: import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json;
        };
        quote_consumer_order: {
            Args: {
                direct_grams?: number;
                direct_product_id?: number;
                direct_quantity?: number;
                requested_fulfillment: string;
                requested_vendor_id: number;
                shopper_id: string;
            };
            Returns: import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json;
        };
        require_social_phone_verification: {
            Args: {
                event: import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json;
            };
            Returns: import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json;
        };
        save_consumer_address: {
            Args: {
                address_data: import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json;
                confirmed_default_address_id?: number;
                requested_address_id?: number;
            };
            Returns: import("@palenque/database-types", { with: { "resolution-mode": "import" } }).Json;
        };
        search_product_suggestions: {
            Args: {
                search_query: string;
                suggestion_limit?: number;
            };
            Returns: {
                suggestion: string;
            }[];
        };
        search_products: {
            Args: {
                result_limit?: number;
                search_query: string;
                sort_option?: string;
            };
            Returns: {
                categories: string;
                id: number;
                image_path: string;
                name: string;
                price: number;
                unit: string;
                vendor_first_name: string;
                vendor_last_name: string;
                vendor_profile_image_path: string;
            }[];
        };
    };
    Enums: {
        application_status_enum: "submitted" | "approved" | "rejected";
        market_status_enum: "open" | "closed";
        orders_status_enum: "pending_payment" | "paid" | "cancelled" | "completed";
        owner_type_enum: "user" | "vendor";
        payment_method_enum: "cash_on_delivery" | "e_payment" | "cash_on_pickup";
        payment_status_enum: "pending" | "paid" | "failed" | "refunded";
        product_status_enum: "active" | "disabled" | "suspended" | "deleted";
        status_enum: "active" | "suspended" | "deleted";
        vendor_orders_status_enum: "pending" | "preparing" | "ready" | "completed" | "cancelled" | "confirmed";
        vendor_status_enum: "pending" | "approved" | "rejected" | "suspended";
    };
    CompositeTypes: { [_ in never]: never; };
}, {
    PostgrestVersion: "12";
}>;
//# sourceMappingURL=supabaseClient.d.ts.map