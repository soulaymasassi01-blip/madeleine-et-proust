import { SavoirFaire } from "@/views/pages";
import { demo, meta } from "@/server/page";
import { getSite } from "@/server/site";
export const generateMetadata = () => meta("/savoir-faire", (s) => ({ titre: "L’art du geste", texte: undefined }));
export default async function Page() { const site = await getSite(); return <SavoirFaire site={site} demo={demo} />; }
