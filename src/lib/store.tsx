import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "./api";
import type { HistoryItem, PublicUser } from "./account";

type Ctx = {
  user: PublicUser | null;
  ready: boolean;
  error: string;
  tokens: number;
  history: HistoryItem[];
  refresh: () => Promise<void>;
  pricingOpen: boolean;
  setPricingOpen: (open: boolean) => void;
};
const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [pricingOpen, setPricingOpen] = useState(false);

  async function refresh() {
    try {
      const data = await api<{ user: PublicUser | null; history: HistoryItem[] }>("/api/me");
      setUser(data.user);
      setHistory(data.history);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Podaci nisu učitani.");
    } finally {
      setReady(true);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <AppCtx.Provider value={{ user, ready, error, tokens: user?.tokenBalance ?? 0, history, refresh, pricingOpen, setPricingOpen }}>
      {children}
    </AppCtx.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp outside provider");
  return ctx;
}
