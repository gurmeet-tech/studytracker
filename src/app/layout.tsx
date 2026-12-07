import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Sora } from "next/font/google";
import "./globals.css";
import { AmbientCanvas } from "@/components/AmbientCanvas";
import { AppNav } from "@/components/AppNav";
import { AppFooter } from "@/components/AppFooter";
import { FloatingStudyBar } from "@/components/FloatingStudyBar";
import { readWorkspace } from "@/lib/server";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
  weight: ["400", "500", "600"],
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tracko",
  description:
    "Track your Class 12 syllabus, daily tasks, focus sessions, exams, notes and study progress.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let name = "";
  try {
    const db = await readWorkspace();
    name = db.profile.name;
  } catch {
    // A storage failure must not take down navigation.
  }

  return (
    <html lang="en" className={`${inter.variable} ${sora.variable} ${jetbrains.variable}`}>
      <body>
        <AmbientCanvas />
        <div className="nav-fade" aria-hidden="true" />
        <AppNav name={name} />
        {children}
        <AppFooter />
        <FloatingStudyBar />
      </body>
    </html>
  );
}
