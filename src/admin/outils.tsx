"use client";
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { AdminApi, Resultat, Session } from "@/domain/admin-api";
import type { Database, Media, Row, Table } from "@/domain/types";
import { sources } from "@/lib/img";

export interface Ctx {
  db: Database; api: AdminApi; session: Session; demo: boolean; aller: (ecran: string) => void; lien: (ecran: string) => string; dire: (m: string, mal?: boolean) => void;
  garder: <T extends Table>(t: T, r: Row<T>, message?: string) => Promise<Resultat<Row<T>>>; oter: (t: Table, id: string, message: string) => Promise<boolean>; recharger: () => Promise<void>; salir: (v: boolean) => void;
}
export const C = createContext<Ctx>(null as never); export const useAdmin = () => useContext(C);

export function Boite({ ouvert, fermer, titre, children, large }: { ouvert: boolean; fermer: () => void; titre: string; children: ReactNode; large?: boolean }) {
  const r = useRef<HTMLDialogElement>(null); useEffect(() => { const d = r.current; if (ouvert && !d?.open) d?.showModal(); if (!ouvert && d?.open) d.close(); }, [ouvert]);
  return <dialog ref={r} onClose={fermer} aria-label={titre} style={large ? { width: "min(90rem,96vw)" } : undefined}>{ouvert && <><div className="flex items-center justify-between gap-4 border-0 border-b border-solid border-trait px-5 py-3"><h2>{titre}</h2><button type="button" className="b" onClick={fermer}>Fermer</button></div><div className="p-5">{children}</div></>}</dialog>;
}
/** Confirmation qui nomme l'élément concerné, dans la page : pas de fenêtre système. */
export function Confirmer({ libelle, question, action }: { libelle: string; question: string; action: () => void }) {
  const [o, setO] = useState(false);
  return <><button type="button" className="b d" onClick={() => setO(true)}>{libelle}</button><Boite ouvert={o} fermer={() => setO(false)} titre={libelle}><p className="mb-5 max-w-prose">{question}</p><div className="flex gap-2"><button type="button" className="b p" onClick={() => { setO(false); action(); }}>{libelle}</button><button type="button" className="b" onClick={() => setO(false)}>Garder</button></div></Boite></>;
}
export function Carte({ titre, aide, children, actions }: { titre?: string; aide?: string; children: ReactNode; actions?: ReactNode }) {
  return <section className="rounded-lg border border-solid border-trait bg-carte p-5">{(titre || actions) && <div className="mb-4 flex flex-wrap items-start justify-between gap-2"><div>{titre && <h2>{titre}</h2>}{aide && <p className="aide">{aide}</p>}</div>{actions}</div>}{children}</section>;
}
export function Entete({ titre, aide, children }: { titre: string; aide?: string; children?: ReactNode }) { return <header className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h1>{titre}</h1>{aide && <p className="mt-1 max-w-[65ch] text-gris">{aide}</p>}</div><div className="flex flex-wrap gap-2">{children}</div></header>; }
export function Champ({ l, aide, err, children }: { l: string; aide?: string; err?: string; children: (p: { id: string; "aria-invalid": boolean; "aria-describedby"?: string; className: string }) => ReactNode }) {
  const id = useId(); return <div className="c"><label htmlFor={id} className="mb-1 block font-medium">{l}</label>{children({ id, "aria-invalid": !!err, "aria-describedby": err ? `${id}e` : undefined, className: "i" })}{aide && <small>{aide}</small>}{err && <p className="e" id={`${id}e`}>{err}</p>}</div>;
}
export const Mini = ({ m, t = 56 }: { m?: Media | null; t?: number }) => { if (m?.kind === "video" && !m.poster_url) return <span className="grid place-items-center rounded bg-encre text-[11px] text-white" style={{ width: t, height: t }}>Vidéo</span>; const s = m?.kind === "video" ? m.poster_url! : m ? sources({ ...m }, "cacao").src : ""; return m ? <img src={s} alt="" width={t} height={t} style={{ width: t, height: t, objectFit: "cover", borderRadius: 4 }} loading="lazy" /> : <span className="grid place-items-center rounded bg-fond text-center text-[11px] leading-tight text-gris" style={{ width: t, height: t }}>Sans photo</span>; };

/** Aperçu fidèle : le vrai composant du site, rendu dans un cadre à la largeur réelle de l'écran simulé. */
export function Apercu({ children, hauteur = 900 }: { children: ReactNode; hauteur?: number }) {
  const [mobile, setMobile] = useState(false); const boite = useRef<HTMLDivElement>(null); const cadre = useRef<HTMLIFrameElement>(null); const [corps, setCorps] = useState<HTMLElement | null>(null); const [w, setW] = useState(600); const L = mobile ? 390 : 1440, H = mobile ? 780 : hauteur; const k = Math.min(1, w / L);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(e.contentRect.width)); if (boite.current) o.observe(boite.current); return () => o.disconnect(); }, []);
  useEffect(() => { const d = cadre.current?.contentDocument; if (!d) return; d.head.innerHTML = ""; document.querySelectorAll('link[rel="stylesheet"],style').forEach((n) => d.head.appendChild(d.importNode(n, true))); const b = d.createElement("base"); b.href = location.href; d.head.prepend(b); d.body.style.margin = "0"; d.documentElement.lang = "fr"; setCorps(d.body); }, []);
  return <div><div className="mb-2 flex gap-2" role="group" aria-label="Format de l’aperçu"><button type="button" className="b" aria-pressed={!mobile} onClick={() => setMobile(false)} style={!mobile ? { borderColor: "#231a17" } : {}}>Ordinateur</button><button type="button" className="b" aria-pressed={mobile} onClick={() => setMobile(true)} style={mobile ? { borderColor: "#231a17" } : {}}>Téléphone</button></div>
    <div ref={boite} style={{ height: H * k, overflow: "hidden", display: "flex", justifyContent: mobile ? "center" : undefined }}><iframe ref={cadre} title="Aperçu" style={{ width: L, height: H, border: 0, transform: `scale(${k})`, transformOrigin: mobile ? "top center" : "0 0", flex: "none", background: "#fdf0df" }} /></div>
    {corps && createPortal(<div className="site" onClickCapture={(e) => { if ((e.target as HTMLElement).closest?.("a")) { e.preventDefault(); e.stopPropagation(); } }}>{children}</div>, corps)}</div>;
}

const charger = <E extends HTMLElement>(el: E, ok: string, src: (e: E) => void) => new Promise<E>((res, rej) => { el.addEventListener(ok, () => res(el), { once: true }); el.addEventListener("error", () => rej(new Error("Fichier illisible")), { once: true }); src(el); });
const enWebp = (c: HTMLCanvasElement, q = 0.82) => new Promise<Blob>((r, j) => c.toBlob((b) => (b ? r(b) : j(new Error("Conversion impossible"))), "image/webp", q));
export interface Recadrage { x: number; y: number; w: number; h: number }
/** Redimensionne (2400 px maximum) et convertit en WebP avant l'envoi. */
export async function preparerImage(src: string, nom: string, rec?: Recadrage) {
  const i = await charger(new Image(), "load", (e) => { e.crossOrigin = "anonymous"; e.src = src; }); const r = rec ?? { x: 0, y: 0, w: i.naturalWidth, h: i.naturalHeight }; const k = Math.min(1, 2400 / Math.max(r.w, r.h)); const c = document.createElement("canvas"); c.width = Math.round(r.w * k); c.height = Math.round(r.h * k);
  c.getContext("2d")!.drawImage(i, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height); return { file: new File([await enWebp(c)], nom.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" }), width: c.width, height: c.height };
}
/** Dimensions de la vidéo et image de couverture prise au début du film. */
export async function preparerVideo(f: File) {
  const u = URL.createObjectURL(f); try { const v = document.createElement("video"); v.muted = true; v.preload = "auto"; await charger(v, "loadeddata", (e) => { e.src = u; }); await charger(v, "seeked", (e) => { e.currentTime = Math.min(0.6, (e.duration || 1) / 2); }); const k = Math.min(1, 1920 / v.videoWidth); const c = document.createElement("canvas"); c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height); return { width: v.videoWidth, height: v.videoHeight, poster: new File([await enWebp(c)], "couverture.webp", { type: "image/webp" }) }; } finally { URL.revokeObjectURL(u); }
}
export const telecharger = (nom: string, contenu: string, type: string) => { const a = document.createElement("a"); const u = URL.createObjectURL(new Blob([contenu], { type })); a.href = u; a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); };
