import type { Metadata } from "next";
import "@/styles/admin.css";
export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };
export default function L({ children }: { children: React.ReactNode }) { return children; }
