export type Json = string | number | boolean | null | {
    [key: string]: Json | undefined;
} | Json[];
export type Database = {
    "graphql_public": {
        Tables: {
            [_ in never]: never;
        };
        Views: {
            [_ in never]: never;
        };
        Functions: {
            "graphql": {
                Args: {
                    "extensions"?: Json;
                    "operationName"?: string;
                    "query"?: string;
                    "variables"?: Json;
                };
                Returns: Json;
            };
        };
        Enums: {
            [_ in never]: never;
        };
        CompositeTypes: {
            [_ in never]: never;
        };
    };
    "public": {
        Tables: {
            "address_types": {
                Row: {
                    "applicable_to": string;
                    "code": string;
                    "display_name": string;
                    "id": number;
                };
                ComputedFields: never;
                Insert: {
                    "applicable_to": string;
                    "code": string;
                    "display_name": string;
                    "id"?: number;
                };
                Update: {
                    "applicable_to"?: string;
                    "code"?: string;
                    "display_name"?: string;
                    "id"?: number;
                };
                Relationships: [];
            };
            "addresses": {
                Row: {
                    "address_type_id": number;
                    "barangay": string;
                    "city": string;
                    "coordinates": NonNullable<Json>;
                    "created_at": string;
                    "id": number;
                    "is_default": boolean;
                    "owner_id": string;
                    "owner_type": Database["public"]["Enums"]["owner_type_enum"];
                    "postal_code": string | null;
                    "province": string;
                    "street_address": string;
                    "updated_at": string;
                };
                ComputedFields: never;
                Insert: {
                    "address_type_id": number;
                    "barangay": string;
                    "city": string;
                    "coordinates": NonNullable<Json>;
                    "created_at"?: string;
                    "id"?: number;
                    "is_default"?: boolean;
                    "owner_id": string;
                    "owner_type": Database["public"]["Enums"]["owner_type_enum"];
                    "postal_code"?: string | null;
                    "province": string;
                    "street_address": string;
                    "updated_at"?: string;
                };
                Update: {
                    "address_type_id"?: number;
                    "barangay"?: string;
                    "city"?: string;
                    "coordinates"?: NonNullable<Json>;
                    "created_at"?: string;
                    "id"?: number;
                    "is_default"?: boolean;
                    "owner_id"?: string;
                    "owner_type"?: Database["public"]["Enums"]["owner_type_enum"];
                    "postal_code"?: string | null;
                    "province"?: string;
                    "street_address"?: string;
                    "updated_at"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "addresses_address_type_id_fkey";
                        columns: ["address_type_id"];
                        isOneToOne: false;
                        referencedRelation: "address_types";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "addresses_owner_id_fkey";
                        columns: ["owner_id"];
                        isOneToOne: false;
                        referencedRelation: "users";
                        referencedColumns: ["user_id"];
                    }
                ];
            };
            "cart_items": {
                Row: {
                    "added_at": string;
                    "cart_id": number;
                    "id": number;
                    "portion_grams": number;
                    "product_id": number;
                    "quantity": number;
                    "unit_price": number;
                    "updated_at": string;
                };
                ComputedFields: never;
                Insert: {
                    "added_at"?: string;
                    "cart_id": number;
                    "id"?: number;
                    "portion_grams"?: number;
                    "product_id": number;
                    "quantity"?: number;
                    "unit_price": number;
                    "updated_at"?: string;
                };
                Update: {
                    "added_at"?: string;
                    "cart_id"?: number;
                    "id"?: number;
                    "portion_grams"?: number;
                    "product_id"?: number;
                    "quantity"?: number;
                    "unit_price"?: number;
                    "updated_at"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "cart_items_cart_id_fkey";
                        columns: ["cart_id"];
                        isOneToOne: false;
                        referencedRelation: "carts";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "cart_items_product_id_fkey";
                        columns: ["product_id"];
                        isOneToOne: false;
                        referencedRelation: "products";
                        referencedColumns: ["id"];
                    }
                ];
            };
            "carts": {
                Row: {
                    "created_at": string;
                    "id": number;
                    "status": string | null;
                    "updated_at": string;
                    "user_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "created_at"?: string;
                    "id"?: number;
                    "status"?: string | null;
                    "updated_at"?: string;
                    "user_id"?: string;
                };
                Update: {
                    "created_at"?: string;
                    "id"?: number;
                    "status"?: string | null;
                    "updated_at"?: string;
                    "user_id"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "carts_user_id_fkey";
                        columns: ["user_id"];
                        isOneToOne: true;
                        referencedRelation: "users";
                        referencedColumns: ["user_id"];
                    }
                ];
            };
            "categories": {
                Row: {
                    "id": number;
                    "image_path": string | null;
                    "name": string;
                };
                ComputedFields: never;
                Insert: {
                    "id"?: number;
                    "image_path"?: string | null;
                    "name": string;
                };
                Update: {
                    "id"?: number;
                    "image_path"?: string | null;
                    "name"?: string;
                };
                Relationships: [];
            };
            "country_calling_codes": {
                Row: {
                    "calling_code": string;
                    "country_code": string;
                    "flag_path": string;
                    "id": number;
                };
                ComputedFields: never;
                Insert: {
                    "calling_code": string;
                    "country_code": string;
                    "flag_path": string;
                    "id"?: number;
                };
                Update: {
                    "calling_code"?: string;
                    "country_code"?: string;
                    "flag_path"?: string;
                    "id"?: number;
                };
                Relationships: [];
            };
            "deliveries": {
                Row: {
                    "accepted_at": string | null;
                    "created_at": string;
                    "delivered_at": string | null;
                    "id": number;
                    "picked_up_at": string | null;
                    "rider_id": string | null;
                    "status": Database["public"]["Enums"]["deliveries_status_enum"];
                    "vendor_order_id": number;
                };
                ComputedFields: never;
                Insert: {
                    "accepted_at"?: string | null;
                    "created_at"?: string;
                    "delivered_at"?: string | null;
                    "id"?: never;
                    "picked_up_at"?: string | null;
                    "rider_id"?: string | null;
                    "status"?: Database["public"]["Enums"]["deliveries_status_enum"];
                    "vendor_order_id": number;
                };
                Update: {
                    "accepted_at"?: string | null;
                    "created_at"?: string;
                    "delivered_at"?: string | null;
                    "id"?: never;
                    "picked_up_at"?: string | null;
                    "rider_id"?: string | null;
                    "status"?: Database["public"]["Enums"]["deliveries_status_enum"];
                    "vendor_order_id"?: number;
                };
                Relationships: [
                    {
                        foreignKeyName: "deliveries_rider_id_fkey";
                        columns: ["rider_id"];
                        isOneToOne: false;
                        referencedRelation: "rider_profiles";
                        referencedColumns: ["user_id"];
                    },
                    {
                        foreignKeyName: "deliveries_vendor_order_id_fkey";
                        columns: ["vendor_order_id"];
                        isOneToOne: true;
                        referencedRelation: "vendor_orders";
                        referencedColumns: ["id"];
                    }
                ];
            };
            "delivery_declines": {
                Row: {
                    "delivery_id": number;
                    "rider_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "delivery_id": number;
                    "rider_id": string;
                };
                Update: {
                    "delivery_id"?: number;
                    "rider_id"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "delivery_declines_delivery_id_fkey";
                        columns: ["delivery_id"];
                        isOneToOne: false;
                        referencedRelation: "deliveries";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "delivery_declines_rider_id_fkey";
                        columns: ["rider_id"];
                        isOneToOne: false;
                        referencedRelation: "rider_profiles";
                        referencedColumns: ["user_id"];
                    }
                ];
            };
            "markets": {
                Row: {
                    "coordinates": NonNullable<Json>;
                    "created_at": string;
                    "id": number;
                    "image_path": string | null;
                    "location_name": string | null;
                    "name": string;
                    "status": Database["public"]["Enums"]["market_status_enum"];
                    "updated_at": string;
                };
                ComputedFields: never;
                Insert: {
                    "coordinates": NonNullable<Json>;
                    "created_at"?: string;
                    "id"?: number;
                    "image_path"?: string | null;
                    "location_name"?: string | null;
                    "name": string;
                    "status": Database["public"]["Enums"]["market_status_enum"];
                    "updated_at"?: string;
                };
                Update: {
                    "coordinates"?: NonNullable<Json>;
                    "created_at"?: string;
                    "id"?: number;
                    "image_path"?: string | null;
                    "location_name"?: string | null;
                    "name"?: string;
                    "status"?: Database["public"]["Enums"]["market_status_enum"];
                    "updated_at"?: string;
                };
                Relationships: [];
            };
            "notifications": {
                Row: {
                    "audience": Database["public"]["Enums"]["notifications_audience_enum"];
                    "body": string;
                    "created_at": string;
                    "entity_id": number | null;
                    "event_key": string;
                    "id": number;
                    "read_at": string | null;
                    "title": string;
                    "type": Database["public"]["Enums"]["notifications_type_enum"];
                    "user_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "audience": Database["public"]["Enums"]["notifications_audience_enum"];
                    "body": string;
                    "created_at"?: string;
                    "entity_id"?: number | null;
                    "event_key": string;
                    "id"?: never;
                    "read_at"?: string | null;
                    "title": string;
                    "type": Database["public"]["Enums"]["notifications_type_enum"];
                    "user_id": string;
                };
                Update: {
                    "audience"?: Database["public"]["Enums"]["notifications_audience_enum"];
                    "body"?: string;
                    "created_at"?: string;
                    "entity_id"?: number | null;
                    "event_key"?: string;
                    "id"?: never;
                    "read_at"?: string | null;
                    "title"?: string;
                    "type"?: Database["public"]["Enums"]["notifications_type_enum"];
                    "user_id"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "notifications_user_id_fkey";
                        columns: ["user_id"];
                        isOneToOne: false;
                        referencedRelation: "users";
                        referencedColumns: ["user_id"];
                    }
                ];
            };
            "order_items": {
                Row: {
                    "category": string;
                    "created_at": string;
                    "id": number;
                    "portion_grams": number;
                    "product_id": number;
                    "product_name": string;
                    "quantity": number;
                    "unit": string;
                    "unit_price": number;
                    "vendor_order_id": number;
                };
                ComputedFields: never;
                Insert: {
                    "category"?: string;
                    "created_at"?: string;
                    "id"?: number;
                    "portion_grams"?: number;
                    "product_id": number;
                    "product_name": string;
                    "quantity"?: number;
                    "unit": string;
                    "unit_price": number;
                    "vendor_order_id": number;
                };
                Update: {
                    "category"?: string;
                    "created_at"?: string;
                    "id"?: number;
                    "portion_grams"?: number;
                    "product_id"?: number;
                    "product_name"?: string;
                    "quantity"?: number;
                    "unit"?: string;
                    "unit_price"?: number;
                    "vendor_order_id"?: number;
                };
                Relationships: [
                    {
                        foreignKeyName: "order_items_product_id_fkey";
                        columns: ["product_id"];
                        isOneToOne: false;
                        referencedRelation: "products";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "order_items_vendor_order_id_fkey";
                        columns: ["vendor_order_id"];
                        isOneToOne: false;
                        referencedRelation: "vendor_orders";
                        referencedColumns: ["id"];
                    }
                ];
            };
            "orders": {
                Row: {
                    "checkout_key": string | null;
                    "created_at": string;
                    "delivery_address_snapshot": Json | null;
                    "delivery_fee": number;
                    "fulfillment": Database["public"]["Enums"]["orders_fulfillment_enum"];
                    "id": number;
                    "order_number": string;
                    "payment_method": Database["public"]["Enums"]["payment_method_enum"];
                    "payment_status": Database["public"]["Enums"]["payment_status_enum"];
                    "pickup_date": string | null;
                    "pickup_market_name": string | null;
                    "pickup_window": string | null;
                    "shipping_address_id": number | null;
                    "status": Database["public"]["Enums"]["orders_status_enum"];
                    "total_amount": number;
                    "user_id": string;
                    "vendor_name_snapshot": string | null;
                };
                ComputedFields: never;
                Insert: {
                    "checkout_key"?: string | null;
                    "created_at"?: string;
                    "delivery_address_snapshot"?: Json | null;
                    "delivery_fee"?: number;
                    "fulfillment"?: Database["public"]["Enums"]["orders_fulfillment_enum"];
                    "id"?: number;
                    "order_number": string;
                    "payment_method": Database["public"]["Enums"]["payment_method_enum"];
                    "payment_status": Database["public"]["Enums"]["payment_status_enum"];
                    "pickup_date"?: string | null;
                    "pickup_market_name"?: string | null;
                    "pickup_window"?: string | null;
                    "shipping_address_id"?: number | null;
                    "status": Database["public"]["Enums"]["orders_status_enum"];
                    "total_amount": number;
                    "user_id": string;
                    "vendor_name_snapshot"?: string | null;
                };
                Update: {
                    "checkout_key"?: string | null;
                    "created_at"?: string;
                    "delivery_address_snapshot"?: Json | null;
                    "delivery_fee"?: number;
                    "fulfillment"?: Database["public"]["Enums"]["orders_fulfillment_enum"];
                    "id"?: number;
                    "order_number"?: string;
                    "payment_method"?: Database["public"]["Enums"]["payment_method_enum"];
                    "payment_status"?: Database["public"]["Enums"]["payment_status_enum"];
                    "pickup_date"?: string | null;
                    "pickup_market_name"?: string | null;
                    "pickup_window"?: string | null;
                    "shipping_address_id"?: number | null;
                    "status"?: Database["public"]["Enums"]["orders_status_enum"];
                    "total_amount"?: number;
                    "user_id"?: string;
                    "vendor_name_snapshot"?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "orders_shipping_address_id_fkey";
                        columns: ["shipping_address_id"];
                        isOneToOne: false;
                        referencedRelation: "addresses";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "orders_user_id_fkey";
                        columns: ["user_id"];
                        isOneToOne: false;
                        referencedRelation: "users";
                        referencedColumns: ["user_id"];
                    }
                ];
            };
            "phone_otps": {
                Row: {
                    "created_at": string;
                    "expires_at": string;
                    "id": number;
                    "otp_hash": string;
                    "phone": string;
                };
                ComputedFields: never;
                Insert: {
                    "created_at"?: string;
                    "expires_at": string;
                    "id"?: number;
                    "otp_hash": string;
                    "phone": string;
                };
                Update: {
                    "created_at"?: string;
                    "expires_at"?: string;
                    "id"?: number;
                    "otp_hash"?: string;
                    "phone"?: string;
                };
                Relationships: [];
            };
            "products": {
                Row: {
                    "allows_portions": boolean;
                    "category": number;
                    "created_at": string;
                    "description": string | null;
                    "id": number;
                    "image_path": string | null;
                    "image_paths": (string)[];
                    "name": string;
                    "price": number;
                    "status": Database["public"]["Enums"]["product_status_enum"];
                    "stock": number;
                    "unit": number;
                    "vendor_id": number;
                };
                ComputedFields: never;
                Insert: {
                    "allows_portions"?: boolean;
                    "category": number;
                    "created_at"?: string;
                    "description"?: string | null;
                    "id"?: number;
                    "image_path"?: string | null;
                    "image_paths"?: (string)[];
                    "name": string;
                    "price": number;
                    "status"?: Database["public"]["Enums"]["product_status_enum"];
                    "stock": number;
                    "unit": number;
                    "vendor_id": number;
                };
                Update: {
                    "allows_portions"?: boolean;
                    "category"?: number;
                    "created_at"?: string;
                    "description"?: string | null;
                    "id"?: number;
                    "image_path"?: string | null;
                    "image_paths"?: (string)[];
                    "name"?: string;
                    "price"?: number;
                    "status"?: Database["public"]["Enums"]["product_status_enum"];
                    "stock"?: number;
                    "unit"?: number;
                    "vendor_id"?: number;
                };
                Relationships: [
                    {
                        foreignKeyName: "products_category_fkey";
                        columns: ["category"];
                        isOneToOne: false;
                        referencedRelation: "categories";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "products_unit_fkey";
                        columns: ["unit"];
                        isOneToOne: false;
                        referencedRelation: "units";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "products_vendor_id_fkey";
                        columns: ["vendor_id"];
                        isOneToOne: false;
                        referencedRelation: "vendors";
                        referencedColumns: ["id"];
                    }
                ];
            };
            "rider_profiles": {
                Row: {
                    "online": boolean;
                    "plate_number": string | null;
                    "service_area": string | null;
                    "updated_at": string;
                    "user_id": string;
                    "vehicle": string | null;
                };
                ComputedFields: never;
                Insert: {
                    "online"?: boolean;
                    "plate_number"?: string | null;
                    "service_area"?: string | null;
                    "updated_at"?: string;
                    "user_id": string;
                    "vehicle"?: string | null;
                };
                Update: {
                    "online"?: boolean;
                    "plate_number"?: string | null;
                    "service_area"?: string | null;
                    "updated_at"?: string;
                    "user_id"?: string;
                    "vehicle"?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: "rider_profiles_user_id_fkey";
                        columns: ["user_id"];
                        isOneToOne: true;
                        referencedRelation: "users";
                        referencedColumns: ["user_id"];
                    }
                ];
            };
            "roles": {
                Row: {
                    "id": number;
                    "name": string;
                };
                ComputedFields: never;
                Insert: {
                    "id"?: number;
                    "name": string;
                };
                Update: {
                    "id"?: number;
                    "name"?: string;
                };
                Relationships: [];
            };
            "units": {
                Row: {
                    "id": number;
                    "name": string;
                };
                ComputedFields: never;
                Insert: {
                    "id"?: number;
                    "name": string;
                };
                Update: {
                    "id"?: number;
                    "name"?: string;
                };
                Relationships: [];
            };
            "user_roles": {
                Row: {
                    "role_id": number;
                    "user_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "role_id": number;
                    "user_id": string;
                };
                Update: {
                    "role_id"?: number;
                    "user_id"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "user_roles_role_id_fkey";
                        columns: ["role_id"];
                        isOneToOne: false;
                        referencedRelation: "roles";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "user_roles_user_id_fkey";
                        columns: ["user_id"];
                        isOneToOne: false;
                        referencedRelation: "users";
                        referencedColumns: ["user_id"];
                    }
                ];
            };
            "users": {
                Row: {
                    "birth_date": string | null;
                    "delivery_address": string | null;
                    "email": string | null;
                    "first_name": string | null;
                    "last_name": string | null;
                    "phone": string;
                    "profile_image_path": string | null;
                    "status": Database["public"]["Enums"]["status_enum"];
                    "user_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "birth_date"?: string | null;
                    "delivery_address"?: string | null;
                    "email"?: string | null;
                    "first_name"?: string | null;
                    "last_name"?: string | null;
                    "phone": string;
                    "profile_image_path"?: string | null;
                    "status"?: Database["public"]["Enums"]["status_enum"];
                    "user_id"?: string;
                };
                Update: {
                    "birth_date"?: string | null;
                    "delivery_address"?: string | null;
                    "email"?: string | null;
                    "first_name"?: string | null;
                    "last_name"?: string | null;
                    "phone"?: string;
                    "profile_image_path"?: string | null;
                    "status"?: Database["public"]["Enums"]["status_enum"];
                    "user_id"?: string;
                };
                Relationships: [];
            };
            "vendor_applications": {
                Row: {
                    "created_at": string;
                    "description": string | null;
                    "id": number;
                    "market_id": number;
                    "rejected_reason": string | null;
                    "reviewed_at": string | null;
                    "status": Database["public"]["Enums"]["application_status_enum"];
                    "user_id": string;
                };
                ComputedFields: never;
                Insert: {
                    "created_at"?: string;
                    "description"?: string | null;
                    "id"?: number;
                    "market_id": number;
                    "rejected_reason"?: string | null;
                    "reviewed_at"?: string | null;
                    "status"?: Database["public"]["Enums"]["application_status_enum"];
                    "user_id": string;
                };
                Update: {
                    "created_at"?: string;
                    "description"?: string | null;
                    "id"?: number;
                    "market_id"?: number;
                    "rejected_reason"?: string | null;
                    "reviewed_at"?: string | null;
                    "status"?: Database["public"]["Enums"]["application_status_enum"];
                    "user_id"?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: "vendor_applications_market_id_fkey";
                        columns: ["market_id"];
                        isOneToOne: false;
                        referencedRelation: "markets";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "vendor_applications_user_id_fkey";
                        columns: ["user_id"];
                        isOneToOne: false;
                        referencedRelation: "users";
                        referencedColumns: ["user_id"];
                    }
                ];
            };
            "vendor_orders": {
                Row: {
                    "actual_pickup_at": string | null;
                    "created_at": string;
                    "id": number;
                    "order_id": number;
                    "status": Database["public"]["Enums"]["vendor_orders_status_enum"];
                    "subtotal": number;
                    "vendor_id": number;
                };
                ComputedFields: never;
                Insert: {
                    "actual_pickup_at"?: string | null;
                    "created_at"?: string;
                    "id"?: number;
                    "order_id": number;
                    "status": Database["public"]["Enums"]["vendor_orders_status_enum"];
                    "subtotal": number;
                    "vendor_id": number;
                };
                Update: {
                    "actual_pickup_at"?: string | null;
                    "created_at"?: string;
                    "id"?: number;
                    "order_id"?: number;
                    "status"?: Database["public"]["Enums"]["vendor_orders_status_enum"];
                    "subtotal"?: number;
                    "vendor_id"?: number;
                };
                Relationships: [
                    {
                        foreignKeyName: "vendor_orders_order_id_fkey";
                        columns: ["order_id"];
                        isOneToOne: false;
                        referencedRelation: "orders";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "vendor_orders_vendor_id_fkey";
                        columns: ["vendor_id"];
                        isOneToOne: false;
                        referencedRelation: "vendors";
                        referencedColumns: ["id"];
                    }
                ];
            };
            "vendors": {
                Row: {
                    "approved_at": string | null;
                    "created_at": string;
                    "description": string | null;
                    "id": number;
                    "market_id": number;
                    "updated_at": string;
                    "user_id": string;
                    "vendor_status": Database["public"]["Enums"]["vendor_status_enum"];
                };
                ComputedFields: never;
                Insert: {
                    "approved_at"?: string | null;
                    "created_at"?: string;
                    "description"?: string | null;
                    "id"?: number;
                    "market_id": number;
                    "updated_at"?: string;
                    "user_id": string;
                    "vendor_status"?: Database["public"]["Enums"]["vendor_status_enum"];
                };
                Update: {
                    "approved_at"?: string | null;
                    "created_at"?: string;
                    "description"?: string | null;
                    "id"?: number;
                    "market_id"?: number;
                    "updated_at"?: string;
                    "user_id"?: string;
                    "vendor_status"?: Database["public"]["Enums"]["vendor_status_enum"];
                };
                Relationships: [
                    {
                        foreignKeyName: "vendors_market_id_fkey";
                        columns: ["market_id"];
                        isOneToOne: false;
                        referencedRelation: "markets";
                        referencedColumns: ["id"];
                    },
                    {
                        foreignKeyName: "vendors_user_id_fkey";
                        columns: ["user_id"];
                        isOneToOne: false;
                        referencedRelation: "users";
                        referencedColumns: ["user_id"];
                    }
                ];
            };
        };
        Views: {
            [_ in never]: never;
        };
        Functions: {
            "admin_vendor_application": {
                Args: {
                    "p_actor": string;
                    "p_application_id": number;
                };
                Returns: Json;
            };
            "admin_vendor_applications": {
                Args: {
                    "p_actor": string;
                    "p_page": number;
                    "p_search": string;
                    "p_status": string;
                    "p_suggestions": boolean;
                };
                Returns: Json;
            };
            "admin_vendor_session": {
                Args: {
                    "p_actor": string;
                };
                Returns: boolean;
            };
            "approve_vendor_application": {
                Args: {
                    "p_actor": string;
                    "p_application_id": number;
                };
                Returns: Json;
            };
            "can_review_vendor_applications": {
                Args: Record<PropertyKey, never>;
                Returns: boolean;
            };
            "change_consumer_cart": {
                Args: {
                    "requested_cart_item_id"?: number;
                    "requested_grams"?: number;
                    "requested_product_id"?: number;
                    "requested_quantity": number;
                    "shopper_id": string;
                };
                Returns: Json;
            };
            "claim_mobile_push_deliveries": {
                Args: {
                    "batch_size"?: number;
                };
                Returns: {
                    "application": string;
                    "attempts": number;
                    "body": string;
                    "delivery_id": number;
                    "device_id": number;
                    "expires_at": string;
                    "expo_push_token": string;
                    "expo_ticket_at": string | null;
                    "expo_ticket_id": string | null;
                    "lease_token": string;
                    "mode": string;
                    "notification_id": number;
                    "notification_type": string;
                    "project_id": string;
                    "title": string;
                }[];
            };
            "complete_phone_profile": {
                Args: {
                    "email_input"?: string;
                    "first_name_input": string;
                    "last_name_input": string;
                };
                Returns: undefined;
            };
            "delivery_workflow": {
                Args: {
                    "p_action": string;
                    "p_actor": string;
                    "p_id"?: number;
                    "p_online"?: boolean;
                    "p_paid"?: boolean;
                    "p_picked_up_at"?: string;
                    "p_status"?: string;
                };
                Returns: Json;
            };
            "finish_mobile_push_delivery": {
                Args: {
                    "delivery_id": number;
                    "error_code"?: string;
                    "lease_token": string;
                    "next_attempt_at"?: string;
                    "result_status": string;
                    "ticket_id"?: string;
                };
                Returns: boolean;
            };
            "get_home_popular_products": {
                Args: {
                    "consumer_latitude"?: number;
                    "consumer_longitude"?: number;
                    "page_cursor"?: string;
                    "result_limit"?: number;
                };
                Returns: {
                    "cursor": string;
                    "id": number;
                    "image_path": string;
                    "name": string;
                    "price": number;
                    "unit": string;
                    "vendor_first_name": string;
                    "vendor_last_name": string;
                    "vendor_profile_image_path": string;
                }[];
            };
            "get_my_profile": {
                Args: Record<PropertyKey, never>;
                Returns: {
                    "birth_date": string | null;
                    "delivery_address": string | null;
                    "email": string | null;
                    "first_name": string | null;
                    "last_name": string | null;
                    "phone": string;
                    "profile_image_path": string | null;
                    "status": Database["public"]["Enums"]["status_enum"];
                    "user_id": string;
                }[];
                SetofOptions: {
                    from: "*";
                    to: "users";
                    isOneToOne: false;
                    isSetofReturn: true;
                };
            };
            "get_my_roles": {
                Args: Record<PropertyKey, never>;
                Returns: (string)[];
            };
            "get_top_products_by_category": {
                Args: {
                    "category_name": string;
                    "result_limit"?: number;
                };
                Returns: {
                    "category": string;
                    "id": number;
                    "image_path": string;
                    "name": string;
                    "price": number;
                    "total_quantity": number;
                    "unit": string;
                    "vendor_first_name": string;
                    "vendor_last_name": string;
                    "vendor_profile_image_path": string;
                }[];
            };
            "get_top_products_by_market": {
                Args: {
                    "result_limit"?: number;
                    "target_market_id": number;
                };
                Returns: {
                    "category": string;
                    "id": number;
                    "image_path": string;
                    "name": string;
                    "price": number;
                    "total_quantity": number;
                    "unit": string;
                    "vendor_first_name": string;
                    "vendor_last_name": string;
                    "vendor_profile_image_path": string;
                }[];
            };
            "get_top_vendors_by_category": {
                Args: {
                    "category_name": string;
                    "result_limit"?: number;
                };
                Returns: {
                    "market_name": string;
                    "total_quantity": number;
                    "vendor_description": string;
                    "vendor_first_name": string;
                    "vendor_id": number;
                    "vendor_last_name": string;
                    "vendor_profile_image_path": string;
                }[];
            };
            "get_top_vendors_by_market": {
                Args: {
                    "result_limit"?: number;
                    "target_market_id": number;
                };
                Returns: {
                    "total_quantity": number;
                    "vendor_description": string;
                    "vendor_first_name": string;
                    "vendor_id": number;
                    "vendor_last_name": string;
                    "vendor_profile_image_path": string;
                }[];
            };
            "has_mobile_role": {
                Args: {
                    "actor_id": string;
                    "required_role": string;
                };
                Returns: boolean;
            };
            "has_my_mobile_role": {
                Args: {
                    "required_role": string;
                };
                Returns: boolean;
            };
            "increment": {
                Args: {
                    "order_id": string;
                };
                Returns: undefined;
            };
            "list_consumer_orders": {
                Args: {
                    "before_created_at"?: string;
                    "before_id"?: number;
                    "requested_status": string;
                };
                Returns: {
                    "checkout_key": string | null;
                    "created_at": string;
                    "delivery_address_snapshot": Json | null;
                    "delivery_fee": number;
                    "fulfillment": Database["public"]["Enums"]["orders_fulfillment_enum"];
                    "id": number;
                    "order_number": string;
                    "payment_method": Database["public"]["Enums"]["payment_method_enum"];
                    "payment_status": Database["public"]["Enums"]["payment_status_enum"];
                    "pickup_date": string | null;
                    "pickup_market_name": string | null;
                    "pickup_window": string | null;
                    "shipping_address_id": number | null;
                    "status": Database["public"]["Enums"]["orders_status_enum"];
                    "total_amount": number;
                    "user_id": string;
                    "vendor_name_snapshot": string | null;
                }[];
                SetofOptions: {
                    from: "*";
                    to: "orders";
                    isOneToOne: false;
                    isSetofReturn: true;
                };
            };
            "place_consumer_order": {
                Args: {
                    "direct_grams"?: number;
                    "direct_product_id"?: number;
                    "direct_quantity"?: number;
                    "expected_quote_key": string;
                    "requested_address_id": number;
                    "requested_checkout_key": string;
                    "requested_fulfillment": string;
                    "requested_vendor_id": number;
                    "shopper_id": string;
                };
                Returns: Json;
            } | {
                Args: {
                    "direct_grams": number;
                    "direct_product_id": number;
                    "direct_quantity": number;
                    "expected_quote_key": string;
                    "requested_address_id": number;
                    "requested_checkout_key": string;
                    "requested_fulfillment": string;
                    "requested_pickup_date": string;
                    "requested_vendor_id": number;
                    "shopper_id": string;
                };
                Returns: Json;
            } | {
                Args: {
                    "direct_grams": number;
                    "direct_product_id": number;
                    "direct_quantity": number;
                    "expected_quote_key": string;
                    "requested_address_id": number;
                    "requested_checkout_key": string;
                    "requested_fulfillment": string;
                    "requested_pickup_date": string;
                    "requested_pickup_window": string;
                    "requested_vendor_id": number;
                    "shopper_id": string;
                };
                Returns: Json;
            };
            "quote_consumer_order": {
                Args: {
                    "direct_grams"?: number;
                    "direct_product_id"?: number;
                    "direct_quantity"?: number;
                    "requested_fulfillment": string;
                    "requested_vendor_id": number;
                    "shopper_id": string;
                };
                Returns: Json;
            };
            "register_consumer": {
                Args: Record<PropertyKey, never>;
                Returns: undefined;
            };
            "register_mobile_push_device": {
                Args: {
                    "application": string;
                    "eas_project_id": string;
                    "expo_push_token": string;
                    "installation_id": string;
                    "installation_secret": string;
                };
                Returns: undefined;
            };
            "register_rider": {
                Args: {
                    "p_actor": string;
                    "p_first": string;
                    "p_last": string;
                };
                Returns: undefined;
            };
            "require_social_phone_verification": {
                Args: {
                    "event": Json;
                };
                Returns: Json;
            };
            "save_consumer_address": {
                Args: {
                    "address_data": Json;
                    "confirmed_default_address_id"?: number;
                    "requested_address_id"?: number;
                };
                Returns: Json;
            };
            "search_product_suggestions": {
                Args: {
                    "search_query": string;
                    "suggestion_limit"?: number;
                };
                Returns: {
                    "suggestion": string;
                }[];
            };
            "search_products": {
                Args: {
                    "result_limit"?: number;
                    "search_query": string;
                    "sort_option"?: string;
                };
                Returns: {
                    "categories": string;
                    "id": number;
                    "image_path": string;
                    "name": string;
                    "price": number;
                    "unit": string;
                    "vendor_first_name": string;
                    "vendor_last_name": string;
                    "vendor_profile_image_path": string;
                }[];
            };
            "unregister_mobile_push_device": {
                Args: {
                    "application": string;
                    "installation_id": string;
                    "installation_secret": string;
                };
                Returns: undefined;
            };
            "verify_mobile_push_delivery": {
                Args: {
                    "delivery_id": number;
                    "lease_token": string;
                };
                Returns: boolean;
            };
        };
        Enums: {
            "application_status_enum": "submitted" | "approved" | "rejected";
            "deliveries_status_enum": "offered" | "assigned" | "picked_up" | "delivered";
            "market_status_enum": "open" | "closed";
            "notifications_audience_enum": "consumer" | "vendor" | "rider";
            "notifications_type_enum": "account_welcome" | "account_password_reset_requested" | "account_password_changed" | "account_email_changed" | "account_phone_changed" | "order_status" | "vendor_application_status" | "vendor_new_order" | "vendor_delivery_assigned" | "vendor_delivery_delivered" | "rider_delivery_offer";
            "orders_fulfillment_enum": "pickup" | "delivery";
            "orders_status_enum": "pending_payment" | "paid" | "cancelled" | "completed";
            "owner_type_enum": "user" | "vendor";
            "payment_method_enum": "cash_on_delivery" | "e_payment" | "cash_on_pickup";
            "payment_status_enum": "pending" | "paid" | "failed" | "refunded";
            "product_status_enum": "active" | "disabled" | "suspended" | "deleted";
            "status_enum": "active" | "suspended" | "deleted";
            "vendor_orders_status_enum": "pending" | "preparing" | "ready" | "completed" | "cancelled" | "confirmed" | "picked_up";
            "vendor_status_enum": "pending" | "approved" | "rejected" | "suspended";
        };
        CompositeTypes: {
            [_ in never]: never;
        };
    };
};
type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;
type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];
export type Tables<DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | {
    schema: keyof DatabaseWithoutInternals;
}, TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] & DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"]) : never = never> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] & DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
    Row: infer R;
} ? R : never : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
    Row: infer R;
} ? R : never : never;
export type TablesInsert<DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | {
    schema: keyof DatabaseWithoutInternals;
}, TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] : never = never> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
    Insert: infer I;
} ? I : never : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
    Insert: infer I;
} ? I : never : never;
export type TablesUpdate<DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | {
    schema: keyof DatabaseWithoutInternals;
}, TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] : never = never> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
    Update: infer U;
} ? U : never : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
    Update: infer U;
} ? U : never : never;
export type Enums<DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | {
    schema: keyof DatabaseWithoutInternals;
}, EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"] : never = never> = DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName] : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions] : never;
export type CompositeTypes<PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"] | {
    schema: keyof DatabaseWithoutInternals;
}, CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"] : never = never> = PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
} ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName] : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"] ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions] : never;
export declare const Constants: {
    readonly graphql_public: {
        readonly Enums: {};
    };
    readonly public: {
        readonly Enums: {
            readonly application_status_enum: readonly ["submitted", "approved", "rejected"];
            readonly deliveries_status_enum: readonly ["offered", "assigned", "picked_up", "delivered"];
            readonly market_status_enum: readonly ["open", "closed"];
            readonly notifications_audience_enum: readonly ["consumer", "vendor", "rider"];
            readonly notifications_type_enum: readonly ["account_welcome", "account_password_reset_requested", "account_password_changed", "account_email_changed", "account_phone_changed", "order_status", "vendor_application_status", "vendor_new_order", "vendor_delivery_assigned", "vendor_delivery_delivered", "rider_delivery_offer"];
            readonly orders_fulfillment_enum: readonly ["pickup", "delivery"];
            readonly orders_status_enum: readonly ["pending_payment", "paid", "cancelled", "completed"];
            readonly owner_type_enum: readonly ["user", "vendor"];
            readonly payment_method_enum: readonly ["cash_on_delivery", "e_payment", "cash_on_pickup"];
            readonly payment_status_enum: readonly ["pending", "paid", "failed", "refunded"];
            readonly product_status_enum: readonly ["active", "disabled", "suspended", "deleted"];
            readonly status_enum: readonly ["active", "suspended", "deleted"];
            readonly vendor_orders_status_enum: readonly ["pending", "preparing", "ready", "completed", "cancelled", "confirmed", "picked_up"];
            readonly vendor_status_enum: readonly ["pending", "approved", "rejected", "suspended"];
        };
    };
};
export {};
