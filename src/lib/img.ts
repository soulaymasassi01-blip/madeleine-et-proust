import type { Media, Ton } from "@/domain/types";
/** Dans Next, les images importées passent par l'optimiseur (AVIF/WebP, plusieurs largeurs). */
const OPT = process.env.NEXT_PUBLIC_IMG_OPT === "1";
const LARGEURS = [640, 1080, 1920];
export function sources(m: Media | null | undefined, ton: Ton) {
  if (m && m.kind === "image" && m.rights !== "placeholder") {
    const set = OPT && !m.url.startsWith("blob:") && !m.url.startsWith("data:") ? LARGEURS.map((w) => `/_next/image?url=${encodeURIComponent(m.url)}&w=${w}&q=75 ${w}w`).join(", ") : undefined;
    return { src: m.url, set, avif: undefined, alt: m.alt, provisoire: false, pos: `${m.focal_x}% ${m.focal_y}%` };
  }
  const t = m?.rights === "placeholder" ? (m.id.replace("matiere-", "") as Ton) : ton;
  return { src: matiere(t, 1600), set: `${matiere(t, 640)} 640w, ${matiere(t, 1600)} 1600w`, avif: `${matiere(t, 640, "avif")} 640w, ${matiere(t, 1600, "avif")} 1600w`, alt: "", provisoire: true, pos: "50% 50%" };
}
declare global { var __MATIERES__: Record<string, string> | undefined }
export const matiere = (t: Ton, w: 640 | 1600, ext = "webp") => globalThis.__MATIERES__?.[t] ?? `/matieres/${t}-${w}.${ext}`;
