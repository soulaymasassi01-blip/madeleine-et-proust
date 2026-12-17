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
import { Account, ID, Query, type Models } from "node-appwrite";
import { MagasinDemo } from "@/domain/admin-api";
import type { Database } from "@/domain/types";
import { COOKIE, SEAU, clientInvite, clientServeur, clientSession, ligne, lireTout, oublierCache, persister, tables, urlFichier, utilisateurs, BASE, LIGNES } from "./appwrite";
import { APPWRITE_ENDPOINT, APPWRITE_PROJECT } from "./env";

const refus = (m: string): Resultat<never> => ({ ok: false, erreurs: { _: m } });
const estTable = (t: string): t is Table => Object.hasOwn(schemas, t);

/** Chaque action revérifie la session et le rôle : l'interface masquée ne protège rien. */
async function session(): Promise<Session | null> {
  if (DEMO) { const role = (await cookies()).get("demo-role")?.value; return role === "admin" || role === "editor" ? { email: `${role}@demonstration`, role } : null; }
  const c = await clientSession(); if (!c) return null;
  let u: Models.User<Models.Preferences>; try { u = await new Account(c).get(); } catch { return null; }
  const p = (await lireTout(true)).profiles.find((x) => x.id === u.$id);
  return p?.active ? { email: p.email, role: p.role as Role } : null;
}
/** Applique une opération du magasin (mêmes règles qu'en démonstration) puis écrit les différences dans Appwrite. */
async function avecBase<R extends Resultat<unknown>>(f: (m: MagasinDemo) => R): Promise<R> {
  const db: Database = await lireTout(true); const avant = structuredClone(db); const m = new MagasinDemo(db); const r = f(m);
  if (r.ok) { try { await persister(avant, m.db); } catch (e) { return refus(`Enregistrement refusé par la base : ${(e as Error).message}`) as R; } revalidatePath("/", "layout"); }
  return r;
}
export async function chargerAdmin() {
  const s = await session(); if (!s) return null;
  const db = DEMO ? structuredClone(magasin().db) : await lireTout(true);
  return { db, session: s, demo: DEMO };
}
export async function enregistrer<T extends Table>(t: T, row: unknown): Promise<Resultat<Row<T>>> {
  const s = await session(); if (!s) return refus("Votre session a expiré. Reconnectez-vous"); if (!estTable(t)) return refus("Contenu inconnu");
  if (DEMO) { const r = magasin().enregistrer(t, row, s.role, s.email); if (r.ok) revalidatePath("/", "layout"); return r; }
  if (t === "profiles" && s.role === "admin") { const p = row as { id?: string; role?: string }; if (p.id && (p.role === "admin" || p.role === "editor")) await (await utilisateurs()).updateLabels({ userId: p.id, labels: [p.role] }).catch(() => undefined); }
  return avecBase((m) => m.enregistrer(t, row, s.role, s.email));
}
export async function enregistrerLot<T extends Table>(t: T, rows: unknown[], resume: string): Promise<Resultat<number>> {
  const s = await session(); if (!s) return refus("Votre session a expiré. Reconnectez-vous"); if (!estTable(t) || !Array.isArray(rows) || rows.length > 1000) return refus("Lot invalide");
  if (DEMO) { const r = magasin().lot(t, rows, resume.slice(0, 120), s.role, s.email); if (r.ok) revalidatePath("/", "layout"); return r; }
  if (t === "requests" || t === "profiles") return refus("Votre rôle ne permet pas cette action");
  return avecBase((m) => m.lot(t, rows, resume.slice(0, 120), s.role, s.email));
}
export async function supprimer(t: Table, id: string): Promise<Resultat> {
  const s = await session(); if (!s) return refus("Votre session a expiré. Reconnectez-vous"); if (!estTable(t)) return refus("Contenu inconnu");
  if (DEMO) { const r = magasin().supprimer(t, id, s.role, s.email); if (r.ok) revalidatePath("/", "layout"); return r; }
  if (["profiles", "requests"].includes(t)) return refus("Votre rôle ne permet pas cette action");
  return avecBase((m) => m.supprimer(t, id, s.role, s.email));
}
/** Prépare un dépôt direct : le fichier ne transite pas par l'application. */
export async function preparerDepot(type: string, taille: number): Promise<Resultat<{ put: string; url: string }>> {
  const s = await session(); if (!s) return refus("Votre session a expiré. Reconnectez-vous");
  if (!TYPES_MEDIAS.includes(type)) return refus("Format non pris en charge. Utilisez JPG, PNG, WebP, AVIF, MP4 ou WebM");
  if (!(taille > 0 && taille <= TAILLE_MAX)) return refus("Le fichier dépasse 50 Mo");
  const nom = `${randomUUID()}.${type.split("/")[1].replace("jpeg", "jpg")}`;
  if (DEMO) return { ok: true, data: { put: `/api/demo-media/${nom}`, url: `/api/demo-media/${nom}` } };
  const c = await clientSession(); if (!c) return refus("Votre session a expiré. Reconnectez-vous");
  const { jwt } = await new Account(c).createJWT(); const id = ID.unique();
  return { ok: true, data: { put: JSON.stringify({ endpoint: APPWRITE_ENDPOINT, projet: APPWRITE_PROJECT, seau: SEAU, id, jwt }), url: urlFichier(id) } };
}
export async function inviter(email: string, nom: string, role: Role): Promise<Resultat> {
  const s = await session(); if (s?.role !== "admin") return refus("Seul un administrateur peut inviter");
  const p = z.object({ email: z.string().email(), nom: z.string().max(100), role: z.enum(["admin", "editor"]) }).safeParse({ email, nom, role }); if (!p.success) return { ok: false, erreurs: erreursDe(p.error) };
  if (DEMO) { const r = magasin().enregistrer("profiles", { id: newId(), email, full_name: nom, role, active: true }, s.role, s.email); return r.ok ? { ok: true, data: null } : r; }
  try {
    const u = await utilisateurs(); const ex = await u.list({ queries: [Query.equal("email", email)] }); const id = ex.users[0]?.$id ?? (await u.create({ userId: ID.unique(), email, password: randomUUID() + randomUUID(), name: nom || undefined })).$id;
    await u.updateLabels({ userId: id, labels: [role] });
    const r = await avecBase((m) => m.enregistrer("profiles", { id, email, full_name: nom, role, active: true }, s.role, s.email)); if (!r.ok) return r;
    await new Account(clientInvite()).createRecovery({ email, url: `${SITE_URL}/auth/confirm` });
    return { ok: true, data: null };
  } catch (e) { return refus(`Invitation impossible : ${(e as Error).message}`); }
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
  try {
    const t = await tables(); const recent = await t.listRows({ databaseId: BASE, tableId: LIGNES, queries: [Query.equal("table", "requests"), Query.equal("cle", empreinte), Query.greaterThan("$createdAt", new Date(Date.now() - 3600_000).toISOString()), Query.limit(10)] });
    if (recent.rows.length >= 5) return { ok: false, erreurs: { consent: "Plusieurs demandes viennent d’être envoyées. Réessayez plus tard ou appelez la boutique" } };
    const v = valider("requests", { ...d, id: newId(), status: "new", notes: "", created_at: new Date().toISOString() }); if (!v.ok) return { ok: false, erreurs: v.erreurs };
    const row = ligne("requests", v.data.id, JSON.stringify(v.data), empreinte); const { $id, ...data } = row;
    await t.createRow({ databaseId: BASE, tableId: LIGNES, rowId: $id, data }); oublierCache();
  } catch (e) { console.error("demande", (e as Error).message); return { ok: false }; }
  return { ok: true };
}

/* Authentification */
export async function seConnecter(_: unknown, f: FormData): Promise<{ erreur: string }> {
  if (DEMO) { (await cookies()).set("demo-role", f.get("role") === "editor" ? "editor" : "admin", { httpOnly: true, sameSite: "lax", path: "/" }); redirect("/admin"); }
  try {
    const ses = await new Account(await clientServeur()).createEmailPasswordSession({ email: String(f.get("email")), password: String(f.get("password")) });
    (await cookies()).set(COOKIE, ses.secret, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: new Date(ses.expire) });
  } catch { return { erreur: "Adresse ou mot de passe incorrect" }; }
  redirect("/admin");
}
export async function seDeconnecter(partout = false) {
  const k = await cookies();
  if (DEMO) k.delete("demo-role"); else { const c = await clientSession(); if (c) { const a = new Account(c); await (partout ? a.deleteSessions() : a.deleteSession({ sessionId: "current" })).catch(() => undefined); } k.delete(COOKIE); }
  redirect("/admin/connexion");
}
export async function demanderLien(_: unknown, f: FormData): Promise<{ message: string }> {
  if (!DEMO) await new Account(clientInvite()).createRecovery({ email: String(f.get("email")), url: `${SITE_URL}/auth/confirm` }).catch(() => undefined);
  return { message: DEMO ? "Démonstration : aucun message n’est envoyé." : "Si un compte existe pour cette adresse, un lien vient d’être envoyé." };
}
export async function changerMotDePasse(_: unknown, f: FormData): Promise<{ message: string }> {
  const p = String(f.get("password")); if (p.length < 12) return { message: "Choisissez au moins 12 caractères" };
  if (DEMO) return { message: "Démonstration : aucun mot de passe n’est modifié." };
  const u = String(f.get("userId") ?? ""), sec = String(f.get("secret") ?? ""); if (!u || !sec) return { message: "Ce lien n’est plus valable. Demandez-en un nouveau depuis la page de connexion." };
  try { await new Account(clientInvite()).updateRecovery({ userId: u, secret: sec, password: p }); } catch (e) { return { message: (e as Error).message.includes("password") ? "Ce mot de passe est refusé : choisissez-en un moins courant" : "Ce lien a expiré. Demandez-en un nouveau depuis la page de connexion." }; }
  redirect("/admin/connexion?lien=ok");
}
