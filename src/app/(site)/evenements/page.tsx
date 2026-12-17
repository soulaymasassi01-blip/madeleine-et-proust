import { Evenements } from "@/views/pages";
import { demo, meta } from "@/server/page";
import { getSite } from "@/server/site";
import { notFound } from "next/navigation";
export const generateMetadata = () => meta("/evenements", (s) => ({ titre: "Événements", texte: undefined }));
export default async function Page() { const site = await getSite(); if (!site.settings.features.events) notFound(); return <Evenements site={site} demo={demo} />; }
