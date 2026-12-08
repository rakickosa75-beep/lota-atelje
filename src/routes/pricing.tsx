import { createFileRoute } from "@tanstack/react-router";
import { PublicHeader } from "@/components/PublicHeader";
import { PricingPlans } from "@/components/Pricing";

export const Route = createFileRoute("/pricing")({
  head: () => ({ meta: [{ title: "Cene — LOTA" }, { name: "description", content: "Mesečni i godišnji paketi tokena za krojačke ateljee." }, { property: "og:title", content: "Cene — LOTA" }, { property: "og:description", content: "Mesečni i godišnji paketi tokena za krojačke ateljee." }] }),
  component: () => {
    const nav = Route.useNavigate();
    return (<div><PublicHeader /><section className="mx-auto max-w-6xl px-5 py-20"><h1 className="mb-3 text-center text-5xl">Cene</h1><p className="mb-12 text-center text-muted-foreground">Tekst košta 2 tokena, slika 8.</p><PricingPlans onChoose={() => nav({ to: "/register" })} /></section></div>);
  },
});
