import { Connexion } from "@/admin/connexion";
import { DEMO } from "@/server/env";
export default async function Page({ searchParams }: { searchParams: Promise<{ lien?: string }> }) { return <Connexion demo={DEMO} expire={(await searchParams).lien === "expire"} />; }
