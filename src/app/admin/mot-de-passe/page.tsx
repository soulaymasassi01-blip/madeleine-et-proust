import { MotDePasse } from "@/admin/connexion";
export default async function Page({ searchParams }: { searchParams: Promise<{ userId?: string; secret?: string }> }) { const q = await searchParams; return <MotDePasse userId={q.userId ?? ""} secret={q.secret ?? ""} />; }
