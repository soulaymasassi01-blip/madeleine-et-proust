-- Madeleine et Proust : schéma
-- Les prix sont des entiers en millimes : 12,500 DT = 12500.
create schema if not exists app;

create table public.roles (id text primary key check (id in ('admin','editor')), label text not null);
insert into public.roles values ('admin','Administrateur'),('editor','Éditeur');
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null, full_name text not null default '', role text not null default 'editor' references public.roles(id), active boolean not null default true
);

create table public.media (
  id text primary key, kind text not null check (kind in ('image','video')), title text not null check (length(title) between 1 and 160), alt text not null default '',
  url text not null, poster_url text, folder text not null default 'Sans dossier', source_url text,
  rights text not null default 'unknown' check (rights in ('granted','requested','unknown','placeholder')),
  width int, height int, focal_x numeric not null default 50 check (focal_x between 0 and 100), focal_y numeric not null default 50 check (focal_y between 0 and 100),
  created_at timestamptz not null default now()
);
create table public.categories (
  id text primary key, slug text not null unique, name text not null, description text not null default '', parent_id text references public.categories(id) on delete set null check (parent_id <> id),
  status text not null default 'draft' check (status in ('draft','published','archived')), tone text not null default 'cacao', sort_order int not null default 0
);
create table public.products (
  id text primary key, slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), name text not null check (length(name) between 1 and 120),
  tagline text not null default '', description text not null default '', flavors text[] not null default '{}', composition text[] not null default '{}',
  price_millimes int check (price_millimes >= 0), status text not null default 'draft' check (status in ('draft','published','archived')),
  verification text not null default 'to_verify' check (verification in ('verified','to_verify')),
  availability text not null default 'ask' check (availability in ('available','preorder','ask','off_season','unavailable')),
  seasonal boolean not null default false, featured boolean not null default false, tone text not null default 'cacao', source_url text, posted_on date,
  internal_notes text not null default '', sort_order int not null default 0, updated_at timestamptz not null default now(),
  constraint publication_verifiee check (status <> 'published' or verification = 'verified')
);
create table public.product_variants (
  id text primary key, product_id text not null references public.products(id) on delete cascade, label text not null,
  format text not null check (format in ('individual','share','log','plate','jar')), servings_min int check (servings_min > 0), servings_max int check (servings_max > 0),
  weight_g int check (weight_g > 0), price_millimes int check (price_millimes >= 0), available boolean not null default true, sort_order int not null default 0,
  check (servings_max is null or servings_min is null or servings_max >= servings_min)
);
create table public.collections (
  id text primary key, slug text not null unique, name text not null, kind text not null default 'permanent' check (kind in ('permanent','seasonal')),
  intro text not null default '', description text not null default '', reservation text not null default '', pickup text not null default '',
  status text not null default 'draft' check (status in ('draft','published','archived')), starts_on date, ends_on date, tone text not null default 'cacao',
  banner_media_id text references public.media(id) on delete set null, video_media_id text references public.media(id) on delete set null,
  featured_product_id text references public.products(id) on delete set null, sort_order int not null default 0, check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create table public.product_categories (product_id text references public.products(id) on delete cascade, category_id text references public.categories(id) on delete cascade, primary key (product_id, category_id));
create table public.product_collections (product_id text references public.products(id) on delete cascade, collection_id text references public.collections(id) on delete cascade, primary key (product_id, collection_id));
create table public.product_images (product_id text references public.products(id) on delete cascade, media_id text references public.media(id) on delete cascade, sort_order int not null default 0, primary key (product_id, media_id));
create table public.product_videos (product_id text references public.products(id) on delete cascade, media_id text references public.media(id) on delete cascade, sort_order int not null default 0, primary key (product_id, media_id));

create table public.seasonal_campaigns (
  id text primary key, name text not null, title text not null, subtitle text not null default '', detail text not null default '',
  product_id text references public.products(id) on delete set null, collection_id text references public.collections(id) on delete set null, panel_product_ids text[] not null default '{}',
  image_media_id text references public.media(id) on delete set null, video_media_id text references public.media(id) on delete set null,
  cta_label text not null default '', cta_href text not null default '', cta2_label text not null default '', cta2_href text not null default '',
  enabled boolean not null default false, starts_on date, ends_on date, source_url text, check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create table public.homepage_sections (id text primary key, label text not null, title text not null default '', body text not null default '', cta_label text not null default '', cta_href text not null default '', media_id text references public.media(id) on delete set null, visible boolean not null default true, sort_order int not null default 0);
create table public.hero_settings (
  id text primary key default 'hero' check (id = 'hero'), title text not null, subtitle text not null default '',
  video_media_id text references public.media(id) on delete set null, video_mobile_media_id text references public.media(id) on delete set null, poster_media_id text references public.media(id) on delete set null,
  poster_tone text not null default 'cacao', focal_x numeric not null default 50, focal_y numeric not null default 50, veil numeric not null default 35 check (veil between 0 and 80),
  cta_label text not null default '', cta_href text not null default '', cta2_label text not null default '', cta2_href text not null default '', source_url text
);
create table public.chef_profile (
  id text primary key default 'cheffe' check (id = 'cheffe'), name text not null, role text not null default '', intro text not null default '', biography text not null default '', vision text not null default '',
  portrait_media_id text references public.media(id) on delete set null, gallery_ids text[] not null default '{}', video_ids text[] not null default '{}', product_ids text[] not null default '{}', instagram_url text, portrait_source_url text
);
create table public.chef_achievements (id text primary key, kind text not null check (kind in ('parcours','collaboration','publication')), title text not null, detail text not null default '', period text not null default '', source_url text, source_label text not null default '', verification text not null default 'to_verify' check (verification in ('verified','to_verify')), sort_order int not null default 0);
create table public.journal_articles (
  id text primary key, slug text not null unique, title text not null, excerpt text not null default '', body text not null default '',
  theme text not null check (theme in ('creation','collection','actualite','portrait','collaboration','evenement')), status text not null default 'draft' check (status in ('draft','published','archived')),
  published_on date, tone text not null default 'cacao', media_id text references public.media(id) on delete set null, source_url text
);
create table public.instagram_posts (id text primary key, url text not null, kind text not null check (kind in ('photo','carousel','video')), account text not null, subject text not null default '', theme text not null default 'creation', tone text not null default 'cacao', media_id text references public.media(id) on delete set null, posted_on date, visible boolean not null default false, sort_order int not null default 0);
create table public.stores (id text primary key, name text not null, address text not null default '', landmark text not null default '', phone text not null default '', email text not null default '', hours text not null default '', maps_url text, media_id text references public.media(id) on delete set null, verification text not null default 'to_verify' check (verification in ('verified','to_verify')), sort_order int not null default 0);
create table public.site_settings (
  id text primary key default 'site' check (id = 'site'), site_name text not null, logo_media_id text references public.media(id) on delete set null, favicon_media_id text references public.media(id) on delete set null,
  instagram_url text, chef_instagram_url text, glovo_url text, whatsapp text not null default '', seo_title text not null default '', seo_description text not null default '', seo_keywords text[] not null default '{}',
  house_intro text not null default '', house_body text not null default '', savoir_faire text not null default '', legal text not null default '', privacy text not null default '', features jsonb not null
);

-- Demandes clients : trois tables de même forme, réunies par la vue « requests ».
create table public.contact_messages (
  id text primary key default gen_random_uuid()::text, kind text not null check (kind in ('contact','personnalisation','evenement')),
  name text not null check (length(name) between 2 and 100), phone text not null default '' check (length(phone) <= 30), email text not null default '' check (length(email) <= 120), message text not null default '' check (length(message) <= 3000),
  occasion text not null default '' check (length(occasion) <= 80), wanted_on date, items jsonb not null default '[]' check (jsonb_typeof(items) = 'array'),
  status text not null default 'new' check (status in ('new','in_progress','contacted','done','archived')), notes text not null default '', created_at timestamptz not null default now()
);
create table public.reservation_requests (like public.contact_messages including all);
alter table public.reservation_requests drop constraint contact_messages_kind_check, add check (kind in ('disponibilite','reservation'));
create table public.selection_requests (like public.contact_messages including all);
alter table public.selection_requests drop constraint contact_messages_kind_check, add check (kind = 'selection');
create table app.request_throttle (key text not null, at timestamptz not null default now());
create table public.audit_logs (id text primary key default gen_random_uuid()::text, at timestamptz not null default now(), actor text not null, action text not null, entity text not null, entity_id text not null default '', summary text not null default '');

create index on public.products (status, sort_order); create index on public.product_variants (product_id); create index on public.product_categories (category_id); create index on public.product_collections (collection_id);
create index on public.product_images (media_id); create index on public.product_videos (media_id); create index on public.collections (status, starts_on, ends_on); create index on public.journal_articles (status, published_on desc);
create index on public.contact_messages (status, created_at desc); create index on public.reservation_requests (status, created_at desc); create index on public.selection_requests (status, created_at desc);
create index on public.audit_logs (at desc); create index on app.request_throttle (key, at);
