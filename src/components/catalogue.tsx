"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { DISPOS, FORMATS } from "@/domain/constantes";
import type { Category, Collection, Media, Product } from "@/domain/types";
import { filterProducts, fold, lowestPrice, NO_FILTERS, type Filters } from "@/domain/logic";
import { Vignette } from "@/views/blocs";

type Opt = [valeur: string, libelle: string];
/** L'état des filtres vit dans l'adresse : une recherche se partage et survit au retour arrière. */
export function Catalogue({ products, categories, collections, media, fixe }: { products: Product[]; categories: Category[]; collections: Collection[]; media: Media[]; fixe?: Partial<Filters> }) {
  const adresse = useSearchParams(); const [vif, setVif] = useState<string | null>(null); const params = useMemo(() => new URLSearchParams(vif ?? adresse.toString()), [vif, adresse]); useEffect(() => setVif(null), [adresse]); const router = useRouter(); const path = usePathname(); const [ouvert, setOuvert] = useState(false);
  const f = useMemo(() => { const o = { ...NO_FILTERS }; for (const k of Object.keys(o) as (keyof Filters)[]) o[k] = params.get(k) ?? ""; return { ...o, ...fixe }; }, [params, fixe]);
  // L'adresse change sans aller-retour serveur : le filtre répond immédiatement.
  const remplacer = (u: string) => { setVif(u.split("?")[1] ?? ""); return (globalThis.__MATIERES__ ? router.replace(u, { scroll: false }) : window.history.replaceState(null, "", u)); };
  const mettre = (k: keyof Filters, v: string) => { const p = new URLSearchParams(params.toString()); if (v) p.set(k, v); else p.delete(k); remplacer(`${path}${p.size ? `?${p}` : ""}`); };
  const base = useMemo(() => filterProducts(products, { ...NO_FILTERS, ...fixe }), [products, fixe]);
  const res = useMemo(() => filterProducts(products, f), [products, f]);
  const actifs = (Object.keys(NO_FILTERS) as (keyof Filters)[]).filter((k) => k !== "tri" && f[k] && !fixe?.[k]).length;

  const saveurs = [...new Map(base.flatMap((p) => p.flavors).map((s) => [fold(s), s])).values()].sort((a, b) => a.localeCompare(b, "fr"));
  const prix = base.map(lowestPrice).filter((x): x is number => x != null);
  const tranches: Opt[] = prix.length ? ([["0-20", "Jusqu’à 20 DT"], ["20-50", "De 20 à 50 DT"], ["50-120", "De 50 à 120 DT"], ["120-9999", "Plus de 120 DT"]] as Opt[]).filter(([v]) => { const [a, b] = v.split("-").map(Number); return prix.some((x) => x >= a * 1000 && x <= b * 1000); }) : [];
  const personnes = [...new Set(base.flatMap((p) => p.variants.flatMap((v) => v.servings_min ? [v.servings_min, v.servings_max ?? v.servings_min] : [])))].sort((a, b) => a - b);
  const groupes: [keyof Filters, string, Opt[]][] = [
    ["categorie", "Famille", categories.map((c) => [c.id, c.name])], ["collection", "Collection", collections.map((c) => [c.id, c.name])],
    ["dispo", "Disponibilité", Object.entries(DISPOS)], ["format", "Format", Object.entries(FORMATS)], ["saveur", "Saveur", saveurs.map((s) => [s, s])],
    ["personnes", "Nombre de personnes", personnes.map((n) => [String(n), `${n} personne${n > 1 ? "s" : ""}`])], ["prix", "Prix", tranches],
  ];
  const compte = (k: keyof Filters, v: string) => filterProducts(products, { ...f, [k]: v }).length;
  return (
    <div className="cat">
      <div className={`filtres ${ouvert ? "ouvert" : ""}`} id="filtres">
        {groupes.map(([k, titre, opts]) => { const vus = opts.filter(([v]) => filterProducts(base, { ...NO_FILTERS, [k]: v }).length); return fixe?.[k] || vus.length < 1 ? null : (
          <fieldset key={k}><legend>{titre}</legend>
            <label><input type="radio" name={k} checked={!f[k]} onChange={() => mettre(k, "")} />Tout</label>
            {vus.map(([v, l]) => <label key={v}><input type="radio" name={k} checked={f[k] === v} onChange={() => mettre(k, v)} />{l}<small>{compte(k, v)}</small></label>)}
          </fieldset>); })}
      </div>
      <div>
        <div className="cat-barre">
          <p aria-live="polite">{res.length} création{res.length > 1 ? "s" : ""}{f.q && <> pour « {f.q} »</>}</p>
          <button type="button" className="lien filtres-btn" aria-expanded={ouvert} aria-controls="filtres" onClick={() => setOuvert(!ouvert)}>{ouvert ? "Masquer les filtres" : `Filtrer${actifs ? ` (${actifs})` : ""}`}</button>
          {actifs > 0 && <button type="button" className="lien" onClick={() => remplacer(path)}>Effacer les filtres</button>}
          <label>Trier <select className="sel" value={f.tri} onChange={(e) => mettre("tri", e.target.value)}><option value="">Choix de la maison</option><option value="nouveaute">Nouveautés</option>{prix.length > 0 && <><option value="prix-asc">Prix croissant</option><option value="prix-desc">Prix décroissant</option></>}</select></label>
        </div>
        {res.length ? <ul className={`grille ${actifs || f.tri ? "" : "vitrine"}`}>{res.map((p) => <li key={p.id}><Vignette p={p} media={media} /></li>)}</ul>
          : <div className="vide"><h2>Aucune création ne réunit ces critères</h2><p>Retirez un filtre ou revenez à l’ensemble du catalogue.</p><button type="button" className="btn" onClick={() => remplacer(path)}>Voir tout le catalogue</button></div>}
      </div>
    </div>
  );
}
