import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { clientSession } from "@/server/supabase";
import { DEMO } from "@/server/env";
/** Retour des e-mails d'invitation et de réinitialisation. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams; const suite = q.get("suite") === "/admin/mot-de-passe" ? "/admin/mot-de-passe" : "/admin"; const vers = (p: string) => NextResponse.redirect(new URL(p, req.url));
  if (DEMO) return vers("/admin"); const c = await clientSession(); const code = q.get("code"), jeton = q.get("token_hash"), type = q.get("type") as EmailOtpType | null;
  const { error } = code ? await c.auth.exchangeCodeForSession(code) : jeton && type ? await c.auth.verifyOtp({ token_hash: jeton, type }) : { error: true };
  return vers(error ? "/admin/connexion?lien=expire" : suite);
}
