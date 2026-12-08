import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import type { PublicUser } from "./account";

export const getCurrentUser = createServerFn({ method: "GET" }).handler(async (): Promise<PublicUser | null> => {
  const { publicUserFromCookie } = await import("../server/local-db.server");
  return publicUserFromCookie(getRequestHeader("cookie") ?? "");
});
