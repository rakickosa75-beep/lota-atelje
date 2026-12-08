import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { EmptyState, PageTitle } from "@/components/AppShell";
import { api } from "@/lib/api";

export const Route = createFileRoute("/app/stats")({
  head: () => ({ meta: [{ title: "Statistika — LOTA" }, { name: "description", content: "Pregled generisanog sadržaja i potrošnje tokena." }, { property: "og:title", content: "Statistika — LOTA" }, { property: "og:description", content: "Pregled generisanog sadržaja i potrošnje tokena." }] }),
  component: Stats,
});

type StatsData = {
  texts: number;
  images: number;
  spent: number;
  saved: number;
  top: string;
  week: { dan: string; tekstovi: number }[];
  platforms: { name: string; value: number }[];
};
const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"];

function Stats() {
  const [data, setData] = useState<StatsData | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<StatsData>("/api/stats").then(setData).catch((err: Error) => setError(err.message));
  }, []);
  if (error) return <p className="text-sm text-primary">{error}</p>;
  if (!data) return <p className="text-sm text-muted-foreground">Učitavam statistiku…</p>;
  const empty = data.saved === 0;
  const kpis = [["Tekstova", data.texts], ["Slika", data.images], ["Potrošeno tokena", data.spent], ["Najčešća mreža", data.top]];
  return (
    <div>
      <PageTitle title="Statistika" sub="Sve što je sačuvano na ovom nalogu" />
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map(([label, value]) => <div key={label} className="rounded border p-5"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-2 text-3xl font-semibold">{value}</p></div>)}
      </div>
      {empty ? (
        <EmptyState title="Statistika je prazna" text="Kada napravite prve tekstove ili slike, ovde ćete videti potrošnju." cta={<Button asChild><Link to="/app/create/$type" params={{ type: "post" }}>Napravi prvi tekst</Link></Button>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded border p-5 lg:col-span-2"><h3 className="mb-4 text-xl">Radovi po danu</h3>
            <div className="h-64"><ResponsiveContainer><BarChart data={data.week}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="dan" tickLine={false} axisLine={false} fontSize={12} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} width={24} /><Tooltip cursor={{ fill: "var(--muted)" }} /><Bar dataKey="tekstovi" fill="var(--chart-1)" radius={[2, 2, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
          <div className="rounded border p-5"><h3 className="mb-4 text-xl">Po mrežama</h3>
            <div className="h-48"><ResponsiveContainer><PieChart><Pie data={data.platforms} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2}>{data.platforms.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
            <ul className="mt-2 space-y-1 text-sm">{data.platforms.map((p, i) => <li key={p.name} className="flex justify-between"><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: COLORS[i] }} />{p.name}</span>{p.value}</li>)}</ul></div>
        </div>
      )}
    </div>
  );
}
