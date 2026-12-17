import type { Metadata, Viewport } from "next";
import "@/styles/polices.css";
import "@/styles/site.css";
import { DEMO, SITE_URL } from "@/server/env";
export const metadata: Metadata = { metadataBase: new URL(SITE_URL), ...(DEMO ? { robots: { index: false, follow: false } } : {}) };
export const viewport: Viewport = { themeColor: "#fef0de", viewportFit: "cover" };
export default function Racine({ children }: { children: React.ReactNode }) { return <html lang="fr"><body style={{ margin: 0 }}>{children}</body></html>; }
