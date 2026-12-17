import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { TAILLE_MAX, typeReel } from "@/domain/admin-api";
import { DEMO, DEMO_DIR } from "@/server/env";
/** Fichiers importés pendant une démonstration. Cette route n'existe pas en production. */
const NOM = /^[0-9a-f-]{36}\.(jpg|png|webp|avif|mp4|webm)$/;
const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif", mp4: "video/mp4", webm: "video/webm" };
const dossier = path.join(DEMO_DIR, "medias");
type Ctx = { params: Promise<{ nom: string }> };
export async function PUT(req: Request, { params }: Ctx) {
  const { nom } = await params; const site = req.headers.get("sec-fetch-site");
  if (!DEMO || !NOM.test(nom)) return new Response(null, { status: 404 });
  if (!(await cookies()).get("demo-role") || (site && site !== "same-origin")) return new Response(null, { status: 403 });
  if (Number(req.headers.get("content-length") ?? 0) > TAILLE_MAX) return new Response(null, { status: 413 });
  const b = new Uint8Array(await req.arrayBuffer()); if (b.length > TAILLE_MAX) return new Response(null, { status: 413 });
  if (typeReel(b) !== TYPES[nom.split(".")[1]]) return new Response("Le contenu du fichier ne correspond pas à son format", { status: 415 });
  fs.mkdirSync(dossier, { recursive: true }); fs.writeFileSync(path.join(dossier, nom), b); return new Response(null, { status: 201 });
}
export async function GET(req: Request, { params }: Ctx) {
  const { nom } = await params; const f = path.join(dossier, nom); if (!DEMO || !NOM.test(nom) || !fs.existsSync(f)) return new Response(null, { status: 404 });
  const total = fs.statSync(f).size; const h: Record<string, string> = { "content-type": TYPES[nom.split(".")[1]], "accept-ranges": "bytes", "x-content-type-options": "nosniff", "cache-control": "public, max-age=31536000, immutable" };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? ""); const lire = (a: number, z: number) => { const fd = fs.openSync(f, "r"); const o = Buffer.alloc(z - a + 1); fs.readSync(fd, o, 0, o.length, a); fs.closeSync(fd); return new Uint8Array(o); };
  if (!m) return new Response(lire(0, total - 1), { headers: { ...h, "content-length": String(total) } });
  const a = m[1] ? Number(m[1]) : Math.max(0, total - Number(m[2])); const z = m[1] && m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
  if (a > z || a >= total) return new Response(null, { status: 416, headers: { "content-range": `bytes */${total}` } });
  return new Response(lire(a, z), { status: 206, headers: { ...h, "content-range": `bytes ${a}-${z}/${total}`, "content-length": String(z - a + 1) } });
}
