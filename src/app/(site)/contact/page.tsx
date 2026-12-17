import { Contact } from "@/views/pages";
import { demo, meta } from "@/server/page";
import { getSite } from "@/server/site";
export const generateMetadata = () => meta("/contact", (s) => ({ titre: "Contact", texte: undefined }));
export default async function Page() { const site = await getSite(); return <Contact site={site} demo={demo} />; }
