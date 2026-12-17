import { Boutique } from "@/views/pages";
import { demo, meta } from "@/server/page";
import { getSite } from "@/server/site";
export const generateMetadata = () => meta("/boutique", (s) => ({ titre: "Nous retrouver", texte: s.store?.address }));
export default async function Page() { const site = await getSite(); return <Boutique site={site} demo={demo} />; }
