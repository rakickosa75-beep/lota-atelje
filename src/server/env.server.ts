function read(name: string): string | undefined {
  const fromProcess = process.env[name];
  if (fromProcess) return fromProcess;
  const meta = import.meta.env as Record<string, string | boolean | undefined>;
  const fromMeta = meta[name];
  return typeof fromMeta === "string" && fromMeta.length > 0 ? fromMeta : undefined;
}

export type ServerEnv = {
  supabaseUrl: string;
  serviceRoleKey: string;
};

export function isServerSupabaseConfigured(): boolean {
  return Boolean(read("SUPABASE_URL") && read("SUPABASE_SERVICE_ROLE_KEY"));
}

export function getServerEnv(): ServerEnv {
  const supabaseUrl = read("SUPABASE_URL");
  const serviceRoleKey = read("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Supabase server nije podešen. Popuni SUPABASE_URL i SUPABASE_SERVICE_ROLE_KEY u .env.");
  }
  return { supabaseUrl, serviceRoleKey };
}
