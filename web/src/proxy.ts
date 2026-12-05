import { hasLocale } from "next-intl";
import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { localeCookie, routing } from "@/i18n/routing";

const localize = createMiddleware(routing);

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/") {
    const saved = request.cookies.get(localeCookie)?.value;
    const url = request.nextUrl.clone();
    url.pathname = `/${hasLocale(routing.locales, saved) ? saved : routing.defaultLocale}`;
    const response = NextResponse.redirect(url);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  return localize(request);
}

export const config = {
  matcher: "/((?!api(?:/|$)|_next(?:/|$)|_vercel(?:/|$)|.*\\..*).*)",
};
