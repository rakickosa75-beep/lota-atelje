import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function publicEnv(name: "VITE_SUPABASE_URL" | "VITE_SUPABASE_ANON_KEY"): string | undefined {
  const value = import.meta.env[name];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function isBrowserSupabaseConfigured(): boolean {
  return Boolean(publicEnv("VITE_SUPABASE_URL") && publicEnv("VITE_SUPABASE_ANON_KEY"));
}

export function createBrowserSupabase(): SupabaseClient {
  const url = publicEnv("VITE_SUPABASE_URL");
  const anonKey = publicEnv("VITE_SUPABASE_ANON_KEY");
  if (!url || !anonKey) {
    throw new Error("Supabase nije podešen. Popuni VITE_SUPABASE_URL i VITE_SUPABASE_ANON_KEY u .env.");
  }
  return createClient(url, anonKey);
}
