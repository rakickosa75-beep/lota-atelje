import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PublicHeader } from "@/components/PublicHeader";
import { ApiError, api } from "@/lib/api";
import { SIGNUP_TOKEN_BONUS } from "@/lib/tokens";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Registracija — LOTA" }, { name: "description", content: "Napravite besplatan LOTA nalog za vaš atelje." }, { property: "og:title", content: "Registracija — LOTA" }, { property: "og:description", content: "Napravite besplatan LOTA nalog za vaš atelje." }] }),
  component: Register,
});

function Register() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api("/api/auth/register", { method: "POST", body: JSON.stringify({ fullName, email, password }) });
      window.location.href = "/onboarding";
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Registracija nije uspela.");
      setLoading(false);
    }
  }

  return (
    <div><PublicHeader />
      <form onSubmit={submit} className="mx-auto mt-20 max-w-sm space-y-5 px-5">
        <h1 className="text-5xl">Registracija</h1>
        <p className="text-sm text-muted-foreground">Dobijate {SIGNUP_TOKEN_BONUS} besplatnih tokena za početak.</p>
        <div className="space-y-2"><Label htmlFor="n">Ime</Label><Input id="n" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Mirka Jovanović" required /></div>
        <div className="space-y-2"><Label htmlFor="e">Email</Label><Input id="e" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="mirka@atelje-mirka.rs" required /></div>
        <div className="space-y-2"><Label htmlFor="p">Lozinka</Label><Input id="p" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required /></div>
        {error && <p className="text-sm text-primary">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading}>{loading ? "Pravim nalog…" : "Napravi nalog"}</Button>
        <p className="text-center text-sm text-muted-foreground">Već imate nalog? <Link to="/login" className="text-primary">Prijavite se</Link></p>
      </form>
    </div>
  );
}
