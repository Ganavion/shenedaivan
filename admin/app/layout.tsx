import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "Backoffice Shenedaivan",
  description: "Area privata per la gestione del vocabolario e dei materiali Shenedaivan.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="it"><body>{children}</body></html>;
}
