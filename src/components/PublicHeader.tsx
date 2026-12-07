import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Logo />
        <nav className="flex items-center gap-1 sm:gap-4 text-sm">
          <Link to="/pricing" className="hidden sm:inline px-2 text-muted-foreground hover:text-foreground" activeProps={{ className: "text-primary" }}>Cene</Link>
          <Link to="/login" className="px-2 text-muted-foreground hover:text-foreground" activeProps={{ className: "text-primary" }}>Prijava</Link>
          <Button asChild size="sm"><Link to="/register">Registracija</Link></Button>
        </nav>
      </div>
    </header>
  );
}
