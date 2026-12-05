import type { Metadata } from "next";
import { Nunito } from 'next/font/google';
import "./globals.css";
import LayoutWrapper from "@/app/components/LayoutWrapper";
import { LanguageProvider } from "@/contexts/LanguageContext";

const nunito = Nunito({ subsets: ['latin'], weight: ['400', '700'] });

export const metadata: Metadata = {
  title: "Tsema — Let Her Be Heard",
  description: "Let her be heard — protection, safe shelter, emergency SOS, and confidential support.",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={nunito.className}>
      <body className={nunito.className}>
        <LanguageProvider>
          <LayoutWrapper>{children}</LayoutWrapper>
        </LanguageProvider>
      </body>
    </html>
  );
}