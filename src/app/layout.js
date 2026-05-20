import { Suspense } from 'react';
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "../Navbar";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "Sporthink Analytics",
  description: "Dinamik Beden Kırıklığı ve Transfer Paneli",
};

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body className={`${inter.className} bg-slate-50 min-h-screen flex flex-col`}>
        {/* Navbar tüm sayfalarda en üstte kalacak */}
        <Suspense fallback={null}>
          <Navbar />
        </Suspense>
        
        {/* Sayfa içerikleri (Kırıklık, Öneriler vb.) burada render edilecek */}
        <div className="flex-1">
          {children}
        </div>
      </body>
    </html>
  );
}