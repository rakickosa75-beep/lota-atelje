import { TEXT_TOKEN_COST } from "./tokens";

export type ContentType = "post" | "opis" | "caption" | "hashtag";
export type Platform = "Instagram" | "Facebook" | "TikTok";
export type HistoryItem = { id: string; type: ContentType; platform: Platform; input: string; text: string; date: string };

export const TOKEN_COST = TEXT_TOKEN_COST;

export const FEATURES: Record<ContentType, { title: string; desc: string; placeholder: string }> = {
  post: { title: "Kreiraj objavu", desc: "Tekst za objavu na društvenim mrežama", placeholder: "npr. Novi lanen sako za leto, ručno šiven" },
  opis: { title: "Opis proizvoda", desc: "Prodajni opis za web shop ili katalog", placeholder: "npr. Svilena haljina po meri, smaragdno zelena" },
  caption: { title: "Instagram opis", desc: "Kratak, upečatljiv caption", placeholder: "npr. Proba venčanog odela u ateljeu" },
  hashtag: { title: "Hešteg", desc: "Relevantni heštegovi za doseg", placeholder: "npr. muško odelo po meri, Beograd" },
};

export function generateMock(type: ContentType, platform: Platform, input: string): string {
  const t = input.trim() || "unikatni lanen sako";
  const tag = platform === "TikTok" ? "\n\n🎥 Pogledajte ceo proces šivenja u videu!" : platform === "Facebook" ? "\n\nPozovite nas ili svratite u atelje — Dorćol, Beograd." : "\n\n📍 Atelje Mirka, Beograd · Link u biografiji";
  switch (type) {
    case "post":
      return `Svaki komad priča svoju priču. ✂️\n\n${cap(t)} — ručno šiven u našem ateljeu u Beogradu, od prvog merenja do poslednjeg boda. Biramo samo prirodne materijale i krojimo isključivo po vašim merama, jer savršen kroj ne postoji u konfekciji.\n\nZakažite probu i otkrijte kako izgleda odeća napravljena samo za vas.${tag}`;
    case "opis":
      return `${cap(t)}\n\nUnikatni komad izrađen ručno u našem beogradskom ateljeu. Krojen isključivo po meri kupca, sa pažnjom posvećenom svakom šavu.\n\n• Materijal: 100% prirodno vlakno, evropsko poreklo\n• Izrada: 3–4 nedelje, uključene dve probe\n• Održavanje: hemijsko čišćenje ili ručno pranje na 30°C\n\nSvaki komad je jedinstven — nijedan neće biti isti kao vaš.`;
    case "caption":
      return `Kada se mera i strast spoje. 🖤\n${cap(t)}, šiven samo za jednu osobu.\n\nKoji detalj biste vi izabrali? 👇${tag}`;
    case "hashtag":
      return `#atelje #pomeri #ručnaizrada #krojač #beograd #slowfashion #unikat #odećapomeri #madeinserbia #šivenje #modnidizajn #tailormade #bespoke #lokalnidizajn #srbija`;
  }
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const MOCK_HISTORY: HistoryItem[] = [
  { id: "h1", type: "post", platform: "Instagram", input: "lanen sako za leto", text: generateMock("post", "Instagram", "unikatni lanen sako za leto"), date: "05.12.2026." },
  { id: "h2", type: "opis", platform: "Facebook", input: "svilena haljina", text: generateMock("opis", "Facebook", "svilena večernja haljina, smaragdno zelena"), date: "03.12.2026." },
  { id: "h3", type: "caption", platform: "Instagram", input: "venčano odelo", text: generateMock("caption", "Instagram", "venčano odelo od italijanske vune"), date: "01.12.2026." },
  { id: "h4", type: "hashtag", platform: "TikTok", input: "muški kaput", text: generateMock("hashtag", "TikTok", "muški kaput"), date: "28.11.2026." },
  { id: "h5", type: "post", platform: "TikTok", input: "proces krojenja", text: generateMock("post", "TikTok", "proces krojenja vunenog kaputa"), date: "24.11.2026." },
];

export const STATS_WEEK = [
  { dan: "Pon", tekstovi: 4, tokeni: 40 }, { dan: "Uto", tekstovi: 6, tokeni: 60 }, { dan: "Sre", tekstovi: 3, tokeni: 30 },
  { dan: "Čet", tekstovi: 8, tokeni: 80 }, { dan: "Pet", tekstovi: 5, tokeni: 50 }, { dan: "Sub", tekstovi: 2, tokeni: 20 }, { dan: "Ned", tekstovi: 1, tokeni: 10 },
];
export const STATS_PLATFORM = [{ name: "Instagram", value: 18 }, { name: "Facebook", value: 7 }, { name: "TikTok", value: 4 }];

export const PLANS = [
  { name: "Start", monthly: 990, tokens: 300, features: ["300 tokena mesečno", "Sve vrste sadržaja", "Istorija 30 dana"] },
  { name: "Atelje", monthly: 2490, tokens: 1000, featured: true, features: ["1.000 tokena mesečno", "Sve vrste sadržaja", "Neograničena istorija", "Statistika"] },
  { name: "Studio", monthly: 4990, tokens: 2500, features: ["2.500 tokena mesečno", "Više korisnika", "Prioritetna podrška", "Napredna statistika"] },
];
export const yearlyPrice = (m: number) => Math.round(m * 10);
export const fmt = (n: number) => n.toLocaleString("sr-RS");

export const ADMIN_USERS = [
  { name: "Mirka Jovanović", email: "mirka@atelje-mirka.rs", plan: "Atelje", tokens: 380, joined: "12.09.2026.", status: "Aktivan" },
  { name: "Dragan Petrović", email: "dragan@krojac-petrovic.rs", plan: "Studio", tokens: 1840, joined: "03.08.2026.", status: "Aktivan" },
  { name: "Jelena Marković", email: "jelena@haljine-jm.rs", plan: "Start", tokens: 45, joined: "21.10.2026.", status: "Aktivan" },
  { name: "Nikola Ilić", email: "nikola@bespoke-ns.rs", plan: "Atelje", tokens: 720, joined: "14.07.2026.", status: "Pauziran" },
  { name: "Ana Stojanović", email: "ana@unikat-ana.rs", plan: "Start", tokens: 0, joined: "30.11.2026.", status: "Probni" },
  { name: "Milan Đorđević", email: "milan@odela-dj.rs", plan: "Studio", tokens: 2210, joined: "02.06.2026.", status: "Aktivan" },
];
export const ADMIN_REVENUE = [
  { mesec: "Jul", prihod: 84000 }, { mesec: "Avg", prihod: 112000 }, { mesec: "Sep", prihod: 138000 },
  { mesec: "Okt", prihod: 165000 }, { mesec: "Nov", prihod: 201000 }, { mesec: "Dec", prihod: 236000 },
];
