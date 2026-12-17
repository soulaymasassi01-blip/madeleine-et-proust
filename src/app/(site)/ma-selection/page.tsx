import { Selection } from "@/views/pages";
import { demo, meta } from "@/server/page";
import { getSite } from "@/server/site";
import { notFound } from "next/navigation";
export const generateMetadata = () => meta("/ma-selection", (s) => ({ titre: "Ma sélection gourmande", texte: undefined }));
export default async function Page() { const site = await getSite(); if (!site.settings.features.selection) notFound(); return <Selection site={site} demo={demo} />; }
