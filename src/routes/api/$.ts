import { createFileRoute } from "@tanstack/react-router";
import { handleApi } from "@/server/api.server";

async function dispatch({ request, params }: { request: Request; params: { _splat?: string } }) {
  try {
    return await handleApi(request, params._splat ?? "");
  } catch (error) {
    console.error(error);
    return Response.json({ message: "Nešto nije u redu. Pokušajte ponovo." }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/$")({
  server: {
    handlers: {
      GET: dispatch,
      POST: dispatch,
      PATCH: dispatch,
    },
  },
});
