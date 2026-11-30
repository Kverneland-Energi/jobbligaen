import type { Metadata } from "next";
import { Fraunces, Geist } from "next/font/google";
import { FairyLights, FestiveBackground } from "@/components/festive-background";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], weight: ["600", "800"] });

export const metadata: Metadata = {
  title: { default: "Jobbligaen", template: "%s · Jobbligaen" },
  description: "Lunsjkonkurransen til julekalenderen.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nb">
      <body className={`${geist.variable} ${fraunces.variable} font-sans antialiased`}>
        <FestiveBackground />
        <FairyLights />
        {children}
      </body>
    </html>
  );
}
