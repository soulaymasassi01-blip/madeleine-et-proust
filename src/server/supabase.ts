import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database, Table } from "@/domain/types";
import { SUPABASE_ANON, SUPABASE_URL } from "./env";

/** Lecture publique : clé anonyme, donc uniquement ce que les politiques RLS laissent passer. */
export const clientPublic = () => createClient(SUPABASE_URL, SUPABASE_ANON, { auth: { persistSession: false } });
/** Clé de service : réservée aux demandes clients et aux invitations, jamais envoyée au navigateur. */
export const clientService = () => {
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY; if (!k) throw new Error("SUPABASE_SERVICE_ROLE_KEY manquante");
  return createClient(SUPABASE_URL, k, { auth: { persistSession: false, autoRefreshToken: false } });
};
export async function clientSession() {
  const c = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON, { cookies: { getAll: () => c.getAll(), setAll: (l) => { try { l.forEach(({ name, value, options }) => c.set(name, value, options)); } catch { /* composant serveur : proxy.ts rafraîchit la session */ } } } });
}
type C = ReturnType<typeof clientPublic>;
const PUBLIQUES = ["categories", "collections", "seasonal_campaigns", "media", "hero_settings", "homepage_sections", "chef_profile", "chef_achievements", "journal_articles", "instagram_posts", "stores", "site_settings"] as const;
const PRIVEES = ["requests", "profiles", "audit_logs"] as const;
export async function lireBase(c: C, admin: boolean): Promise<Database> {
  const vue = (t: string) => (t === "products" ? (admin ? "products_admin" : "catalogue") : t);
  const tables: Table[] = ["products", ...PUBLIQUES, ...(admin ? PRIVEES : [])];
  const r = await Promise.all(tables.map(async (t) => {
    let q = c.from(vue(t)).select("*"); if (t === "audit_logs") q = q.order("at", { ascending: false }).limit(300); if (t === "requests") q = q.order("created_at", { ascending: false }).limit(2000);
    const { data, error } = await q; if (error) throw new Error(`${t} : ${error.message}`); return [t, data] as const;
  }));
  return { requests: [], profiles: [], audit_logs: [], ...Object.fromEntries(r) } as unknown as Database;
}
