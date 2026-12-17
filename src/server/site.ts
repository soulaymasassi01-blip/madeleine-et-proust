import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { publicSite } from "@/domain/logic";
import { DEMO } from "./env";
import { magasin } from "./demo";
import { lireTout } from "./appwrite";
export const getSite = cache(async () => {
  await connection();
  if (DEMO) return publicSite(structuredClone(magasin().db), undefined, true);
  return publicSite(await lireTout(false));
});
