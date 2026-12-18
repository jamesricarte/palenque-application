import axios from "axios";
import { supabaseConfig } from "@/src/config/supabaseConfig";

export const supabaseFunctions = axios.create({
    baseURL: `${supabaseConfig.url}/functions/v1/`,
    headers: {
        "Content-Type": "application/json",
        apikey: supabaseConfig.publishableKey,
        ...(!supabaseConfig.publishableKey.startsWith("sb_") && {
            Authorization: `Bearer ${supabaseConfig.publishableKey}`,
        }),
    },
});
