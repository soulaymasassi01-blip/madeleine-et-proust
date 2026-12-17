-- Rôles, politiques RLS, vues et fonctions.
-- Principe : tout est fermé, puis chaque accès est ouvert explicitement.
create function app.role() returns text language sql stable security definer set search_path = '' as $$ select p.role from public.profiles p where p.id = auth.uid() and p.active $$;
create function app.is_staff() returns boolean language sql stable set search_path = '' as $$ select coalesce(app.role() in ('admin','editor'), false) $$;
create function app.is_admin() returns boolean language sql stable set search_path = '' as $$ select coalesce(app.role() = 'admin', false) $$;
create function app.today() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'Africa/Tunis')::date $$;
revoke all on schema app from public; grant usage on schema app to anon, authenticated, service_role;
revoke all on all functions in schema app from public; grant execute on all functions in schema app to anon, authenticated, service_role;
revoke all on app.request_throttle from public, anon, authenticated;

revoke all on all tables in schema public from anon, authenticated;
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop execute format('alter table public.%I enable row level security', t); end loop;
  alter table app.request_throttle enable row level security;

  -- Contenus : lecture par l'équipe, modification par l'équipe, suppression par l'administrateur.
  foreach t in array array['products','categories','collections','seasonal_campaigns','media','homepage_sections','hero_settings','chef_profile','chef_achievements','journal_articles','instagram_posts'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy equipe_lit on public.%I for select to authenticated using (app.is_staff())', t);
    execute format('create policy equipe_ajoute on public.%I for insert to authenticated with check (app.is_staff())', t);
    execute format('create policy equipe_modifie on public.%I for update to authenticated using (app.is_staff()) with check (app.is_staff())', t);
    execute format('create policy admin_supprime on public.%I for delete to authenticated using (app.is_admin())', t);
  end loop;
  -- Tables de liaison : une fiche enregistrée remplace ses liens.
  foreach t in array array['product_variants','product_categories','product_collections','product_images','product_videos'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy equipe_gere on public.%I for all to authenticated using (app.is_staff()) with check (app.is_staff())', t);
    execute format('grant select on public.%I to anon', t);
    execute format('create policy public_lit on public.%I for select to anon using (exists (select 1 from public.products p where p.id = product_id and p.status = ''published''))', t);
  end loop;
  foreach t in array array['stores','site_settings'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t); execute format('grant select on public.%I to anon', t);
    execute format('create policy tous_lisent on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy admin_gere on public.%I for all to authenticated using (app.is_admin()) with check (app.is_admin())', t);
  end loop;
  -- Demandes : jamais lisibles ni insérables avec la clé publique.
  foreach t in array array['contact_messages','reservation_requests','selection_requests'] loop
    execute format('grant select on public.%I to authenticated', t); execute format('grant update (status, notes) on public.%I to authenticated', t);
    execute format('create policy equipe_lit on public.%I for select to authenticated using (app.is_staff())', t);
    execute format('create policy equipe_suit on public.%I for update to authenticated using (app.is_staff()) with check (app.is_staff())', t);
  end loop;
end $$;

-- Lecture publique : uniquement ce qui est publié.
grant select on public.categories, public.collections, public.seasonal_campaigns, public.media, public.homepage_sections, public.hero_settings, public.chef_profile, public.chef_achievements, public.journal_articles, public.instagram_posts to anon;
-- Les notes internes ne font pas partie des colonnes accordées au public.
grant select (id, slug, name, tagline, description, flavors, composition, price_millimes, status, verification, availability, seasonal, featured, tone, source_url, posted_on, sort_order, updated_at) on public.products to anon;
create policy public_lit on public.products for select to anon using (status = 'published');
create policy public_lit on public.categories for select to anon using (status = 'published');
create policy public_lit on public.collections for select to anon using (status = 'published' and (starts_on is null or starts_on <= app.today()) and (ends_on is null or ends_on >= app.today()));
create policy public_lit on public.seasonal_campaigns for select to anon using (enabled and (starts_on is null or starts_on <= app.today()) and (ends_on is null or ends_on >= app.today()));
create policy public_lit on public.media for select to anon using (rights in ('granted','placeholder'));
create policy public_lit on public.homepage_sections for select to anon using (visible);
create policy public_lit on public.hero_settings for select to anon using (true);
create policy public_lit on public.chef_profile for select to anon using (true);
create policy public_lit on public.chef_achievements for select to anon using (verification = 'verified');
create policy public_lit on public.journal_articles for select to anon using (status = 'published' and published_on <= app.today());
create policy public_lit on public.instagram_posts for select to anon using (visible);

grant select on public.roles to authenticated; create policy equipe_lit on public.roles for select to authenticated using (app.is_staff());
grant select on public.profiles to authenticated; grant update (full_name, role, active) on public.profiles to authenticated;
create policy soi_ou_admin on public.profiles for select to authenticated using (id = auth.uid() or app.is_admin());
create policy admin_modifie on public.profiles for update to authenticated using (app.is_admin()) with check (app.is_admin());
grant select on public.audit_logs to authenticated; create policy equipe_lit on public.audit_logs for select to authenticated using (app.is_staff());

-- Il reste toujours au moins un administrateur actif.
create function app.garde_admin() returns trigger language plpgsql security definer set search_path = '' as $$ begin
  if not exists (select 1 from public.profiles where role = 'admin' and active) then raise exception 'Au moins un administrateur actif est nécessaire'; end if; return null; end $$;
create constraint trigger dernier_admin after update or delete on public.profiles deferrable initially immediate for each row when (old.role = 'admin' and old.active) execute function app.garde_admin();

-- Vues : la forme exacte attendue par l'application. security_invoker applique les politiques du lecteur.
create view public.catalogue with (security_invoker = true) as
select p.id, p.slug, p.name, p.tagline, p.description, p.flavors, p.composition, p.price_millimes, p.status, p.verification, p.availability, p.seasonal, p.featured, p.tone, p.source_url, p.posted_on, p.sort_order, p.updated_at,
  coalesce((select array_agg(c.category_id order by c.category_id) from public.product_categories c where c.product_id = p.id), '{}') as category_ids,
  coalesce((select array_agg(c.collection_id order by c.collection_id) from public.product_collections c where c.product_id = p.id), '{}') as collection_ids,
  coalesce((select jsonb_agg(to_jsonb(v) - 'product_id' - 'sort_order' order by v.sort_order) from public.product_variants v where v.product_id = p.id), '[]') as variants,
  coalesce((select array_agg(i.media_id order by i.sort_order) from public.product_images i where i.product_id = p.id), '{}') as image_ids,
  coalesce((select array_agg(i.media_id order by i.sort_order) from public.product_videos i where i.product_id = p.id), '{}') as video_ids
from public.products p;
create view public.products_admin with (security_invoker = true) as select c.*, p.internal_notes from public.catalogue c join public.products p using (id);
create view public.requests with (security_invoker = true) as select * from public.contact_messages union all select * from public.reservation_requests union all select * from public.selection_requests;
revoke all on public.catalogue, public.products_admin, public.requests from anon, authenticated;
grant select on public.catalogue to anon, authenticated; grant select on public.products_admin, public.requests to authenticated;

-- Enregistrement d'une fiche et de ses liens en une transaction, avec les droits de l'appelant.
create function public.save_product(doc jsonb) returns void language plpgsql security invoker set search_path = '' as $$
declare r public.products; begin
  r := jsonb_populate_record(null::public.products, doc || jsonb_build_object('updated_at', now()));
  insert into public.products select r.* on conflict (id) do update set slug = excluded.slug, name = excluded.name, tagline = excluded.tagline, description = excluded.description, flavors = excluded.flavors, composition = excluded.composition,
    price_millimes = excluded.price_millimes, status = excluded.status, verification = excluded.verification, availability = excluded.availability, seasonal = excluded.seasonal, featured = excluded.featured, tone = excluded.tone,
    source_url = excluded.source_url, posted_on = excluded.posted_on, internal_notes = excluded.internal_notes, sort_order = excluded.sort_order, updated_at = excluded.updated_at;
  delete from public.product_variants where product_id = r.id; delete from public.product_categories where product_id = r.id; delete from public.product_collections where product_id = r.id; delete from public.product_images where product_id = r.id; delete from public.product_videos where product_id = r.id;
  insert into public.product_variants (id, product_id, label, format, servings_min, servings_max, weight_g, price_millimes, available, sort_order)
    select v->>'id', r.id, v->>'label', v->>'format', (v->>'servings_min')::int, (v->>'servings_max')::int, (v->>'weight_g')::int, (v->>'price_millimes')::int, coalesce((v->>'available')::boolean, true), o from jsonb_array_elements(doc->'variants') with ordinality x(v, o);
  insert into public.product_categories select distinct r.id, v from jsonb_array_elements_text(doc->'category_ids') v;
  insert into public.product_collections select distinct r.id, v from jsonb_array_elements_text(doc->'collection_ids') v;
  insert into public.product_images select r.id, v, min(o) from jsonb_array_elements_text(doc->'image_ids') with ordinality x(v, o) group by v;
  insert into public.product_videos select r.id, v, min(o) from jsonb_array_elements_text(doc->'video_ids') with ordinality x(v, o) group by v;
end $$;
create function public.save_products(docs jsonb) returns void language plpgsql security invoker set search_path = '' as $$ declare d jsonb; begin for d in select * from jsonb_array_elements(docs) loop perform public.save_product(d); end loop; end $$;
create function public.update_request(request_id text, new_status text, new_notes text) returns void language plpgsql security invoker set search_path = '' as $$ begin
  update public.contact_messages set status = new_status, notes = new_notes where id = request_id; if found then return; end if;
  update public.reservation_requests set status = new_status, notes = new_notes where id = request_id; if found then return; end if;
  update public.selection_requests set status = new_status, notes = new_notes where id = request_id; if not found then raise exception 'Demande introuvable'; end if; end $$;
-- Réservée au serveur (clé de service) : 5 demandes par heure et par empreinte.
create function public.submit_request(doc jsonb, throttle_key text) returns text language plpgsql security definer set search_path = '' as $$
declare cible text; nouvel_id text; begin
  delete from app.request_throttle where at < now() - interval '1 day';
  if (select count(*) from app.request_throttle where key = throttle_key and at > now() - interval '1 hour') >= 5 then raise exception 'TROP_DE_DEMANDES'; end if;
  insert into app.request_throttle (key) values (throttle_key);
  cible := case when doc->>'kind' in ('contact','personnalisation','evenement') then 'contact_messages' when doc->>'kind' in ('disponibilite','reservation') then 'reservation_requests' when doc->>'kind' = 'selection' then 'selection_requests' end;
  if cible is null then raise exception 'Type de demande inconnu'; end if;
  execute format('insert into public.%I (kind, name, phone, email, message, occasion, wanted_on, items) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id', cible)
    into nouvel_id using doc->>'kind', doc->>'name', coalesce(doc->>'phone',''), coalesce(doc->>'email',''), coalesce(doc->>'message',''), coalesce(doc->>'occasion',''), nullif(doc->>'wanted_on','')::date, coalesce(doc->'items','[]');
  return nouvel_id; end $$;
revoke all on function public.save_product(jsonb), public.save_products(jsonb), public.update_request(text,text,text), public.submit_request(jsonb,text) from public, anon, authenticated;
grant execute on function public.save_product(jsonb), public.save_products(jsonb), public.update_request(text,text,text) to authenticated;
grant execute on function public.submit_request(jsonb,text) to service_role;

-- Journal des modifications, sans donnée personnelle des clients.
create function app.journaliser() returns trigger language plpgsql security definer set search_path = '' as $$
declare r jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end); begin
  insert into public.audit_logs (actor, action, entity, entity_id, summary) values (coalesce((select p.email from public.profiles p where p.id = auth.uid()), 'Système'),
    case tg_op when 'INSERT' then 'create' when 'DELETE' then 'delete' else 'update' end, tg_table_name, coalesce(r->>'id',''),
    case when tg_table_name in ('contact_messages','reservation_requests','selection_requests') then 'Suivi : ' || (r->>'status') else left(coalesce(r->>'name', r->>'title', r->>'label', r->>'subject', r->>'site_name', r->>'email', ''), 160) end);
  return null; end $$;
do $$ declare t text; begin
  foreach t in array array['products','categories','collections','seasonal_campaigns','media','homepage_sections','hero_settings','chef_profile','chef_achievements','journal_articles','instagram_posts','stores','site_settings','profiles'] loop
    execute format('create trigger journal after insert or update or delete on public.%I for each row execute function app.journaliser()', t); end loop;
  foreach t in array array['contact_messages','reservation_requests','selection_requests'] loop execute format('create trigger journal after update on public.%I for each row execute function app.journaliser()', t); end loop;
end $$;
revoke all on function app.journaliser(), app.garde_admin() from public, anon, authenticated;
