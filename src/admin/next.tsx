"use client";
import { useRouter } from "next/navigation";
import type { AdminApi, Session } from "@/domain/admin-api";
import type { Database } from "@/domain/types";
import * as A from "@/server/actions";
import { AdminApp } from "./app";
const api: AdminApi = {
  charger: async () => { const r = await A.chargerAdmin(); if (!r) { location.href = "/admin/connexion"; throw new Error("Session expirée"); } return r; },
  enregistrer: (t, r) => A.enregistrer(t, r), enregistrerLot: (t, r, m) => A.enregistrerLot(t, r, m), supprimer: A.supprimer, inviter: A.inviter, deconnecter: (p) => A.seDeconnecter(p),
  deposer: async (f) => {
    const p = await A.preparerDepot(f.type, f.size); if (!p.ok) return p;
    if (p.data.put.startsWith("/")) { const r = await fetch(p.data.put, { method: "PUT", body: f, headers: { "content-type": f.type } }); return r.ok ? { ok: true, data: p.data.url } : { ok: false, erreurs: { _: (await r.text()).slice(0, 160) || "Le dépôt du fichier a échoué" } }; }
    const e = await deposerAppwrite(f, JSON.parse(p.data.put)); return e ? { ok: false, erreurs: { _: e } } : { ok: true, data: p.data.url };
  },
};
export function AdminNext({ initial, chemin }: { initial: { db: Database; session: Session; demo: boolean }; chemin: string[] }) { const r = useRouter(); return <AdminApp api={api} initial={initial} chemin={chemin} base="/admin" aller={(e) => { r.push(`/admin${e ? `/${e}` : ""}`); scrollTo(0, 0); }} />; }

/** Dépôt direct dans le stockage Appwrite, par morceaux de 5 Mo, avec un jeton de session de quinze minutes. */
async function deposerAppwrite(f: File, d: { endpoint: string; projet: string; seau: string; id: string; jwt: string }): Promise<string | null> {
  const T = 5 * 1024 * 1024; const ext = f.type.split("/")[1].replace("jpeg", "jpg");
  for (let debut = 0; debut < f.size; debut += T) {
    const fin = Math.min(debut + T, f.size); const fd = new FormData(); fd.append("fileId", d.id); fd.append("file", new File([f.slice(debut, fin)], `${d.id}.${ext}`, { type: f.type }));
    const h: Record<string, string> = { "X-Appwrite-Project": d.projet, "X-Appwrite-JWT": d.jwt }; if (f.size > T) h["Content-Range"] = `bytes ${debut}-${fin - 1}/${f.size}`; if (debut > 0) h["X-Appwrite-ID"] = d.id;
    const r = await fetch(`${d.endpoint}/storage/buckets/${d.seau}/files`, { method: "POST", headers: h, body: fd });
    if (!r.ok) { let m = ""; try { m = (await r.json()).message; } catch { /* réponse vide */ } return m || "Le dépôt du fichier a échoué"; }
  }
  return null;
}
