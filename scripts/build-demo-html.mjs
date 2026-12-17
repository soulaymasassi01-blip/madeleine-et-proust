// Assemble la démonstration en un seul fichier HTML, ouvrable sans installation ni serveur.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
fs.mkdirSync("dist-demo", { recursive: true }); const nav = path.resolve("standalone/nav.tsx");
execFileSync("npx", ["tailwindcss", "-i", "src/styles/admin.css", "-o", "dist-demo/admin.css", "--minify"], { stdio: ["ignore", "ignore", "inherit"] });
const css = await build({ stdin: { contents: '@import "./src/styles/polices.css"; @import "./src/styles/site.css";', loader: "css", resolveDir: "." }, bundle: true, minify: true, write: false, loader: { ".woff2": "dataurl", ".woff": "empty" }, logLevel: "error" });
const js = await build({ entryPoints: ["standalone/main.tsx"], bundle: true, minify: true, format: "iife", target: "es2022", write: false, jsx: "automatic", alias: { "@": path.resolve("src"), "next/link": nav, "next/navigation": nav }, define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_IMG_OPT": '"0"' }, logLevel: "error", legalComments: "none" });
const images = Object.fromEntries(fs.readdirSync("public/matieres").filter((f) => f.endsWith("-1600.webp")).map((f) => [f.replace("-1600.webp", ""), `data:image/webp;base64,${fs.readFileSync(`public/matieres/${f}`).toString("base64")}`]));
const TYPES = { ".webp": "image/webp", ".png": "image/png", ".mp4": "video/mp4" };
const film = Object.fromEntries(fs.readdirSync("public/film").map((f) => [`/film/${f}`, [TYPES[path.extname(f)], fs.readFileSync(`public/film/${f}`).toString("base64")]]));
const sur = (s) => s.replace(/<\/script/gi, "<\\/script"); const sortie = "dist-demo/Demonstration Madeleine et Proust.html";
fs.writeFileSync(sortie, `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><title>Madeleine et Proust (démonstration)</title><link rel="icon" href="data:image/svg+xml;base64,${fs.readFileSync("src/app/icon.svg").toString("base64")}">
<style>${css.outputFiles[0].text}</style><style>${fs.readFileSync("dist-demo/admin.css", "utf8")}</style></head>
<body style="margin:0;background:#fef0de"><div id="racine"></div><noscript>Cette démonstration a besoin de JavaScript.</noscript>
<script>globalThis.__MATIERES__=${JSON.stringify(images)}</script><script>globalThis.__FICHIERS__=${JSON.stringify(film)}</script><script>${sur(js.outputFiles[0].text)}</script></body></html>`);
fs.rmSync("dist-demo/admin.css"); console.log(sortie, `${(fs.statSync(sortie).size / 1e6).toFixed(2)} Mo`);
