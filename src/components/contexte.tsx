"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { RequestInput } from "@/domain/types";

export interface Envoi { ok: boolean; erreurs?: Record<string, string> }
export interface Ligne { product_id: string; variant: string; quantity: number }
interface Ctx {
  demo: boolean;
  envoyer: (r: RequestInput & { site?: string }) => Promise<Envoi>;
  lignes: Ligne[]; ajouter: (l: Ligne) => void; changer: (l: Ligne) => void; vider: () => void;
  publication: { url: string; titre: string } | null; ouvrir: (url: string, titre: string) => void; fermer: () => void;
}
const C = createContext<Ctx | null>(null);
export const useSite = () => { const c = useContext(C); if (!c) throw new Error("SiteProvider manquant"); return c; };
const CLE = "mp-selection";

export function SiteProvider({ demo, envoyer, children }: { demo: boolean; envoyer: Ctx["envoyer"]; children: ReactNode }) {
  const [lignes, setLignes] = useState<Ligne[]>([]);
  const [pret, setPret] = useState(false);
  const [publication, setPub] = useState<Ctx["publication"]>(null);
  useEffect(() => { try { const v = JSON.parse(sessionStorage.getItem(CLE) ?? "[]"); if (Array.isArray(v)) setLignes(v); } catch { /* stockage indisponible */ } setPret(true); }, []);
  useEffect(() => { if (pret) try { sessionStorage.setItem(CLE, JSON.stringify(lignes)); } catch { /* idem */ } }, [lignes, pret]);
  const meme = (a: Ligne, b: Ligne) => a.product_id === b.product_id && a.variant === b.variant;
  const ajouter = useCallback((l: Ligne) => setLignes((c) => c.some((x) => meme(x, l)) ? c.map((x) => meme(x, l) ? { ...x, quantity: Math.min(200, x.quantity + l.quantity) } : x) : [...c, l]), []);
  const changer = useCallback((l: Ligne) => setLignes((c) => l.quantity < 1 ? c.filter((x) => !meme(x, l)) : c.map((x) => meme(x, l) ? l : x)), []);
  const v = useMemo<Ctx>(() => ({ demo, envoyer, lignes, ajouter, changer, vider: () => setLignes([]), publication, ouvrir: (url, titre) => setPub({ url, titre }), fermer: () => setPub(null) }), [demo, envoyer, lignes, ajouter, changer, publication]);
  return <C.Provider value={v}>{children}</C.Provider>;
}
