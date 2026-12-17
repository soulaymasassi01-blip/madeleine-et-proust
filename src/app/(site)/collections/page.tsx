import { Collections } from "@/views/pages";
import { demo, meta } from "@/server/page";
import { getSite } from "@/server/site";
export const generateMetadata = () => meta("/collections", (s) => ({ titre: "Les collections", texte: undefined }));
export default async function Page() { const site = await getSite(); return <Collections site={site} demo={demo} />; }
