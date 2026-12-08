import { createFileRoute } from "@tanstack/react-router";
import { isServerSupabaseConfigured } from "@/server/env.server";

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: async () =>
        Response.json({
          ok: true,
          phase: 2,
          supabaseConfigured: isServerSupabaseConfigured(),
        }),
    },
  },
});
