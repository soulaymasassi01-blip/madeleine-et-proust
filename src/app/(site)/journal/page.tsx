import { Journal } from "@/views/pages";
import { demo, meta } from "@/server/page";
import { getSite } from "@/server/site";
import { notFound } from "next/navigation";
export const generateMetadata = () => meta("/journal", (s) => ({ titre: "Le journal de la maison", texte: undefined }));
export default async function Page() { const site = await getSite(); if (!site.settings.features.journal) notFound(); return <Journal site={site} demo={demo} />; }
