import type { MetadataRoute } from "next";
import { abs, demo } from "@/server/page";
import { getSite } from "@/server/site";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (demo) return []; const s = await getSite(); const f = s.settings.features;
  return ["/", "/creations", "/collections", "/la-maison", "/la-cheffe", "/savoir-faire", "/boutique", "/contact", ...(f.journal ? ["/journal"] : []), ...(f.events ? ["/evenements"] : []), ...s.categories.map((c) => `/categories/${c.slug}`), ...s.collections.map((c) => `/collections/${c.slug}`), ...(f.journal ? s.articles.map((a) => `/journal/${a.slug}`) : [])].map((u) => ({ url: abs(u) }) as MetadataRoute.Sitemap[number]).concat(s.products.map((p) => ({ url: abs(`/creations/${p.slug}`), lastModified: p.updated_at || undefined })));
}
