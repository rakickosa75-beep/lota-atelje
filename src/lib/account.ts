export type PublicUser = {
  id: string;
  email: string;
  fullName: string;
  role: "user" | "admin";
  tokenBalance: number;
  onboardingCompleted: boolean;
  studioName: string;
  city: string;
  impersonating: boolean;
};

export type HistoryItem = {
  id: string;
  kind: "text" | "image";
  label: string;
  platform: string;
  input: string;
  text: string;
  date: string;
  imageUrl: string | null;
  tokens: number;
};
