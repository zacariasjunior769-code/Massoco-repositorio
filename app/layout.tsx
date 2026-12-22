import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Massoco · Comunicação, cultura e sociedade",
  description: "De raízes moçambicanas, a Massoco reúne crónicas, ensaios e artigos de opinião de diferentes países.",
  robots: { index: false, follow: false },
  icons: { icon: "/favicon.svg" }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-PT"><body>{children}</body></html>;
}
