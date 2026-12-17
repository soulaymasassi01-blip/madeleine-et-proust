import { redirect } from "next/navigation";
import { AdminNext } from "@/admin/next";
import { chargerAdmin } from "@/server/actions";
export default async function Page({ params }: { params: Promise<{ ecran?: string[] }> }) { const i = await chargerAdmin(); if (!i) redirect("/admin/connexion"); return <AdminNext initial={i} chemin={(await params).ecran ?? []} />; }
