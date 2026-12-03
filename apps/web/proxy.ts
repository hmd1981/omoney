import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * The site is served from localized routes only (/fa, /en, /ar).
 * A bare "/" has no content of its own, so it redirects permanently to the
 * default locale (fa) — the same target declared as x-default in hreflang.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === '/') {
    const url = request.nextUrl.clone();
    url.pathname = '/fa';
    return NextResponse.redirect(url, 308);
  }
  return NextResponse.next();
}

export const config = {
  matcher: '/'
};
