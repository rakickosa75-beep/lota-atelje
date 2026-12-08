import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { HistoryItem, PublicUser } from "@/lib/account";
import { generateMock, type ContentType, type Platform } from "@/lib/mock";
import { IMAGE_TOKEN_COST, MONTHLY_TOKEN_GRANT, SIGNUP_TOKEN_BONUS, TEXT_TOKEN_COST, YEARLY_TOKEN_GRANT } from "@/lib/tokens";
import { beginAttempt, failAttempt, overRateLimit, succeedAttempt, type Attempt } from "./generation-rules";
import { hashPassword, hashPasswordSync, readSession, signSession, verifyPassword, type Session } from "./session.server";

type Role = "user" | "admin";
type User = {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: Role;
  onboardingCompleted: boolean;
  tokenBalance: number;
  studioName: string;
  city: string;
  garmentTypes: string[];
  style: string;
  audiences: string[];
  platforms: string[];
  suspended: boolean;
  createdAt: string;
};
type Generation = Attempt & {
  kind: "text" | "image";
  textMode: string;
  platform: string;
  wearer: string;
  prompt: string;
  inputImagePath: string | null;
  outputText: string | null;
  outputImagePath: string | null;
  model: string;
  errorCode: string | null;
  createdAt: string;
};
type Payment = { id: string; userId: string; plan: "monthly" | "yearly"; tokens: number; amountCents: number; createdAt: string; eventId?: string };
type Audit = { id: string; adminId: string; action: string; targetUserId: string | null; note: string; createdAt: string };
type StoredSession = { id: string; userId: string; impersonator: string | null; exp: number };
type Db = { users: User[]; generations: Generation[]; payments: Payment[]; audits: Audit[]; sessions: StoredSession[]; stripeEvents: string[] };

const file = path.join(process.cwd(), "data", "lota.json");
let chain: Promise<unknown> = Promise.resolve();

function blankUser(partial: Pick<User, "email" | "passwordHash" | "fullName" | "role" | "tokenBalance">): User {
  return {
    ...partial,
    id: randomUUID(),
    onboardingCompleted: partial.role === "admin",
    studioName: "",
    city: "",
    garmentTypes: [],
    style: "",
    audiences: [],
    platforms: [],
    suspended: false,
    createdAt: new Date().toISOString(),
  };
}

function seed(): Db {
  return {
    users: [
      blankUser({ email: "mirka@atelje-mirka.rs", passwordHash: hashPasswordSync("demo1234"), fullName: "Mirka Jovanović", role: "user", tokenBalance: SIGNUP_TOKEN_BONUS }),
      blankUser({ email: "admin@lota.test", passwordHash: hashPasswordSync("demo1234"), fullName: "Kosa Admin", role: "admin", tokenBalance: 400 }),
    ],
    generations: [],
    payments: [],
    audits: [],
    sessions: [],
    stripeEvents: [],
  };
}

function load(): Db {
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as Partial<Db>;
    return {
      users: parsed.users ?? [],
      generations: parsed.generations ?? [],
      payments: parsed.payments ?? [],
      audits: parsed.audits ?? [],
      sessions: parsed.sessions ?? [],
      stripeEvents: parsed.stripeEvents ?? [],
    };
  } catch {
    const db = seed();
    const first = db.users[0];
    if (first) first.onboardingCompleted = true;
    save(db);
    return db;
  }
}

function save(db: Db) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(db, null, 2));
}

function withDb<T>(fn: (db: Db) => T): Promise<T> {
  const run = chain.then(() => {
    const db = load();
    const now = Date.now();
    db.sessions = db.sessions.filter((s) => s.exp > now);
    const result = fn(db);
    save(db);
    return result;
  });
  chain = run.then(() => undefined, () => undefined);
  return run;
}

function toPublic(user: User, impersonating: boolean): PublicUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    tokenBalance: user.tokenBalance,
    onboardingCompleted: user.onboardingCompleted,
    studioName: user.studioName,
    city: user.city,
    impersonating,
  };
}

function labelOf(g: Generation): string {
  if (g.kind === "image") return "Slika objave";
  if (g.textMode === "opis") return "Opis proizvoda";
  if (g.textMode === "caption") return "Instagram opis";
  if (g.textMode === "hashtag") return "Hešteg";
  return "Kreiraj objavu";
}

function toHistory(g: Generation): HistoryItem {
  return {
    id: g.id,
    kind: g.kind,
    label: labelOf(g),
    platform: g.platform || "—",
    input: g.prompt,
    text: g.outputText ?? "",
    date: new Date(g.createdAt).toLocaleDateString("sr-RS"),
    imageUrl: g.outputImagePath ? `/api/files/${g.id}` : null,
    tokens: g.tokensCharged,
  };
}

export function userFromCookie(cookie: string): { user: User; session: Session } | null {
  const session = readSession(cookie);
  if (!session) return null;
  const db = load();
  const stored = db.sessions.find((s) => s.id === session.sid && s.userId === session.uid && s.exp > Date.now());
  if (!stored) return null;
  const user = db.users.find((u) => u.id === session.uid);
  if (!user || user.suspended) return null;
  return { user, session };
}

export function publicUserFromCookie(cookie: string): PublicUser | null {
  const found = userFromCookie(cookie);
  if (!found) return null;
  return toPublic(found.user, Boolean(found.session.impersonator));
}

const SESSION_MS = 12 * 60 * 60 * 1000;

function issue(db: Db, userId: string, impersonator: string | null): string {
  const exp = Date.now() + SESSION_MS;
  const sid = randomUUID();
  db.sessions.push({ id: sid, userId, impersonator, exp });
  return signSession({ sid, uid: userId, impersonator, exp });
}

export function logoutSession(cookie: string) {
  return withDb((db) => {
    const session = readSession(cookie);
    if (session) db.sessions = db.sessions.filter((s) => s.id !== session.sid);
    return { ok: true as const };
  });
}

export async function registerUser(input: { fullName: string; email: string; password: string }) {
  const passwordHash = await hashPassword(input.password);
  return withDb((db) => {
    const email = input.email.trim().toLowerCase();
    if (input.fullName.trim().length < 2) return { error: "Unesite ime." as const };
    if (!email.includes("@") || email.length > 120) return { error: "Unesite ispravan email." as const };
    if (input.password.length < 8) return { error: "Lozinka mora imati najmanje 8 karaktera." as const };
    if (db.users.some((u) => u.email === email)) return { error: "Nalog sa tim emailom već postoji." as const };
    const user = blankUser({
      email,
      passwordHash,
      fullName: input.fullName.trim(),
      role: "user",
      tokenBalance: SIGNUP_TOKEN_BONUS,
    });
    db.users.push(user);
    return { token: issue(db, user.id, null), user: toPublic(user, false) };
  });
}

export async function loginUser(email: string, password: string) {
  const db = load();
  const user = db.users.find((u) => u.email === email.trim().toLowerCase());
  const passwordOk = user ? await verifyPassword(password, user.passwordHash) : await verifyPassword(password, "missing.missing");
  return withDb((fresh) => {
    const current = fresh.users.find((u) => u.email === email.trim().toLowerCase());
    if (!current || !passwordOk) return { error: "Pogrešan email ili lozinka." as const };
    if (current.suspended) return { error: "Nalog je pauziran. Javite se vlasniku." as const };
    return { token: issue(fresh, current.id, null), user: toPublic(current, false) };
  });
}

export function saveOnboarding(userId: string, input: { garmentTypes: string[]; style: string; audiences: string[]; platforms: string[] }) {
  return withDb((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return { error: "Nalog nije pronađen." as const };
    user.garmentTypes = input.garmentTypes;
    user.style = input.style;
    user.audiences = input.audiences;
    user.platforms = input.platforms;
    user.onboardingCompleted = true;
    return { user: toPublic(user, false) };
  });
}

export function saveProfile(userId: string, input: { fullName: string; studioName: string; city: string }) {
  return withDb((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return { error: "Nalog nije pronađen." as const };
    if (input.fullName.trim().length < 2) return { error: "Unesite ime." as const };
    user.fullName = input.fullName.trim();
    user.studioName = input.studioName.trim().slice(0, 80);
    user.city = input.city.trim().slice(0, 80);
    return { user: toPublic(user, false) };
  });
}

const TEXT_MODES = new Set(["post", "opis", "caption", "hashtag"]);
const PLATFORMS = new Set(["Instagram", "Facebook", "TikTok"]);

export function listHistory(userId: string): HistoryItem[] {
  const db = load();
  return db.generations
    .filter((g) => g.userId === userId && g.status === "succeeded")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toHistory);
}

export function statsFor(userId: string) {
  const items = listHistory(userId);
  const texts = items.filter((i) => i.kind === "text").length;
  const images = items.filter((i) => i.kind === "image").length;
  const spent = items.reduce((s, i) => s + i.tokens, 0);
  const platforms = ["Instagram", "Facebook", "TikTok"].map((name) => ({ name, value: items.filter((i) => i.platform === name).length }));
  const days = ["Ned", "Pon", "Uto", "Sre", "Čet", "Pet", "Sub"];
  const week = Array.from({ length: 7 }, (_, index) => {
    const day = new Date();
    day.setDate(day.getDate() - (6 - index));
    const key = day.toLocaleDateString("sr-RS");
    return { dan: days[day.getDay()] ?? "", tekstovi: items.filter((i) => i.date === key).length };
  });
  const top = platforms.slice().sort((a, b) => b.value - a.value)[0];
  return { texts, images, spent, saved: items.length, top: top && top.value > 0 ? top.name : "—", week, platforms };
}

function ownFile(userId: string, generationId: string): string | null {
  const db = load();
  const row = db.generations.find((g) => g.id === generationId && g.userId === userId && g.outputImagePath);
  return row?.outputImagePath ?? null;
}

export function imagePathFor(userId: string, generationId: string): string | null {
  return ownFile(userId, generationId);
}

function releaseStale(db: Db, user: User, now = Date.now()) {
  for (const row of db.generations) {
    if (row.userId !== user.id || row.status !== "reserved") continue;
    if (now - Date.parse(row.createdAt) < 90_000) continue;
    user.tokenBalance += row.tokensCharged;
    row.status = "failed";
    row.tokensCharged = 0;
    row.errorCode = "timeout";
  }
}

export function sniffImage(bytes: Buffer): "jpg" | "png" | "webp" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

async function callTextModel(mode: ContentType, platform: Platform, prompt: string): Promise<{ text: string; model: string }> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { text: generateMock(mode, platform, prompt), model: "prototype" };
  const model = process.env["AI_TEXT_MODEL"] || "gpt-5.2";
  let last = "Model nije odgovorio.";
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: `Napiši ${mode} za ${platform} krojačkog ateljea. Opis: ${prompt}` }],
        }),
        signal: AbortSignal.timeout(45_000),
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const text = json.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error("prazan odgovor");
      return { text, model };
    } catch (error) {
      last = error instanceof Error ? error.message : last;
      await new Promise((resolve) => setTimeout(resolve, [500, 1500, 4000][attempt] ?? 4000));
    }
  }
  throw new Error(last);
}

export async function generateText(userId: string, input: { mode: string; platform: string; prompt: string; idempotencyKey: string }) {
  const mode = input.mode;
  const platform = input.platform;
  const prompt = input.prompt.trim();
  if (!TEXT_MODES.has(mode) || !PLATFORMS.has(platform)) return { error: "Izaberite vrstu teksta i mrežu." as const, status: 400 as const };
  if (prompt.length < 3) return { error: "Opišite komad u bar nekoliko reči." as const, status: 400 as const };
  if (prompt.length > 2000) return { error: "Opis je predugačak. Skratite ga ispod 2000 karaktera." as const, status: 400 as const };
  if (!input.idempotencyKey || input.idempotencyKey.length > 80) return { error: "Ponovite generisanje." as const, status: 400 as const };

  const opened = await withDb((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return { error: "Prijavite se ponovo." as const, status: 401 as const };
    if (user.suspended) return { error: "Nalog je pauziran." as const, status: 403 as const };
    releaseStale(db, user);
    const recent = db.generations.filter((g) => g.userId === userId && g.kind === "text").map((g) => Date.parse(g.createdAt));
    if (overRateLimit(recent, Date.now(), 5)) return { error: "Sačekajte minut pre sledećeg teksta." as const, status: 429 as const };
    const attempts = db.generations.map((g) => ({ id: g.id, userId: g.userId, idempotencyKey: g.idempotencyKey, status: g.status, tokensCharged: g.tokensCharged }));
    const begun = beginAttempt(user.tokenBalance, attempts, { id: randomUUID(), userId, idempotencyKey: input.idempotencyKey, cost: TEXT_TOKEN_COST });
    if (begun.kind === "insufficient") return { error: "Nemate dovoljno tokena." as const, status: 402 as const };
    if (begun.kind === "reused") {
      const row = db.generations.find((g) => g.id === begun.attempt.id);
      return { reused: row ?? null, balance: user.tokenBalance };
    }
    user.tokenBalance = begun.balance;
    const row: Generation = {
      ...begun.attempt,
      kind: "text",
      textMode: mode,
      platform,
      wearer: "",
      prompt,
      inputImagePath: null,
      outputText: null,
      outputImagePath: null,
      model: "",
      errorCode: null,
      createdAt: new Date().toISOString(),
    };
    db.generations.push(row);
    return { rowId: row.id };
  });
  if ("error" in opened) return opened;
  if ("reused" in opened) {
    const row = opened.reused;
    if (!row || row.status !== "succeeded" || !row.outputText) return { error: "Prethodni pokušaj nije uspeo. Pokušajte ponovo." as const, status: 502 as const };
    return { text: row.outputText, model: row.model, tokens: opened.balance, history: toHistory(row) };
  }

  try {
    const written = await callTextModel(mode as ContentType, platform as Platform, prompt);
    return await withDb((db) => {
      const user = db.users.find((u) => u.id === userId);
      const row = db.generations.find((g) => g.id === opened.rowId);
      if (!user || !row) return { error: "Generisanje nije sačuvano." as const, status: 500 as const };
      const attempts = db.generations.map((g) => ({ id: g.id, userId: g.userId, idempotencyKey: g.idempotencyKey, status: g.status, tokensCharged: g.tokensCharged }));
      const next = succeedAttempt(attempts, row.id);
      const updated = next.find((a) => a.id === row.id);
      if (updated) row.status = updated.status;
      row.outputText = written.text;
      row.model = written.model;
      return { text: written.text, model: written.model, tokens: user.tokenBalance, history: toHistory(row) };
    });
  } catch {
    await withDb((db) => {
      const user = db.users.find((u) => u.id === userId);
      const row = db.generations.find((g) => g.id === opened.rowId);
      if (!user || !row) return;
      const attempts = db.generations.map((g) => ({ id: g.id, userId: g.userId, idempotencyKey: g.idempotencyKey, status: g.status, tokensCharged: g.tokensCharged }));
      const failed = failAttempt(user.tokenBalance, attempts, row.id);
      user.tokenBalance = failed.balance;
      const updated = failed.attempts.find((a) => a.id === row.id);
      if (updated) {
        row.status = updated.status;
        row.tokensCharged = updated.tokensCharged;
      }
      row.errorCode = "model";
    });
    return { error: "Tekst trenutno ne može da se napiše. Tokeni nisu skinuti. Pokušajte ponovo." as const, status: 502 as const };
  }
}

export async function generateImage(userId: string, input: { wearer: string; note: string; idempotencyKey: string; fileName: string; bytes: Buffer }) {
  if (input.wearer !== "woman" && input.wearer !== "man") return { error: "Izaberite da li komad nosi žena ili muškarac." as const, status: 400 as const };
  if (input.bytes.length === 0) return { error: "Dodajte fotografiju iz studija." as const, status: 400 as const };
  if (input.bytes.length > 8 * 1024 * 1024) return { error: "Fotografija je veća od 8 MB." as const, status: 400 as const };
  const sniffed = sniffImage(input.bytes);
  const named = path.extname(input.fileName).toLowerCase();
  if (!sniffed || ![".jpg", ".jpeg", ".png", ".webp"].includes(named)) return { error: "Dozvoljeni formati su JPG, PNG i WebP." as const, status: 400 as const };
  const ext = sniffed === "jpg" ? ".jpg" : sniffed === "png" ? ".png" : ".webp";

  const opened = await withDb((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return { error: "Prijavite se ponovo." as const, status: 401 as const };
    if (user.suspended) return { error: "Nalog je pauziran." as const, status: 403 as const };
    releaseStale(db, user);
    const recent = db.generations.filter((g) => g.userId === userId && g.kind === "image").map((g) => Date.parse(g.createdAt));
    if (overRateLimit(recent, Date.now(), 2)) return { error: "Sačekajte minut pre sledeće slike." as const, status: 429 as const };
    const attempts = db.generations.map((g) => ({ id: g.id, userId: g.userId, idempotencyKey: g.idempotencyKey, status: g.status, tokensCharged: g.tokensCharged }));
    const begun = beginAttempt(user.tokenBalance, attempts, { id: randomUUID(), userId, idempotencyKey: input.idempotencyKey, cost: IMAGE_TOKEN_COST });
    if (begun.kind === "insufficient") return { error: "Nemate dovoljno tokena. Slika košta 8." as const, status: 402 as const };
    if (begun.kind === "reused") {
      const row = db.generations.find((g) => g.id === begun.attempt.id);
      return { reused: row ?? null, balance: user.tokenBalance };
    }
    user.tokenBalance = begun.balance;
    const row: Generation = {
      ...begun.attempt,
      kind: "image",
      textMode: "",
      platform: "",
      wearer: input.wearer,
      prompt: input.note.slice(0, 500),
      inputImagePath: null,
      outputText: input.wearer === "woman" ? "Prototip: komad na ženskom modelu." : "Prototip: komad na muškom modelu.",
      outputImagePath: null,
      model: "prototype-image",
      errorCode: null,
      createdAt: new Date().toISOString(),
    };
    db.generations.push(row);
    return { rowId: row.id };
  });
  if ("error" in opened) return opened;
  if ("reused" in opened) {
    const row = opened.reused;
    if (!row || row.status !== "succeeded") return { error: "Prethodni pokušaj nije uspeo. Pokušajte ponovo." as const, status: 502 as const };
    return { imageUrl: `/api/files/${row.id}`, text: row.outputText, model: row.model, tokens: opened.balance, history: toHistory(row) };
  }

  try {
    const folder = path.join(process.cwd(), "data", "uploads", userId);
    mkdirSync(folder, { recursive: true });
    const stored = path.join(folder, `${opened.rowId}${ext}`);
    writeFileSync(stored, input.bytes);
    return await withDb((db) => {
      const user = db.users.find((u) => u.id === userId);
      const row = db.generations.find((g) => g.id === opened.rowId);
      if (!user || !row) return { error: "Slika nije sačuvana." as const, status: 500 as const };
      const attempts = db.generations.map((g) => ({ id: g.id, userId: g.userId, idempotencyKey: g.idempotencyKey, status: g.status, tokensCharged: g.tokensCharged }));
      const next = succeedAttempt(attempts, row.id);
      const updated = next.find((a) => a.id === row.id);
      if (updated) row.status = updated.status;
      row.outputImagePath = stored;
      row.inputImagePath = stored;
      return { imageUrl: `/api/files/${row.id}`, text: row.outputText, model: row.model, tokens: user.tokenBalance, history: toHistory(row) };
    });
  } catch {
    await withDb((db) => {
      const user = db.users.find((u) => u.id === userId);
      const row = db.generations.find((g) => g.id === opened.rowId);
      if (!user || !row) return;
      const attempts = db.generations.map((g) => ({ id: g.id, userId: g.userId, idempotencyKey: g.idempotencyKey, status: g.status, tokensCharged: g.tokensCharged }));
      const failed = failAttempt(user.tokenBalance, attempts, row.id);
      user.tokenBalance = failed.balance;
      const updated = failed.attempts.find((a) => a.id === row.id);
      if (updated) {
        row.status = updated.status;
        row.tokensCharged = updated.tokensCharged;
      }
      row.errorCode = "save";
    });
    return { error: "Slika nije sačuvana. Tokeni nisu skinuti." as const, status: 500 as const };
  }
}

export function activatePlan(userId: string, plan: "monthly" | "yearly") {
  return withDb((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return { error: "Prijavite se ponovo." as const };
    const existing = db.payments.find((p) => p.userId === userId && p.plan === plan);
    if (existing) return { already: true as const, tokens: user.tokenBalance, plan };
    const tokens = plan === "monthly" ? MONTHLY_TOKEN_GRANT : YEARLY_TOKEN_GRANT;
    user.tokenBalance += tokens;
    db.payments.push({ id: randomUUID(), userId, plan, tokens, amountCents: plan === "monthly" ? 1990 : 19800, createdAt: new Date().toISOString() });
    return { already: false as const, tokens: user.tokenBalance, granted: tokens, plan };
  });
}

export function grantPaidPlan(userId: string, plan: "monthly" | "yearly", eventId: string, amountCents: number) {
  return withDb((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return { error: "Nalog nije pronađen." as const };
    if (db.stripeEvents.includes(eventId)) return { already: true as const, tokens: user.tokenBalance, plan };
    const tokens = plan === "monthly" ? MONTHLY_TOKEN_GRANT : YEARLY_TOKEN_GRANT;
    user.tokenBalance += tokens;
    db.stripeEvents.push(eventId);
    db.payments.push({ id: randomUUID(), userId, plan, tokens, amountCents, eventId, createdAt: new Date().toISOString() });
    return { already: false as const, tokens: user.tokenBalance, granted: tokens, plan };
  });
}

export function adminOverview(adminId: string) {
  const db = load();
  const admin = db.users.find((u) => u.id === adminId && u.role === "admin");
  if (!admin) return null;
  const revenue = db.payments.reduce((sum, p) => sum + p.amountCents, 0);
  return {
    users: db.users.length,
    active: db.users.filter((u) => !u.suspended).length,
    revenueCents: revenue,
    spent: db.generations.filter((g) => g.status === "succeeded").reduce((sum, g) => sum + g.tokensCharged, 0),
    list: db.users.map((u) => ({
      id: u.id,
      name: u.fullName,
      email: u.email,
      role: u.role,
      tokens: u.tokenBalance,
      joined: new Date(u.createdAt).toLocaleDateString("sr-RS"),
      status: u.suspended ? "Pauziran" : "Aktivan",
    })),
  };
}

export function adjustTokens(adminId: string, userId: string, delta: number, note: string) {
  return withDb((db) => {
    const admin = db.users.find((u) => u.id === adminId && u.role === "admin");
    const user = db.users.find((u) => u.id === userId);
    if (!admin || !user) return { error: "Korisnik nije pronađen." as const };
    if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 100000) return { error: "Unesite ceo broj tokena." as const };
    if (user.tokenBalance + delta < 0) return { error: "Saldo ne može u minus." as const };
    user.tokenBalance += delta;
    db.audits.push({ id: randomUUID(), adminId, action: "token_adjust", targetUserId: userId, note, createdAt: new Date().toISOString() });
    return { tokens: user.tokenBalance };
  });
}

export function setSuspended(adminId: string, userId: string, suspended: boolean) {
  return withDb((db) => {
    const admin = db.users.find((u) => u.id === adminId && u.role === "admin");
    const user = db.users.find((u) => u.id === userId);
    if (!admin || !user) return { error: "Korisnik nije pronađen." as const };
    if (user.role === "admin") return { error: "Admin nalog se ne pauzira ovde." as const };
    user.suspended = suspended;
    db.audits.push({ id: randomUUID(), adminId, action: suspended ? "suspend" : "unsuspend", targetUserId: userId, note: "", createdAt: new Date().toISOString() });
    return { ok: true as const };
  });
}

export function startImpersonation(adminId: string, userId: string) {
  return withDb((db) => {
    const admin = db.users.find((u) => u.id === adminId && u.role === "admin");
    const user = db.users.find((u) => u.id === userId);
    if (!admin || !user) return { error: "Korisnik nije pronađen." as const };
    if (user.role === "admin") return { error: "Admin nalog se ne otvara ovako." as const };
    db.audits.push({ id: randomUUID(), adminId, action: "impersonate_start", targetUserId: userId, note: "", createdAt: new Date().toISOString() });
    return { token: issue(db, user.id, admin.id) };
  });
}

export function stopImpersonation(session: Session) {
  return withDb((db) => {
    if (!session.impersonator) return { error: "Niste u tuđem nalogu." as const };
    const admin = db.users.find((u) => u.id === session.impersonator && u.role === "admin");
    if (!admin) return { error: "Admin nalog nije pronađen." as const };
    db.audits.push({ id: randomUUID(), adminId: admin.id, action: "impersonate_stop", targetUserId: session.uid, note: "", createdAt: new Date().toISOString() });
    return { token: issue(db, admin.id, null) };
  });
}
