import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PageTitle } from "@/components/AppShell";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/app/settings")({
  head: () => ({ meta: [{ title: "Podešavanja — LOTA" }, { name: "description", content: "Profil ateljea, obaveštenja i demo režim." }, { property: "og:title", content: "Podešavanja — LOTA" }, { property: "og:description", content: "Profil ateljea, obaveštenja i demo režim." }] }),
  component: Settings,
});
function Settings() {
  const { demo, setDemo, setPricingOpen } = useApp();
  return (
    <div className="max-w-2xl">
      <PageTitle title="Podešavanja" />
      <section className="mb-8 rounded border-2 border-primary p-5">
        <div className="flex items-center justify-between gap-4">
          <div><h3 className="text-xl">Demo režim</h3><p className="text-sm text-muted-foreground">{demo === "filled" ? "Prikaz sa podacima (Mirka, 380 tokena)" : "Novi korisnik — prazna istorija i statistika"}</p></div>
          <Switch checked={demo === "filled"} onCheckedChange={(c) => { setDemo(c ? "filled" : "empty"); toast(c ? "Prikazani podaci" : "Prikazano prazno stanje"); }} aria-label="Prikaži podatke" />
        </div>
      </section>
      <section className="mb-8 space-y-4">
        <h2 className="text-2xl">Profil</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label>Ime</Label><Input defaultValue="Mirka Jovanović" /></div>
          <div className="space-y-2"><Label>Atelje</Label><Input defaultValue="Atelje Mirka" /></div>
          <div className="space-y-2"><Label>Email</Label><Input defaultValue="mirka@atelje-mirka.rs" /></div>
          <div className="space-y-2"><Label>Grad</Label><Input defaultValue="Beograd" /></div>
        </div>
        <Button onClick={() => toast.success("Profil sačuvan")}>Sačuvaj</Button>
      </section>
      <section className="mb-8 space-y-4">
        <h2 className="text-2xl">Obaveštenja</h2>
        {["Email kada tokeni padnu ispod 50", "Nedeljni izveštaj", "Novosti i saveti za objave"].map((n, i) => (
          <div key={n} className="flex items-center justify-between border-b pb-3 text-sm">{n}<Switch defaultChecked={i < 2} /></div>
        ))}
      </section>
      <section className="space-y-3"><h2 className="text-2xl">Pretplata</h2><p className="text-sm text-muted-foreground">Trenutni paket: Atelje (mesečno)</p><Button variant="outline" onClick={() => setPricingOpen(true)}>Promeni paket</Button></section>
    </div>
  );
}
