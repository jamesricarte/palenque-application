import { Database } from "../database.types";
export declare const supabase: import("@supabase/supabase-js").SupabaseClient<Database, "public", "public", {
    Tables: {
        orders: {
            Row: {
                created_at: string;
                id: string;
                views: number;
            };
            Insert: {
                created_at?: string;
                id?: string;
                views?: number;
            };
            Update: {
                created_at?: string;
                id?: string;
                views?: number;
            };
            Relationships: [];
        };
        smooties: {
            Row: {
                created_at: string;
                id: number;
                method: string | null;
                rating: number | null;
                title: string | null;
                views: number;
            };
            Insert: {
                created_at?: string;
                id?: number;
                method?: string | null;
                rating?: number | null;
                title?: string | null;
                views?: number;
            };
            Update: {
                created_at?: string;
                id?: number;
                method?: string | null;
                rating?: number | null;
                title?: string | null;
                views?: number;
            };
            Relationships: [];
        };
    };
    Views: { [_ in never]: never; };
    Functions: {
        increment: {
            Args: {
                order_id: string;
            };
            Returns: undefined;
        };
    };
    Enums: { [_ in never]: never; };
    CompositeTypes: { [_ in never]: never; };
}, {
    PostgrestVersion: "14.1";
}>;
//# sourceMappingURL=supabaseClient.d.ts.map