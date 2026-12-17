import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { AdminApp } from "@/admin/app";
import { EntreeDemo } from "@/admin/entree-demo";
import { MagasinDemo, TAILLE_MAX, typeReel, type AdminApi, type Role } from "@/domain/admin-api";
import { newId, publicSite, type Site } from "@/domain/logic";
import { seed } from "@/domain/seed";
import { Accueil } from "@/views/accueil";
import { Cadre } from "@/views/cadre";
import * as V from "@/views/pages";
import { useAdresse } from "./nav";

/* Les fichiers importés pendant la présentation sont gardés dans ce navigateur (IndexedDB) et nulle part ailleurs. */
const fichiers = new Map<string, string>();
const base = () => new Promise<IDBDatabase>((ok, ko) => { const r = indexedDB.open("mp-demo", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const idb = async <T,>(m: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => { const d = await base(); return new Promise<T>((ok, ko) => { const r = f(d.transaction("f", m).objectStore("f")); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }); };
const CLE = "mp-demo-base-2";
/* Film, logo et portrait voyagent dans le fichier HTML : ils deviennent des adresses locales au démarrage. */
const embarques = () => { const F = (globalThis as { __FICHIERS__?: Record<string, [string, string]> }).__FICHIERS__ ?? {}; for (const [k, [type, b64]] of Object.entries(F)) { const s = atob(b64); const o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); fichiers.set(k, URL.createObjectURL(new Blob([o], { type }))); delete F[k]; } }; let magasin: MagasinDemo; let maj = () => undefined as void;
const sauver = () => { let j = JSON.stringify(magasin.db); for (const [id, u] of fichiers) j = j.replaceAll(u, `idb:${id}`); try { localStorage.setItem(CLE, j); } catch { /* reste en mémoire */ } maj(); };
async function ouvrir() {
  embarques(); let j0 = JSON.stringify(seed()); for (const [k, u] of fichiers) j0 = j0.replaceAll(`"${k}"`, `"${u}"`); let db = JSON.parse(j0) as ReturnType<typeof seed>;
  try { let j = localStorage.getItem(CLE); if (j) { for (const [k, u] of fichiers) j = j.replaceAll(`"idb:${k}"`, `"${u}"`); for (const id of await idb("readonly", (s) => s.getAllKeys())) { const b = await idb<Blob>("readonly", (s) => s.get(id)); const u = URL.createObjectURL(b); fichiers.set(String(id), u); j = j.replaceAll(`idb:${id}`, u); } db = { ...db, ...JSON.parse(j) }; } } catch { /* contenu initial */ }
  magasin = new MagasinDemo(db, sauver);
}
const role = () => { try { return sessionStorage.getItem("mp-role") as Role | null; } catch { return null; } };
const api = (r: Role): AdminApi => { const qui = r === "admin" ? "Administrateur de démonstration" : "Éditeur de démonstration"; return {
  charger: async () => ({ db: magasin.db, session: { email: qui, role: r }, demo: true }), enregistrer: async (t, x) => magasin.enregistrer(t, x, r, qui), enregistrerLot: async (t, l, m) => magasin.lot(t, l, m, r, qui), supprimer: async (t, id) => magasin.supprimer(t, id, r, qui),
  deposer: async (f) => { if (f.size > TAILLE_MAX || !typeReel(new Uint8Array(await f.slice(0, 16).arrayBuffer()))) return { ok: false, erreurs: { _: "Fichier non pris en charge" } }; const id = newId(); const u = URL.createObjectURL(f); fichiers.set(id, u); try { await idb("readwrite", (s) => s.put(f, id)); } catch { /* reste disponible jusqu'à la fermeture */ } return { ok: true, data: u }; },
  inviter: async (email, nom, ro) => { const x = magasin.enregistrer("profiles", { id: newId(), email, full_name: nom, role: ro, active: true }, r, qui); return x.ok ? { ok: true, data: null } : x; }, deconnecter: async () => { sessionStorage.removeItem("mp-role"); location.hash = "/admin"; maj(); } }; };

function page(site: Site, chemin: string) {
  const [a = "", b] = chemin.split("/").filter(Boolean); const p = { site, demo: true }; const f = site.settings.features; const s = <T extends { slug: string }>(l: T[]) => l.find((x) => x.slug === b);
  if (b) { const pr = s(site.products), c = s(site.categories), co = s(site.collections), ar = s(site.articles); if (a === "creations" && pr) return <V.Fiche {...p} p={pr} />; if (a === "categories" && c) return <V.Categorie {...p} c={c} />; if (a === "collections" && co) return <V.CollectionVue {...p} c={co} />; if (a === "journal" && ar && f.journal) return <V.ArticleVue {...p} a={ar} />; return <V.Introuvable />; }
  const P: Record<string, React.ReactNode> = { "": <Accueil {...p} />, creations: <V.Creations {...p} />, collections: <V.Collections {...p} />, "la-maison": <V.Maison {...p} />, "la-cheffe": <V.Cheffe {...p} />, "savoir-faire": <V.SavoirFaire {...p} />, journal: f.journal && <V.Journal {...p} />, boutique: <V.Boutique {...p} />, contact: <V.Contact {...p} />, evenements: f.events && <V.Evenements {...p} />, "ma-selection": f.selection && <V.Selection {...p} />, "mentions-legales": <V.PageTexte titre="Mentions légales" texte={site.settings.legal} />, confidentialite: <V.PageTexte titre="Confidentialité" texte={site.settings.privacy} /> };
  return P[a] || <V.Introuvable />;
}
function App() {
  const ad = useAdresse().split("?")[0]; const [n, setN] = useState(0); maj = () => setN((x) => x + 1); const admin = ad.startsWith("/admin"); const r = role();
  const site = useMemo(() => publicSite(magasin.db, undefined, true), [n]); const A = useMemo(() => (r ? api(r) : null), [r]);
  useEffect(() => { document.title = `${admin ? "Administration" : "Madeleine et Proust"} (démonstration)`; }, [admin]);
  useEffect(() => { const f = (e: MouseEvent) => { const l = (e.target as HTMLElement).closest?.("a")?.getAttribute("href"); if (l?.startsWith("#") && !l.startsWith("#/")) { e.preventDefault(); const c = document.getElementById(l.slice(1)); c?.scrollIntoView({ behavior: "smooth" }); if (l === "#contenu") c?.focus(); } }; document.addEventListener("click", f); return () => document.removeEventListener("click", f); }, []);
  if (admin) return A && r ? <AdminApp key={r} api={A} initial={{ db: magasin.db, session: { email: r === "admin" ? "Administrateur" : "Éditeur", role: r }, demo: true }} chemin={ad.split("/").slice(2).filter(Boolean)} base="#/admin" aller={(e) => { location.hash = `/admin${e ? `/${e}` : ""}`; scrollTo(0, 0); }} />
    : <main className="adm grid place-items-center p-5"><div className="w-full max-w-md rounded-lg border border-solid border-trait bg-carte p-7"><h1 className="mb-1">Espace de démonstration</h1><p className="mb-6 text-gris">Madeleine et Proust</p><EntreeDemo entrer={(x) => { try { sessionStorage.setItem("mp-role", x); } catch { /* */ } maj(); }} /><div className="mt-5 flex flex-wrap justify-between gap-2"><a href="#/" className="flex min-h-10 items-center">Revenir au site</a><button type="button" className="min-h-10 underline" onClick={async () => { localStorage.removeItem(CLE); try { await idb("readwrite", (s) => s.clear()); } catch { /* */ } location.reload(); }}>Réinitialiser la démonstration</button></div></div></main>;
  return <Cadre site={site} demo envoyer={async (d) => { magasin.enregistrer("requests", { kind: d.kind, occasion: d.occasion, wanted_on: d.wanted_on, items: d.items, name: "Visiteur de démonstration", phone: "", email: "demonstration@example.com", message: "Demande simulée depuis le site.", id: newId(), status: "new", notes: "", created_at: new Date().toISOString() }, "admin", "Site public"); return { ok: true }; }}>{page(site, ad)}</Cadre>;
}
void ouvrir().then(() => createRoot(document.getElementById("racine")!).render(<App />));
