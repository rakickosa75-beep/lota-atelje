import { createHmac, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  adjustTokens,
  adminOverview,
  generateImage,
  generateText,
  activatePlan,
  grantPaidPlan,
  imagePathFor,
  listHistory,
  loginUser,
  logoutSession,
  publicUserFromCookie,
  registerUser,
  saveOnboarding,
  saveProfile,
  setSuspended,
  startImpersonation,
  statsFor,
  stopImpersonation,
  userFromCookie,
} from "./local-db.server";
import { clearSessionCookie, requestIsSecure, sessionCookie } from "./session.server";

const SESSION_MAX_AGE = 60 * 60 * 12;
const hits = new Map<string, number[]>();

function limited(key: string, limit: number): boolean {
  const now = Date.now();
  const prev = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  if (prev.length >= limit) {
    hits.set(key, prev);
    return true;
  }
  prev.push(now);
  hits.set(key, prev);
  return false;
}

function clientIp(request: Request): string {
  return (request.headers.get("x-forwarded-for") ?? "local").split(",")[0]?.trim() || "local";
}

function stripeSignatureOk(raw: string, header: string, secret: string): boolean {
  const timestamp = header.split(",").find((p) => p.startsWith("t="))?.slice(2);
  const signatures = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!timestamp || signatures.length === 0) return false;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${raw}`).digest("hex");
  const expBuf = Buffer.from(expected);
  return signatures.some((sig) => {
    const got = Buffer.from(sig);
    return got.length === expBuf.length && timingSafeEqual(got, expBuf);
  });
}

function json(body: unknown, status = 200, cookie?: string): Response {
  const headers = new Headers({ "content-type": "application/json; charset=utf-8" });
  if (cookie) headers.set("set-cookie", cookie);
  return new Response(JSON.stringify(body), { status, headers });
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const value = (await request.json()) as unknown;
    return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function field(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  return typeof value === "string" ? value : "";
}

export async function handleApi(request: Request, splat: string): Promise<Response> {
  const route = `${request.method} ${splat}`;
  const cookie = request.headers.get("cookie") ?? "";
  const secure = requestIsSecure(request);
  const actor = userFromCookie(cookie);

  if (route === "POST billing/webhook") {
    const raw = await request.text();
    const secret = process.env["STRIPE_WEBHOOK_SECRET"];
    const header = request.headers.get("stripe-signature") ?? "";
    if (!secret || !stripeSignatureOk(raw, header, secret)) return json({ message: "Potpis nije ispravan." }, 400);
    let event: { id?: string; type?: string; data?: { object?: Record<string, unknown> } };
    try {
      event = JSON.parse(raw) as { id?: string; type?: string; data?: { object?: Record<string, unknown> } };
    } catch {
      return json({ message: "Telo nije ispravno." }, 400);
    }
    if (event.type !== "checkout.session.completed" || !event.id) return json({ received: true });
    const obj = event.data?.object ?? {};
    if (obj["payment_status"] !== "paid") return json({ received: true });
    const meta = obj["metadata"] && typeof obj["metadata"] === "object" ? (obj["metadata"] as Record<string, unknown>) : {};
    const userId = typeof obj["client_reference_id"] === "string" ? obj["client_reference_id"] : typeof meta["userId"] === "string" ? meta["userId"] : "";
    const plan = meta["plan"] === "yearly" ? "yearly" : meta["plan"] === "monthly" ? "monthly" : null;
    const amount = typeof obj["amount_total"] === "number" ? obj["amount_total"] : 0;
    if (!userId || !plan) return json({ received: true });
    const result = await grantPaidPlan(userId, plan, event.id, amount);
    if ("error" in result) return json({ message: result.error }, 400);
    return json({ received: true });
  }

  if (route === "GET me") {
    return json({ user: publicUserFromCookie(cookie), history: actor ? listHistory(actor.user.id) : [] });
  }
  if (route === "POST auth/register") {
    if (limited(`register:${clientIp(request)}`, 5)) return json({ message: "Previše naloga u kratkom roku. Sačekajte minut." }, 429);
    const body = await readJson(request);
    const result = await registerUser({ fullName: field(body, "fullName"), email: field(body, "email"), password: field(body, "password") });
    if ("error" in result) return json({ message: result.error }, 400);
    return json({ user: result.user }, 200, sessionCookie(result.token, SESSION_MAX_AGE, secure));
  }
  if (route === "POST auth/login") {
    if (limited(`login:${clientIp(request)}`, 8)) return json({ message: "Previše prijava. Sačekajte minut." }, 429);
    const body = await readJson(request);
    const result = await loginUser(field(body, "email"), field(body, "password"));
    if ("error" in result) return json({ message: result.error }, 401);
    return json({ user: result.user }, 200, sessionCookie(result.token, SESSION_MAX_AGE, secure));
  }
  if (route === "POST auth/logout") {
    await logoutSession(cookie);
    return json({ ok: true }, 200, clearSessionCookie(secure));
  }

  if (!actor) return json({ message: "Prijavite se ponovo." }, 401);
  const userId = actor.user.id;

  if (route === "POST onboarding") {
    const body = await readJson(request);
    const list = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, 12) : []);
    const result = await saveOnboarding(userId, { garmentTypes: list(body["garmentTypes"]), style: field(body, "style"), audiences: list(body["audiences"]), platforms: list(body["platforms"]) });
    if ("error" in result) return json({ message: result.error }, 400);
    return json(result);
  }
  if (route === "PATCH profile") {
    const body = await readJson(request);
    const result = await saveProfile(userId, { fullName: field(body, "fullName"), studioName: field(body, "studioName"), city: field(body, "city") });
    if ("error" in result) return json({ message: result.error }, 400);
    return json(result);
  }
  if (route === "GET history") return json({ history: listHistory(userId) });
  if (route === "GET stats") return json(statsFor(userId));
  if (route === "POST generate/text") {
    const body = await readJson(request);
    const result = await generateText(userId, { mode: field(body, "mode"), platform: field(body, "platform"), prompt: field(body, "prompt"), idempotencyKey: field(body, "idempotencyKey") });
    if ("error" in result) return json({ message: result.error }, result.status);
    return json(result);
  }
  if (route === "POST generate/image") {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return json({ message: "Dodajte fotografiju iz studija." }, 400);
    const bytes = Buffer.from(await file.arrayBuffer());
    const result = await generateImage(userId, {
      wearer: String(form.get("wearer") ?? ""),
      note: String(form.get("note") ?? ""),
      idempotencyKey: String(form.get("idempotencyKey") ?? ""),
      fileName: file.name,
      bytes,
    });
    if ("error" in result) return json({ message: result.error }, result.status);
    return json(result);
  }
  if (route === "POST billing/checkout") {
    const body = await readJson(request);
    const plan = body["plan"] === "yearly" ? "yearly" : body["plan"] === "monthly" ? "monthly" : null;
    if (!plan) return json({ message: "Izaberite mesečni ili godišnji paket." }, 400);
    const key = process.env["STRIPE_SECRET_KEY"];
    const price = plan === "monthly" ? process.env["STRIPE_PRICE_MONTHLY"] : process.env["STRIPE_PRICE_YEARLY"];
    const appUrl = process.env["APP_URL"] || "http://localhost:8080";
    if (!key || !price) {
      const result = await activatePlan(userId, plan);
      if ("error" in result) return json({ message: result.error }, 400);
      return json(result);
    }
    const bodyParams = new URLSearchParams({
      mode: "payment",
      "line_items[0][price]": price,
      "line_items[0][quantity]": "1",
      success_url: `${appUrl}/app/settings?checkout=success`,
      cancel_url: `${appUrl}/app/settings?checkout=cancel`,
      client_reference_id: userId,
      customer_email: actor.user.email,
      "metadata[userId]": userId,
      "metadata[plan]": plan,
    });
    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "content-type": "application/x-www-form-urlencoded" },
      body: bodyParams,
    });
    if (!stripeRes.ok) return json({ message: "Stripe nije prihvatio checkout." }, 502);
    const session = (await stripeRes.json()) as { url?: string };
    if (!session.url) return json({ message: "Stripe nije vratio adresu za plaćanje." }, 502);
    return json({ url: session.url });
  }
  if (route === "POST billing/portal") {
    return json({ message: "Portal za karticu radi kad se poveže Stripe. Za domaći, paket se aktivira na stranici cena." }, 200);
  }

  if (splat.startsWith("files/")) {
    const id = splat.slice("files/".length);
    const filePath = imagePathFor(userId, id);
    if (!filePath) return json({ message: "Slika nije pronađena." }, 404);
    const ext = path.extname(filePath).toLowerCase();
    const type = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
    return new Response(readFileSync(filePath), { headers: { "content-type": type, "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff" } });
  }

  if (actor.user.role !== "admin" || actor.session.impersonator) return json({ message: "Stranica nije pronađena." }, 404);

  if (route === "GET admin/overview") {
    const overview = adminOverview(userId);
    if (!overview) return json({ message: "Stranica nije pronađena." }, 404);
    return json(overview);
  }
  if (route === "POST admin/tokens") {
    const body = await readJson(request);
    const result = await adjustTokens(userId, field(body, "userId"), Number(body["delta"]), field(body, "note").slice(0, 200));
    if ("error" in result) return json({ message: result.error }, 400);
    return json(result);
  }
  if (route === "POST admin/suspend") {
    const body = await readJson(request);
    const result = await setSuspended(userId, field(body, "userId"), Boolean(body["suspended"]));
    if ("error" in result) return json({ message: result.error }, 400);
    return json(result);
  }
  if (route === "POST admin/impersonate") {
    const body = await readJson(request);
    const result = await startImpersonation(userId, field(body, "userId"));
    if ("error" in result) return json({ message: result.error }, 400);
    return json({ ok: true }, 200, sessionCookie(result.token, SESSION_MAX_AGE, secure));
  }
  if (route === "POST admin/impersonate/stop") {
    const result = await stopImpersonation(actor.session);
    if ("error" in result) return json({ message: result.error }, 400);
    return json({ ok: true }, 200, sessionCookie(result.token, SESSION_MAX_AGE, secure));
  }

  return json({ message: "Nepoznata radnja." }, 404);
}
