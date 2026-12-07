import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PublicHeader } from "@/components/PublicHeader";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Prijava — LOTA" }, { name: "description", content: "Prijavite se na LOTA nalog vašeg ateljea." }, { property: "og:title", content: "Prijava — LOTA" }, { property: "og:description", content: "Prijavite se na LOTA nalog vašeg ateljea." }] }),
  component: Login,
});
function Login() {
  const nav = useNavigate();
  return (
    <div><PublicHeader />
      <form onSubmit={(e) => { e.preventDefault(); nav({ to: "/app" }); }} className="mx-auto mt-20 max-w-sm space-y-5 px-5">
        <h1 className="text-5xl">Prijava</h1>
        <p className="text-sm text-muted-foreground">Demo: bilo koji podaci vas prijavljuju.</p>
        <div className="space-y-2"><Label htmlFor="e">Email</Label><Input id="e" type="email" defaultValue="mirka@atelje-mirka.rs" /></div>
        <div className="space-y-2"><Label htmlFor="p">Lozinka</Label><Input id="p" type="password" defaultValue="demo1234" /></div>
        <Button type="submit" className="w-full">Prijavi se</Button>
        <p className="text-center text-sm text-muted-foreground">Nemate nalog? <Link to="/register" className="text-primary">Registrujte se</Link></p>
      </form>
    </div>
  );
}
