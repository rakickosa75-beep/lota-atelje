import { Link, Outlet } from "@tanstack/react-router";
import { useState } from "react";
import { BarChart3, Clock, Coins, LayoutDashboard, LogOut, Menu, PenLine, Settings, Shield } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useApp } from "@/lib/store";
import { api } from "@/lib/api";
import { PricingModal } from "./Pricing";

const NAV = [
  { to: "/app", label: "Početna", icon: LayoutDashboard, exact: true },
  { to: "/app/create/$type", label: "Kreiraj", icon: PenLine },
  { to: "/app/history", label: "Istorija", icon: Clock },
  { to: "/app/stats", label: "Statistika", icon: BarChart3 },
  { to: "/app/settings", label: "Podešavanja", icon: Settings },
  { to: "/admin", label: "Admin", icon: Shield },
] as const;

function NavList({ onNav }: { onNav?: () => void }) {
  const { tokens, setPricingOpen, user } = useApp();
  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }
  const items = NAV.filter((item) => item.to !== "/admin" || user?.role === "admin");
  return (
    <div className="flex h-full flex-col bg-sidebar p-5 text-sidebar-foreground">
      <Link to="/" className="mb-10 font-display text-2xl font-semibold tracking-[0.2em] text-sidebar-accent-foreground">LOTA<span className="text-primary">.</span></Link>
      <nav className="flex-1 space-y-1">
        {items.map((n) => (
          <Link key={n.to} to={n.to} params={{ type: "post" }} onClick={onNav} activeOptions={{ exact: "exact" in n }}
            className="flex items-center gap-3 rounded px-3 py-2.5 text-sm transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            activeProps={{ className: "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary" }}>
            <n.icon className="h-4 w-4" />{n.label}
          </Link>
        ))}
      </nav>
      <button onClick={() => { setPricingOpen(true); onNav?.(); }} className="mb-3 rounded border border-sidebar-border p-3 text-left hover:bg-sidebar-accent">
        <p className="text-xs uppercase tracking-wider">Tokeni</p>
        <p className="text-xl font-semibold text-sidebar-accent-foreground">{tokens}</p>
        <p className="text-xs text-primary">Dopuni →</p>
      </button>
      <button onClick={() => { void logout(); }} className="flex items-center gap-3 px-3 py-2 text-sm hover:text-sidebar-accent-foreground"><LogOut className="h-4 w-4" />Odjava</button>
    </div>
  );
}

export function AppShell({ children }: { children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { tokens, setPricingOpen, user, refresh } = useApp();
  async function stopImpersonation() {
    await api("/api/admin/impersonate/stop", { method: "POST" });
    await refresh();
    window.location.href = "/admin";
  }
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 md:block"><NavList /></aside>
      <div className="flex min-w-0 flex-1 flex-col">
        {user?.impersonating && <button onClick={stopImpersonation} className="bg-primary px-4 py-2 text-left text-sm text-primary-foreground">Gledate tuđi nalog. Kliknite da se vratite na admin.</button>}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background px-4 md:hidden">
          <button onClick={() => setOpen(true)} aria-label="Meni"><Menu className="h-5 w-5" /></button>
          <Link to="/app" className="font-display text-xl font-semibold tracking-[0.2em]">LOTA<span className="text-primary">.</span></Link>
          <button onClick={() => setPricingOpen(true)} className="flex items-center gap-1 text-sm font-medium"><Coins className="h-4 w-4 text-primary" />{tokens}</button>
        </header>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent side="left" className="w-64 border-0 p-0"><SheetTitle className="sr-only">Navigacija</SheetTitle><NavList onNav={() => setOpen(false)} /></SheetContent>
        </Sheet>
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 pb-24 md:px-10 md:py-12 md:pb-12">{children ?? <Outlet />}</main>
        <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background md:hidden">
          {NAV.filter((n) => n.to !== "/admin" || user?.role === "admin").slice(0, 5).map((n) => (
            <Link key={n.to} to={n.to} params={{ type: "post" }} activeOptions={{ exact: "exact" in n }} className="flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground" activeProps={{ className: "text-primary" }}>
              <n.icon className="h-5 w-5" />{n.label}
            </Link>
          ))}
        </nav>
      </div>
      <PricingModal />
    </div>
  );
}

export function PageTitle({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-4xl md:text-5xl">{title}</h1>{sub && <p className="mt-2 text-muted-foreground">{sub}</p>}</div>
      {action}
    </div>
  );
}

export function EmptyState({ title, text, cta }: { title: string; text: string; cta: React.ReactNode }) {
  return (
    <div className="rounded border border-dashed p-12 text-center">
      <h3 className="text-2xl">{title}</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{text}</p>
      <div className="mt-6">{cta}</div>
    </div>
  );
}
