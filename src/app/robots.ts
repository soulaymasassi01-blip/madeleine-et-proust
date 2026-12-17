import type { MetadataRoute } from "next";
import { abs, demo } from "@/server/page";
/** Démonstration : l'exploration reste permise pour que « noindex » soit lu ; aucune page n'est indexable. */
export default function robots(): MetadataRoute.Robots { return demo ? { rules: { userAgent: "*", disallow: "/admin" } } : { rules: { userAgent: "*", disallow: ["/admin", "/api", "/auth", "/ma-selection"] }, sitemap: abs("/sitemap.xml") }; }
