import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell, PageTitle } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getCurrentUser } from "@/lib/session";
import { ApiError, api } from "@/lib/api";

export const Route = createFileRoute("/admin")({
  beforeLoad: async () => {
    const user = await getCurrentUser();
    if (!user) throw redirect({ to: "/login" });
    if (user.role !== "admin") throw notFound();
  },
  head: () => ({ meta: [{ title: "Admin panel — LOTA" }, { name: "description", content: "Korisnici, prihod i potrošnja tokena." }, { property: "og:title", content: "Admin panel — LOTA" }, { property: "og:description", content: "Korisnici, prihod i potrošnja tokena." }] }),
  component: Admin,
});

type Row = { id: string; name: string; email: string; role: string; tokens: number; joined: string; status: string };
type Overview = { users: number; active: number; revenueCents: number; spent: number; list: Row[] };

function Admin() {
  const [data, setData] = useState<Overview | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      setData(await api<Overview>("/api/admin/overview"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin podaci nisu učitani.");
    }
  }
  useEffect(() => { void load(); }, []);

  async function tokens(userId: string, delta: number) {
    try {
      await api("/api/admin/tokens", { method: "POST", body: JSON.stringify({ userId, delta, note: "ručna izmena" }) });
      toast.success("Tokeni su izmenjeni");
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Izmena nije uspela.");
    }
  }
  async function impersonate(userId: string) {
    try {
      await api("/api/admin/impersonate", { method: "POST", body: JSON.stringify({ userId }) });
      window.location.href = "/app";
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Ulazak u nalog nije uspeo.");
    }
  }

  const rows = (data?.list ?? []).filter((row) => `${row.name} ${row.email}`.toLowerCase().includes(query.trim().toLowerCase()));
  const kpis = data ? [["Korisnika", data.users], ["Aktivnih", data.active], ["Uplate (centi)", data.revenueCents], ["Tokena potrošeno", data.spent]] : [];

  return (
    <AppShell>
      <PageTitle title="Admin panel" sub="Pregled naloga na ovom računaru" />
      {error && <p className="mb-4 text-sm text-primary">{error}</p>}
      {!data && !error && <p className="text-sm text-muted-foreground">Učitavam korisnike…</p>}
      {data && rows.length === 0 && <p className="mb-4 text-sm text-muted-foreground">Nema korisnika za tu pretragu.</p>}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">{kpis.map(([label, value]) => <div key={label} className="rounded border p-5"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></div>)}</div>
      <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Pretraga po imenu ili emailu" className="mb-4 max-w-sm" />
      <div className="overflow-x-auto rounded border">
        <Table>
          <TableHeader><TableRow><TableHead>Ime</TableHead><TableHead>Email</TableHead><TableHead>Uloga</TableHead><TableHead className="text-right">Tokeni</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow></TableHeader>
          <TableBody>{rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="font-medium">{row.name}</TableCell>
              <TableCell className="text-muted-foreground">{row.email}</TableCell>
              <TableCell>{row.role}</TableCell>
              <TableCell className="text-right">{row.tokens}</TableCell>
              <TableCell>{row.status}</TableCell>
              <TableCell className="space-x-2 whitespace-nowrap">
                <Button size="sm" variant="outline" onClick={() => tokens(row.id, 10)}>+10</Button>
                {row.role !== "admin" && <Button size="sm" variant="outline" onClick={() => impersonate(row.id)}>Uđi</Button>}
              </TableCell>
            </TableRow>
          ))}</TableBody>
        </Table>
      </div>
    </AppShell>
  );
}
