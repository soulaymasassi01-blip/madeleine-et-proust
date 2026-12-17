import "server-only";
import fs from "node:fs";
import path from "node:path";
import { seed } from "@/domain/seed";
import { MagasinDemo } from "@/domain/admin-api";
import type { Database } from "@/domain/types";
import { DEMO_DIR } from "./env";

const fichier = path.join(DEMO_DIR, "db.json");
const g = globalThis as unknown as { __mp?: MagasinDemo };
export function magasin() {
  if (!g.__mp) {
    let db: Database;
    try { db = { ...seed(), ...JSON.parse(fs.readFileSync(fichier, "utf8")) }; } catch { db = seed(); }
    const m = new MagasinDemo(db, () => {
      try { fs.mkdirSync(DEMO_DIR, { recursive: true }); fs.writeFileSync(`${fichier}.tmp`, JSON.stringify(m.db)); fs.renameSync(`${fichier}.tmp`, fichier); } catch { /* disque en lecture seule : la démonstration reste en mémoire */ }
    });
    g.__mp = m;
  }
  return g.__mp;
}
