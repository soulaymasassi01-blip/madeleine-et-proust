import { ADMIN_ONLY, schemas, type AuditLog, type Database, type Row, type Table } from "./types";
import { newId } from "./logic";

export type Role = "admin" | "editor";
export type Resultat<T = null> = { ok: true; data: T } | { ok: false; erreurs: Record<string, string> };
export interface Session { email: string; role: Role }
export interface AdminApi {
  charger(): Promise<{ db: Database; session: Session; demo: boolean }>;
  enregistrer<T extends Table>(t: T, row: Row<T>): Promise<Resultat<Row<T>>>;
  enregistrerLot<T extends Table>(t: T, rows: Row<T>[], resume: string): Promise<Resultat<number>>;
  supprimer(t: Table, id: string): Promise<Resultat>;
  /** Dépose le fichier et renvoie son adresse publique. */
  deposer(f: File): Promise<Resultat<string>>;
  inviter(email: string, nom: string, role: Role): Promise<Resultat>;
  deconnecter(partout?: boolean): Promise<void>;
}
export const TYPES_MEDIAS = ["image/webp", "image/jpeg", "image/png", "image/avif", "video/mp4", "video/webm"];
export const TAILLE_MAX = 80 * 1024 * 1024;

/** Signature binaire du fichier : l'extension et le type annoncés ne suffisent pas. */
export function typeReel(b: Uint8Array): string | null {
  const s = (a: number, z: number) => String.fromCharCode(...b.slice(a, z));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && s(1, 4) === "PNG") return "image/png";
  if (s(0, 4) === "RIFF" && s(8, 12) === "WEBP") return "image/webp";
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "video/webm";
  if (s(4, 8) === "ftyp") return /avif|avis/.test(s(8, 12)) ? "image/avif" : "video/mp4";
  return null;
}
export const erreursDe = (e: { issues: { path: PropertyKey[]; message: string }[] }) => Object.fromEntries(e.issues.map((i) => [i.path.map(String).join("."), i.message]));
export function valider<T extends Table>(t: T, row: unknown): Resultat<Row<T>> {
  const r = schemas[t].safeParse(row);
  return r.success ? { ok: true, data: r.data as Row<T> } : { ok: false, erreurs: erreursDe(r.error) };
}
const REFUS = { ok: false, erreurs: { _: "Votre rôle ne permet pas cette action" } } as const;
const UNIQUE: Table[] = ["site_settings", "hero_settings", "chef_profile"];

/** Magasin de la démonstration. Il applique les mêmes règles que la base : schémas, rôles, unicité, liens, journal. */
export class MagasinDemo {
  constructor(public db: Database, private apres: () => void = () => undefined) {}
  private log(a: AuditLog["action"], entity: string, entity_id: string, summary: string, qui: string) {
    this.db.audit_logs = [{ id: newId(), at: new Date().toISOString(), actor: qui, action: a, entity, entity_id, summary }, ...this.db.audit_logs].slice(0, 500);
  }
  private poser(t: Table, row: { id: string }) {
    const l = this.db[t] as { id: string }[]; const i = l.findIndex((x) => x.id === row.id);
    (this.db as Record<string, unknown>)[t] = i < 0 ? [...l, row] : l.map((x, k) => (k === i ? row : x));
    return i < 0;
  }
  private controle<T extends Table>(t: T, row: unknown, role: Role): Resultat<Row<T>> {
    if (t === "audit_logs" || (role !== "admin" && ADMIN_ONLY.includes(t))) return REFUS;
    const v = valider(t, row); if (!v.ok) return v;
    const r = v.data as { id: string; slug?: string };
    if (r.slug && (this.db[t] as { id: string; slug?: string }[]).some((x) => x.slug === r.slug && x.id !== r.id)) return { ok: false, erreurs: { slug: "Cette adresse est déjà utilisée" } };
    if (t === "products") (v.data as Row<"products">).updated_at = new Date().toISOString();
    return v;
  }
  enregistrer<T extends Table>(t: T, row: unknown, role: Role, qui: string): Resultat<Row<T>> {
    const v = this.controle(t, row, role); if (!v.ok) return v;
    const neuf = this.poser(t, v.data as { id: string });
    const r = v.data as Record<string, unknown>;
    this.log(neuf ? "create" : "update", t, String(r.id), String(r.name ?? r.title ?? r.label ?? r.subject ?? r.site_name ?? r.id), qui); this.apres();
    return v;
  }
  /** Tout ou rien : une ligne refusée annule l'ensemble. */
  lot<T extends Table>(t: T, rows: unknown[], resume: string, role: Role, qui: string): Resultat<number> {
    const avant = this.db[t]; const ok: { id: string }[] = [];
    for (const r of rows) { const v = this.controle(t, r, role); if (!v.ok) { this.db[t] = avant; return v; } this.poser(t, v.data as { id: string }); ok.push(v.data as { id: string }); }
    this.log("import", t, "", `${resume} (${ok.length})`, qui); this.apres(); return { ok: true, data: ok.length };
  }
  supprimer(t: Table, id: string, role: Role, qui: string): Resultat {
    if (role !== "admin" || t === "audit_logs" || UNIQUE.includes(t)) return REFUS;
    const r = (this.db[t] as { id: string }[]).find((x) => x.id === id) as Record<string, unknown> | undefined; if (!r) return { ok: true, data: null };
    (this.db as Record<string, unknown>)[t] = (this.db[t] as { id: string }[]).filter((x) => x.id !== id);
    this.detacher(t, id); this.log("delete", t, id, String(r.name ?? r.title ?? id), qui); this.apres(); return { ok: true, data: null };
  }
  /** Équivalent des « on delete set null / cascade » de la base. */
  private detacher(t: Table, id: string) {
    const nul = (table: Table, champs: string[]) => { (this.db as Record<string, unknown>)[table] = (this.db[table] as Record<string, unknown>[]).map((r) => { const c = { ...r }; for (const k of champs) { const v = c[k]; if (Array.isArray(v)) c[k] = v.filter((x) => x !== id); else if (v === id) c[k] = null; } return c; }); };
    if (t === "media") { nul("products", ["image_ids", "video_ids"]); nul("collections", ["banner_media_id", "video_media_id"]); nul("seasonal_campaigns", ["image_media_id", "video_media_id"]); nul("hero_settings", ["video_media_id", "video_mobile_media_id", "poster_media_id"]); nul("homepage_sections", ["media_id"]); nul("chef_profile", ["portrait_media_id", "gallery_ids", "video_ids"]); nul("journal_articles", ["media_id"]); nul("instagram_posts", ["media_id"]); nul("stores", ["media_id"]); nul("site_settings", ["logo_media_id", "favicon_media_id"]); }
    if (t === "products") { nul("collections", ["featured_product_id"]); nul("seasonal_campaigns", ["product_id", "panel_product_ids"]); nul("chef_profile", ["product_ids"]); }
    if (t === "categories") { nul("products", ["category_ids"]); nul("categories", ["parent_id"]); }
    if (t === "collections") { nul("products", ["collection_ids"]); nul("seasonal_campaigns", ["collection_id"]); }
  }
}
