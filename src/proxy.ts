import { NextResponse, type NextRequest } from "next/server";
/** Barre l'accès à /admin sans cookie de session. Les actions serveur revérifient ensuite la session et chaque droit. */
export async function proxy(req: NextRequest) {
  const demo = process.env.DEMO_MODE === "true" || !(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || process.env.APPWRITE_SITE_PROJECT_ID); const p = req.nextUrl.pathname;
  const mdp = process.env.DEMO_PASSWORD;
  if (demo && mdp) { const recu = req.headers.get("authorization")?.replace(/^Basic /, "") ?? ""; let ok = false; try { ok = atob(recu).split(":").slice(1).join(":") === mdp; } catch { /* en-tête illisible */ } if (!ok) return new NextResponse("Démonstration privée", { status: 401, headers: { "www-authenticate": 'Basic realm="Demonstration privee", charset="UTF-8"' } }); }
  if (!p.startsWith("/admin")) return NextResponse.next();
  const connecte = req.cookies.has(demo ? "demo-role" : "mp-session");
  if (!connecte && p !== "/admin/connexion" && p !== "/admin/mot-de-passe") return NextResponse.redirect(new URL("/admin/connexion", req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/((?!_next/static|_next/image|matieres/|film/|favicon.ico).*)"] };
