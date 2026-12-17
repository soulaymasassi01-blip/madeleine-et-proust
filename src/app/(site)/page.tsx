import { Accueil } from "@/views/accueil";
import { demo, meta } from "@/server/page";
import { getSite } from "@/server/site";
export const generateMetadata = () => meta("/", (s) => ({ titre: s.settings.seo_title, media: s.media.find((m) => m.id === s.hero.poster_media_id) }));
export default async function Page() { return <Accueil site={await getSite()} demo={demo} />; }
