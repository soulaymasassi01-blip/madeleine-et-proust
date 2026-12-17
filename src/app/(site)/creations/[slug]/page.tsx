import { notFound } from "next/navigation";
import { Fiche } from "@/views/pages";
import { abs, ariane, demo, JsonLd, meta } from "@/server/page";
import { getSite } from "@/server/site";
import { lowestPrice, type Site } from "@/domain/logic";
type P = { params: Promise<{ slug: string }> };
const trouver = (s: Site, slug: string) => s.products.find((p) => p.slug === slug);
export async function generateMetadata({ params }: P) { const { slug } = await params; return meta(`/creations/${slug}`, (s) => { const p = trouver(s, slug); return p ? { titre: p.name, texte: p.description || p.tagline, media: s.media.find((m) => m.id === p.image_ids[0]) } : null; }); }
export default async function Page({ params }: P) {
  const site = await getSite(); const p = trouver(site, (await params).slug); if (!p) notFound();
  const prix = lowestPrice(p); const images = site.media.filter((m) => p.image_ids.includes(m.id)).map((m) => abs(m.url)); const dispo = { available: "InStock", preorder: "PreOrder", unavailable: "OutOfStock" }[p.availability as string];
  return <><JsonLd data={{ "@graph": [ariane([["Nos créations", "/creations"], [p.name, `/creations/${p.slug}`]]), { "@type": "Product", name: p.name, description: p.description, url: abs(`/creations/${p.slug}`), brand: { "@type": "Brand", name: site.settings.site_name }, ...(images.length ? { image: images } : {}),
    ...(prix != null && dispo ? { offers: { "@type": "Offer", price: (prix / 1000).toFixed(3), priceCurrency: "TND", availability: `https://schema.org/${dispo}` } } : {}) }] }} /><Fiche site={site} p={p} demo={demo} /></>;
}
