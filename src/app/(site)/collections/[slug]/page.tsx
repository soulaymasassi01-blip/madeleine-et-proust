import { notFound } from "next/navigation";
import { CollectionVue } from "@/views/pages";
import { demo, meta } from "@/server/page";
import { getSite } from "@/server/site";
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { const { slug } = await params; return meta(`/collections/${slug}`, (s) => { const x = s.collections.find((y) => y.slug === slug); return x ? { titre: x.name, texte: x.intro } : null; }); }
export default async function Page({ params }: P) { const site = await getSite(); const { slug } = await params; const x = site.collections.find((y) => y.slug === slug); if (!x) notFound(); return <CollectionVue site={site} demo={demo} c={x} />; }
