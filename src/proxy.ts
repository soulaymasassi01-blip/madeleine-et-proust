import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
/** Rafraîchit la session et barre l'accès à /admin. Les actions serveur revérifient ensuite chaque droit. */
export async function proxy(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY; const demo = process.env.DEMO_MODE === "true" || !url || !cle; const p = req.nextUrl.pathname;
  const mdp = process.env.DEMO_PASSWORD;
  if (demo && mdp) { const recu = req.headers.get("authorization")?.replace(/^Basic /, "") ?? ""; let ok = false; try { ok = atob(recu).split(":").slice(1).join(":") === mdp; } catch { /* en-tête illisible */ } if (!ok) return new NextResponse("Démonstration privée", { status: 401, headers: { "www-authenticate": 'Basic realm="Demonstration privee", charset="UTF-8"' } }); }
  if (!p.startsWith("/admin")) return NextResponse.next();
  let res = NextResponse.next({ request: req }); let connecte = false;
  if (demo) connecte = req.cookies.has("demo-role");
  else { const s = createServerClient(url!, cle!, { cookies: { getAll: () => req.cookies.getAll(), setAll: (l) => { l.forEach(({ name, value }) => req.cookies.set(name, value)); res = NextResponse.next({ request: req }); l.forEach(({ name, value, options }) => res.cookies.set(name, value, options)); } } }); connecte = !!(await s.auth.getUser()).data.user; }
  if (!connecte && p !== "/admin/connexion") return NextResponse.redirect(new URL("/admin/connexion", req.url));
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|matieres/|film/|favicon.ico).*)"] };
