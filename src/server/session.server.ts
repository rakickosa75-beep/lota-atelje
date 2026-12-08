import { createHmac, randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

function envValue(name: string): string | undefined {
  const fromProcess = process.env[name];
  if (fromProcess && fromProcess.length > 0) return fromProcess;
  try {
    const text = readFileSync(path.join(process.cwd(), ".env"), "utf8");
    for (const line of text.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      if (!trimmed.startsWith(`${name}=`)) continue;
      const value = trimmed.slice(name.length + 1).trim();
      if (value) return value;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function sessionSecret(): string {
  const secret = envValue("SESSION_SECRET");
  if (secret && secret.length >= 32) return secret;
  throw new Error("SESSION_SECRET nije podešen. U .env stavi tajnu od najmanje 32 karaktera.");
}

export type Session = { sid: string; uid: string; impersonator: string | null; exp: number };

export function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("base64url");
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 32, (err, hash) => {
      if (err) reject(err);
      else resolve(`${salt}.${hash.toString("base64url")}`);
    });
  });
}

/** Samo za prvi upis demo naloga, jednom, dok se pravi data/lota.json. */
export function hashPasswordSync(password: string): string {
  const salt = randomBytes(16).toString("base64url");
  const hash = scryptSync(password, salt, 32).toString("base64url");
  return `${salt}.${hash}`;
}

export function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(".");
  if (!salt || !hash) return Promise.resolve(false);
  return new Promise((resolve) => {
    scrypt(password, salt, 32, (err, next) => {
      if (err) return resolve(false);
      const prev = Buffer.from(hash, "base64url");
      if (next.length !== prev.length) return resolve(false);
      resolve(timingSafeEqual(next, prev));
    });
  });
}

export function signSession(session: Session): string {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  const sig = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function readSession(cookieHeader: string): Session | null {
  const raw = cookieHeader.split(";").map((p) => p.trim()).find((p) => p.startsWith("lota_session="))?.slice("lota_session=".length);
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  let expected: string;
  try {
    expected = createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
  } catch {
    return null;
  }
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
    if (!session.sid || !session.uid || session.exp < Date.now()) return null;
    return session;
  } catch {
    return null;
  }
}

export function sessionCookie(token: string, maxAge: number, secure: boolean): string {
  const locked = secure ? "; Secure" : "";
  return `lota_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${locked}`;
}

export function clearSessionCookie(secure: boolean): string {
  const locked = secure ? "; Secure" : "";
  return `lota_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${locked}`;
}

export function requestIsSecure(request: Request): boolean {
  return new URL(request.url).protocol === "https:";
}
