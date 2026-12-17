import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { publicSite } from "@/domain/logic";
import { DEMO } from "./env";
import { magasin } from "./demo";
import { clientPublic, lireBase } from "./supabase";
export const getSite = cache(async () => {
  if (DEMO) { await connection(); return publicSite(structuredClone(magasin().db), undefined, true); }
  return publicSite(await lireBase(clientPublic(), false));
});
