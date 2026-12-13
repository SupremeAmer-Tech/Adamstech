import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

// Google sends the user back here. We swap the one-time code for a session, then continue.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
