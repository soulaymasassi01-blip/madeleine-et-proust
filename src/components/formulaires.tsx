"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { REQUETES } from "@/domain/constantes";
import type { Media, Product, RequestInput } from "@/domain/types";
import { formatPrice, servingsLabel } from "@/domain/logic";
import { useSite } from "./contexte";
import { Photo } from "./visuel";

type Kind = RequestInput["kind"];
const FICTIF = { name: "Visiteur de démonstration", phone: "+216 00 000 000", email: "demonstration@example.com" };

export function Demande({ kinds, objet = "", items = [], occasion = false, date = false, envoye }: { kinds: Kind[]; objet?: string; items?: RequestInput["items"]; occasion?: boolean; date?: boolean; envoye?: () => void }) {
  const { demo, envoyer } = useSite(); const [err, setErr] = useState<Record<string, string>>({}); const [etat, setEtat] = useState<"" | "envoi" | "fait" | "echec">(""); const form = useRef<HTMLFormElement>(null);
  if (etat === "fait") return <div role="status" className="info"><p style={{ font: "450 1.4rem/1.25 var(--titre)", marginBottom: ".5rem" }}>{demo ? "Demande simulée" : "Demande transmise"}</p><p>{demo ? "Rien n’a été envoyé. Vous retrouvez cette demande fictive dans l’espace d’administration." : "La boutique vous répondra pour confirmer la disponibilité. Cette demande n’est pas une commande."}</p></div>;
  const C = ({ n, l, type = "text", auto }: { n: "name" | "phone" | "email"; l: string; type?: string; auto: string }) => (
    <label className="champ"><span>{l}</span><input name={n} type={type} autoComplete={auto} defaultValue={demo ? FICTIF[n] : ""} readOnly={demo} aria-invalid={!!err[n]} aria-describedby={err[n] ? `e-${n}` : undefined} />{err[n] && <p className="erreur" id={`e-${n}`}>{err[n]}</p>}</label>);
  return (
    <form ref={form} className="formulaire" noValidate onSubmit={async (e) => {
      e.preventDefault(); const d = new FormData(e.currentTarget); const g = (k: string) => String(d.get(k) ?? "");
      const r = { kind: (g("kind") || kinds[0]) as Kind, name: g("name"), phone: g("phone"), email: g("email"), message: g("message"), occasion: g("occasion"), wanted_on: g("wanted_on") || null, items, consent: d.get("consent") === "on" };
      const { requestInput } = await import("@/domain/types"); // zod n'est chargé qu'à l'envoi
      const p = requestInput.safeParse(r);
      const montrer = (x: Record<string, string>) => { setErr(x); setTimeout(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus()); };
      if (!p.success) return montrer(Object.fromEntries(p.error.issues.map((i) => [String(i.path[0]), i.message])));
      setErr({}); setEtat("envoi");
      try { const o = await envoyer({ ...p.data, site: g("site") }); if (o.ok) { setEtat("fait"); envoye?.(); } else { setEtat(o.erreurs ? "" : "echec"); if (o.erreurs) montrer(o.erreurs); } } catch { setEtat("echec"); }
    }}>
      {demo && <p className="info l">Version de démonstration : les coordonnées sont fictives et aucune demande n’est envoyée.</p>}
      {kinds.length > 1 && <label className="champ l"><span>Votre demande</span><select name="kind">{kinds.map((k) => <option key={k} value={k}>{REQUETES[k]}</option>)}</select></label>}
      {C({ n: "name", l: "Nom", auto: "name" })}{C({ n: "phone", l: "Téléphone", type: "tel", auto: "tel" })}<div className="l">{C({ n: "email", l: "E-mail", type: "email", auto: "email" })}</div>
      {occasion && <label className="champ"><span>Occasion (facultatif)</span><input name="occasion" list="occ" /><datalist id="occ"><option>Anniversaire</option><option>Réveillon</option><option>Mariage</option><option>Dîner</option></datalist></label>}
      {date && <label className="champ"><span>Date souhaitée</span><input name="wanted_on" type="date" /></label>}
      <label className="champ l"><span>Message</span><textarea name="message" rows={4} defaultValue={objet} /></label>
      <label className="vh" aria-hidden>Ne pas remplir<input name="site" tabIndex={-1} autoComplete="off" /></label>
      <div className="l"><label className="coche"><input type="checkbox" name="consent" aria-invalid={!!err.consent} /><span>J’accepte que la boutique utilise ces informations pour me répondre. <Link className="lien" href="/confidentialite">Confidentialité</Link></span></label>{err.consent && <p className="erreur">{err.consent}</p>}</div>
      <div className="l"><button className="btn plein" disabled={etat === "envoi"}>{etat === "envoi" ? "Envoi en cours" : "Envoyer ma demande"}</button>{etat === "echec" && <p className="erreur" role="alert">La demande n’est pas partie. Réessayez ou appelez la boutique.</p>}</div>
    </form>
  );
}

export function MaSelection({ products, media }: { products: Product[]; media: Media[] }) {
  const { lignes, changer, ajouter, vider } = useSite(); const [fini, setFini] = useState(false);
  const l = lignes.flatMap((x) => { const p = products.find((y) => y.id === x.product_id); return p ? [{ ...x, p }] : []; });
  const items = l.map((x) => ({ product_id: x.product_id, name: x.p.name, variant: x.variant, quantity: x.quantity }));
  const prix = (p: Product, v: string) => p.variants.find((y) => y.label === v)?.price_millimes ?? p.price_millimes;
  const total = l.length && l.every((x) => prix(x.p, x.variant) != null) ? l.reduce((a, x) => a + prix(x.p, x.variant)! * x.quantity, 0) : null;
  const idees = products.filter((p) => !["off_season", "unavailable"].includes(p.availability) && !lignes.some((x) => x.product_id === p.id)).slice(0, 6);
  return (
    <div className="selection">
      <div>
        <ol className="etapes-nav" aria-label="Étapes"><li aria-current={!l.length && !fini ? "step" : undefined}>Choisir</li><li aria-current={l.length && !fini ? "step" : undefined}>Préciser et vérifier</li><li aria-current={fini ? "step" : undefined}>Transmettre</li></ol>
        {l.length ? <ul>{l.map((x) => (
          <li className="ligne" key={x.product_id + x.variant}><Link href={`/creations/${x.p.slug}`} className="visuel" aria-label={x.p.name}><Photo media={media.find((m) => m.id === x.p.image_ids[0])} ton={x.p.tone} sizes="90px" /></Link>
            <div><h3>{x.p.name}</h3>
              {x.p.variants.length > 1 ? <select className="sel" aria-label={`Format de ${x.p.name}`} value={x.variant} onChange={(e) => { const v = e.target.value; changer({ product_id: x.product_id, variant: x.variant, quantity: 0 }); ajouter({ product_id: x.product_id, variant: v, quantity: x.quantity }); }}>{x.p.variants.map((v) => <option key={v.id}>{v.label}</option>)}</select>
                : <p className="doux">{x.variant}{x.p.variants[0] && servingsLabel(x.p.variants[0].servings_min, x.p.variants[0].servings_max) ? `, pour ${servingsLabel(x.p.variants[0].servings_min, x.p.variants[0].servings_max)}` : ""}</p>}
              <p className="doux">{formatPrice(prix(x.p, x.variant))}</p></div>
            <div className="compteur"><button type="button" aria-label={x.quantity > 1 ? `Retirer un ${x.p.name}` : `Retirer ${x.p.name} de la sélection`} onClick={() => changer({ product_id: x.product_id, variant: x.variant, quantity: x.quantity - 1 })}><Minus size={16} style={{ margin: "auto" }} /></button><output>{x.quantity}</output><button type="button" aria-label={`Ajouter un ${x.p.name}`} onClick={() => changer({ product_id: x.product_id, variant: x.variant, quantity: Math.min(200, x.quantity + 1) })}><Plus size={16} style={{ margin: "auto" }} /></button></div>
          </li>))}</ul> : !fini && <p style={{ fontSize: "var(--t-petit)", marginBottom: "2rem" }}>Votre sélection est vide. Commencez par une création ci-dessous.</p>}
        {!fini && idees.length > 0 && <><h2 style={{ fontSize: "var(--t-moyen)", margin: "2.5rem 0 1rem" }}>{l.length ? "Compléter la sélection" : "Des créations à découvrir"}</h2>
          <ul>{idees.map((p) => <li className="ligne" key={p.id}><Link href={`/creations/${p.slug}`} className="visuel" aria-label={p.name}><Photo media={media.find((m) => m.id === p.image_ids[0])} ton={p.tone} sizes="90px" /></Link><div><h3>{p.name}</h3><p className="doux">{p.tagline}</p></div><button type="button" className="btn" style={{ padding: ".5rem 1.2rem", minHeight: "2.75rem" }} aria-label={`Ajouter ${p.name}`} onClick={() => ajouter({ product_id: p.id, variant: p.variants[0]?.label ?? "", quantity: 1 })}>Ajouter</button></li>)}</ul></>}
      </div>
      <div>{(l.length > 0 || fini) && <><h2 style={{ fontSize: "var(--t-moyen)", marginBottom: "1rem" }}>{fini ? "Votre demande" : "Transmettre à la boutique"}</h2>
        {!fini && <p style={{ marginBottom: "1.5rem" }}>{items.reduce((a, i) => a + i.quantity, 0)} pièce{items.reduce((a, i) => a + i.quantity, 0) > 1 ? "s" : ""}. {total != null ? `Estimation : ${formatPrice(total)}.` : "La boutique vous indiquera les prix."} Ceci est une demande de disponibilité, pas une commande.</p>}
        <Demande kinds={["selection"]} items={items} occasion date envoye={() => { setFini(true); vider(); }} /></>}</div>
    </div>
  );
}
