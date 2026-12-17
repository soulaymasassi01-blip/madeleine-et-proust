import { FORMATS } from "./constantes";
import type { Database, Format, Product, Campaign, Collection } from "./types";

export const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, " ").replace(/œ/g, "oe").trim();
export const slugify = (s: string) => fold(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Prix stockés en millimes entiers : 12500 → « 12,500 DT ». */
export function formatPrice(m: number | null | undefined) {
  if (m == null) return "Prix sur demande";
  const s = String(m).padStart(4, "0");
  return `${s.slice(0, -3).replace(/\B(?=(\d{3})+$)/g, "\u202f")},${s.slice(-3)}\u00a0DT`;
}
/** « 12,5 » → 12500. Renvoie null si vide, NaN si illisible. Aucun passage par un flottant. */
export function parsePrice(v: string): number | null {
  const t = v.replace(/\s|dt|tnd/gi, "").replace(",", ".");
  if (!t) return null;
  const m = /^(\d{1,7})(?:\.(\d{1,3}))?$/.exec(t);
  return m ? Number(m[1]) * 1000 + Number((m[2] ?? "").padEnd(3, "0")) : NaN;
}
export const lowestPrice = (p: Product) => {
  const v = p.variants.map((x) => x.price_millimes).filter((x): x is number => x != null);
  return v.length ? Math.min(...v) : p.price_millimes;
};
export const productFormats = (p: Product): Format[] => [...new Set(p.variants.map((v) => v.format))];
export const formatLabel = (p: Product) => productFormats(p).map((f) => FORMATS[f]).join(", ");
export function servingsLabel(min: number | null, max: number | null) {
  if (!min && !max) return "";
  if (min && max && min !== max) return `${min} à ${max} personnes`;
  const n = min ?? max!;
  return `${n} personne${n > 1 ? "s" : ""}`;
}
export function formatDate(d: string | null) {
  if (!d) return "";
  const [y, m, j] = d.slice(0, 10).split("-").map(Number);
  const mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  return `${j === 1 ? "1er" : j} ${mois[m - 1]} ${y}`;
}
/** Date du jour à Tunis : les campagnes démarrent à minuit heure locale, pas UTC. */
export const todayTunis = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(now);
export const inWindow = (r: { starts_on: string | null; ends_on: string | null }, today: string) =>
  (!r.starts_on || r.starts_on <= today) && (!r.ends_on || r.ends_on >= today);
export const activeCampaign = (list: Campaign[], today: string) =>
  list.filter((c) => c.enabled && inWindow(c, today)).sort((a, b) => (b.starts_on ?? "").localeCompare(a.starts_on ?? ""))[0] ?? null;
export const visibleCollections = (list: Collection[], today: string) =>
  list.filter((c) => c.status === "published" && inWindow(c, today)).sort((a, b) => a.sort_order - b.sort_order);

export interface Filters { q: string; categorie: string; collection: string; saveur: string; format: string; dispo: string; personnes: string; prix: string; tri: string }
export const NO_FILTERS: Filters = { q: "", categorie: "", collection: "", saveur: "", format: "", dispo: "", personnes: "", prix: "", tri: "" };
export function filterProducts(list: Product[], f: Filters) {
  const words = fold(f.q).split(/\s+/).filter(Boolean);
  const n = Number(f.personnes) || 0;
  const [pmin, pmax] = f.prix ? f.prix.split("-").map(Number) : [0, 0];
  const out = list.filter((p) => {
    if (words.length) {
      const hay = fold([p.name, p.tagline, p.description, ...p.flavors, ...p.composition].join(" "));
      if (!words.every((w) => hay.includes(w))) return false;
    }
    if (f.categorie && !p.category_ids.includes(f.categorie)) return false;
    if (f.collection && !p.collection_ids.includes(f.collection)) return false;
    if (f.saveur && !p.flavors.some((s) => fold(s) === fold(f.saveur))) return false;
    if (f.format && !p.variants.some((v) => v.format === f.format)) return false;
    if (f.dispo && p.availability !== f.dispo) return false;
    if (n && !p.variants.some((v) => v.servings_min != null && v.servings_min <= n && (v.servings_max ?? v.servings_min) >= n)) return false;
    if (f.prix) { const x = lowestPrice(p); if (x == null || x < pmin * 1000 || x > pmax * 1000) return false; }
    return true;
  });
  const price = (p: Product, vide: number) => lowestPrice(p) ?? vide;
  if (f.tri === "nouveaute") out.sort((a, b) => (b.posted_on ?? "").localeCompare(a.posted_on ?? ""));
  else if (f.tri === "prix-asc") out.sort((a, b) => price(a, Infinity) - price(b, Infinity));
  else if (f.tri === "prix-desc") out.sort((a, b) => price(b, -1) - price(a, -1));
  else out.sort((a, b) => a.sort_order - b.sort_order);
  return out;
}
export const similar = (p: Product, all: Product[], n = 3) =>
  all.filter((x) => x.id !== p.id)
    .map((x) => ({ x, s: x.flavors.filter((f) => p.flavors.includes(f)).length * 2 + x.category_ids.filter((c) => p.category_ids.includes(c)).length * 2 + (x.availability === "off_season" ? -2 : 0) }))
    .sort((a, b) => b.s - a.s || a.x.sort_order - b.x.sort_order).slice(0, n).map((e) => e.x);

/** Ce qu'un visiteur a le droit de voir. Même règle que les politiques RLS. */
export function publicSite(db: Database, today = todayTunis(), demo = false) {
  const by = <T extends { sort_order: number }>(a: T[]) => [...a].sort((x, y) => x.sort_order - y.sort_order);
  const collections = visibleCollections(db.collections, today);
  return {
    today,
    settings: db.site_settings[0], hero: db.hero_settings[0], chef: db.chef_profile[0], store: by(db.stores)[0],
    campaign: activeCampaign(db.seasonal_campaigns, today),
    sections: by(db.homepage_sections.filter((s) => s.visible)),
    products: by(db.products.filter((p) => p.status === "published")).map((p) => ({ ...p, internal_notes: "" })),
    categories: by(db.categories.filter((c) => c.status === "published")),
    collections,
    achievements: by(db.chef_achievements.filter((a) => a.verification === "verified")),
    articles: db.journal_articles.filter((a) => a.status === "published" && (a.published_on ?? "") <= today).sort((a, b) => (b.published_on ?? "").localeCompare(a.published_on ?? "")),
    posts: by(db.instagram_posts.filter((p) => p.visible)),
    // En ligne, un média sans accord confirmé ne sort jamais de l'administration.
    // La démonstration privée montre aussi ceux dont l'accord est demandé.
    media: db.media.filter((m) => m.rights === "granted" || m.rights === "placeholder" || (demo && m.rights === "requested")),
  };
}
export type Site = ReturnType<typeof publicSite>;

export const newId = () => globalThis.crypto.randomUUID();
