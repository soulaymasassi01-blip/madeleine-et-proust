import { notFound } from "next/navigation";
import { ArticleVue } from "@/views/pages";
import { demo, meta } from "@/server/page";
import { getSite } from "@/server/site";
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { const { slug } = await params; return meta(`/journal/${slug}`, (s) => { const x = s.articles.find((y) => y.slug === slug); return x ? { titre: x.title, texte: x.excerpt } : null; }); }
export default async function Page({ params }: P) { const site = await getSite(); const { slug } = await params; const x = site.articles.find((y) => y.slug === slug); if (!x || !site.settings.features.journal) notFound(); return <ArticleVue site={site} demo={demo} a={x} />; }
