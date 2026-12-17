import { Cadre } from "@/views/cadre";
import { envoyerDemande } from "@/server/actions";
import { getSite } from "@/server/site";
import { abs, demo, JsonLd } from "@/server/page";
export const revalidate = 300;
export default async function Mise({ children }: { children: React.ReactNode }) {
  const site = await getSite(); const { store: b, settings: s } = site;
  return <Cadre site={site} demo={demo} envoyer={envoyerDemande}>{!demo && b?.verification === "verified" && <JsonLd data={{ "@type": "Bakery", name: s.site_name, url: abs("/"), telephone: b.phone, email: b.email, address: { "@type": "PostalAddress", streetAddress: b.address, addressLocality: "Tunis", addressCountry: "TN" }, sameAs: [s.instagram_url].filter(Boolean) }} />}{children}</Cadre>;
}
