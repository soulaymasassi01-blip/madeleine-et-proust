import { z } from "zod";
import { DISPOS, FONCTIONS, FORMATS, TONS } from "./constantes";
export * from "./constantes";

/* Les noms de champs sont ceux des colonnes SQL : aucune couche de traduction
   entre la base, le serveur et les vues. */

const id = z.string().min(1).max(80);
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Utilisez des minuscules, des chiffres et des tirets");
const opt = (max: number) => z.string().max(max).nullable().default(null);
const lien = z
  .string()
  .max(400)
  .refine((v) => v === "" || v.startsWith("/") || /^(https:\/\/|tel:|mailto:)/.test(v), "Commencez par / ou https://");
const url = z.string().max(600).refine((v) => v === "" || /^https:\/\//.test(v), "Adresse https attendue").nullable().default(null);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date attendue").nullable().default(null);
const ordre = z.number().int().default(0);

export type Ton = (typeof TONS)[number];
const ton = z.enum(TONS).default("cacao");

const statut = z.enum(["draft", "published", "archived"]).default("draft");
const verif = z.enum(["verified", "to_verify"]).default("to_verify");
export type Dispo = keyof typeof DISPOS;
export type Format = keyof typeof FORMATS;

export const variant = z.object({
  id,
  label: z.string().min(1).max(80),
  format: z.enum(["individual", "share", "log", "plate", "jar"]).default("share"),
  servings_min: z.number().int().positive().nullable().default(null),
  servings_max: z.number().int().positive().nullable().default(null),
  weight_g: z.number().int().positive().nullable().default(null),
  price_millimes: z.number().int().nonnegative().nullable().default(null),
  available: z.boolean().default(true),
});

export const product = z
  .object({
    id,
    slug,
    name: z.string().min(1, "Le nom est obligatoire").max(120),
    tagline: z.string().max(160).default(""),
    description: z.string().max(3000).default(""),
    flavors: z.array(z.string().min(1).max(40)).max(12).default([]),
    composition: z.array(z.string().min(1).max(120)).max(20).default([]),
    price_millimes: z.number().int().nonnegative().nullable().default(null),
    status: statut,
    verification: verif,
    availability: z.enum(["available", "preorder", "ask", "off_season", "unavailable"]).default("ask"),
    seasonal: z.boolean().default(false),
    featured: z.boolean().default(false),
    tone: ton,
    source_url: url,
    posted_on: date,
    internal_notes: z.string().max(2000).default(""),
    sort_order: ordre,
    updated_at: z.string().default(""),
    category_ids: z.array(id).default([]),
    collection_ids: z.array(id).default([]),
    variants: z.array(variant).max(20).default([]),
    image_ids: z.array(id).max(20).default([]),
    video_ids: z.array(id).max(6).default([]),
  })
  .refine((p) => p.status !== "published" || p.verification === "verified", {
    message: "Marquez la fiche « Vérifié » avant de la publier",
    path: ["verification"],
  });

export const category = z.object({
  id, slug, name: z.string().min(1).max(80), description: z.string().max(600).default(""),
  parent_id: id.nullable().default(null), status: statut, tone: ton, sort_order: ordre,
});

export const collection = z.object({
  id, slug, name: z.string().min(1).max(100), kind: z.enum(["permanent", "seasonal"]).default("permanent"),
  intro: z.string().max(400).default(""), description: z.string().max(3000).default(""),
  reservation: z.string().max(600).default(""), pickup: z.string().max(600).default(""),
  status: statut, starts_on: date, ends_on: date, tone: ton,
  banner_media_id: id.nullable().default(null), video_media_id: id.nullable().default(null),
  featured_product_id: id.nullable().default(null), sort_order: ordre,
});

export const campaign = z.object({
  id, name: z.string().min(1).max(100), title: z.string().min(1).max(120), subtitle: z.string().max(400).default(""),
  detail: z.string().max(1200).default(""), product_id: id.nullable().default(null), collection_id: id.nullable().default(null),
  panel_product_ids: z.array(id).max(4).default([]),
  image_media_id: id.nullable().default(null), video_media_id: id.nullable().default(null),
  cta_label: z.string().max(60).default(""), cta_href: lien.default(""),
  cta2_label: z.string().max(60).default(""), cta2_href: lien.default(""),
  enabled: z.boolean().default(false), starts_on: date, ends_on: date, source_url: url,
}).refine((c) => !c.starts_on || !c.ends_on || c.starts_on <= c.ends_on, { message: "La fin précède le début", path: ["ends_on"] });

export const media = z.object({
  id, kind: z.enum(["image", "video"]), title: z.string().min(1).max(160), alt: z.string().max(300).default(""),
  url: z.string().max(2000), poster_url: z.string().max(2000).nullable().default(null),
  folder: z.string().max(60).default("Sans dossier"), source_url: url,
  rights: z.enum(["granted", "requested", "unknown", "placeholder"]).default("unknown"),
  width: z.number().int().nullable().default(null), height: z.number().int().nullable().default(null),
  focal_x: z.number().min(0).max(100).default(50), focal_y: z.number().min(0).max(100).default(50),
  created_at: z.string().default(""),
});

export const heroSettings = z.object({
  id, title: z.string().min(1).max(120), subtitle: z.string().max(300).default(""),
  video_media_id: id.nullable().default(null), video_mobile_media_id: id.nullable().default(null),
  poster_media_id: id.nullable().default(null), poster_tone: ton,
  focal_x: z.number().min(0).max(100).default(50), focal_y: z.number().min(0).max(100).default(50),
  veil: z.number().min(0).max(80).default(35),
  cta_label: z.string().max(60).default(""), cta_href: lien.default(""),
  cta2_label: z.string().max(60).default(""), cta2_href: lien.default(""), source_url: url,
});

export const homeSection = z.object({
  id, label: z.string(), title: z.string().max(160).default(""), body: z.string().max(1200).default(""),
  cta_label: z.string().max(60).default(""), cta_href: lien.default(""),
  media_id: id.nullable().default(null), visible: z.boolean().default(true), sort_order: ordre,
});

export const chefProfile = z.object({
  id, name: z.string().min(1).max(100), role: z.string().max(160).default(""),
  intro: z.string().max(600).default(""), biography: z.string().max(6000).default(""), vision: z.string().max(3000).default(""),
  portrait_media_id: id.nullable().default(null), gallery_ids: z.array(id).max(24).default([]),
  video_ids: z.array(id).max(12).default([]), product_ids: z.array(id).max(12).default([]),
  instagram_url: url, portrait_source_url: url,
});
export const achievement = z.object({
  id, kind: z.enum(["parcours", "collaboration", "publication"]).default("parcours"), title: z.string().min(1).max(160),
  detail: z.string().max(1200).default(""), period: z.string().max(40).default(""),
  source_url: url, source_label: z.string().max(80).default(""), verification: verif, sort_order: ordre,
});
export const article = z.object({
  id, slug, title: z.string().min(1).max(160), excerpt: z.string().max(400).default(""), body: z.string().max(20000).default(""),
  theme: z.enum(["creation", "collection", "actualite", "portrait", "collaboration", "evenement"]).default("actualite"),
  status: statut, published_on: date, tone: ton, media_id: id.nullable().default(null), source_url: url,
});
export const instagramPost = z.object({
  id, url: z.string().max(300), kind: z.enum(["photo", "carousel", "video"]).default("photo"), account: z.string().max(60).default("madeleineetproust"),
  subject: z.string().max(200).default(""), theme: z.enum(["creation", "geste", "cheffe", "maison", "table", "saison"]).default("creation"),
  tone: ton, media_id: id.nullable().default(null), posted_on: date, visible: z.boolean().default(false), sort_order: ordre,
});
export const store = z.object({
  id, name: z.string().min(1).max(100), address: z.string().max(300).default(""), landmark: z.string().max(160).default(""),
  phone: z.string().max(40).default(""), email: z.string().max(120).default(""), hours: z.string().max(600).default(""),
  maps_url: url, media_id: id.nullable().default(null), verification: verif, sort_order: ordre,
});

export type Fonction = keyof typeof FONCTIONS;
export const siteSettings = z.object({
  id, site_name: z.string().min(1).max(100), logo_media_id: id.nullable().default(null), favicon_media_id: id.nullable().default(null),
  instagram_url: url, chef_instagram_url: url, glovo_url: url, whatsapp: z.string().max(30).default(""),
  seo_title: z.string().max(120).default(""), seo_description: z.string().max(300).default(""), seo_keywords: z.array(z.string().max(60)).max(20).default([]),
  house_intro: z.string().max(600).default(""), house_body: z.string().max(6000).default(""), savoir_faire: z.string().max(6000).default(""),
  legal: z.string().max(20000).default(""), privacy: z.string().max(20000).default(""),
  features: z.object({
    selection: z.boolean(), reservation: z.boolean(), events: z.boolean(), journal: z.boolean(),
    instagram: z.boolean(), glovo: z.boolean(), whatsapp: z.boolean(),
  }),
});

export const requestItem = z.object({ product_id: id, name: z.string().max(120), variant: z.string().max(80).default(""), quantity: z.number().int().min(1).max(200) });
export const requestInput = z.object({
  kind: z.enum(["contact", "disponibilite", "reservation", "selection", "personnalisation", "evenement"]),
  name: z.string().trim().min(2, "Indiquez votre nom").max(100),
  phone: z.string().trim().max(30).regex(/^[+\d][\d\s().-]{6,}$/, "Numéro de téléphone incomplet").or(z.literal("")).default(""),
  email: z.string().trim().max(120).email("Adresse e-mail incomplète").or(z.literal("")).default(""),
  message: z.string().trim().max(3000).default(""), occasion: z.string().max(80).default(""),
  wanted_on: date, items: z.array(requestItem).max(40).default([]),
  consent: z.literal(true, { message: "Votre accord est nécessaire pour traiter la demande" }),
}).refine((r) => r.phone !== "" || r.email !== "", { message: "Laissez un téléphone ou un e-mail pour la réponse", path: ["phone"] });
export const customerRequest = z.object({
  id, kind: z.enum(["contact", "disponibilite", "reservation", "selection", "personnalisation", "evenement"]),
  name: z.string(), phone: z.string(), email: z.string(), message: z.string(), occasion: z.string(),
  wanted_on: date, items: z.array(requestItem), status: z.enum(["new", "in_progress", "contacted", "done", "archived"]),
  notes: z.string().max(4000).default(""), created_at: z.string(),
});
export const profile = z.object({ id, email: z.string().email(), full_name: z.string().max(100).default(""), role: z.enum(["admin", "editor"]), active: z.boolean().default(true) });
export const auditLog = z.object({ id, at: z.string(), actor: z.string(), action: z.enum(["create", "update", "delete", "import", "publish", "status"]), entity: z.string(), entity_id: z.string(), summary: z.string() });

export const schemas = {
  products: product, categories: category, collections: collection, seasonal_campaigns: campaign, media,
  hero_settings: heroSettings, homepage_sections: homeSection, chef_profile: chefProfile, chef_achievements: achievement,
  journal_articles: article, instagram_posts: instagramPost, stores: store, site_settings: siteSettings,
  requests: customerRequest, profiles: profile, audit_logs: auditLog,
} as const;
export type Table = keyof typeof schemas;
export type Row<T extends Table> = z.infer<(typeof schemas)[T]>;
export type Database = { [T in Table]: Row<T>[] };

export type Product = Row<"products">; export type Variant = z.infer<typeof variant>; export type Category = Row<"categories">;
export type Collection = Row<"collections">; export type Campaign = Row<"seasonal_campaigns">; export type Media = Row<"media">;
export type Hero = Row<"hero_settings">; export type HomeSection = Row<"homepage_sections">; export type Chef = Row<"chef_profile">;
export type Achievement = Row<"chef_achievements">; export type Article = Row<"journal_articles">; export type InstaPost = Row<"instagram_posts">;
export type Store = Row<"stores">; export type Settings = Row<"site_settings">; export type CustomerRequest = Row<"requests">;
export type RequestInput = z.infer<typeof requestInput>; export type AuditLog = Row<"audit_logs">; export type Profile = Row<"profiles">;

/** Tables que seul un administrateur peut modifier (l'éditeur gère les contenus). */
export const ADMIN_ONLY: Table[] = ["site_settings", "profiles", "stores"];
