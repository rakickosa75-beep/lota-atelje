import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageTitle } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { ApiError, api } from "@/lib/api";

export const Route = createFileRoute("/app/settings")({
  head: () => ({ meta: [{ title: "Podešavanja — LOTA" }, { name: "description", content: "Profil ateljea i pretplata." }, { property: "og:title", content: "Podešavanja — LOTA" }, { property: "og:description", content: "Profil ateljea i pretplata." }] }),
  component: Settings,
});

function Settings() {
  const { user, refresh, setPricingOpen, ready, error } = useApp();
  const checkout = useRouterState({ select: (s) => s.location.searchStr });
  const [fullName, setFullName] = useState("");
  const [studioName, setStudioName] = useState("");
  const [city, setCity] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setStudioName(user.studioName);
    setCity(user.city);
  }, [user]);

  useEffect(() => {
    if (checkout.includes("checkout=success")) toast.success("Uplata je primljena. Tokeni stižu čim Stripe potvrdi.");
    if (checkout.includes("checkout=cancel")) toast.message("Uplata je otkazana. Tokeni nisu dodati.");
  }, [checkout]);

  async function save() {
    setSaving(true);
    try {
      await api("/api/profile", { method: "PATCH", body: JSON.stringify({ fullName, studioName, city }) });
      await refresh();
      toast.success("Profil je sačuvan");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Čuvanje nije uspelo.");
    } finally {
      setSaving(false);
    }
  }

  if (!ready) return <p className="text-sm text-muted-foreground">Učitavam podešavanja…</p>;
  if (error) return <p className="text-sm text-primary">{error}</p>;
  if (!user) return <p className="text-sm text-muted-foreground">Nalog nije učitan. Osvežite stranicu.</p>;

  return (
    <div className="max-w-2xl">
      <PageTitle title="Podešavanja" />
      <section className="mb-8 space-y-4">
        <h2 className="text-2xl">Profil</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label>Ime</Label><Input value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
          <div className="space-y-2"><Label>Atelje</Label><Input value={studioName} onChange={(e) => setStudioName(e.target.value)} /></div>
          <div className="space-y-2"><Label>Email</Label><Input value={user?.email ?? ""} disabled /></div>
          <div className="space-y-2"><Label>Grad</Label><Input value={city} onChange={(e) => setCity(e.target.value)} /></div>
        </div>
        <Button onClick={save} disabled={saving}>{saving ? "Čuvam…" : "Sačuvaj"}</Button>
      </section>
      <section className="space-y-3">
        <h2 className="text-2xl">Pretplata</h2>
        <p className="text-sm text-muted-foreground">Mesečno 19,90 USD daje 300 tokena. Godišnje 198,00 USD daje 5.000. U prototipu se paket dodaje jednom, bez kartice.</p>
        <Button variant="outline" onClick={() => setPricingOpen(true)}>Izaberi paket</Button>
      </section>
    </div>
  );
}
