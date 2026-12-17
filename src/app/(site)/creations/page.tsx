import { Creations } from "@/views/pages";
import { demo, meta } from "@/server/page";
import { getSite } from "@/server/site";
export const generateMetadata = () => meta("/creations", (s) => ({ titre: "Nos créations", texte: undefined }));
export default async function Page() { const site = await getSite(); return <Creations site={site} demo={demo} />; }
