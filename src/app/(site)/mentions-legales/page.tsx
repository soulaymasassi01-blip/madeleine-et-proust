import { PageTexte } from "@/views/pages";
import { meta } from "@/server/page";
import { getSite } from "@/server/site";
export const generateMetadata = () => meta("/mentions-legales", (s) => ({ titre: "Mentions légales", texte: undefined }));
export default async function Page() { const site = await getSite(); return <PageTexte titre="Mentions légales" texte={site.settings.legal} />; }
