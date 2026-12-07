import { createFileRoute, Link } from "@tanstack/react-router";
import { Hash, Instagram, PenLine, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicHeader } from "@/components/PublicHeader";
import { PricingPlans } from "@/components/Pricing";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Sadržaj za krojačke ateljee — LOTA" }, { name: "description", content: "Kreirajte objave, opise proizvoda i heštegove za vaš atelje za nekoliko sekundi." }, { property: "og:title", content: "Sadržaj za krojačke ateljee — LOTA" }, { property: "og:description", content: "Kreirajte objave, opise proizvoda i heštegove za vaš atelje za nekoliko sekundi." }] }),
  component: Landing,
});

const F = [
  { icon: PenLine, t: "Objave", d: "Tekstovi za Instagram, Facebook i TikTok u glasu vašeg ateljea." },
  { icon: ShoppingBag, t: "Opisi proizvoda", d: "Prodajni opisi koji ističu ručnu izradu i kroj po meri." },
  { icon: Instagram, t: "Instagram opisi", d: "Kratki, upečatljivi captioni koji pozivaju na akciju." },
  { icon: Hash, t: "Heštegovi", d: "Pažljivo birani heštegovi za lokalni i globalni doseg." },
];

function Landing() {
  return (
    <div>
      <PublicHeader />
      <section className="mx-auto max-w-6xl px-5 py-24 md:py-36">
        <p className="mb-6 text-xs font-medium uppercase tracking-[0.3em] text-primary">Za krojačke ateljee</p>
        <h1 className="max-w-4xl text-5xl leading-[1.05] md:text-8xl">Vaš kroj je unikatan. <em className="text-primary">I vaše reči</em> treba da budu.</h1>
        <p className="mt-8 max-w-xl text-lg text-muted-foreground">LOTA piše objave, opise proizvoda i heštegove za ženske i muške modele po meri — da vi možete da se vratite šivenju.</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Button asChild size="lg"><Link to="/register">Registracija</Link></Button>
          <Button asChild size="lg" variant="outline"><Link to="/login">Već imam nalog</Link></Button>
        </div>
      </section>
      <section className="border-y bg-muted/50">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-2">
          <h2 className="text-4xl md:text-5xl">Od makaza do objave, bez praznog papira.</h2>
          <p className="text-muted-foreground">Unesete nekoliko reči o komadu — "lanen sako, ručno šiven, Beograd" — i za par sekundi dobijate tekst spreman za objavljivanje. Svako generisanje troši tokene, a vi birate paket koji odgovara ritmu vašeg ateljea.</p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 py-24">
        <h2 className="mb-12 text-4xl">Šta LOTA radi</h2>
        <div className="grid gap-px overflow-hidden rounded border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {F.map((f) => (
            <div key={f.t} className="bg-background p-8"><f.icon className="mb-6 h-6 w-6 text-primary" /><h3 className="text-2xl">{f.t}</h3><p className="mt-2 text-sm text-muted-foreground">{f.d}</p></div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 pb-24">
        <h2 className="mb-10 text-center text-4xl">Cene</h2>
        <PricingPlansLink />
      </section>
      <section className="bg-secondary text-secondary-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-16">
          <h2 className="text-4xl">Spremni za prvu objavu?</h2>
          <Button asChild size="lg"><Link to="/register">Registracija — besplatno</Link></Button>
        </div>
      </section>
      <footer className="mx-auto max-w-6xl px-5 py-8 text-sm text-muted-foreground">© 2026 LOTA · Beograd</footer>
    </div>
  );
}
function PricingPlansLink() {
  const nav = Route.useNavigate();
  return <PricingPlans onChoose={() => nav({ to: "/register" })} />;
}
