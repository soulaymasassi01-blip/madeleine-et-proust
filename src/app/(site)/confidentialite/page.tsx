import { PageTexte } from "@/views/pages";
import { meta } from "@/server/page";
import { getSite } from "@/server/site";
export const generateMetadata = () => meta("/confidentialite", (s) => ({ titre: "Confidentialité", texte: undefined }));
export default async function Page() { const site = await getSite(); return <PageTexte titre="Confidentialité" texte={site.settings.privacy} />; }
