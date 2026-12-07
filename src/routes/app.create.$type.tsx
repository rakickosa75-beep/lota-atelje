import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { Copy, Loader2, Save, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PageTitle } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { FEATURES, TOKEN_COST, generateMock, type ContentType, type Platform } from "@/lib/mock";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/create/$type")({
  beforeLoad: ({ params }) => { if (!(params.type in FEATURES)) throw notFound(); },
  head: () => ({ meta: [{ title: "Kreiraj sadržaj — LOTA" }, { name: "description", content: "Generišite tekst za društvene mreže vašeg ateljea." }, { property: "og:title", content: "Kreiraj sadržaj — LOTA" }, { property: "og:description", content: "Generišite tekst za društvene mreže vašeg ateljea." }] }),
  component: Create,
});
const PLATFORMS: Platform[] = ["Instagram", "Facebook", "TikTok"];

function Create() {
  const type = Route.useParams().type as ContentType;
  const f = FEATURES[type];
  const { tokens, spend, addItem, setPricingOpen } = useApp();
  const [input, setInput] = useState("");
  const [platform, setPlatform] = useState<Platform>("Instagram");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function generate() {
    if (tokens < TOKEN_COST) { setPricingOpen(true); return; }
    setLoading(true); setResult(null); setSaved(false);
    setTimeout(() => { spend(TOKEN_COST); setResult(generateMock(type, platform, input)); setLoading(false); }, 1600);
  }
  return (
    <div>
      <PageTitle title={f.title} sub={f.desc} />
      <div className="mb-6 flex flex-wrap gap-2">
        {(Object.keys(FEATURES) as ContentType[]).map((k) => (
          <Link key={k} to="/app/create/$type" params={{ type: k }} onClick={() => setResult(null)} className={cn("rounded-full border px-3 py-1 text-sm", k === type ? "border-foreground bg-secondary text-secondary-foreground" : "text-muted-foreground hover:border-foreground")}>{FEATURES[k].title}</Link>
        ))}
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          <div><label className="mb-2 block text-sm font-medium">O čemu pišemo?</label>
            <Textarea rows={5} value={input} onChange={(e) => setInput(e.target.value)} placeholder={f.placeholder} /></div>
          <div><p className="mb-2 text-sm font-medium">Platforma</p>
            <div className="grid grid-cols-3 gap-2">{PLATFORMS.map((p) => (
              <button key={p} onClick={() => setPlatform(p)} className={cn("rounded border py-2.5 text-sm", p === platform ? "border-primary bg-accent text-accent-foreground" : "hover:border-foreground")}>{p}</button>
            ))}</div></div>
          <Button size="lg" className="w-full" onClick={generate} disabled={loading}>
            {loading ? <><Loader2 className="animate-spin" />Generišem…</> : <><Sparkles />Generiši · {TOKEN_COST} tokena</>}
          </Button>
          <p className="text-center text-xs text-muted-foreground">Preostalo: {tokens} tokena</p>
        </div>
        <div className="min-h-72 rounded border bg-muted/40 p-6">
          {loading ? (
            <div className="space-y-3 animate-pulse">{[90, 100, 75, 95, 60].map((w, i) => <div key={i} className="h-3 rounded bg-border" style={{ width: w + "%" }} />)}<p className="pt-4 text-sm text-muted-foreground">LOTA piše vaš tekst…</p></div>
          ) : result ? (
            <div>
              <p className="mb-3 text-xs uppercase tracking-wider text-primary">{platform}</p>
              <p className="whitespace-pre-line text-sm leading-relaxed">{result}</p>
              <div className="mt-6 flex gap-2">
                <Button variant="outline" size="sm" onClick={() => { navigator.clipboard?.writeText(result); toast.success("Tekst kopiran"); }}><Copy />Kopiraj</Button>
                <Button variant="outline" size="sm" disabled={saved} onClick={() => { addItem({ id: crypto.randomUUID(), type, platform, input: input || "unikatni lanen sako", text: result, date: new Date().toLocaleDateString("sr-RS") }); setSaved(true); toast.success("Sačuvano u istoriju"); }}><Save />{saved ? "Sačuvano" : "Sačuvaj"}</Button>
                {saved && <Button asChild variant="ghost" size="sm"><Link to="/app/history">Istorija →</Link></Button>}
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-60 flex-col items-center justify-center text-center text-sm text-muted-foreground"><Sparkles className="mb-3 h-6 w-6 text-primary" />Rezultat će se pojaviti ovde.</div>
          )}
        </div>
      </div>
    </div>
  );
}
