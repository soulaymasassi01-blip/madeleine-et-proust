"use client";
import { useRouter } from "next/navigation";
import type { AdminApi, Session } from "@/domain/admin-api";
import type { Database } from "@/domain/types";
import * as A from "@/server/actions";
import { AdminApp } from "./app";
const api: AdminApi = {
  charger: async () => { const r = await A.chargerAdmin(); if (!r) { location.href = "/admin/connexion"; throw new Error("Session expirée"); } return r; },
  enregistrer: (t, r) => A.enregistrer(t, r), enregistrerLot: (t, r, m) => A.enregistrerLot(t, r, m), supprimer: A.supprimer, inviter: A.inviter, deconnecter: (p) => A.seDeconnecter(p),
  deposer: async (f) => { const p = await A.preparerDepot(f.type, f.size); if (!p.ok) return p; const r = await fetch(p.data.put, { method: "PUT", body: f, headers: { "content-type": f.type, "cache-control": "max-age=31536000" } }); return r.ok ? { ok: true, data: p.data.url } : { ok: false, erreurs: { _: (await r.text()).slice(0, 160) || "Le dépôt du fichier a échoué" } }; },
};
export function AdminNext({ initial, chemin }: { initial: { db: Database; session: Session; demo: boolean }; chemin: string[] }) { const r = useRouter(); return <AdminApp api={api} initial={initial} chemin={chemin} base="/admin" aller={(e) => { r.push(`/admin${e ? `/${e}` : ""}`); scrollTo(0, 0); }} />; }
