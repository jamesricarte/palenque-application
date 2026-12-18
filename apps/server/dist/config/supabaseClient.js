"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.supabase = void 0;
const supabase_js_1 = require("@supabase/supabase-js");
const node_path_1 = require("node:path");
require("dotenv").config({ path: (0, node_path_1.resolve)(__dirname, "../../../..", ".env") });
exports.supabase = (0, supabase_js_1.createClient)(process.env.SUPABASE_URL, process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY);
//# sourceMappingURL=supabaseClient.js.map