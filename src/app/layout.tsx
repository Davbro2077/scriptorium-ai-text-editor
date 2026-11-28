import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Scriptorium AI — Редакторская студия на базе Gemini 3.1 Flash Lite",
  description:
    "Интеллектуальная корректура, составление плана по содержанию, извлечение тезисов и умное разделение документации, литературы и лекций на файлы.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="min-h-screen bg-[#FAF7F2] text-[#1C1B18] antialiased selection:bg-[#CCFBF1] selection:text-[#0F766E]">
        {children}
      </body>
    </html>
  );
}
