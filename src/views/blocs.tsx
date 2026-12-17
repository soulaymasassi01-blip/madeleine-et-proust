import Link from "next/link";
import type { ReactNode } from "react";
import { DISPOS } from "@/domain/constantes";
import type { Media, Product } from "@/domain/types";
import { formatLabel, formatPrice, lowestPrice, type Site } from "@/domain/logic";
import { Photo } from "@/components/visuel";

export const trouver = (media: Media[], id: string | null | undefined) => media.find((m) => m.id === id) ?? null;
/** Lien interne ou externe selon la destination saisie dans l'administration. */
export function Lien({ href, className = "lien", children }: { href: string; className?: string; children: ReactNode }) {
  if (!href) return null;
  return href.startsWith("/") ? <Link href={href} className={className}>{children}</Link> : <a href={href} className={className} {...(href.startsWith("https") ? { target: "_blank", rel: "noreferrer" } : {})}>{children}</a>;
}
export const Texte = ({ t, className = "prose" }: { t: string; className?: string }) => <div className={className}>{t.split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</div>;
export function Ouverture({ titre, texte, cta, href }: { titre: string; texte?: string; cta?: string; href?: string }) {
  return <div className="ouvre"><h2>{titre}</h2><div>{texte && <p className="doux">{texte}</p>}{cta && href && <p style={{ marginTop: texte ? "1rem" : 0 }}><Lien href={href}>{cta}</Lien></p>}</div></div>;
}
export function Vignette({ p, media, leve = false }: { p: Product; media: Media[]; leve?: boolean }) {
  const [a, b] = p.image_ids.map((i) => trouver(media, i)); const min = lowestPrice(p);
  return (
    <Link href={`/creations/${p.slug}`} className="prod">
      <span className={`visuel ${leve ? "leve" : ""} ${a ? "" : `sans-photo ton-${p.tone}`}`} style={{ display: "block" }}>
        <span className="a"><Photo media={a} ton={p.tone} alt={a?.alt || p.name} sizes="(max-width:820px) 50vw, 30vw" /></span>
        {!a && <h3 className="couverture">{p.name}</h3>}
        {b && <span className="b"><Photo media={b} ton={p.tone} alt="" sizes="(max-width:820px) 50vw, 30vw" /></span>}
      </span>
      {a && <h3>{p.name}</h3>}<p className="acc">{p.tagline}</p>
      <span className="inf"><span>{min != null && p.variants.length > 1 ? "À partir de " : ""}{formatPrice(min)}</span><span className={`etat ${p.availability}`}>{p.availability === "ask" ? formatLabel(p) || DISPOS.ask : DISPOS[p.availability]}</span></span>
    </Link>
  );
}
export function Fil({ chemin }: { chemin: [string, string?][] }) {
  return <nav className="fil" aria-label="Fil d’Ariane"><ol><li><Link href="/">Accueil</Link></li>{chemin.map(([t, h], i) => <li key={t} aria-current={i === chemin.length - 1 ? "page" : undefined}>{h ? <Link href={h}>{t}</Link> : t}</li>)}</ol></nav>;
}
export const PageTete = ({ titre, texte }: { titre: string; texte?: string }) => <div className="page-tete"><h1>{titre}</h1>{texte && <p>{texte}</p>}</div>;

export function Pied({ site, demo }: { site: Site; demo: boolean }) {
  const { settings: s, store } = site; const f = s.features;
  return (
    <footer className="pied">
      <div className="haut">
        <div>{trouver(site.media, s.logo_media_id) ? <img className="logo-pied" src={trouver(site.media, s.logo_media_id)!.url} alt={s.site_name} width={1208} height={169} loading="lazy" /> : <p className="nom">{s.site_name}</p>}<p style={{ marginTop: "1rem", maxWidth: "22rem" }}>{s.house_intro}</p></div>
        <div><h2>Créations</h2><ul>{site.categories.map((c) => <li key={c.id}><Link href={`/categories/${c.slug}`}>{c.name}</Link></li>)}</ul></div>
        <div><h2>Maison</h2><ul>{([["/la-maison", "La maison"], ["/la-cheffe", "La cheffe"], ["/savoir-faire", "Le savoir-faire"], f.journal && ["/journal", "Le journal"], f.events && ["/evenements", "Événements"], ["/contact", "Contact"]].filter(Boolean) as [string, string][]).map(([h, t]) => <li key={h}><Link href={h}>{t}</Link></li>)}</ul></div>
        {store && <div><h2>Boutique</h2><ul><li><span>{store.address}</span></li>{store.phone && <li><a href={`tel:${store.phone.replace(/\s/g, "")}`}>{store.phone}</a></li>}{store.email && <li><a href={`mailto:${store.email}`}>{store.email}</a></li>}
          {s.instagram_url && <li><a href={s.instagram_url} target="_blank" rel="noreferrer">Instagram de la maison</a></li>}{f.glovo && s.glovo_url && <li><a href={s.glovo_url} target="_blank" rel="noreferrer">Commander sur Glovo</a></li>}{f.whatsapp && s.whatsapp && <li><a href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a></li>}</ul></div>}
      </div>
      <div className="bas"><span>{`© ${site.today.slice(0, 4)} ${s.site_name}`}</span><span style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}><Link href="/mentions-legales">Mentions légales</Link><Link href="/confidentialite">Confidentialité</Link>{demo && <Link href="/admin">Administration</Link>}</span></div>
    </footer>
  );
}
