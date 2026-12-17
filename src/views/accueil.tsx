import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { DISPOS, THEMES } from "@/domain/constantes";
import type { Campaign, HomeSection, Product } from "@/domain/types";
import { formatDate, type Site } from "@/domain/logic";
import { BoutonPublication, FondVideo, GalerieInstagram, Reel, VideoVue } from "@/components/ilots";
import { Photo } from "@/components/visuel";
import { Lien, Ouverture, trouver, Vignette } from "./blocs";

export function HeroVue({ site, demo }: { site: Pick<Site, "hero" | "media">; demo: boolean }) {
  const h = site.hero; const m = site.media; const poster = trouver(m, h.poster_media_id);
  return (
    <section className="hero" aria-labelledby="titre-hero">
      <div className="hero-voile" style={{ zIndex: 1, opacity: 0.55 + h.veil / 160 }} />
      <div className="hero-in" style={{ zIndex: 2 }}>
        <h1 id="titre-hero">{h.title}</h1>
        <div><p>{h.subtitle}</p><div className="actions">{h.cta_label && <Lien className="btn plein" href={h.cta_href}>{h.cta_label}</Lien>}{h.cta2_label && <Lien className="btn" href={h.cta2_href}>{h.cta2_label}</Lien>}</div></div>
      </div>
      <FondVideo video={trouver(m, h.video_media_id)} mobile={trouver(m, h.video_mobile_media_id)} posterMedia={poster} poster={poster?.url} ton={h.poster_tone} pos={`${h.focal_x}% ${h.focal_y}%`} source={h.source_url} demo={demo} />
    </section>
  );
}
export function CampagneVue({ c, products, media, titreNiveau: T = "h2" }: { c: Campaign; products: Product[]; media: Site["media"]; titreNiveau?: "h1" | "h2" }) {
  const pans = c.panel_product_ids.map((i) => products.find((p) => p.id === i)).filter((p): p is Product => !!p);
  const video = trouver(media, c.video_media_id); const image = trouver(media, c.image_media_id);
  return (
    <section className="camp" aria-labelledby="titre-campagne">
      <div className="ouvre"><T id="titre-campagne">{c.title}</T><div><p style={{ fontSize: "var(--t-petit)", lineHeight: 1.5 }}>{c.subtitle}</p>
        <div className="actions">{c.cta_label && <Lien className="btn plein" href={c.cta_href}>{c.cta_label}</Lien>}{c.cta2_label && <Lien className="btn" href={c.cta2_href}>{c.cta2_label}</Lien>}</div></div></div>
      <div className="pans">{pans.map((p) => (
        <Link key={p.id} href={`/creations/${p.slug}`} className="pan"><Photo media={trouver(media, p.image_ids[0])} ton={p.tone} sizes="(max-width:820px) 100vw, 45vw" />
          <div><h3>{p.name}</h3><p className="acc">{p.tagline}</p><div className="suite"><div><ul>{p.composition.map((x, i) => <li key={x}>{i ? x[0].toLowerCase() + x.slice(1) : x}</li>)}</ul><p style={{ marginTop: "1rem" }}><span className="lien">{p.availability === "preorder" ? "En précommande" : DISPOS[p.availability]}</span></p></div></div></div></Link>))}</div>
      {(video || image) && <figure className="planche"><div className="visuel">{video ? <VideoVue media={video} /> : <Photo media={image} ton="cacao" sizes="(max-width:820px) 80vw, 44rem" />}</div><figcaption><strong>Une création signature {T === "h1" ? "de la maison" : "Madeleine et Proust"}.</strong>{c.detail}</figcaption></figure>}
    </section>
  );
}

/** Légendes courtes sous les images du film, à la manière des publications de la maison. */
const GESTES: [string, string][] = [["film-dessin", "Le dessin."], ["film-moule", "Le moule."], ["film-solaire-glacage", "Le glaçage."], ["film-degustation", "La dégustation."]];

/** Création montrée en tête de chaque famille ; à défaut, la première du catalogue. */
const FACES: Record<string, string> = { "a-partager": "fraisier", individuelles: "pistache-rose", desserts: "tiramisu-en-coupe", tartes: "tarte-citron-meringuee", gouter: "madeleines", table: "aubergine-fumee" };

export function Accueil({ site, demo }: { site: Site; demo: boolean }) {
  const { settings: { features: f }, media, products, chef, store } = site;
  const rendu: Record<string, (s: HomeSection) => ReactNode> = {
    hero: () => <HeroVue site={site} demo={demo} />,
    campagne: () => site.campaign && <CampagneVue c={site.campaign} products={products} media={media} />,
    familles: (s) => (
      <section className="sect"><Ouverture titre={s.title} texte={s.body} cta={s.cta_label} href={s.cta_href} />
        <div className="familles">{site.categories.map((c) => { const l = products.filter((x) => x.category_ids[0] === c.id && x.image_ids.length); const p = l.find((x) => x.id === FACES[c.id]) ?? l[0]; return (
          <Link key={c.id} href={`/categories/${c.slug}`}><div className={`visuel leve ${p ? "" : `sans-photo ton-${c.tone}`}`}><Photo media={p ? trouver(media, p.image_ids[0]) : null} ton={c.tone} alt="" sizes="(max-width:820px) 100vw, 50vw" /></div><h3>{c.name}</h3><p>{c.description}</p></Link>); })}</div></section>),
    signatures: (s) => { const l = products.filter((p) => p.featured && !p.seasonal); return l.length > 0 && (
      <section className="sect papier"><Ouverture titre={s.title} texte={s.body} cta={s.cta_label} href={s.cta_href} /><div className="rail" tabIndex={0} role="group" aria-label={s.title}>{l.map((p) => <Vignette key={p.id} p={p} media={media} />)}</div></section>); },
    cheffe: (s) => { const portrait = trouver(media, chef.portrait_media_id ?? s.media_id); return (
      <section className={`plein-ecran ${portrait ? "de-cote" : ""}`}><Photo media={portrait} ton="drape" sizes="100vw" />
        <div><h2>{s.title}</h2><p>{s.body}</p>{!portrait && demo && <p><small>Le portrait officiel de la cheffe prendra place ici.</small></p>}<p className="actions"><Lien className="btn plein" href={s.cta_href}>{s.cta_label}</Lien>{chef.portrait_source_url && <BoutonPublication className="btn" url={chef.portrait_source_url} titre="La madeleine devient bûche">Voir le film</BoutonPublication>}</p></div></section>); },
    geste: (s) => { const l = site.posts.filter((p) => p.kind === "video"); return (
      <section className="sect"><Ouverture titre={s.title} texte={s.body} cta={s.cta_label} href={s.cta_href} />{s.media_id && <div className="gestes">{GESTES.map(([id, t]) => { const m = trouver(media, id); return m && <figure key={id}><div className="visuel leve"><Photo media={m} ton="drape" sizes="(max-width:820px) 50vw, 25vw" /></div><figcaption>{t}</figcaption></figure>; })}</div>}{l.length > 0 && <div className="rail reels" tabIndex={0} role="group" aria-label="Vidéos de la maison">{l.map((p) => <Reel key={p.id} post={p} media={trouver(media, p.media_id)} />)}</div>}</section>); },
    collections: (s) => (
      <section className="sect papier"><Ouverture titre={s.title} texte={s.body} cta={s.cta_label} href={s.cta_href} /><ListeCollections site={site} /></section>),
    partager: (s) => f.events && (
      <section className="bande"><div className="t"><h2>{s.title}</h2><p>{s.body}</p><Lien className="btn" href={s.cta_href}>{s.cta_label}</Lien></div><div className="visuel profond"><Photo media={trouver(media, s.media_id)} ton="rose" sizes="(max-width:820px) 100vw, 50vw" /></div></section>),
    journal: (s) => f.journal && site.articles.length > 0 && (
      <section className="sect"><Ouverture titre={s.title} texte={s.body} cta={s.cta_label} href={s.cta_href} /><Articles site={site} n={3} /></section>),
    boutique: (s) => store && (
      <section className="sect papier"><Ouverture titre={s.title} texte={s.body} cta={s.cta_label} href={s.cta_href} /><Lieu site={site} /></section>),
    instagram: (s) => f.instagram && (
      <section className="sect"><Ouverture titre={s.title} texte={s.body} cta={s.cta_label} href={s.cta_href} /><GalerieInstagram media={media} posts={site.posts.filter((p) => p.kind !== "video").slice(0, 8)} /></section>),
  };
  return <>{site.sections.map((s) => <Fragment key={s.id}>{rendu[s.id]?.(s)}</Fragment>)}</>;
}
export function ListeCollections({ site }: { site: Site }) {
  return <ul className="index">{site.collections.map((c) => { const p = site.products.find((x) => x.id === c.featured_product_id); return <li key={c.id}><Link href={`/collections/${c.slug}`}><h3>{c.name}</h3><p className="doux">{c.intro}</p><div className="visuel"><Photo media={trouver(site.media, c.banner_media_id ?? p?.image_ids[0])} ton={c.tone} sizes="150px" /></div></Link></li>; })}</ul>;
}
export function Articles({ site, n, sauf }: { site: Site; n?: number; sauf?: string }) {
  return <div className="grille-art">{site.articles.filter((a) => a.id !== sauf).slice(0, n).map((a) => <article key={a.id}><Link href={`/journal/${a.slug}`}><div className="visuel leve"><Photo media={trouver(site.media, a.media_id)} ton={a.tone} sizes="(max-width:820px) 100vw, 40vw" /></div><h3>{a.title}</h3><p>{a.excerpt}</p><p>{THEMES[a.theme]}, {formatDate(a.published_on)}</p></Link></article>)}</div>;
}
export function Lieu({ site }: { site: Site }) {
  const s = site.store; if (!s) return null;
  return <dl className="fiche-lieu"><div><dt>Adresse</dt><dd>{s.address}<small>{s.landmark}</small>{s.maps_url && <small><Lien href={s.maps_url}>Ouvrir dans Google Maps</Lien></small>}</dd></div>
    <div><dt>Téléphone</dt><dd><a href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a>{s.email && <small><a className="lien" href={`mailto:${s.email}`}>{s.email}</a></small>}</dd></div>
    <div><dt>Horaires</dt><dd style={{ whiteSpace: "pre-line" }}>{s.hours || <>À confirmer<small>Appelez la boutique avant de vous déplacer.</small></>}</dd></div></dl>;
}
