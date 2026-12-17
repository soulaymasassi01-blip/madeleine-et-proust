import Link from "next/link";
import { Suspense } from "react";
import { DISPOS } from "@/domain/constantes";
import type { Article, Category, Collection, Product } from "@/domain/types";
import { filterProducts, formatDate, formatLabel, NO_FILTERS, formatPrice, servingsLabel, similar, type Filters, type Site } from "@/domain/logic";
import { BoutonPublication, ChoixProduit, Galerie, Partager, Reel, VideoVue } from "@/components/ilots";
import { Catalogue } from "@/components/catalogue";
import { Demande, MaSelection } from "@/components/formulaires";
import { Photo } from "@/components/visuel";
import { Articles, CampagneVue, Lieu, ListeCollections } from "./accueil";
import { Fil, Lien, PageTete, Texte, trouver, Vignette } from "./blocs";

type V = { site: Site; demo: boolean };
const Liste = ({ site, fixe }: { site: Site; fixe?: Partial<Filters> }) => <Suspense fallback={<div className="cat"><div /><div><div className="cat-barre" style={{ minHeight: "3.6rem" }} /><ul className="grille vitrine">{filterProducts(site.products, { ...NO_FILTERS, ...fixe }).map((p) => <li key={p.id}><Vignette p={p} media={site.media} /></li>)}</ul></div></div>}><Catalogue products={site.products} categories={site.categories} collections={site.collections} media={site.media} fixe={fixe} /></Suspense>;

export const Creations = ({ site }: V) => <div className="pousse"><Fil chemin={[["Nos créations"]]} /><PageTete titre="Nos créations" /><Liste site={site} /></div>;
export const Categorie = ({ site, c }: V & { c: Category }) => <div className="pousse"><Fil chemin={[["Nos créations", "/creations"], [c.name]]} /><PageTete titre={c.name} texte={c.description} />{c.id === "table" && <TableEte site={site} />}<Liste site={site} fixe={{ categorie: c.id }} /></div>;
/** Film de la carte d’été, au format vertical de la publication d’origine. */
export function TableEte({ site }: { site: Site }) {
  const v = trouver(site.media, "reel-ete"); if (!v) return null;
  return <section className="sect papier biographie"><figure className="planche"><div className="visuel vertical"><VideoVue media={v} /></div><figcaption><strong>La carte d’été.</strong>Juillet 2026</figcaption></figure><div><h2>Une table au soleil</h2><div className="prose grand"><p>Des assiettes à partager, des tartes aux fruits et une longue nappe blanche. Pour l’été 2026, la cheffe a dressé sa nouvelle carte en plein air.</p></div><p className="actions gauche"><BoutonPublication className="btn" url={v.source_url!} titre="La carte d’été">Voir le film avec le son</BoutonPublication></p></div></section>;
}

export function Fiche({ site, p, demo }: V & { p: Product }) {
  const images = p.image_ids.map((i) => trouver(site.media, i)).filter((m) => !!m); const videos = p.video_ids.map((i) => trouver(site.media, i)).filter((m) => !!m);
  const col = site.collections.filter((c) => p.collection_ids.includes(c.id)); const f = site.settings.features;
  const ouvert = !["off_season", "unavailable"].includes(p.availability); const prix = p.variants.map((v) => v.price_millimes).filter((x) => x != null); const proches = similar(p, site.products);
  const portions = p.variants.map((v) => servingsLabel(v.servings_min, v.servings_max)).filter(Boolean);
  const infos: [string, React.ReactNode][] = [["Saveurs", p.flavors.join(", ")], ["Composition", p.composition.length > 0 && <ul>{p.composition.map((c) => <li key={c}>{c}</li>)}</ul>], ["Format", formatLabel(p)], ["Pour", [...new Set(portions)].join(", ")],
    ["Poids", [...new Set(p.variants.filter((v) => v.weight_g).map((v) => `${v.weight_g} g`))].join(", ")], ["Collection", col.length > 0 && col.map((c) => <Link key={c.id} className="lien" href={`/collections/${c.slug}`}>{c.name}</Link>)]];
  return (
    <div className="pousse"><Fil chemin={[["Nos créations", "/creations"], [p.name]]} />
      <div className="fiche"><Galerie key={p.id} product={p} images={images} videos={videos} provisoire={demo && !images.length} />
        <div className="fiche-txt"><h1>{p.name}</h1><p className="acc">{p.tagline}</p><p>{p.description}</p>
          <div className="prix"><span>{prix.length > 1 ? "À partir de " : ""}{formatPrice(prix.length ? Math.min(...prix) : p.price_millimes)}</span><span className={`etat ${p.availability}`}>{DISPOS[p.availability]}</span></div>
          <ChoixProduit product={p} actif={ouvert && f.selection} />
          <dl>{infos.filter(([, v]) => v).map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <p className="doux" style={{ fontSize: ".92rem" }}>Allergènes et conservation : renseignez-vous auprès de la boutique avant de commander.</p>
          <p style={{ display: "flex", gap: "1.6rem", flexWrap: "wrap", marginTop: "1rem" }}><a className="lien" href="#renseignement">Se renseigner sur cette création</a>{site.store?.phone && <a className="lien" href={`tel:${site.store.phone.replace(/\s/g, "")}`}>Appeler la boutique</a>}{f.glovo && site.settings.glovo_url && <Lien href={site.settings.glovo_url}>Voir sur Glovo</Lien>}<Partager titre={p.name} /></p>
        </div></div>
      <section className="sect papier decale" id="renseignement"><h2>{ouvert ? "Se renseigner" : "Être informé du retour"}</h2><div className="corps"><Demande kinds={f.reservation && ouvert ? ["disponibilite", "reservation", "personnalisation"] : ["disponibilite"]} objet={`Bonjour, je souhaite me renseigner sur « ${p.name} ».`} items={[{ product_id: p.id, name: p.name, variant: p.variants[0]?.label ?? "", quantity: 1 }]} date={ouvert} /></div></section>
      {proches.length > 0 && <section className="sect"><div className="ouvre"><h2>Dans le même esprit</h2></div><ul className="grille">{proches.map((x) => <li key={x.id}><Vignette p={x} media={site.media} /></li>)}</ul></section>}
      <div className="achat-mob"><span>{p.name}</span><a className="btn plein" href="#renseignement">{ouvert ? "Se renseigner" : "Être informé"}</a></div>
    </div>
  );
}

export const Collections = ({ site }: V) => <div className="pousse"><Fil chemin={[["Les collections"]]} /><PageTete titre="Les collections" texte="Des signatures toute l’année, et des rendez-vous qui ne durent qu’une saison." /><div style={{ padding: "0 var(--marge) var(--souffle)" }}><ListeCollections site={site} /></div></div>;
export function CollectionVue({ site, c, demo }: V & { c: Collection }) {
  const l = site.products.filter((p) => p.collection_ids.includes(c.id)); const vedette = l.find((p) => p.id === c.featured_product_id); const camp = site.campaign?.collection_id === c.id ? site.campaign : null;
  const video = trouver(site.media, c.video_media_id); const f = site.settings.features; const ouverte = l.some((p) => !["off_season", "unavailable"].includes(p.availability));
  const infos: [string, React.ReactNode][] = [["Saveurs", [...new Set(l.flatMap((p) => p.flavors))].join(", ")], ["Formats", [...new Set(l.map(formatLabel))].filter(Boolean).join(", ")],
    ["Nombre de personnes", l.flatMap((p) => p.variants.filter((v) => v.servings_min).map((v) => `${p.name} : ${servingsLabel(v.servings_min, v.servings_max)}`)).join(". ")],
    ["Prix", l.some((p) => p.price_millimes != null || p.variants.some((v) => v.price_millimes != null)) ? "Indiqués sur chaque fiche" : "Prix sur demande"], ["Réservation", c.reservation], ["Retrait et livraison", c.pickup]];
  return (
    <><section className="plein-ecran">{video ? <VideoVue media={video} /> : <Photo media={trouver(site.media, c.banner_media_id ?? vedette?.image_ids[0])} ton={c.tone} prioritaire />}<div><h1 style={{ fontSize: "var(--t-geant)", maxWidth: "14ch", marginInline: "auto" }}>{c.name}</h1><p>{c.intro}</p></div></section>
      <section className="sect decale"><h2>{ouverte ? "La collection" : "Souvenir de saison"}</h2><Texte t={c.description} className="prose grand" /></section>
      {camp ? <CampagneVue c={{ ...camp, title: "Trois créations", subtitle: "", detail: camp.detail, cta_label: f.selection ? "Préparer ma sélection" : "", cta_href: "/ma-selection", cta2_label: "" }} products={site.products} media={site.media} />
        : <section className="sect papier"><ul className="grille">{l.map((p) => <li key={p.id}><Vignette p={p} media={site.media} /></li>)}</ul></section>}
      <section className="sect decale"><h2>En pratique</h2><dl className="corps parcours" style={{ margin: 0 }}>{infos.filter(([, v]) => v).map(([k, v]) => <div key={k} style={{ borderTop: "1px solid var(--trait)", padding: "1.1rem 0", display: "grid", gridTemplateColumns: "minmax(8rem,13rem) 1fr", gap: "1rem" }}><dt className="doux">{k}</dt><dd>{v}</dd></div>)}</dl></section>
      {ouverte && <section className="sect papier decale" id="contact"><h2>Se renseigner</h2><div className="corps"><Demande kinds={f.reservation ? ["reservation", "disponibilite"] : ["disponibilite"]} objet={`Bonjour, je souhaite me renseigner sur la collection « ${c.name} ».`} date /></div></section>}</>
  );
}

export function Cheffe({ site, demo }: V) {
  const c = site.chef; const portrait = trouver(site.media, c.portrait_media_id); const gal = [...c.gallery_ids, ...c.video_ids].map((i) => trouver(site.media, i)).filter((m) => !!m);
  const par = site.achievements.filter((a) => a.kind === "parcours"); const col = site.achievements.filter((a) => a.kind !== "parcours"); const crea = c.product_ids.map((i) => site.products.find((p) => p.id === i)).filter((p) => !!p); const gestes = site.posts.filter((p) => p.kind === "video");
  const Li = ({ l }: { l: typeof par }) => <ul className="corps parcours">{l.map((a) => <li key={a.id}><span className="doux">{a.period}</span><div><h3>{a.title}</h3><p>{a.detail}</p>{a.source_url && <a className="lien" href={a.source_url} target="_blank" rel="noreferrer">Source : {a.source_label}</a>}</div></li>)}</ul>;
  return (
    <><section className={`plein-ecran ${portrait ? "de-cote" : ""}`}>{portrait ? <Photo media={portrait} ton="drape" prioritaire /> : <Photo ton="drape" prioritaire />}<div><h1>{c.name}</h1><p>{c.role}</p>{c.portrait_source_url && <p className="actions"><BoutonPublication className="btn" url={c.portrait_source_url} titre="La madeleine devient bûche">Voir le film</BoutonPublication></p>}</div></section>
      {!portrait && demo && <p className="sombre" style={{ padding: "1rem var(--marge)" }}>Emplacement du portrait pleine largeur. La photographie officielle sera ajoutée avec l’accord de la cheffe.</p>}
      <section className="sect biographie">{gal[0]?.kind === "image" && <figure className="planche"><div className="visuel carre"><Photo media={gal[0]} ton="drape" sizes="28rem" /></div><figcaption><strong>{c.name}.</strong>{c.role}</figcaption></figure>}<div><h2>De la biologie à la pâtisserie</h2><Texte t={c.biography} className="prose grand" /></div></section>
      {par.length > 0 && <section className="sect papier decale"><h2>Le parcours</h2><Li l={par} /></section>}
      <section className="parole">{gal[1]?.kind === "image" && <Photo media={gal[1]} ton="drape" sizes="100vw" />}<blockquote><p>« Ça a l’air simple, mais c’est explosif en goût. »</p><footer>{c.name}, à propos des bûches 2026</footer></blockquote></section><section className="sect decale"><h2>Créer à partir d’un déclic</h2><Texte t={c.vision} className="prose grand" /></section>
      {crea.length > 0 && <section className="sect"><div className="ouvre"><h2>Ses créations</h2><div><Lien href="/collections">Voir les collections</Lien></div></div><ul className="grille">{crea.map((p) => <li key={p.id}><Vignette p={p} media={site.media} leve /></li>)}</ul></section>}
      {gestes.length > 0 && <section className="sect papier"><div className="ouvre"><h2>Les gestes</h2><div><Lien href="/savoir-faire">Découvrir le savoir-faire</Lien></div></div><div className="rail reels" tabIndex={0} role="group" aria-label="Vidéos">{gestes.map((p) => <Reel key={p.id} post={p} media={trouver(site.media, p.media_id)} />)}</div></section>}
      {col.length > 0 && <section className="sect decale"><h2>Collaborations et publications</h2><Li l={col} /></section>}
      {gal.length > 2 && <section className="sect papier"><ul className="grille galerie">{gal.slice(2).map((m) => <li key={m.id}><div className="visuel" style={{ aspectRatio: "1/1" }}>{m.kind === "video" ? <VideoVue media={m} /> : <Photo media={m} ton="drape" />}</div></li>)}</ul></section>}
      <section className="bande"><div className="t"><h2>Suivre la cheffe</h2><p>Recettes, coulisses et show cookings : Kawther Hattab partage son quotidien sur Instagram.</p>{c.instagram_url && <a className="btn" href={c.instagram_url} target="_blank" rel="noreferrer">Voir @kawther.hattab</a>}</div><div className="visuel profond"><Photo media={trouver(site.media, "ete-cheffe")} ton="rose" sizes="50vw" /></div></section></>
  );
}

export function Maison({ site }: V) {
  const s = site.settings;
  return <><section className="plein-ecran"><Photo media={trouver(site.media, site.store?.media_id)} ton="pistache" prioritaire /><div><h1>La maison</h1><p>{s.house_intro}</p></div></section>
    <section className="sect decale"><h2>Un nom, un souvenir</h2><Texte t={s.house_body} className="prose grand" /></section>
    <section className="sect papier biographie"><figure className="planche"><div className="visuel carre"><Photo media={trouver(site.media, "ph-cheffe-sourire") ?? trouver(site.media, site.chef.gallery_ids[0] ?? site.chef.portrait_media_id)} ton="drape" sizes="28rem" /></div><figcaption><strong>{site.chef.name}.</strong></figcaption></figure><div><h2>La cheffe</h2><div className="prose grand"><p>{site.chef.intro}</p></div><p style={{ marginTop: "1.6rem" }}><Lien className="btn" href="/la-cheffe">Rencontrer la cheffe</Lien></p></div></section>
    <section className="sect"><div className="ouvre"><h2>Nous retrouver</h2><div><Lien href="/boutique">Préparer ma visite</Lien></div></div><Lieu site={site} /></section></>;
}
export function SavoirFaire({ site }: V) {
  const tons = ["vanille", "noisette", "drape", "orange"] as const; const images = ["film-dessin", "film-moule", "film-solaire-glacage", "film-solaire"];
  return <div className="pousse"><Fil chemin={[["Le savoir-faire"]]} /><PageTete titre="L’art du geste" texte="Quatre temps, de la première ligne sur le papier à la vitrine." />
    <ol className="etapes" style={{ padding: "0 var(--marge)" }}>{site.settings.savoir_faire.split(/\n{2,}/).map((b, i) => { const [t, ...r] = b.split("\n"); return <li key={t}><div className="visuel leve"><Photo media={trouver(site.media, images[i])} ton={tons[i % 4]} sizes="(max-width:820px) 100vw, 60vw" /></div><div className="t"><h2>{t}</h2><p>{r.join(" ")}</p></div></li>; })}</ol>
    <section className="sect papier"><div className="ouvre"><h2>En images</h2></div><div className="rail reels" tabIndex={0} role="group" aria-label="Vidéos">{site.posts.filter((p) => p.kind === "video").map((p) => <Reel key={p.id} post={p} media={trouver(site.media, p.media_id)} />)}</div></section></div>;
}
export const Journal = ({ site }: V) => <div className="pousse"><Fil chemin={[["Le journal"]]} /><PageTete titre="Le journal de la maison" /><div style={{ padding: "0 var(--marge) var(--souffle)" }}>{site.articles.length ? <Articles site={site} /> : <p>Le premier article paraîtra bientôt.</p>}</div></div>;
export function ArticleVue({ site, a }: V & { a: Article }) {
  return <div className="pousse"><Fil chemin={[["Le journal", "/journal"], [a.title]]} /><article><PageTete titre={a.title} texte={a.excerpt} /><div style={{ padding: "0 var(--marge)" }}><div className="visuel profond" style={{ height: "min(70vh,42rem)" }}><Photo media={trouver(site.media, a.media_id)} ton={a.tone} /></div></div>
    <div className="sect decale"><p className="doux" style={{ gridColumn: "1/5" }}>{formatDate(a.published_on)}</p><div className="corps"><Texte t={a.body} className="prose grand" />{a.source_url && <p style={{ marginTop: "2rem" }}>{a.source_url.includes("instagram") ? <BoutonPublication url={a.source_url} titre={a.title}>Voir la publication d’origine</BoutonPublication> : <Lien href={a.source_url}>Lire la publication d’origine</Lien>}</p>}</div></div></article>
    {site.articles.length > 1 && <section className="sect papier"><div className="ouvre"><h2>À lire aussi</h2></div><Articles site={site} n={3} sauf={a.id} /></section>}</div>;
}
export const Boutique = ({ site }: V) => <div className="pousse"><Fil chemin={[["Nous retrouver"]]} /><PageTete titre="Nous retrouver" texte="La boutique et son salon se trouvent aux Jardins de Carthage." /><div style={{ padding: "0 var(--marge) var(--souffle)" }}><Lieu site={site} /></div>
  <section className="bande"><div className="t"><h2>Une question</h2><p>Disponibilité, réservation, allergènes : écrivez à la boutique ou appelez-la directement.</p><Lien className="btn" href="/contact">Écrire à la boutique</Lien></div><div className="visuel profond"><Photo media={trouver(site.media, "ph-vitrine-individuels") ?? trouver(site.media, site.store?.media_id)} ton="rose" sizes="50vw" /></div></section></div>;
export const Contact = ({ site }: V) => <div className="pousse"><Fil chemin={[["Contact"]]} /><PageTete titre="Contact" /><div style={{ padding: "0 var(--marge) var(--souffle)" }}><Demande kinds={site.settings.features.events ? ["contact", "disponibilite", "evenement"] : ["contact", "disponibilite"]} /></div><section className="sect papier"><Lieu site={site} /></section></div>;
export const Evenements = ({ site }: V) => <div className="pousse"><Fil chemin={[["Événements"]]} /><PageTete titre="Une émotion à partager" texte="Pièces montées, anniversaires, show cooking : racontez l’occasion, la maison vous dira ce qu’elle peut imaginer." />
  {trouver(site.media, "boucle-mariage") && <section className="sect papier biographie"><figure className="planche"><div className="visuel vertical"><VideoVue media={trouver(site.media, "boucle-mariage")!} /></div><figcaption><strong>Gâteau de mariage.</strong>Show cooking, novembre 2026</figcaption></figure><div><h2>Terminé sous vos yeux</h2><div className="prose grand"><p>Un samedi soir de novembre, Kawther Hattab a pris la poche devant les invités. Pointe après pointe, la crème a recouvert le gâteau des mariés.</p><p>Des pâtisseries individuelles ont suivi, servies à l’assiette. Pour votre réception, les conditions se discutent avec la maison.</p></div></div></section>}
  <section className="sect decale"><h2>Parler de votre événement</h2><div className="corps"><Demande kinds={["evenement", "personnalisation"]} occasion date /></div></section></div>;
export const Selection = ({ site }: V) => <div className="pousse"><Fil chemin={[["Ma sélection gourmande"]]} /><PageTete titre="Ma sélection gourmande" /><MaSelection products={site.products} media={site.media} /></div>;
export const PageTexte = ({ titre, texte }: { titre: string; texte: string }) => <div className="pousse"><Fil chemin={[[titre]]} /><PageTete titre={titre} /><div style={{ padding: "0 var(--marge) var(--souffle)" }}><Texte t={texte} /></div></div>;
export const Introuvable = () => <div className="pousse"><div className="page-tete"><h1>Cette page n’existe plus</h1><p>La création a peut-être quitté la vitrine. Retrouvez celles du moment dans le catalogue.</p><p><Lien className="btn" href="/creations">Voir nos créations</Lien></p></div></div>;
