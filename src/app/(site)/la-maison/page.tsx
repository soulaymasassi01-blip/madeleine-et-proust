import { Maison } from "@/views/pages";
import { demo, meta } from "@/server/page";
import { getSite } from "@/server/site";
export const generateMetadata = () => meta("/la-maison", (s) => ({ titre: "La maison", texte: s.settings.house_intro }));
export default async function Page() { const site = await getSite(); return <Maison site={site} demo={demo} />; }
