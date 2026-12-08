export type AttemptStatus = "reserved" | "succeeded" | "failed";

export type Attempt = {
  id: string;
  userId: string;
  idempotencyKey: string;
  status: AttemptStatus;
  tokensCharged: number;
};

export type BeginResult =
  | { kind: "reused"; balance: number; attempt: Attempt }
  | { kind: "reserved"; balance: number; attempt: Attempt }
  | { kind: "insufficient"; balance: number };

export function beginAttempt(
  balance: number,
  attempts: Attempt[],
  input: { id: string; userId: string; idempotencyKey: string; cost: number },
): BeginResult {
  const existing = attempts.find((a) => a.userId === input.userId && a.idempotencyKey === input.idempotencyKey);
  if (existing) return { kind: "reused", balance, attempt: existing };
  if (balance < input.cost) return { kind: "insufficient", balance };
  const attempt: Attempt = {
    id: input.id,
    userId: input.userId,
    idempotencyKey: input.idempotencyKey,
    status: "reserved",
    tokensCharged: input.cost,
  };
  return { kind: "reserved", balance: balance - input.cost, attempt };
}

export function succeedAttempt(attempts: Attempt[], id: string): Attempt[] {
  return attempts.map((a) => (a.id === id && a.status === "reserved" ? { ...a, status: "succeeded" } : a));
}

export function failAttempt(balance: number, attempts: Attempt[], id: string): { balance: number; attempts: Attempt[] } {
  const attempt = attempts.find((a) => a.id === id);
  if (!attempt || attempt.status !== "reserved") return { balance, attempts };
  return {
    balance: balance + attempt.tokensCharged,
    attempts: attempts.map((a) => (a.id === id ? { ...a, status: "failed", tokensCharged: 0 } : a)),
  };
}

export function overRateLimit(timestamps: number[], now: number, limit: number, windowMs = 60_000): boolean {
  return timestamps.filter((t) => now - t < windowMs).length >= limit;
}
