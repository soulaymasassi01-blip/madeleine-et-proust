import { Cheffe } from "@/views/pages";
import { abs, demo, JsonLd, meta } from "@/server/page";
import { getSite } from "@/server/site";
export const generateMetadata = () => meta("/la-cheffe", (s) => ({ titre: `${s.chef.name}, cheffe pâtissière`, texte: s.chef.intro, media: s.media.find((m) => m.id === s.chef.portrait_media_id) }));
export default async function Page() { const site = await getSite(); const c = site.chef; return <><JsonLd data={{ "@type": "Person", name: c.name, jobTitle: c.role, url: abs("/la-cheffe"), sameAs: [c.instagram_url].filter(Boolean) }} /><Cheffe site={site} demo={demo} /></>; }
