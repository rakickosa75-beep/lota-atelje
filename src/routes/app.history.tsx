import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState, PageTitle } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { FEATURES } from "@/lib/mock";

export const Route = createFileRoute("/app/history")({
  head: () => ({ meta: [{ title: "Istorija — LOTA" }, { name: "description", content: "Sav sadržaj koji ste generisali." }, { property: "og:title", content: "Istorija — LOTA" }, { property: "og:description", content: "Sav sadržaj koji ste generisali." }] }),
  component: History,
});
function History() {
  const { history } = useApp();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div>
      <PageTitle title="Istorija" sub={history.length + " generisanih tekstova"} action={<Button asChild><Link to="/app/create/$type" params={{ type: "post" }}>Novi tekst</Link></Button>} />
      {history.length === 0 ? (
        <EmptyState title="Još ništa nije napisano" text="Ovde će se čuvati sve vaše objave, opisi i heštegovi. Napravite prvi tekst za nekoliko sekundi." cta={<Button asChild><Link to="/app/create/$type" params={{ type: "post" }}>Napravi prvu objavu</Link></Button>} />
      ) : (
        <ul className="divide-y border-y">
          {history.map((h) => (
            <li key={h.id} className="py-4">
              <button className="flex w-full items-start justify-between gap-4 text-left" onClick={() => setOpen(open === h.id ? null : h.id)}>
                <div className="min-w-0"><p className="text-xs uppercase tracking-wider text-primary">{FEATURES[h.type].title} · {h.platform}</p><p className={open === h.id ? "mt-1 whitespace-pre-line text-sm" : "mt-1 truncate text-sm"}>{h.text}</p></div>
                <span className="shrink-0 text-xs text-muted-foreground">{h.date}</span>
              </button>
              {open === h.id && <Button className="mt-3" variant="outline" size="sm" onClick={() => { navigator.clipboard?.writeText(h.text); toast.success("Tekst kopiran"); }}><Copy />Kopiraj</Button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
