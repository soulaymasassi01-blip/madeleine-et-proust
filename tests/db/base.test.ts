import assert from "node:assert/strict";
import fs from "node:fs";
import { before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { publicSite } from "../../src/domain/logic";
import { seed } from "../../src/domain/seed";
import { schemas, type Database, type Product } from "../../src/domain/types";

/* Les migrations réelles, exécutées dans un vrai PostgreSQL (PGlite), avec les rôles de Supabase. */
const db = new PGlite(); const ADMIN = "00000000-0000-0000-0000-000000000001", EDIT = "00000000-0000-0000-0000-000000000002", INCONNU = "00000000-0000-0000-0000-000000000003";
async function comme<T>(role: "anon" | "authenticated" | "service_role", uid: string | null, f: () => Promise<T>) { await db.exec(`set role ${role}; select set_config('request.uid','${uid ?? ""}',false);`); try { return await f(); } finally { await db.exec("reset role"); } }
const lire = async <T = Record<string, unknown>>(q: string, p: unknown[] = []) => (await db.query<T>(q, p)).rows; const refuse = (f: () => Promise<unknown>, m?: RegExp) => assert.rejects(f, m ?? /permission denied|row-level security/);
before(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid',true),'')::uuid $$; grant usage on schema auth to public;
    create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]); create table storage.objects(id uuid, bucket_id text); alter table storage.objects enable row level security;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  for (const f of fs.readdirSync("supabase/migrations").sort()) await db.exec(fs.readFileSync(`supabase/migrations/${f}`, "utf8"));
  await db.exec(fs.readFileSync("supabase/seed.sql", "utf8"));
  await db.exec(`insert into auth.users values ('${ADMIN}'),('${EDIT}'),('${INCONNU}'); insert into public.profiles values ('${ADMIN}','a@example.com','A','admin',true),('${EDIT}','e@example.com','E','editor',true)`);
});
const produit = (id: string) => seed().products.find((p) => p.id === id)!;

test("les 24 tables demandées existent, toutes protégées par RLS", async () => {
  const t = await lire<{ tablename: string; rowsecurity: boolean }>("select tablename, rowsecurity from pg_tables where schemaname='public'"); assert.ok(t.every((x) => x.rowsecurity));
  for (const n of ["profiles", "roles", "products", "product_variants", "product_images", "product_videos", "categories", "collections", "product_categories", "product_collections", "seasonal_campaigns", "media", "homepage_sections", "hero_settings", "chef_profile", "chef_achievements", "journal_articles", "instagram_posts", "stores", "contact_messages", "reservation_requests", "selection_requests", "site_settings", "audit_logs"]) assert.ok(t.some((x) => x.tablename === n), n);
});
test("le visiteur voit exactement le même catalogue que la démonstration", async () => {
  const attendu = publicSite(seed()).products.map((p) => p.id).sort(); const vu = await comme("anon", null, () => lire<Product>("select * from catalogue order by id")); assert.deepEqual(vu.map((p) => p.id), attendu);
  const o = vu.find((p) => p.id === "vanille-pecan")!; assert.deepEqual(o.variants.map((v) => v.label), ["Grand entremets", "Individuel"]); assert.deepEqual([...o.category_ids].sort(), ["a-partager", "individuelles"]);
});
test("le visiteur n'accède ni aux brouillons, ni aux notes, ni aux demandes, ni aux comptes", async () => {
  await comme("anon", null, async () => {
    assert.equal((await lire("select id from products where status<>'published'")).length, 0); assert.equal((await lire("select * from chef_achievements where verification='to_verify'")).length, 0); assert.equal((await lire("select * from journal_articles where status='draft'")).length, 0);
    for (const q of ["select internal_notes from products", "select * from products_admin", "select * from requests", "select * from contact_messages", "select * from profiles", "select * from audit_logs", "update products set price_millimes=1", "insert into contact_messages(kind,name) values('contact','abc')", `select submit_request('{"kind":"contact","name":"abc"}','k')`, `select save_product('{}')`]) await refuse(() => db.query(q));
  });
});
test("un compte connecté sans profil actif n'a aucun droit d'équipe", async () => { await comme("authenticated", INCONNU, async () => { assert.equal((await lire("select * from products_admin")).length, 0); await refuse(() => db.query("select save_product($1)", [JSON.stringify(produit("obsession"))])); }); });
test("l'éditeur modifie une fiche mais ne supprime pas et ne touche pas aux réglages", async () => {
  await comme("authenticated", EDIT, async () => {
    const p = { ...produit("obsession"), price_millimes: 98500, flavors: ["Noisette"] }; await db.query("select save_product($1)", [JSON.stringify(p)]); const [r] = await lire<Product>("select * from products_admin where id='obsession'"); assert.equal(r.price_millimes, 98500); assert.deepEqual(r.flavors, ["Noisette"]); assert.deepEqual(r.collection_ids, ["fetes-2026"]);
    await db.query("delete from products where id='obsession'"); assert.equal((await lire("select 1 from products where id='obsession'")).length, 1);
    await db.query("update site_settings set site_name='x'"); assert.equal((await lire<{ site_name: string }>("select site_name from site_settings"))[0].site_name, "Madeleine et Proust"); await db.query(`update profiles set role='admin' where id='${EDIT}'`); assert.equal((await lire<{ role: string }>("select role from profiles"))[0].role, "editor");
  });
});
test("la base refuse une publication non vérifiée, un prix négatif et une adresse en double", async () => {
  await comme("authenticated", ADMIN, async () => { const p = produit("piece-montee"); const s = (o: object) => db.query("select save_product($1)", [JSON.stringify({ ...p, ...o })]); await refuse(() => s({ status: "published" }), /publication_verifiee/); await refuse(() => s({ price_millimes: -1 }), /check/); await refuse(() => s({ slug: "obsession" }), /duplicate key/); });
});
test("un lot est annulé en entier si une ligne échoue", async () => { await comme("authenticated", ADMIN, async () => { await refuse(() => db.query("select save_products($1)", [JSON.stringify([{ ...produit("rubis"), name: "Changé" }, { ...produit("eclat"), slug: "rubis" }])]), /duplicate/); assert.equal((await lire<{ name: string }>("select name from products where id='rubis'"))[0].name, "Rubis"); }); });
test("demandes : dépôt par le serveur, limite de 5 par heure, suivi par l'équipe", async () => {
  const d = (kind: string) => JSON.stringify({ kind, name: "Test", phone: "+216 00 000 000", items: [{ product_id: "obsession", name: "Obsession", quantity: 1 }] });
  await comme("service_role", null, async () => { for (const k of ["contact", "reservation", "selection", "evenement", "disponibilite"]) await db.query("select submit_request($1,'ip')", [d(k)]); await refuse(() => db.query("select submit_request($1,'ip')", [d("contact")]), /TROP_DE_DEMANDES/); });
  await comme("authenticated", EDIT, async () => { const l = await lire<{ id: string; kind: string }>("select * from requests"); assert.equal(l.length, 5); for (const r of l) schemas.requests.partial().parse({ ...r, created_at: "x", wanted_on: null }); const s = l.find((r) => r.kind === "selection")!; await db.query("select update_request($1,'contacted','Rappelé')", [s.id]); assert.equal((await lire<{ status: string }>("select status from selection_requests"))[0].status, "contacted"); await refuse(() => db.query("update contact_messages set name='x'")); });
});
test("le journal nomme l'auteur et ne contient aucune coordonnée de client", async () => { const l = await lire<{ actor: string; entity: string; summary: string }>("select * from audit_logs"); assert.ok(l.some((x) => x.actor === "e@example.com" && x.entity === "products")); assert.ok(l.filter((x) => x.entity.endsWith("_requests")).every((x) => x.summary.startsWith("Suivi :"))); });
test("le dernier administrateur ne peut pas se retirer", async () => { await comme("authenticated", ADMIN, () => refuse(() => db.query(`update profiles set active=false where id='${ADMIN}'`), /Au moins un administrateur/)); });
test("supprimer un média le détache des contenus", async () => { await comme("authenticated", ADMIN, async () => { await db.query("insert into media(id,kind,title,url,rights) values('m1','image','t','https://x','granted')"); await db.query("select save_product($1)", [JSON.stringify({ ...produit("rubis"), image_ids: ["m1"] })]); await db.query("update hero_settings set poster_media_id='m1'"); await db.query("delete from media where id='m1'"); assert.deepEqual((await lire<Product>("select * from products_admin where id='rubis'"))[0].image_ids, []); assert.equal((await lire<{ poster_media_id: null }>("select poster_media_id from hero_settings"))[0].poster_media_id, null); }); });
test("chaque table de contenu se relit avec les schémas de l'application", async () => { await comme("authenticated", ADMIN, async () => { for (const t of ["categories", "collections", "seasonal_campaigns", "homepage_sections", "hero_settings", "chef_profile", "chef_achievements", "journal_articles", "instagram_posts", "stores", "site_settings"] as const) for (const r of await lire(`select (to_jsonb(x)) as d from ${t} x`)) schemas[t].parse((r as { d: unknown }).d as Database[typeof t][number]); }); });
