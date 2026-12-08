import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Coins, Hash, Instagram, PenLine, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageTitle } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { FEATURES } from "@/lib/mock";
import { TEXT_TOKEN_COST } from "@/lib/tokens";

export const Route = createFileRoute("/app/")({
  head: () => ({ meta: [{ title: "Početna — LOTA" }, { name: "description", content: "Pregled tokena i alata za kreiranje sadržaja." }, { property: "og:title", content: "Početna — LOTA" }, { property: "og:description", content: "Pregled tokena i alata za kreiranje sadržaja." }] }),
  component: Dashboard,
});
const ICONS = { post: PenLine, opis: ShoppingBag, caption: Instagram, hashtag: Hash } as const;

function Dashboard() {
  const { tokens, history, setPricingOpen, user, ready, error } = useApp();
  if (!ready) return <p className="text-sm text-muted-foreground">Učitavam početnu…</p>;
  if (error) return <p className="text-sm text-primary">{error}</p>;
  const name = user?.fullName.split(" ")[0] || "tu";
  return (
    <div>
      <PageTitle title={`Zdravo, ${name}`} sub="Šta danas pravimo za vaš atelje?" />
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4 rounded bg-secondary p-6 text-secondary-foreground">
        <div className="flex items-center gap-4"><Coins className="h-8 w-8 text-primary" /><div><p className="text-sm opacity-70">Stanje tokena</p><p className="text-4xl font-semibold">{tokens}</p></div></div>
        <div className="text-sm opacity-70">≈ {Math.floor(tokens / TEXT_TOKEN_COST)} tekstova</div>
        <Button onClick={() => setPricingOpen(true)}>Dopuni tokene</Button>
      </div>
      {tokens < 8 && <p className="mb-6 rounded border border-primary p-3 text-sm text-primary">Tokeni su pri kraju. <button className="underline" onClick={() => setPricingOpen(true)}>Pogledajte pakete</button></p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {(Object.keys(FEATURES) as (keyof typeof FEATURES)[]).map((k) => {
          const I = ICONS[k];
          return (
            <Link key={k} to="/app/create/$type" params={{ type: k }} className="group rounded border p-6 transition-colors hover:border-foreground">
              <I className="mb-8 h-6 w-6 text-primary" />
              <h3 className="text-2xl">{FEATURES[k].title}</h3>
              <p className="mt-1 flex items-center justify-between text-sm text-muted-foreground">{FEATURES[k].desc}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></p>
            </Link>
          );
        })}
        <Link to="/app/create/$type" params={{ type: "slika" }} className="group rounded border p-6 transition-colors hover:border-foreground">
          <PenLine className="mb-8 h-6 w-6 text-primary" />
          <h3 className="text-2xl">Slika objave</h3>
          <p className="mt-1 flex items-center justify-between text-sm text-muted-foreground">Studijska fotografija na modelu<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></p>
        </Link>
      </div>
      <div className="mt-10 flex items-center justify-between"><h2 className="text-2xl">Poslednje</h2><Link to="/app/history" className="text-sm text-primary">Sva istorija →</Link></div>
      {history.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">Još nemate generisan sadržaj. Izaberite alat iznad i napravite prvu objavu.</p> :
        <ul className="mt-4 divide-y border-y">{history.slice(0, 3).map((h) => <li key={h.id} className="flex justify-between gap-4 py-3 text-sm"><span className="truncate">{h.label} · {h.input || h.text}</span><span className="shrink-0 text-muted-foreground">{h.date}</span></li>)}</ul>}
    </div>
  );
}
