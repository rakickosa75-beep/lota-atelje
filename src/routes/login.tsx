import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PublicHeader } from "@/components/PublicHeader";
import { ApiError, api } from "@/lib/api";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Prijava — LOTA" }, { name: "description", content: "Prijavite se na LOTA nalog vašeg ateljea." }, { property: "og:title", content: "Prijava — LOTA" }, { property: "og:description", content: "Prijavite se na LOTA nalog vašeg ateljea." }] }),
  component: Login,
});

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      window.location.href = "/app";
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Prijava nije uspela.");
      setLoading(false);
    }
  }

  return (
    <div><PublicHeader />
      <form onSubmit={submit} className="mx-auto mt-20 max-w-sm space-y-5 px-5">
        <h1 className="text-5xl">Prijava</h1>
        <p className="text-sm text-muted-foreground">Prijavite se nalogom vašeg ateljea.</p>
        <div className="space-y-2"><Label htmlFor="e">Email</Label><Input id="e" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div className="space-y-2"><Label htmlFor="p">Lozinka</Label><Input id="p" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        {error && <p className="text-sm text-primary">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading}>{loading ? "Prijavljujem…" : "Prijavi se"}</Button>
        <p className="text-center text-sm text-muted-foreground">Nemate nalog? <Link to="/register" className="text-primary">Registrujte se</Link></p>
      </form>
    </div>
  );
}
