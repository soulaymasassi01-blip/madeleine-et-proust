import { NextResponse, type NextRequest } from "next/server";
/** Retour des e-mails d'invitation et de réinitialisation envoyés par Appwrite (userId et secret dans l'adresse). */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams; const u = q.get("userId"), s = q.get("secret");
  if (!u || !s) return NextResponse.redirect(new URL("/admin/connexion?lien=expire", req.url));
  const dest = new URL("/admin/mot-de-passe", req.url); dest.searchParams.set("userId", u); dest.searchParams.set("secret", s);
  return NextResponse.redirect(dest);
}
