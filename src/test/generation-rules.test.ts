import { describe, expect, it } from "vitest";
import { beginAttempt, failAttempt, overRateLimit, succeedAttempt } from "@/server/generation-rules";

describe("tokeni", () => {
  it("skida tokene jednom i odbija drugi poziv kad nema dovoljno", () => {
    const first = beginAttempt(40, [], { id: "a", userId: "u", idempotencyKey: "k1", cost: 2 });
    expect(first.kind).toBe("reserved");
    if (first.kind !== "reserved") return;
    expect(first.balance).toBe(38);
    const again = beginAttempt(first.balance, [first.attempt], { id: "b", userId: "u", idempotencyKey: "k1", cost: 2 });
    expect(again.kind).toBe("reused");
    expect(again.balance).toBe(38);
    const broke = beginAttempt(1, [], { id: "c", userId: "u", idempotencyKey: "k2", cost: 2 });
    expect(broke.kind).toBe("insufficient");
  });

  it("vraća tokene ako generisanje padne", () => {
    const started = beginAttempt(8, [], { id: "a", userId: "u", idempotencyKey: "k", cost: 8 });
    if (started.kind !== "reserved") throw new Error("očekivana rezervacija");
    const failed = failAttempt(started.balance, [started.attempt], "a");
    expect(failed.balance).toBe(8);
    expect(failed.attempts[0]?.status).toBe("failed");
    const done = succeedAttempt([started.attempt], "a");
    expect(done[0]?.status).toBe("succeeded");
  });

  it("ograničava broj poziva u minutu", () => {
    const now = 10_000;
    const times = [now - 1000, now - 2000, now - 3000, now - 4000, now - 5000];
    expect(overRateLimit(times, now, 5)).toBe(true);
    expect(overRateLimit([now - 90_000], now, 5)).toBe(false);
  });
});
