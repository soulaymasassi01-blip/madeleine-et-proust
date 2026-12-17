import fs from "node:fs";
import { seed } from "../src/domain/seed";
import type { Table } from "../src/domain/types";
/** Contenu initial de production. Les demandes et comptes fictifs de la démonstration en sont exclus. */
const db = seed(); const q = (v: unknown) => `$contenu$${JSON.stringify(v)}$contenu$::jsonb`;
const simples: Table[] = ["media", "categories"]; const apres: Table[] = ["collections", "seasonal_campaigns", "homepage_sections", "hero_settings", "chef_profile", "chef_achievements", "journal_articles", "instagram_posts", "stores", "site_settings"];
const ins = (t: Table) => `insert into public.${t} select * from jsonb_populate_recordset(null::public.${t}, ${q(db[t])}) on conflict (id) do nothing;`;
// Les fiches sont créées sans leurs collections, qui référencent elles-mêmes des fiches.
fs.writeFileSync("supabase/seed.sql", ["-- Généré par « npm run seed:sql ». Ne pas modifier à la main.", "begin;", ...simples.map(ins), `select public.save_products(${q(db.products.map((p) => ({ ...p, collection_ids: [] })))});`, ...apres.map(ins), `insert into public.product_collections select p->>'id', c from jsonb_array_elements(${q(db.products)}) p, jsonb_array_elements_text(p->'collection_ids') c on conflict do nothing;`, "commit;", ""].join("\n"));
