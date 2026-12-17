import "server-only";
import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { Account, Client, Query, TablesDB, Users } from "node-appwrite";
import type { Database, Table } from "@/domain/types";
import { schemas } from "@/domain/types";
import { APPWRITE_ENDPOINT, APPWRITE_PROJECT } from "./env";

/**
 * Stockage Appwrite. Chaque ligne du modèle (création, média, demande…) est une ligne de la table « lignes » :
 * le nom de la table d'origine, son identifiant et le contenu JSON. Les règles métier (schémas, rôles,
 * unicité, liens, journal) restent celles de MagasinDemo, appliquées côté serveur avant chaque écriture.
 * La clé d'API ne quitte jamais le serveur ; la table n'a aucune permission publique. Hébergé sur Appwrite Sites,
 * le site reçoit une clé éphémère sur l'en-tête « x-appwrite-key » de chaque requête : aucune clé n'est stockée.
 */
export const BASE = "madeleine";
export const LIGNES = "lignes";
export const SEAU = "medias";
export const COOKIE = "mp-session";

const base = () => new Client().setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT);
async function cle() { const k = process.env.APPWRITE_API_KEY || (await headers()).get("x-appwrite-key"); if (!k) throw new Error("Clé Appwrite absente"); return k; }
export const clientServeur = async () => base().setKey(await cle());
/** Client sans clé ni session : réinitialisation du mot de passe. */
export const clientInvite = () => base();
export async function clientSession() {
  const s = (await cookies()).get(COOKIE)?.value; if (!s) return null;
  return base().setSession(s);
}
export const tables = async () => new TablesDB(await clientServeur());
export const utilisateurs = async () => new Users(await clientServeur());

/** Identifiant Appwrite stable (36 caractères au plus) dérivé de la table et de l'identifiant. */
export const idLigne = (t: string, id: string) => `l${createHash("sha1").update(`${t}:${id}`).digest("hex").slice(0, 35)}`;
export const urlFichier = (id: string) => `${APPWRITE_ENDPOINT}/storage/buckets/${SEAU}/files/${id}/view?project=${APPWRITE_PROJECT}`;

type Brute = { $id: string; table: string; rid: string; data: string };
const vide = () => Object.fromEntries(Object.keys(schemas).map((t) => [t, []])) as unknown as Database;
const PRIVEES: Table[] = ["requests", "profiles", "audit_logs"];

/** Petit cache en mémoire : le site public relit la base au plus toutes les 20 secondes par instance. */
const g = globalThis as unknown as { __mpCache?: { at: number; db: Database } };
export const oublierCache = () => { g.__mpCache = undefined; };

export async function lireTout(prive: boolean): Promise<Database> {
  if (!prive && g.__mpCache && Date.now() - g.__mpCache.at < 20_000) return structuredClone(g.__mpCache.db);
  const db = vide(); const t = await tables(); let apres: string | undefined;
  for (;;) {
    const r = await t.listRows<Brute & import("node-appwrite").Models.Row>({ databaseId: BASE, tableId: LIGNES, queries: [Query.limit(500), Query.orderAsc("$id"), ...(apres ? [Query.cursorAfter(apres)] : [])], total: false });
    for (const l of r.rows) { const l2 = db[l.table as Table] as unknown[] | undefined; if (l2) try { l2.push(JSON.parse(l.data)); } catch { /* ligne illisible ignorée */ } }
    if (r.rows.length < 500) break; apres = r.rows.at(-1)!.$id;
  }
  db.audit_logs.sort((a, b) => b.at.localeCompare(a.at)); db.requests.sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (!prive) { for (const p of PRIVEES) (db as Record<string, unknown>)[p] = []; g.__mpCache = { at: Date.now(), db: structuredClone(db) }; }
  return db;
}

/** Écrit seulement ce qui a changé entre deux états de la base. */
export async function persister(avant: Database, apres: Database) {
  const t = await tables(); const ecrire: object[] = []; const effacer: string[] = [];
  for (const nom of Object.keys(schemas) as Table[]) {
    const a = new Map((avant[nom] as { id: string }[]).map((r) => [r.id, JSON.stringify(r)]));
    const b = new Map((apres[nom] as { id: string }[]).map((r) => [r.id, JSON.stringify(r)]));
    for (const [id, j] of b) if (a.get(id) !== j) ecrire.push(ligne(nom, id, j));
    for (const id of a.keys()) if (!b.has(id)) effacer.push(idLigne(nom, id));
  }
  for (let i = 0; i < ecrire.length; i += 100) await t.upsertRows({ databaseId: BASE, tableId: LIGNES, rows: ecrire.slice(i, i + 100) });
  for (const id of effacer) await t.deleteRow({ databaseId: BASE, tableId: LIGNES, rowId: id }).catch(() => undefined);
  oublierCache();
}
export const ligne = (table: string, id: string, data: string, cle = "") => ({ $id: idLigne(table, id), table, rid: id, data, cle });
