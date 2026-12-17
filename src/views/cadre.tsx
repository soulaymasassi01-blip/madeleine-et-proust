import type { ReactNode } from "react";
import type { Site } from "@/domain/logic";
import { SiteProvider, type Envoi } from "@/components/contexte";
import { EnTete, Publication, Revelation } from "@/components/ilots";
import type { RequestInput } from "@/domain/types";
import { Pied, trouver } from "./blocs";

export function Cadre({ site, demo, envoyer, children }: { site: Site; demo: boolean; envoyer: (r: RequestInput & { site?: string }) => Promise<Envoi>; children: ReactNode }) {
  return (
    <div className="site">
      <SiteProvider demo={demo} envoyer={envoyer}>
        <a className="evite" href="#contenu">Aller au contenu</a>
        {demo && <p className="demo-bandeau"><span>Mode démonstration : les modifications restent sur cet appareil et aucune demande n’est envoyée.</span><a href={globalThis.__MATIERES__ ? "#/admin" : "/admin"}>Ouvrir l’administration</a></p>}
        <EnTete settings={site.settings} logo={trouver(site.media, site.settings.logo_media_id)} products={site.products} media={site.media} />
        <main id="contenu" tabIndex={-1} style={{ outline: 0 }}>{children}</main>
        <Pied site={site} demo={demo} /><Publication films={site.media.filter((m) => m.kind === "video" && m.folder === "Films")} /><Revelation />
      </SiteProvider>
    </div>
  );
}
