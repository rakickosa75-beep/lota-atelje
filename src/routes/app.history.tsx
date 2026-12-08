import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState, PageTitle } from "@/components/AppShell";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/app/history")({
  head: () => ({ meta: [{ title: "Istorija — LOTA" }, { name: "description", content: "Sav sadržaj koji ste generisali." }, { property: "og:title", content: "Istorija — LOTA" }, { property: "og:description", content: "Sav sadržaj koji ste generisali." }] }),
  component: History,
});

function History() {
  const { history, ready, error } = useApp();
  const [open, setOpen] = useState<string | null>(null);
  if (!ready) return <p className="text-sm text-muted-foreground">Učitavam istoriju…</p>;
  if (error) return <p className="text-sm text-primary">{error}</p>;
  return (
    <div>
      <PageTitle title="Istorija" sub={history.length + " sačuvanih radova"} action={<Button asChild><Link to="/app/create/$type" params={{ type: "post" }}>Novi tekst</Link></Button>} />
      {history.length === 0 ? (
        <EmptyState title="Još ništa nije napravljeno" text="Ovde će se čuvati tekstovi i slike. Napravite prvu objavu." cta={<Button asChild><Link to="/app/create/$type" params={{ type: "post" }}>Napravi prvu objavu</Link></Button>} />
      ) : (
        <ul className="divide-y border-y">
          {history.map((item) => (
            <li key={item.id} className="py-4">
              <button className="flex w-full items-start justify-between gap-4 text-left" onClick={() => setOpen(open === item.id ? null : item.id)}>
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wider text-primary">{item.label} · {item.platform}</p>
                  <p className={open === item.id ? "mt-1 whitespace-pre-line text-sm" : "mt-1 truncate text-sm"}>{item.text || item.input}</p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{item.date}</span>
              </button>
              {open === item.id && item.imageUrl && <img src={item.imageUrl} alt="" className="mt-3 max-h-80 rounded object-contain" />}
              {open === item.id && item.text && <Button className="mt-3" variant="outline" size="sm" onClick={() => { navigator.clipboard?.writeText(item.text); toast.success("Tekst kopiran"); }}><Copy />Kopiraj</Button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
