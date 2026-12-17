/**
 * Prépare un projet Appwrite : base, table, colonnes, index, stockage des médias, contenu initial et premier administrateur.
 * Rejouable sans risque : ce qui existe déjà est conservé, le contenu existant n'est jamais écrasé.
 *   NEXT_PUBLIC_APPWRITE_ENDPOINT=… NEXT_PUBLIC_APPWRITE_PROJECT_ID=… APPWRITE_API_KEY=… ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run appwrite:setup
 */
import { createHash } from "node:crypto";
import { Client, ID, Permission, Query, Role, Storage, TablesDB, TablesDBIndexType, Users } from "node-appwrite";
import { seed } from "../src/domain/seed";
import { schemas, type Table } from "../src/domain/types";

const ep = (process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ?? "https://cloud.appwrite.io/v1").replace(/\/$/, ""); const projet = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID; const cle = process.env.APPWRITE_API_KEY;
if (!projet || !cle) throw new Error("NEXT_PUBLIC_APPWRITE_PROJECT_ID et APPWRITE_API_KEY sont nécessaires");
const c = new Client().setEndpoint(ep).setProject(projet).setKey(cle); const db = new TablesDB(c), st = new Storage(c), us = new Users(c);
const BASE = "madeleine", LIGNES = "lignes", SEAU = "medias";
const existe = async (f: () => Promise<unknown>) => { try { await f(); return true; } catch (e) { if ((e as { code?: number }).code === 404) return false; throw e; } };
const dort = (ms: number) => new Promise((r) => setTimeout(r, ms));
const idLigne = (t: string, id: string) => `l${createHash("sha1").update(`${t}:${id}`).digest("hex").slice(0, 35)}`;

if (!(await existe(() => db.get({ databaseId: BASE })))) { await db.create({ databaseId: BASE, name: "Madeleine et Proust" }); console.log("Base créée"); }
// SANS_SCHEMA=1 : la table a été créée ailleurs (console), la clé n’a pas les droits « tables ».
if (!process.env.SANS_SCHEMA) {
if (!(await existe(() => db.getTable({ databaseId: BASE, tableId: LIGNES })))) { await db.createTable({ databaseId: BASE, tableId: LIGNES, name: "Lignes", permissions: [], rowSecurity: false }); console.log("Table créée"); }
const cols = (await db.listColumns({ databaseId: BASE, tableId: LIGNES })).columns.map((x) => (x as { key: string }).key);
if (!cols.includes("table")) await db.createVarcharColumn({ databaseId: BASE, tableId: LIGNES, key: "table", size: 40, required: true });
if (!cols.includes("rid")) await db.createVarcharColumn({ databaseId: BASE, tableId: LIGNES, key: "rid", size: 120, required: true });
if (!cols.includes("cle")) await db.createVarcharColumn({ databaseId: BASE, tableId: LIGNES, key: "cle", size: 64, required: false, xdefault: "" });
if (!cols.includes("data")) await db.createMediumtextColumn({ databaseId: BASE, tableId: LIGNES, key: "data", required: true });
for (let i = 0; i < 60; i++) { const l = (await db.listColumns({ databaseId: BASE, tableId: LIGNES })).columns as { status: string }[]; if (l.length >= 4 && l.every((x) => x.status === "available")) break; await dort(1000); }
const idx = (await db.listIndexes({ databaseId: BASE, tableId: LIGNES })).indexes.map((x) => x.key);
if (!idx.includes("par_table")) await db.createIndex({ databaseId: BASE, tableId: LIGNES, key: "par_table", type: TablesDBIndexType.Key, columns: ["table", "cle"] });
console.log("Colonnes et index prêts");
}

const perms = ["admin", "editor"].flatMap((l) => [Permission.create(Role.label(l)), Permission.update(Role.label(l)), Permission.delete(Role.label(l))]);
if (!(await existe(() => st.getBucket({ bucketId: SEAU })))) await st.createBucket({ bucketId: SEAU, name: "Médias", permissions: [Permission.read(Role.any()), ...perms], fileSecurity: false, maximumFileSize: 50_000_000, allowedFileExtensions: ["jpg", "jpeg", "png", "webp", "avif", "mp4", "webm"] });
console.log("Stockage des médias prêt");

const deja = new Set<string>(); let apres: string | undefined;
for (;;) { const r = await db.listRows({ databaseId: BASE, tableId: LIGNES, queries: [Query.limit(500), Query.select(["$id"]), ...(apres ? [Query.cursorAfter(apres)] : [])] }); r.rows.forEach((x) => deja.add(x.$id)); if (r.rows.length < 500) break; apres = r.rows.at(-1)!.$id; }
const contenu = seed(); const lignes: object[] = [];
for (const t of Object.keys(schemas) as Table[]) { if (t === "requests" || t === "profiles" || t === "audit_logs") continue; for (const r of contenu[t] as { id: string }[]) { const $id = idLigne(t, r.id); if (!deja.has($id)) lignes.push({ $id, table: t, rid: r.id, cle: "", data: JSON.stringify(r) }); } }
for (let i = 0; i < lignes.length; i += 100) await db.upsertRows({ databaseId: BASE, tableId: LIGNES, rows: lignes.slice(i, i + 100) });
console.log(`Contenu initial : ${lignes.length} lignes ajoutées, ${deja.size} déjà présentes`);

const email = process.env.ADMIN_EMAIL, mdp = process.env.ADMIN_PASSWORD;
if (email && mdp) {
  const l = await us.list({ queries: [Query.equal("email", email)] }); const id = l.users[0]?.$id ?? (await us.create({ userId: ID.unique(), email, password: mdp, name: process.env.ADMIN_NAME || "Administrateur" })).$id;
  await us.updateLabels({ userId: id, labels: ["admin"] });
  const p = { id, email, full_name: process.env.ADMIN_NAME || "Administrateur", role: "admin", active: true };
  await db.upsertRows({ databaseId: BASE, tableId: LIGNES, rows: [{ $id: idLigne("profiles", id), table: "profiles", rid: id, cle: "", data: JSON.stringify(schemas.profiles.parse(p)) }] });
  console.log(`Administrateur prêt : ${email}`);
}
