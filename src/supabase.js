import { createClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";

const url = "https://mziasagpxclixljztmwn.supabase.co";
const anonKey = "sb_publishable_y1o4c2GpnpGtM9UkfRACNg_kaEkw7Vo";

if (!url || !anonKey) {
  console.warn("Supabase sozlamalari kiritilmagan. .env.example faylini .env qilib to‘ldiring.");
}

export const supabase = createClient(
  url || "https://placeholder.supabase.co",
  anonKey || "placeholder-anon-key",
  { auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }
);
