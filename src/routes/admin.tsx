import { createFileRoute } from "@tanstack/react-router";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell, PageTitle } from "@/components/AppShell";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ADMIN_REVENUE, ADMIN_USERS, fmt } from "@/lib/mock";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin panel — LOTA" }, { name: "description", content: "Korisnici, prihod i potrošnja tokena." }, { property: "og:title", content: "Admin panel — LOTA" }, { property: "og:description", content: "Korisnici, prihod i potrošnja tokena." }] }),
  component: Admin,
});
function Admin() {
  const kpis = [["Korisnika", "248"], ["Aktivnih", "193"], ["Prihod (dec)", "236.000 RSD"], ["Tokena potrošeno", fmt(48210)]];
  return (
    <AppShell>
      <PageTitle title="Admin panel" sub="Pregled platforme" />
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">{kpis.map(([l, v]) => <div key={l} className="rounded border p-5"><p className="text-xs text-muted-foreground">{l}</p><p className="mt-2 text-2xl font-semibold">{v}</p></div>)}</div>
      <div className="mb-8 rounded border p-5"><h3 className="mb-4 text-xl">Prihod po mesecima (RSD)</h3>
        <div className="h-60"><ResponsiveContainer><AreaChart data={ADMIN_REVENUE}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="mesec" tickLine={false} axisLine={false} fontSize={12} /><YAxis tickLine={false} axisLine={false} fontSize={12} width={60} tickFormatter={(v) => fmt(v)} /><Tooltip formatter={(v: number) => fmt(v) + " RSD"} /><Area dataKey="prihod" stroke="var(--chart-1)" fill="var(--accent)" strokeWidth={2} /></AreaChart></ResponsiveContainer></div></div>
      <h3 className="mb-4 text-xl">Korisnici</h3>
      <div className="overflow-x-auto rounded border">
        <Table><TableHeader><TableRow><TableHead>Ime</TableHead><TableHead>Email</TableHead><TableHead>Paket</TableHead><TableHead className="text-right">Tokeni</TableHead><TableHead>Pridružen</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{ADMIN_USERS.map((u) => (
            <TableRow key={u.email}><TableCell className="font-medium">{u.name}</TableCell><TableCell className="text-muted-foreground">{u.email}</TableCell><TableCell>{u.plan}</TableCell><TableCell className={u.tokens < 50 ? "text-right text-primary" : "text-right"}>{fmt(u.tokens)}</TableCell><TableCell>{u.joined}</TableCell><TableCell>{u.status}</TableCell></TableRow>
          ))}</TableBody></Table>
      </div>
    </AppShell>
  );
}
