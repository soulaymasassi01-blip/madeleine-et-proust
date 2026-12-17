import { useMemo, useSyncExternalStore, type AnchorHTMLAttributes } from "react";
/** Remplace next/link et next/navigation dans la démonstration en un seul fichier : l'adresse vit après le « # ». */
const lire = () => (location.hash.startsWith("#/") ? location.hash.slice(1) : "/"); const ab = (f: () => void) => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); };
export const useAdresse = () => useSyncExternalStore(ab, lire);
const aller = (u: string, scroll = true, remplace = false) => { if (remplace) { history.replaceState(null, "", `#${u}`); dispatchEvent(new HashChangeEvent("hashchange")); } else location.hash = u; if (scroll) scrollTo(0, 0); };
const routeur = { push: (u: string) => aller(u), replace: (u: string, o?: { scroll?: boolean }) => aller(u, o?.scroll !== false, true) };
export const useRouter = () => routeur; export const usePathname = () => useAdresse().split("?")[0]; export const useSearchParams = () => { const a = useAdresse(); return useMemo(() => new URLSearchParams(a.split("?")[1] ?? ""), [a]); };
export default function Link({ href, onClick, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) { return <a {...p} href={`#${href}`} onClick={(e) => { onClick?.(e); if (!e.defaultPrevented) setTimeout(() => scrollTo(0, 0)); }} />; }
