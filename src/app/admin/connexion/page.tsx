import { Connexion } from "@/admin/connexion";
import { DEMO } from "@/server/env";
export default async function Page({ searchParams }: { searchParams: Promise<{ lien?: string }> }) { const l = (await searchParams).lien; return <Connexion demo={DEMO} expire={l === "expire"} pret={l === "ok"} />; }
