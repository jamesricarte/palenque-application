import { supabase } from "@/src/config/supabaseClient";

export async function registerConsumerRole() {
  const { error } = await supabase.rpc("register_consumer");

  if (error) throw error;
}
