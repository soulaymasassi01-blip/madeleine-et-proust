"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Menu, Pause, Play, Search, ShoppingBag, X } from "lucide-react";
import type { InstaPost, Media, Product, Settings, Ton } from "@/domain/types";
import { filterProducts, NO_FILTERS, servingsLabel } from "@/domain/logic";
import { useSite } from "./contexte";
import { Photo } from "./visuel";

/** <dialog> natif : piège à focus, touche Échap et retour du focus assurés par le navigateur. */
export function Fenetre({ ouvert, fermer, className, label, children }: { ouvert: boolean; fermer: () => void; className: string; label: string; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = r.current; if (!d) return;
    if (ouvert && !d.open) { d.showModal(); document.documentElement.style.overflow = "hidden"; }
    if (!ouvert && d.open) d.close();
    return () => { document.documentElement.style.overflow = ""; };
  }, [ouvert]);
  return <dialog ref={r} className={className} aria-label={label} onClose={fermer} onClick={(e) => { if (e.target === r.current) fermer(); }}>{ouvert && children}</dialog>;
}

const LIENS = [["/creations", "Nos créations"], ["/collections", "Les collections"], ["/la-maison", "La maison"], ["/la-cheffe", "La cheffe"], ["/boutique", "Nous retrouver"]] as const;
const CLAIRES = /^\/(la-cheffe|la-maison|collections\/[^/]+)?$/;

export function EnTete({ settings, logo, products, media }: { settings: Settings; logo: Media | null; products: Product[]; media: Media[] }) {
  const path = usePathname(); const [fixe, setFixe] = useState(false); const [menu, setMenu] = useState(false); const [rech, setRech] = useState(false);
  const { lignes } = useSite();
  useEffect(() => { const f = () => setFixe(window.scrollY > 60); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  useEffect(() => { setMenu(false); setRech(false); }, [path]);
  const L = ({ i }: { i: number }) => <Link href={LIENS[i][0]} aria-current={path.startsWith(LIENS[i][0]) ? "page" : undefined}>{LIENS[i][1]}</Link>;
  const n = lignes.reduce((a, l) => a + l.quantity, 0);
  return (
    <header className={`tete ${CLAIRES.test(path) ? "claire" : ""} ${fixe ? "fixe" : ""}`}>
      <div className="tete-in">
        <div><button className="ico mob" onClick={() => setMenu(true)} aria-label="Ouvrir le menu"><Menu size={24} strokeWidth={1.4} /></button>
          <nav className="g" aria-label="Navigation principale"><L i={0} /><L i={1} /><L i={2} /></nav></div>
        <Link href="/" className="marque">{logo ? <img src={logo.url} alt={settings.site_name} /> : settings.site_name}</Link>
        <nav className="d" aria-label="Accès rapides">
          <span className="large"><L i={3} /></span><span className="large"><L i={4} /></span>
          <button className="ico" onClick={() => setRech(true)} aria-label="Rechercher une création"><Search size={20} strokeWidth={1.5} /></button>
          {settings.features.selection && <Link className="ico" href="/ma-selection" aria-label={`Ma sélection, ${n} création${n > 1 ? "s" : ""}`}><ShoppingBag size={20} strokeWidth={1.5} />{n > 0 && <span>{n}</span>}</Link>}
        </nav>
      </div>
      <Fenetre ouvert={menu} fermer={() => setMenu(false)} className="menu" label="Menu">
        <div style={{ display: "flex", justifyContent: "flex-end" }}><button className="ico" onClick={() => setMenu(false)} aria-label="Fermer le menu"><X size={26} strokeWidth={1.4} /></button></div>
        <nav aria-label="Menu"><ul>{LIENS.map(([h, t]) => <li key={h}><Link href={h} onClick={() => setMenu(false)}>{t}</Link></li>)}</ul></nav>
        <a className="lien" style={{ alignSelf: "flex-start" }} href={settings.instagram_url ?? "#"} target="_blank" rel="noreferrer">Instagram</a>
      </Fenetre>
      <Fenetre ouvert={rech} fermer={() => setRech(false)} className="recherche" label="Recherche"><Recherche products={products} media={media} fermer={() => setRech(false)} /></Fenetre>
    </header>
  );
}

function Recherche({ products, media, fermer }: { products: Product[]; media: Media[]; fermer: () => void }) {
  const [q, setQ] = useState(""); const router = useRouter();
  const res = useMemo(() => filterProducts(products, { ...NO_FILTERS, q }).slice(0, 9), [q, products]);
  return (
    <form onSubmit={(e) => { e.preventDefault(); fermer(); router.push(`/creations?q=${encodeURIComponent(q)}`); }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><label htmlFor="rech">Une création, une saveur</label><button type="button" className="ico" onClick={fermer} aria-label="Fermer la recherche"><X size={24} strokeWidth={1.4} /></button></div>
      <input id="rech" autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pistache, chocolat" autoComplete="off" />
      <p aria-live="polite" className="doux" style={{ marginTop: "1rem" }}>{q ? (res.length ? `${res.length} création${res.length > 1 ? "s" : ""}` : "Aucune création ne correspond. Essayez une saveur, par exemple « noisette ».") : "Quelques créations de la maison"}</p>
      <ul>{res.map((p) => <li key={p.id}><Link href={`/creations/${p.slug}`} onClick={fermer}><span className="visuel"><Photo media={media.find((m) => m.id === p.image_ids[0])} ton={p.tone} sizes="72px" /></span><span><span style={{ font: "450 1.15rem/1.2 var(--titre)", display: "block" }}>{p.name}</span><small className="doux">{p.tagline}</small></span></Link></li>)}</ul>
    </form>
  );
}

const embed = (url: string) => { const m = /instagram\.com\/(?:p|reel)\/([\w-]+)/.exec(url); return m ? `https://www.instagram.com/p/${m[1]}/embed/` : null; };

/** Le film original s'il est dans le dossier « Films » de la médiathèque, sinon le lecteur officiel d'Instagram, chargé au clic. */
export function Publication({ films }: { films: Media[] }) {
  const { publication: p, fermer } = useSite(); const src = p && embed(p.url); const film = p && films.find((m) => m.source_url === p.url);
  if (film) return <Fenetre ouvert fermer={fermer} className="film" label={p!.titre}><header><span>{p!.titre}</span><button className="ico" onClick={fermer} aria-label="Fermer"><X size={22} strokeWidth={1.5} /></button></header><video src={film.url} poster={film.poster_url ?? undefined} controls autoPlay playsInline aria-label={film.alt || film.title} /></Fenetre>;
  return (
    <Fenetre ouvert={!!p} fermer={fermer} className="embed" label={p?.titre ?? "Publication"}>
      <header><span>{p?.titre}</span><button className="ico" onClick={fermer} aria-label="Fermer"><X size={22} strokeWidth={1.5} /></button></header>
      {src ? <iframe src={src} title={p!.titre} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : <p style={{ padding: "2rem 1.2rem" }}>Cette story à la une ne peut être consultée que sur Instagram.</p>}
      <footer>Contenu affiché par Instagram. <a className="lien" href={p?.url} target="_blank" rel="noreferrer">Ouvrir sur Instagram</a></footer>
    </Fenetre>
  );
}
export function BoutonPublication({ url, titre, className = "lien", children }: { url: string; titre: string; className?: string; children: ReactNode }) {
  const { ouvrir } = useSite();
  return <button type="button" className={className} onClick={() => ouvrir(url, titre)}>{children}</button>;
}
export function Reel({ post, media }: { post: InstaPost; media?: Media | null }) {
  const { ouvrir } = useSite();
  return (
    <button type="button" className="reel" onClick={() => ouvrir(post.url, post.subject)}>
      <Photo media={media} alt="" ton={post.tone} sizes="(max-width:820px) 60vw, 20vw" />
      {post.kind === "video" && <Play size={22} strokeWidth={1.3} aria-hidden />}
      <span>{post.subject}<small>{post.kind === "video" ? "Voir la vidéo" : "Voir les photographies"}</small></span>
    </button>
  );
}
export function GalerieInstagram({ posts, media }: { posts: InstaPost[]; media: Media[] }) {
  const [live, setLive] = useState(false);
  return (
    <>
      <div className={`insta ${live ? "live" : ""}`}>{posts.map((p) => live ? <iframe key={p.id} src={embed(p.url)!} title={p.subject} loading="lazy" allowFullScreen /> : <Reel key={p.id} post={p} media={media.find((m) => m.id === p.media_id)} />)}</div>
      {!live && <p style={{ marginTop: "1.6rem", display: "flex", flexWrap: "wrap", gap: "1rem 2rem", alignItems: "center" }}><button className="btn" onClick={() => setLive(true)}>Afficher les photographies de la maison</button><small className="doux">Les publications seront chargées depuis Instagram.</small></p>}
    </>
  );
}

/** Lecteur vidéo : démarre seulement à l'écran, s'arrête hors écran, ne démarre pas si l'utilisateur limite les animations ou les données. */
export function useLecture(auto: boolean, src: string | null) {
  const ref = useRef<HTMLVideoElement>(null); const [joue, setJoue] = useState(false); const pauseVoulue = useRef(false);
  useEffect(() => {
    const v = ref.current; if (!v) return;
    const eco = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!auto || eco || matchMedia("(prefers-reduced-motion: reduce)").matches) pauseVoulue.current = true;
    const on = () => setJoue(true), off = () => setJoue(false);
    v.addEventListener("play", on); v.addEventListener("pause", off);
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); else if (!pauseVoulue.current) v.play().catch(() => undefined); }, { threshold: 0.2 });
    io.observe(v);
    return () => { io.disconnect(); v.removeEventListener("play", on); v.removeEventListener("pause", off); };
  }, [auto, src]);
  const basculer = () => { const v = ref.current; if (!v) return; if (v.paused) { pauseVoulue.current = false; void v.play().catch(() => undefined); } else { pauseVoulue.current = true; v.pause(); } };
  return { ref, joue, basculer };
}
export function FondVideo({ video, mobile, poster, posterMedia, ton, pos, source, demo }: { video: Media | null; mobile: Media | null; poster?: string; posterMedia: Media | null; ton: Ton; pos: string; source: string | null; demo: boolean }) {
  const [src, setSrc] = useState<string | null>(null); const [echec, setEchec] = useState(false);
  const { ref, joue, basculer } = useLecture(true, src);
  const principal = video?.url, petit = mobile?.url;
  useEffect(() => { setEchec(false); const vue = ref.current?.ownerDocument.defaultView ?? window; const petitEcran = vue.matchMedia("(max-width: 820px) and (orientation: portrait)").matches; setSrc((petitEcran ? petit ?? principal : principal) ?? null); }, [principal, petit, ref]);
  return (
    <>
      <div className="hero-fond">
        <Photo media={posterMedia} ton={ton} prioritaire pos={pos} />
        <video ref={ref} key={src ?? "vide"} hidden={!src || echec} src={src ?? undefined} poster={poster} muted loop playsInline preload="metadata" aria-hidden tabIndex={-1} style={{ objectPosition: pos }} onError={() => setEchec(true)} />
      </div>
      <div className="hero-commandes" data-etat={!src ? "attente" : echec ? "echec" : joue ? "lecture" : "pause"}>
        {src && !echec && <button type="button" aria-label={joue ? "Pause, vidéo d’ouverture" : "Lecture, vidéo d’ouverture"} onClick={basculer}>{joue ? <Pause size={18} strokeWidth={1.5} aria-hidden /> : <Play size={18} strokeWidth={1.5} aria-hidden />}{joue ? "Pause" : "Lecture"}</button>}
        {source && <BoutonPublication url={source} titre="La madeleine devient bûche" className=""><Play size={18} strokeWidth={1.5} aria-hidden />Voir le film</BoutonPublication>}
        {!src && demo && <span className="attente">Emplacement réservé à la vidéo originale</span>}
      </div>
    </>
  );
}
export function VideoVue({ media, className }: { media: Media; className?: string }) {
  const { ref, joue, basculer } = useLecture(true, media.url);
  return <span className={className} style={{ position: "relative", display: "block", height: "100%" }}><video ref={ref} src={media.url} poster={media.poster_url ?? undefined} muted loop playsInline preload="none" aria-label={media.alt || media.title} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${media.focal_x}% ${media.focal_y}%` }} />
    <button type="button" className="ico" onClick={basculer} style={{ position: "absolute", right: 8, bottom: 8, background: "#170c09b0", color: "#fef0de" }} aria-label={joue ? "Mettre en pause" : "Lire la vidéo"}>{joue ? <Pause size={18} /> : <Play size={18} />}</button></span>;
}

/** Révélation des images : sans JavaScript, tout reste visible. */
export function Revelation() {
  const path = usePathname();
  useEffect(() => {
    document.documentElement.classList.add("js");
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("vu"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    const scan = () => document.querySelectorAll(".leve:not(.vu)").forEach((e) => io.observe(e.parentElement ? e : e));
    scan(); const mo = new MutationObserver(scan); mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [path]);
  return null;
}

export function Galerie({ product, images, videos, provisoire }: { product: Product; images: Media[]; videos: Media[]; provisoire: boolean }) {
  const [i, setI] = useState(0); const [zoom, setZoom] = useState(false); const [o, setO] = useState("50% 50%"); const x0 = useRef<number | null>(null);
  const { ouvrir } = useSite(); const vues: (Media | null)[] = images.length || videos.length ? [...images, ...videos] : [null]; const m = vues[Math.min(i, vues.length - 1)];
  const aller = (d: number) => { setZoom(false); setI((c) => (c + d + vues.length) % vues.length); };
  return (
    <div>
      <div style={{ position: "relative" }}>{m?.kind === "video" ? <div className="visuel gal-grand"><VideoVue media={m} /></div> :
        <button type="button" className={`visuel gal-grand ${zoom ? "zoom" : ""}`} aria-label={zoom ? "Réduire l’image" : "Agrandir l’image"} aria-pressed={zoom}
          onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setO(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); setZoom(!zoom); }}
          onMouseMove={(e) => { if (!zoom) return; const r = e.currentTarget.getBoundingClientRect(); setO(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }}
          onKeyDown={(e) => { if (e.key === "ArrowRight") aller(1); if (e.key === "ArrowLeft") aller(-1); }}
          onTouchStart={(e) => { x0.current = e.touches[0].clientX; }} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - (x0.current ?? 0); if (Math.abs(d) > 45 && vues.length > 1) { e.preventDefault(); aller(d < 0 ? 1 : -1); } }}>
          <span style={{ display: "block", height: "100%", transform: zoom ? "scale(2.2)" : undefined, transformOrigin: o, transition: "transform .5s" }}><Photo media={m} ton={product.tone} alt={m?.alt || product.name} prioritaire sizes="(max-width:1000px) 100vw, 55vw" /></span>
        </button>}
      {provisoire && <span className="note-visuel">Visuel de matière provisoire</span>}</div>
      <div className="gal-min">
        {vues.length > 1 && vues.map((v, k) => <button key={k} type="button" aria-current={k === i} aria-label={`Vue ${k + 1}`} onClick={() => { setI(k); setZoom(false); }}>{v?.kind === "video" ? <span><Play size={18} /></span> : <Photo media={v} ton={product.tone} sizes="96px" />}</button>)}
        {product.source_url && <button type="button" onClick={() => ouvrir(product.source_url!, product.name)} style={{ width: "auto", minWidth: "13rem" }}><Photo ton={product.tone} sizes="208px" /><span>Voir {product.name} photographié par la maison</span></button>}
      </div>
    </div>
  );
}

export function ChoixProduit({ product, actif }: { product: Product; actif: boolean }) {
  const { ajouter, lignes } = useSite(); const dispo = product.variants.filter((v) => v.available);
  const [v, setV] = useState(dispo[0]?.label ?? ""); const [ok, setOk] = useState(false);
  const deja = lignes.some((l) => l.product_id === product.id && l.variant === v); const choisi = dispo.find((x) => x.label === v);
  return (
    <>
      {dispo.length > 1 && <fieldset><legend style={{ marginBottom: ".6rem" }}>Format</legend><div className="choix">{dispo.map((x) => <label key={x.id}><input type="radio" name="variante" checked={x.label === v} onChange={() => { setV(x.label); setOk(false); }} /><span>{x.label}</span></label>)}</div></fieldset>}
      {choisi && servingsLabel(choisi.servings_min, choisi.servings_max) && <p style={{ marginTop: ".8rem" }}>Pour {servingsLabel(choisi.servings_min, choisi.servings_max)}</p>}
      {actif && <div className="actions-col"><button type="button" className="btn plein" onClick={() => { ajouter({ product_id: product.id, variant: v, quantity: 1 }); setOk(true); }}>Ajouter à ma sélection</button>
        <p aria-live="polite" style={{ minHeight: "1.6rem" }}>{(ok || deja) && <>Dans votre sélection. <Link className="lien" href="/ma-selection">Voir ma sélection</Link></>}</p></div>}
    </>
  );
}
export function Partager({ titre }: { titre: string }) {
  const [etat, setEtat] = useState("");
  return <button type="button" className="lien" onClick={async () => { try { if (navigator.share) await navigator.share({ title: titre, url: location.href }); else { await navigator.clipboard.writeText(location.href); setEtat("Lien copié"); } } catch { /* partage annulé */ } }}>{etat || "Partager"}</button>;
}
