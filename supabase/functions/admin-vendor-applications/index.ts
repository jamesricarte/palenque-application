import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { createAdminVendorApplicationsHandler } from "./handler.ts";

Deno.serve(createAdminVendorApplicationsHandler(supabaseAdmin));
