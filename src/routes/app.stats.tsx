import { createFileRoute, Link } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { EmptyState, PageTitle } from "@/components/AppShell";
import { useApp } from "@/lib/store";
import { STATS_PLATFORM, STATS_WEEK } from "@/lib/mock";

export const Route = createFileRoute("/app/stats")({
  head: () => ({ meta: [{ title: "Statistika — LOTA" }, { name: "description", content: "Pregled generisanog sadržaja i potrošnje tokena." }, { property: "og:title", content: "Statistika — LOTA" }, { property: "og:description", content: "Pregled generisanog sadržaja i potrošnje tokena." }] }),
  component: Stats,
});
const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"];
function Stats() {
  const { demo } = useApp();
  const empty = demo === "empty";
  const kpis = [["Generisano tekstova", empty ? 0 : 29], ["Potrošeno tokena", empty ? 0 : 290], ["Sačuvano", empty ? 0 : 21], ["Najčešća mreža", empty ? "—" : "Instagram"]];
  return (
    <div>
      <PageTitle title="Statistika" sub="Poslednjih 7 dana" />
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map(([l, v]) => <div key={l} className="rounded border p-5"><p className="text-xs text-muted-foreground">{l}</p><p className="mt-2 text-3xl font-semibold">{v}</p></div>)}
      </div>
      {empty ? (
        <EmptyState title="Statistika je prazna" text="Kada napravite prve tekstove, ovde ćete videti koliko sadržaja pravite i za koje mreže." cta={<Button asChild><Link to="/app/create/$type" params={{ type: "post" }}>Napravi prvi tekst</Link></Button>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded border p-5 lg:col-span-2"><h3 className="mb-4 text-xl">Tekstovi po danu</h3>
            <div className="h-64"><ResponsiveContainer><BarChart data={STATS_WEEK}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="dan" tickLine={false} axisLine={false} fontSize={12} /><YAxis tickLine={false} axisLine={false} fontSize={12} width={24} /><Tooltip cursor={{ fill: "var(--muted)" }} /><Bar dataKey="tekstovi" fill="var(--chart-1)" radius={[2, 2, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
          <div className="rounded border p-5"><h3 className="mb-4 text-xl">Po mrežama</h3>
            <div className="h-48"><ResponsiveContainer><PieChart><Pie data={STATS_PLATFORM} dataKey="value" innerRadius={45} outerRadius={75} paddingAngle={2}>{STATS_PLATFORM.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
            <ul className="mt-2 space-y-1 text-sm">{STATS_PLATFORM.map((p, i) => <li key={p.name} className="flex justify-between"><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: COLORS[i] }} />{p.name}</span>{p.value}</li>)}</ul></div>
        </div>
      )}
    </div>
  );
}
