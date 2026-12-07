import { useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PLANS, fmt, yearlyPrice } from "@/lib/mock";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

export function PricingPlans({ onChoose }: { onChoose?: (tokens: number, name: string) => void }) {
  const [yearly, setYearly] = useState(false);
  return (
    <div>
      <div className="mb-8 flex items-center justify-center gap-3 text-sm">
        <span className={cn(!yearly && "font-semibold")}>Mesečno</span>
        <Switch checked={yearly} onCheckedChange={setYearly} aria-label="Godišnje plaćanje" />
        <span className={cn(yearly && "font-semibold")}>Godišnje</span>
        <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">2 meseca gratis</span>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => (
          <div key={p.name} className={cn("flex flex-col rounded border p-6", p.featured && "border-foreground ring-1 ring-foreground")}>
            <div className="flex items-center justify-between">
              <h3 className="text-2xl">{p.name}</h3>
              {p.featured && <span className="text-xs font-medium uppercase tracking-wider text-primary">Najpopularniji</span>}
            </div>
            <p className="mt-4"><span className="text-3xl font-semibold">{fmt(yearly ? yearlyPrice(p.monthly) : p.monthly)}</span> <span className="text-sm text-muted-foreground">RSD / {yearly ? "god." : "mes."}</span></p>
            <ul className="my-6 flex-1 space-y-2 text-sm">
              {p.features.map((f) => <li key={f} className="flex gap-2"><Check className="h-4 w-4 text-primary" />{f}</li>)}
            </ul>
            <Button variant={p.featured ? "default" : "outline"} onClick={() => onChoose?.(p.tokens, p.name)}>Izaberi {p.name}</Button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PricingModal() {
  const { pricingOpen, setPricingOpen, addTokens, tokens } = useApp();
  return (
    <Dialog open={pricingOpen} onOpenChange={setPricingOpen}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-medium">Dopunite tokene</DialogTitle>
          <DialogDescription>{tokens < 50 ? `Ostalo vam je samo ${tokens} tokena. ` : ""}Izaberite paket koji odgovara vašem ateljeu.</DialogDescription>
        </DialogHeader>
        <PricingPlans onChoose={(t, n) => { addTokens(t); setPricingOpen(false); toast.success(`Paket ${n} aktiviran — dodato ${fmt(t)} tokena (demo)`); }} />
      </DialogContent>
    </Dialog>
  );
}
