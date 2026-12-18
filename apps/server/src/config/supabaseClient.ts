import { createClient } from "@supabase/supabase-js";
import { resolve } from "node:path";
import type { Database } from "@palenque/database-types";

require("dotenv").config({ path: resolve(__dirname, "../../../..", ".env") });

export const supabase = createClient<Database>(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY!,
);
