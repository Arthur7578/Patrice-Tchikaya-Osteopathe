import { NextResponse, type NextRequest } from "next/server";
import { EXCLUSION_COOKIE, EXCLUSION_MAX_AGE } from "@/lib/measure-exclusion";

/** Lien à ouvrir une fois sur chaque appareil de l'équipe ; `?annuler` : l'appareil est compté à nouveau. */
export function GET(request: NextRequest) {
  const undo = request.nextUrl.searchParams.has("annuler");
  // Adresse relative : on reste sur l'hôte ouvert (www ou non), où le cookie vient d'être posé.
  const response = new NextResponse(null, { status: 307, headers: { Location: "/", "Cache-Control": "no-store" } });
  // Lisible par le navigateur (pas httpOnly) : c'est lui qui décide de ne rien envoyer.
  response.cookies.set(EXCLUSION_COOKIE, undo ? "" : "1", { path: "/", maxAge: undo ? 0 : EXCLUSION_MAX_AGE, sameSite: "lax" });
  return response;
}
