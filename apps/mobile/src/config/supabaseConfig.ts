const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error("Supabase URL and public API key must be configured.");
}

export const supabaseConfig = {
    url: supabaseUrl.replace(/\/+$/, ""),
    publishableKey: supabasePublishableKey,
};
