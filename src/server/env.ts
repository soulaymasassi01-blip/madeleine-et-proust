import "server-only";
import path from "node:path";
import os from "node:os";
export const APPWRITE_ENDPOINT = (process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ?? "https://cloud.appwrite.io/v1").replace(/\/$/, "");
export const APPWRITE_PROJECT = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID ?? "";
export const APPWRITE_KEY = process.env.APPWRITE_API_KEY ?? "";
/** Sans Appwrite configuré, l'application reste une démonstration : aucune donnée réelle, aucune indexation. */
export const DEMO = process.env.DEMO_MODE === "true" || !APPWRITE_PROJECT || !APPWRITE_KEY;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, "");
export const DEMO_DIR = process.env.DEMO_DATA_DIR ?? path.join(process.env.VERCEL ? os.tmpdir() : process.cwd(), ".demo-data");
