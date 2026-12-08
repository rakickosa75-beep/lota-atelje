import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";

export const Route = createFileRoute("/onboarding")({
  beforeLoad: async () => {
    const user = await getCurrentUser();
    if (!user) throw redirect({ to: "/login" });
    if (user.onboardingCompleted) throw redirect({ to: "/app" });
  },
  head: () => ({ meta: [{ title: "Podešavanje ateljea — LOTA" }, { name: "description", content: "Recite nam nešto o vašem ateljeu u tri kratka koraka." }, { property: "og:title", content: "Podešavanje ateljea — LOTA" }, { property: "og:description", content: "Recite nam nešto o vašem ateljeu u tri kratka koraka." }] }),
  component: Onboarding,
});

const STEPS = [
  { q: "Šta šijete?", multi: true, opts: ["Odela", "Haljine", "Sakoi i kaputi", "Košulje", "Venčanice", "Prepravke"] },
  { q: "Koji je vaš stil?", multi: false, opts: ["Ženska odeća", "Muška odeća", "Unikatni komadi"] },
  { q: "Kome se obraćate i gde?", multi: true, opts: ["Mladenci", "Poslovni ljudi", "Ljubitelji slow fashion-a", "Instagram", "Facebook", "TikTok"] },
];

function Onboarding() {
  const [step, setStep] = useState(0);
  const [sel, setSel] = useState<string[][]>([["Sakoi i kaputi"], ["Unikatni komadi"], ["Instagram"]]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const nav = useNavigate();
  const s = STEPS[step]!;
  const cur = sel[step]!;
  const toggle = (o: string) => setSel((all) => all.map((a, i) => i !== step ? a : s.multi ? (a.includes(o) ? a.filter((x) => x !== o) : [...a, o]) : [o]));
  async function finish() {
    const platforms = sel[2]!.filter((item) => ["Instagram", "Facebook", "TikTok"].includes(item));
    const audiences = sel[2]!.filter((item) => !platforms.includes(item));
    setBusy(true);
    setError("");
    try {
      await api("/api/onboarding", { method: "POST", body: JSON.stringify({ garmentTypes: sel[0], style: sel[1]![0] ?? "", audiences, platforms }) });
      nav({ to: "/app" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Podešavanje nije sačuvano.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="min-h-screen">
      <header className="flex h-16 items-center justify-between border-b px-5"><Logo /><Link to="/app" className="text-sm text-muted-foreground">Preskoči</Link></header>
      <div className="mx-auto max-w-xl px-5 py-16">
        <p className="mb-2 text-sm text-muted-foreground">Korak {step + 1} od 3</p>
        <Progress value={((step + 1) / 3) * 100} className="mb-12 h-1 [&>div]:bg-primary" />
        <h1 className="mb-8 text-5xl">{s.q}</h1>
        <div className="grid gap-3 sm:grid-cols-2">
          {s.opts.map((o) => (
            <button key={o} onClick={() => toggle(o)} className={cn("rounded border p-4 text-left transition-colors hover:border-foreground", cur.includes(o) && "border-primary bg-accent text-accent-foreground")}>{o}</button>
          ))}
        </div>
        {error && <p className="mt-6 text-sm text-primary">{error}</p>}
        <div className="mt-12 flex justify-between">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>Nazad</Button>
          <Button disabled={busy} onClick={() => step < 2 ? setStep(step + 1) : finish()}>{step < 2 ? "Dalje" : busy ? "Čuvam…" : "Završi"}</Button>
        </div>
      </div>
    </div>
  );
}
