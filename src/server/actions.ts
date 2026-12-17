"use server";
import { createHash, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ADMIN_ONLY, requestInput, schemas, type Row, type Table } from "@/domain/types";
import { erreursDe, TAILLE_MAX, TYPES_MEDIAS, valider, type Resultat, type Role, type Session } from "@/domain/admin-api";
import { newId } from "@/domain/logic";
import { DEMO, SITE_URL } from "./env";
import { magasin } from "./demo";
import { clientService, clientSession, lireBase } from "./supabase";

const refus = (m: string): Resultat<never> => ({ ok: false, erreurs: { _: m } });
const estTable = (t: string): t is Table => Object.hasOwn(schemas, t);

/** Chaque action revérifie la session et le rôle : l'interface masquée ne protège rien. */
async function session(): Promise<Session | null> {
  if (DEMO) { const role = (await cookies()).get("demo-role")?.value; return role === "admin" || role === "editor" ? { email: `${role}@demonstration`, role } : null; }
  const s = await clientSession(); const { data } = await s.auth.getUser(); if (!data.user) return null;
  const { data: p } = await s.from("profiles").select("email, role, active").eq("id", data.user.id).maybeSingle();
  return p?.active ? { email: p.email, role: p.role as Role } : null;
}
export async function chargerAdmin() {
  const s = await session(); if (!s) return null;
  const db = DEMO ? structuredClone(magasin().db) : await lireBase(await clientSession(), true);
  return { db, session: s, demo: DEMO };
}
export async function enregistrer<T extends Table>(t: T, row: unknown): Promise<Resultat<Row<T>>> {
  const s = await session(); if (!s) return refus("Votre session a expiré. Reconnectez-vous"); if (!estTable(t)) return refus("Contenu inconnu");
  if (DEMO) { const r = magasin().enregistrer(t, row, s.role, s.email); if (r.ok) revalidatePath("/", "layout"); return r; }
  if (t === "audit_logs" || (s.role !== "admin" && ADMIN_ONLY.includes(t))) return refus("Votre rôle ne permet pas cette action");
  const v = valider(t, row); if (!v.ok) return v;
  const c = await clientSession(); const d = v.data as Record<string, unknown>;
  const { error } = t === "products" ? await c.rpc("save_product", { doc: d })
    : t === "requests" ? await c.rpc("update_request", { request_id: d.id, new_status: d.status, new_notes: d.notes })
    : t === "profiles" ? await c.from("profiles").update({ full_name: d.full_name, role: d.role, active: d.active }).eq("id", d.id as string)
    : await c.from(t).upsert(d);
  if (error) return error.code === "23505" ? { ok: false, erreurs: { slug: "Cette adresse est déjà utilisée" } } : refus(`Enregistrement refusé par la base : ${error.message}`);
  revalidatePath("/", "layout"); return v;
}
export async function enregistrerLot<T extends Table>(t: T, rows: unknown[], resume: string): Promise<Resultat<number>> {
  const s = await session(); if (!s) return refus("Votre session a expiré. Reconnectez-vous"); if (!estTable(t) || !Array.isArray(rows) || rows.length > 1000) return refus("Lot invalide");
  if (DEMO) { const r = magasin().lot(t, rows, resume.slice(0, 120), s.role, s.email); if (r.ok) revalidatePath("/", "layout"); return r; }
  if (t === "audit_logs" || t === "requests" || t === "profiles" || (s.role !== "admin" && ADMIN_ONLY.includes(t))) return refus("Votre rôle ne permet pas cette action");
  const ok: unknown[] = []; for (const r of rows) { const v = valider(t, r); if (!v.ok) return v; ok.push(v.data); }
  const c = await clientSession(); const { error } = t === "products" ? await c.rpc("save_products", { docs: ok }) : await c.from(t).upsert(ok as never);
  if (error) return refus(`Import annulé : ${error.message}`);
  revalidatePath("/", "layout"); return { ok: true, data: ok.length };
}
export async function supprimer(t: Table, id: string): Promise<Resultat> {
  const s = await session(); if (!s) return refus("Votre session a expiré. Reconnectez-vous"); if (!estTable(t)) return refus("Contenu inconnu");
  if (DEMO) { const r = magasin().supprimer(t, id, s.role, s.email); if (r.ok) revalidatePath("/", "layout"); return r; }
  if (s.role !== "admin" || ["audit_logs", "profiles", "requests"].includes(t)) return refus("Votre rôle ne permet pas cette action");
  const { error } = await (await clientSession()).from(t).delete().eq("id", id); if (error) return refus(error.message);
  revalidatePath("/", "layout"); return { ok: true, data: null };
}
/** Prépare un dépôt direct : le fichier ne transite pas par l'application. */
export async function preparerDepot(type: string, taille: number): Promise<Resultat<{ put: string; url: string }>> {
  const s = await session(); if (!s) return refus("Votre session a expiré. Reconnectez-vous");
  if (!TYPES_MEDIAS.includes(type)) return refus("Format non pris en charge. Utilisez JPG, PNG, WebP, AVIF, MP4 ou WebM");
  if (!(taille > 0 && taille <= TAILLE_MAX)) return refus("Le fichier dépasse 80 Mo");
  const nom = `${randomUUID()}.${type.split("/")[1].replace("jpeg", "jpg")}`;
  if (DEMO) return { ok: true, data: { put: `/api/demo-media/${nom}`, url: `/api/demo-media/${nom}` } };
  const b = (await clientSession()).storage.from("medias"); const { data, error } = await b.createSignedUploadUrl(nom); if (error) return refus(error.message);
  return { ok: true, data: { put: data.signedUrl, url: b.getPublicUrl(nom).data.publicUrl } };
}
export async function inviter(email: string, nom: string, role: Role): Promise<Resultat> {
  const s = await session(); if (s?.role !== "admin") return refus("Seul un administrateur peut inviter");
  const p = z.object({ email: z.string().email(), nom: z.string().max(100), role: z.enum(["admin", "editor"]) }).safeParse({ email, nom, role }); if (!p.success) return { ok: false, erreurs: erreursDe(p.error) };
  if (DEMO) { const r = magasin().enregistrer("profiles", { id: newId(), email, full_name: nom, role, active: true }, s.role, s.email); return r.ok ? { ok: true, data: null } : r; }
  const c = clientService(); const { data, error } = await c.auth.admin.inviteUserByEmail(email, { redirectTo: `${SITE_URL}/auth/confirm?suite=/admin/mot-de-passe` }); if (error) return refus(error.message);
  const { error: e2 } = await c.from("profiles").upsert({ id: data.user.id, email, full_name: nom, role, active: true }); return e2 ? refus(e2.message) : { ok: true, data: null };
}

/* Demandes publiques */
export async function envoyerDemande(r: unknown): Promise<{ ok: boolean; erreurs?: Record<string, string> }> {
  if (r && typeof r === "object" && (r as { site?: string }).site) return { ok: true }; // champ piège rempli par un robot
  const p = requestInput.safeParse(r); if (!p.success) return { ok: false, erreurs: erreursDe(p.error) };
  const { consent: _, ...d } = p.data;
  if (DEMO) {
    // La démonstration ne conserve aucune coordonnée, même si quelqu'un contourne le formulaire.
    const m = magasin(); if (m.db.requests.length > 200) m.db.requests.length = 200;
    m.enregistrer("requests", { ...d, name: "Visiteur de démonstration", phone: "", email: "demonstration@example.com", message: "Demande simulée depuis le site.", id: newId(), status: "new", notes: "", created_at: new Date().toISOString() }, "admin", "Site public");
    return { ok: true };
  }
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "inconnue";
  const empreinte = createHash("sha256").update(`${process.env.RATE_LIMIT_SALT ?? ""}${new Date().toISOString().slice(0, 10)}${ip}`).digest("hex");
  const { error } = await clientService().rpc("submit_request", { doc: d, throttle_key: empreinte });
  if (error) { if (error.message.includes("TROP_DE_DEMANDES")) return { ok: false, erreurs: { consent: "Plusieurs demandes viennent d’être envoyées. Réessayez plus tard ou appelez la boutique" } }; console.error("demande", error.code); return { ok: false }; }
  return { ok: true };
}

/* Authentification */
export async function seConnecter(_: unknown, f: FormData): Promise<{ erreur: string }> {
  if (DEMO) { (await cookies()).set("demo-role", f.get("role") === "editor" ? "editor" : "admin", { httpOnly: true, sameSite: "lax", path: "/" }); redirect("/admin"); }
  const { error } = await (await clientSession()).auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
  if (error) return { erreur: "Adresse ou mot de passe incorrect" };
  redirect("/admin");
}
export async function seDeconnecter(partout = false) { if (DEMO) (await cookies()).delete("demo-role"); else await (await clientSession()).auth.signOut({ scope: partout ? "global" : "local" }); redirect("/admin/connexion"); }
export async function demanderLien(_: unknown, f: FormData): Promise<{ message: string }> {
  if (!DEMO) await (await clientSession()).auth.resetPasswordForEmail(String(f.get("email")), { redirectTo: `${SITE_URL}/auth/confirm?suite=/admin/mot-de-passe` });
  return { message: DEMO ? "Démonstration : aucun message n’est envoyé." : "Si un compte existe pour cette adresse, un lien vient d’être envoyé." };
}
export async function changerMotDePasse(_: unknown, f: FormData): Promise<{ message: string }> {
  const p = String(f.get("password")); if (p.length < 12) return { message: "Choisissez au moins 12 caractères" };
  if (DEMO) return { message: "Démonstration : aucun mot de passe n’est modifié." };
  const c = await clientSession(); const { error } = await c.auth.updateUser({ password: p }); if (error) return { message: error.message };
  await c.auth.signOut({ scope: "others" }); redirect("/admin");
}
