import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { MOCK_HISTORY, type HistoryItem } from "./mock";

type Demo = "filled" | "empty";
type Ctx = {
  demo: Demo; setDemo: (d: Demo) => void;
  tokens: number; spend: (n: number) => void; addTokens: (n: number) => void;
  history: HistoryItem[]; addItem: (i: HistoryItem) => void;
  pricingOpen: boolean; setPricingOpen: (b: boolean) => void;
};
const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [demo, setDemoState] = useState<Demo>("filled");
  const [tokens, setTokens] = useState(380);
  const [history, setHistory] = useState<HistoryItem[]>(MOCK_HISTORY);
  const [pricingOpen, setPricingOpen] = useState(false);

  useEffect(() => {
    const d = localStorage.getItem("lota-demo");
    if (d === "empty") apply("empty");
  }, []);

  function apply(d: Demo) {
    setDemoState(d);
    setTokens(d === "filled" ? 380 : 30);
    setHistory(d === "filled" ? MOCK_HISTORY : []);
  }
  const setDemo = (d: Demo) => { localStorage.setItem("lota-demo", d); apply(d); };

  return (
    <AppCtx.Provider value={{
      demo, setDemo, tokens,
      spend: (n) => setTokens((t) => Math.max(0, t - n)),
      addTokens: (n) => setTokens((t) => t + n),
      history, addItem: (i) => setHistory((h) => [i, ...h]),
      pricingOpen, setPricingOpen,
    }}>{children}</AppCtx.Provider>
  );
}
export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside provider");
  return c;
}
