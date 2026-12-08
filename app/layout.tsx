import "./globals.css";
import { Archivo } from "next/font/google";
const font = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font" });
export const metadata = { title: "MergeSafe", description: "Merge duplicates. Keep different things apart." };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={font.variable}><body>{children}</body></html>;
}
