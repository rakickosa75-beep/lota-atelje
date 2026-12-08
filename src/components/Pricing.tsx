import { useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useApp } from "@/lib/store";
import { ApiError, api } from "@/lib/api";
import { cn } from "@/lib/utils";

const PLANS = [
  { id: "monthly" as const, name: "Mesečni", price: "19,90 USD", period: "mesec", points: ["300 tokena po uplati", "Tekst i slika", "Istorija"] },
  { id: "yearly" as const, name: "Godišnji", price: "198,00 USD", period: "godinu", points: ["5.000 tokena po uplati", "Tekst i slika", "Istorija"] },
];

export function PricingPlans({ onChoose }: { onChoose?: (plan: "monthly" | "yearly") => void }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {PLANS.map((plan) => (
        <div key={plan.id} className={cn("flex flex-col rounded border p-6", plan.id === "yearly" && "border-foreground ring-1 ring-foreground")}>
          <h3 className="text-2xl">{plan.name}</h3>
          <p className="mt-4"><span className="text-3xl font-semibold">{plan.price}</span> <span className="text-sm text-muted-foreground">/ {plan.period}</span></p>
          <ul className="my-6 flex-1 space-y-2 text-sm">
            {plan.points.map((point) => <li key={point} className="flex gap-2"><Check className="h-4 w-4 text-primary" />{point}</li>)}
          </ul>
          <Button variant={plan.id === "yearly" ? "default" : "outline"} onClick={() => onChoose?.(plan.id)}>Izaberi {plan.name.toLowerCase()}</Button>
        </div>
      ))}
    </div>
  );
}

export function PricingModal() {
  const { pricingOpen, setPricingOpen, tokens, refresh } = useApp();
  const [busy, setBusy] = useState(false);
  async function choose(plan: "monthly" | "yearly") {
    setBusy(true);
    try {
      const result = await api<{ url?: string; already?: boolean; granted?: number }>("/api/billing/checkout", { method: "POST", body: JSON.stringify({ plan }) });
      if (result.url) {
        window.location.href = result.url;
        return;
      }
      await refresh();
      setPricingOpen(false);
      toast.success(result.already ? "Taj paket je već dodat." : `Dodato ${result.granted} tokena.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Paket nije aktiviran.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={pricingOpen} onOpenChange={setPricingOpen}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl font-medium">Dopunite tokene</DialogTitle>
          <DialogDescription>Trenutno imate {tokens} tokena. U prototipu se paket dodaje jednom, bez kartice.</DialogDescription>
        </DialogHeader>
        <div className={busy ? "pointer-events-none opacity-60" : ""}><PricingPlans onChoose={choose} /></div>
      </DialogContent>
    </Dialog>
  );
}
