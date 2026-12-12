import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { createConsumerOrderingHandler } from "./handler.ts";

Deno.serve(createConsumerOrderingHandler(supabaseAdmin));
