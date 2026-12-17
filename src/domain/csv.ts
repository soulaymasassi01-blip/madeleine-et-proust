import { product, type Product, type Database } from "./types";
import { fold, newId, parsePrice, slugify } from "./logic";

const COLS = ["id", "nom", "accroche", "description", "saveurs", "composition", "prix_dt", "format", "personnes_min", "personnes_max", "categories", "collections", "disponibilite", "statut", "verification", "source"] as const;
const cell = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // un tableur ne doit pas exécuter une cellule comme formule
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCsv = (rows: unknown[][]) => "\uFEFF" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
export const millimesToText = (m: number | null) => (m == null ? "" : `${Math.floor(m / 1000)},${String(m % 1000).padStart(3, "0")}`);

export function exportCatalogue(db: Database) {
  const nom = (l: { id: string; slug: string }[], ids: string[]) => ids.map((i) => l.find((x) => x.id === i)?.slug ?? "").filter(Boolean).join("|");
  return toCsv([[...COLS], ...db.products.map((p) => [p.id, p.name, p.tagline, p.description, p.flavors.join("|"), p.composition.join("|"),
    millimesToText(p.price_millimes), p.variants[0]?.format ?? "", p.variants[0]?.servings_min, p.variants[0]?.servings_max,
    nom(db.categories, p.category_ids), nom(db.collections, p.collection_ids), p.availability, p.status, p.verification, p.source_url])]);
}

export function parseCsv(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, "");
  const first = t.slice(0, t.search(/\r?\n|$/));
  const sep = (first.match(/;/g)?.length ?? 0) >= (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = []; let row: string[] = [], cur = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cur); cur = ""; }
    else if (c === "\n") { row.push(cur.replace(/\r$/, "")); rows.push(row); row = []; cur = ""; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

export interface ImportLine { line: number; action: "create" | "update" | "duplicate" | "error"; name: string; detail: string; product?: Product }

/** Analyse sans rien écrire : l'administration affiche le résultat avant de confirmer. */
export function previewImport(text: string, kind: "csv" | "json", db: Database): ImportLine[] {
  let recs: Record<string, unknown>[];
  if (kind === "json") {
    let j: unknown;
    try { j = JSON.parse(text); } catch { return [{ line: 1, action: "error", name: "", detail: "Le fichier JSON est illisible" }]; }
    const a = Array.isArray(j) ? j : (j as { products?: unknown }).products;
    if (!Array.isArray(a)) return [{ line: 1, action: "error", name: "", detail: "Liste « products » introuvable" }];
    recs = a;
  } else {
    const [h, ...rows] = parseCsv(text);
    if (!h) return [];
    const head = h.map((x) => fold(x).replace(/ /g, "_"));
    if (!head.includes("nom")) return [{ line: 1, action: "error", name: "", detail: "Colonne « nom » introuvable" }];
    recs = rows.map((r) => Object.fromEntries(head.map((k, i) => [k, (r[i] ?? "").trim().replace(/^'(?=[=+\-@])/, "")])));
  }
  const seen = new Map<string, number>();
  return recs.map((r, i): ImportLine => {
    const line = i + 2;
    const name = String(r.nom ?? r.name ?? "").trim();
    if (!name) return { line, action: "error", name: "", detail: "Nom manquant" };
    const key = fold(name);
    if (seen.has(key)) return { line, action: "duplicate", name, detail: `Déjà présent ligne ${seen.get(key)}` };
    seen.set(key, line);
    const byId = db.products.find((p) => r.id && p.id === r.id);
    const byName = db.products.find((p) => fold(p.name) === key);
    if (!byId && byName) return { line, action: "duplicate", name, detail: "Une fiche du catalogue porte déjà ce nom. Ajoutez son identifiant pour la mettre à jour" };
    const base = byId;
    let raw: Record<string, unknown>;
    if (kind === "json") raw = { ...base, ...r, id: base?.id ?? r.id ?? newId(), slug: r.slug ?? base?.slug ?? slugify(name), name };
    else {
      const list = (k: string) => String(r[k] ?? "").split("|").map((s) => s.trim()).filter(Boolean);
      const price = parsePrice(String(r.prix_dt ?? ""));
      if (Number.isNaN(price)) return { line, action: "error", name, detail: `Prix illisible : ${r.prix_dt}` };
      const miss: string[] = [];
      const ids = (k: string, l: { id: string; slug: string }[]) => list(k).map((s) => { const f = l.find((x) => x.slug === slugify(s)); if (!f) miss.push(s); return f?.id; }).filter(Boolean);
      const category_ids = ids("categories", db.categories), collection_ids = ids("collections", db.collections);
      if (miss.length) return { line, action: "error", name, detail: `Catégorie ou collection inconnue : ${miss.join(", ")}` };
      const num = (k: string) => (r[k] ? Number(r[k]) : null);
      const v0 = base?.variants[0];
      const variants = r.format || r.personnes_min ? [{ ...v0, id: v0?.id ?? newId(), label: v0?.label ?? "Format unique", format: r.format || v0?.format || "share", servings_min: num("personnes_min"), servings_max: num("personnes_max") }, ...(base?.variants.slice(1) ?? [])] : base?.variants ?? [];
      raw = { ...base, id: base?.id ?? newId(), slug: base?.slug ?? slugify(name), name, tagline: r.accroche ?? "", description: r.description ?? "",
        flavors: list("saveurs"), composition: list("composition"), price_millimes: price, variants, category_ids, collection_ids,
        availability: r.disponibilite || base?.availability || "ask", status: r.statut || base?.status || "draft", verification: r.verification || base?.verification || "to_verify", source_url: r.source || null };
    }
    const res = product.safeParse(raw);
    if (!res.success) return { line, action: "error", name, detail: res.error.issues.map((e) => `${e.path.join(".")} : ${e.message}`).join(" ; ") };
    return { line, action: base ? "update" : "create", name, detail: base ? "Fiche existante mise à jour" : "Nouvelle fiche", product: res.data };
  });
}

export type BulkPrice = { mode: "percent"; value: number; round: number } | { mode: "add"; value: number; round: number };
export function bulkPrice(m: number | null, b: BulkPrice): number | null {
  if (m == null) return null;
  const raw = b.mode === "percent" ? m + Math.round((m * b.value) / 100) : m + Math.round(b.value * 1000);
  const r = Math.max(1, b.round);
  return Math.max(0, Math.round(raw / r) * r);
}
