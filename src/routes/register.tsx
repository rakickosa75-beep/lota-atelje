import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PublicHeader } from "@/components/PublicHeader";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Registracija — LOTA" }, { name: "description", content: "Napravite besplatan LOTA nalog za vaš atelje." }, { property: "og:title", content: "Registracija — LOTA" }, { property: "og:description", content: "Napravite besplatan LOTA nalog za vaš atelje." }] }),
  component: Register,
});
function Register() {
  const nav = useNavigate();
  return (
    <div><PublicHeader />
      <form onSubmit={(e) => { e.preventDefault(); nav({ to: "/onboarding" }); }} className="mx-auto mt-20 max-w-sm space-y-5 px-5">
        <h1 className="text-5xl">Registracija</h1>
        <p className="text-sm text-muted-foreground">Dobijate 50 besplatnih tokena za početak.</p>
        <div className="space-y-2"><Label htmlFor="n">Ime</Label><Input id="n" placeholder="Mirka Jovanović" /></div>
        <div className="space-y-2"><Label htmlFor="e">Email</Label><Input id="e" type="email" placeholder="mirka@atelje-mirka.rs" /></div>
        <div className="space-y-2"><Label htmlFor="p">Lozinka</Label><Input id="p" type="password" /></div>
        <Button type="submit" className="w-full">Napravi nalog</Button>
        <p className="text-center text-sm text-muted-foreground">Već imate nalog? <Link to="/login" className="text-primary">Prijavite se</Link></p>
      </form>
    </div>
  );
}
