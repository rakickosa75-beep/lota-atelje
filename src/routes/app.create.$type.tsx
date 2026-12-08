import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { Copy, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PageTitle } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { FEATURES, type ContentType, type Platform } from "@/lib/mock";
import { IMAGE_TOKEN_COST, TEXT_TOKEN_COST } from "@/lib/tokens";
import { ApiError, api } from "@/lib/api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/create/$type")({
  beforeLoad: ({ params }) => { if (params.type !== "slika" && !(params.type in FEATURES)) throw notFound(); },
  head: () => ({ meta: [{ title: "Kreiraj sadržaj — LOTA" }, { name: "description", content: "Generišite tekst ili sliku za društvene mreže vašeg ateljea." }, { property: "og:title", content: "Kreiraj sadržaj — LOTA" }, { property: "og:description", content: "Generišite tekst ili sliku za društvene mreže vašeg ateljea." }] }),
  component: Create,
});
const PLATFORMS: Platform[] = ["Instagram", "Facebook", "TikTok"];

function Create() {
  const type = Route.useParams().type;
  const { tokens, refresh, setPricingOpen } = useApp();
  if (type === "slika") return <ImageCreate tokens={tokens} refresh={refresh} setPricingOpen={setPricingOpen} />;
  return <TextCreate type={type as ContentType} tokens={tokens} refresh={refresh} setPricingOpen={setPricingOpen} />;
}

function TextCreate({ type, tokens, refresh, setPricingOpen }: { type: ContentType; tokens: number; refresh: () => Promise<void>; setPricingOpen: (open: boolean) => void }) {
  const f = FEATURES[type];
  const [input, setInput] = useState("");
  const [platform, setPlatform] = useState<Platform>("Instagram");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [model, setModel] = useState("");
  const [error, setError] = useState("");

  async function generate() {
    if (tokens < TEXT_TOKEN_COST) { setPricingOpen(true); return; }
    setLoading(true); setResult(null); setError("");
    try {
      const data = await api<{ text: string; model: string }>("/api/generate/text", {
        method: "POST",
        body: JSON.stringify({ mode: type, platform, prompt: input, idempotencyKey: crypto.randomUUID() }),
      });
      setResult(data.text);
      setModel(data.model);
      await refresh();
      toast.success("Tekst je sačuvan u istoriju");
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) setPricingOpen(true);
      setError(err instanceof Error ? err.message : "Generisanje nije uspelo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageTitle title={f.title} sub={f.desc} />
      <KindTabs current={type} />
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          <div><label className="mb-2 block text-sm font-medium">O čemu pišemo?</label>
            <Textarea rows={5} value={input} onChange={(e) => setInput(e.target.value)} placeholder={f.placeholder} /></div>
          <div><p className="mb-2 text-sm font-medium">Platforma</p>
            <div className="grid grid-cols-3 gap-2">{PLATFORMS.map((p) => (
              <button key={p} onClick={() => setPlatform(p)} className={cn("rounded border py-2.5 text-sm", p === platform ? "border-primary bg-accent text-accent-foreground" : "hover:border-foreground")}>{p}</button>
            ))}</div></div>
          <Button size="lg" className="w-full" onClick={generate} disabled={loading}>
            {loading ? <><Loader2 className="animate-spin" />Generišem…</> : <><Sparkles />Generiši · {TEXT_TOKEN_COST} tokena</>}
          </Button>
          <p className="text-center text-xs text-muted-foreground">Preostalo: {tokens} tokena. Fotografija nije obavezna.</p>
          {error && <p className="text-sm text-primary">{error}</p>}
        </div>
        <Result loading={loading} result={result} model={model} platform={platform} />
      </div>
    </div>
  );
}

function ImageCreate({ tokens, refresh, setPricingOpen }: { tokens: number; refresh: () => Promise<void>; setPricingOpen: (open: boolean) => void }) {
  const [wearer, setWearer] = useState<"woman" | "man">("woman");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");

  async function generate() {
    if (!file) { setError("Dodajte fotografiju iz studija."); return; }
    if (tokens < IMAGE_TOKEN_COST) { setPricingOpen(true); return; }
    setLoading(true); setError(""); setImageUrl(null);
    const body = new FormData();
    body.set("file", file);
    body.set("wearer", wearer);
    body.set("note", note);
    body.set("idempotencyKey", crypto.randomUUID());
    try {
      const data = await api<{ imageUrl: string; text: string | null }>("/api/generate/image", { method: "POST", body });
      setImageUrl(data.imageUrl);
      setCaption(data.text ?? "");
      await refresh();
      toast.success("Slika je sačuvana u istoriju");
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) setPricingOpen(true);
      setError(err instanceof Error ? err.message : "Slika nije napravljena.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageTitle title="Slika objave" sub="Studijska fotografija komada, pa izbor da li ga nosi žena ili muškarac." />
      <KindTabs current="slika" />
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          <div>
            <label className="mb-2 block text-sm font-medium">Fotografija iz studija</label>
            <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center rounded border border-dashed bg-background p-6 text-center">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const next = e.target.files?.[0] ?? null;
                  setFile(next);
                  setPreview(next ? URL.createObjectURL(next) : null);
                }}
              />
              {preview ? <img src={preview} alt="Izabrana fotografija" className="mb-3 max-h-40 rounded object-contain" /> : <span className="text-sm text-muted-foreground">Ovde dodajete fotografiju komada iz studija.</span>}
              <span className="mt-3 rounded border px-3 py-2 text-sm">{file ? file.name : "Izaberi sliku"}</span>
            </label>
          </div>
          <div><p className="mb-2 text-sm font-medium">Ko nosi komad?</p>
            <div className="grid grid-cols-2 gap-2">
              {([["woman", "Žena"], ["man", "Muškarac"]] as const).map(([id, label]) => (
                <button key={id} onClick={() => setWearer(id)} className={cn("rounded border py-2.5 text-sm", wearer === id ? "border-primary bg-accent text-accent-foreground" : "hover:border-foreground")}>{label}</button>
              ))}
            </div></div>
          <div><label className="mb-2 block text-sm font-medium">Napomena</label>
            <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="npr. laneni sako, letnja kolekcija" /></div>
          <Button size="lg" className="w-full" onClick={generate} disabled={loading}>
            {loading ? <><Loader2 className="animate-spin" />Generišem…</> : <><Sparkles />Generiši · {IMAGE_TOKEN_COST} tokena</>}
          </Button>
          <p className="text-center text-xs text-muted-foreground">Preostalo: {tokens} tokena. Ovo je prototip slike dok se ne poveže Gemini.</p>
          {error && <p className="text-sm text-primary">{error}</p>}
        </div>
        <div className="min-h-72 rounded border bg-muted/40 p-6">
          {loading ? <p className="text-sm text-muted-foreground">LOTA sprema sliku…</p> : imageUrl ? (
            <div>
              <img src={imageUrl} alt="Generisana objava" className="max-h-96 w-full rounded object-contain" />
              {caption && <p className="mt-4 text-sm">{caption}</p>}
            </div>
          ) : <div className="flex h-full min-h-60 flex-col items-center justify-center text-center text-sm text-muted-foreground"><Sparkles className="mb-3 h-6 w-6 text-primary" />Slika će se pojaviti ovde.</div>}
        </div>
      </div>
    </div>
  );
}

function KindTabs({ current }: { current: string }) {
  const items = [...(Object.keys(FEATURES) as ContentType[]), "slika" as const];
  return (
    <div className="mb-6 flex flex-wrap gap-2">
      {items.map((key) => (
        <Link key={key} to="/app/create/$type" params={{ type: key }} className={cn("rounded-full border px-3 py-1 text-sm", key === current ? "border-foreground bg-secondary text-secondary-foreground" : "text-muted-foreground hover:border-foreground")}>
          {key === "slika" ? "Slika objave" : FEATURES[key].title}
        </Link>
      ))}
    </div>
  );
}

function Result({ loading, result, model, platform }: { loading: boolean; result: string | null; model: string; platform: string }) {
  return (
    <div className="min-h-72 rounded border bg-muted/40 p-6">
      {loading ? (
        <div className="space-y-3 animate-pulse">{[90, 100, 75, 95, 60].map((w, i) => <div key={i} className="h-3 rounded bg-border" style={{ width: w + "%" }} />)}<p className="pt-4 text-sm text-muted-foreground">LOTA piše vaš tekst…</p></div>
      ) : result ? (
        <div>
          <p className="mb-3 text-xs uppercase tracking-wider text-primary">{platform}{model === "prototype" ? " · prototip" : ""}</p>
          <p className="whitespace-pre-line text-sm leading-relaxed">{result}</p>
          <Button className="mt-6" variant="outline" size="sm" onClick={() => { navigator.clipboard?.writeText(result); toast.success("Tekst kopiran"); }}><Copy />Kopiraj</Button>
        </div>
      ) : (
        <div className="flex h-full min-h-60 flex-col items-center justify-center text-center text-sm text-muted-foreground"><Sparkles className="mb-3 h-6 w-6 text-primary" />Rezultat će se pojaviti ovde.</div>
      )}
    </div>
  );
}
