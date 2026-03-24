import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { COOKIE_NAME } from '@/lib/auth';

type RouteRule = {
  pattern: RegExp;
  roles: string[];
};

const ROUTE_RULES: RouteRule[] = [
  { pattern: /^\/pos/, roles: ['Cashier', 'Manager', 'Owner'] },
  { pattern: /^\/tables/, roles: ['Cashier', 'Manager', 'Owner'] },
  { pattern: /^\/orders/, roles: ['Cashier', 'Manager', 'Owner'] },
  { pattern: /^\/kitchen/, roles: ['Kitchen', 'Manager', 'Owner'] },
  { pattern: /^\/menu/, roles: ['Manager', 'Owner'] },
  { pattern: /^\/dashboard/, roles: ['Manager', 'Owner'] },
  { pattern: /^\/settings/, roles: ['Owner'] },
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const rule = ROUTE_RULES.find((r) => r.pattern.test(pathname));
  if (!rule) return NextResponse.next();

  const token = request.cookies.get(COOKIE_NAME)?.value;
  const roleName = request.cookies.get('cafe-role')?.value;

  if (!token || !roleName) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  if (!rule.roles.includes(roleName)) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/pos/:path*',
    '/tables/:path*',
    '/orders/:path*',
    '/kitchen/:path*',
    '/menu/:path*',
    '/dashboard/:path*',
    '/settings/:path*',
  ],
};
