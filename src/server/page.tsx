import "server-only";
import type { Metadata } from "next";
import { DEMO, SITE_URL } from "./env";
import { getSite } from "./site";
import type { Site } from "@/domain/logic";
import type { Media } from "@/domain/types";
export const demo = DEMO;
export async function meta(chemin: string, f: (s: Site) => { titre: string; texte?: string; media?: Media | null } | null): Promise<Metadata> {
  const s = await getSite(); const m = f(s); if (!m) return {}; const title = chemin === "/" ? s.settings.seo_title || m.titre : `${m.titre} | ${s.settings.site_name}`; const description = (m.texte || s.settings.seo_description).slice(0, 300);
  const icone = s.media.find((x) => x.id === s.settings.favicon_media_id)?.url; const image = m.media?.kind === "image" ? m.media.url : undefined;
  return { title: DEMO ? `${title} (démonstration)` : title, description, keywords: s.settings.seo_keywords, alternates: { canonical: chemin }, icons: icone ? { icon: icone } : undefined, openGraph: { title, description, url: chemin, locale: "fr_TN", type: "website", siteName: s.settings.site_name, ...(image ? { images: [image] } : {}) } };
}
/** Données structurées. « < » est échappé : un texte saisi dans l'administration ne peut pas fermer la balise. */
export const JsonLd = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />;
export const abs = (p: string) => (p.startsWith("http") ? p : `${SITE_URL}${p}`);
export const ariane = (l: [string, string][]) => ({ "@type": "BreadcrumbList", itemListElement: [["Accueil", "/"], ...l].map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(p) })) });
