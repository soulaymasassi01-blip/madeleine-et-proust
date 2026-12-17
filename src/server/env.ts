import "server-only";
import path from "node:path";
import os from "node:os";
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
/** Sans base configurée, l'application reste une démonstration : contenu fictif, aucune donnée réelle, aucune indexation. */
export const DEMO = process.env.DEMO_MODE === "true" || !SUPABASE_URL || !SUPABASE_ANON;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const DEMO_DIR = process.env.DEMO_DATA_DIR ?? path.join(process.env.VERCEL ? os.tmpdir() : process.cwd(), ".demo-data");
