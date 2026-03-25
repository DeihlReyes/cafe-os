import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { strapiGet } from '@/lib/strapi';

export const COOKIE_NAME = 'cafe-jwt';

export type UserRole = 'Owner' | 'Manager' | 'Cashier' | 'Kitchen';

export type StrapiUser = {
  id: number;
  username: string;
  email: string;
  role: {
    id: number;
    name: UserRole;
    type: string;
  };
};

export async function getSessionToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(COOKIE_NAME)?.value;
}

export async function getCurrentUser(token: string): Promise<StrapiUser> {
  const res = await strapiGet<StrapiUser>('/api/users/me?populate=role', token);
  // Strapi /api/users/me returns the user directly (not wrapped in data)
  return res as unknown as StrapiUser;
}

export async function requireAuth(allowedRoles: UserRole[]): Promise<{ user: StrapiUser; token: string }> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) redirect('/');

  // Role is stored in a separate cookie at login — avoids an extra Strapi round-trip
  // and works around Strapi 5 not returning the role relation on /api/users/me
  const roleName = (cookieStore.get('cafe-role')?.value ?? '') as UserRole;
  if (!allowedRoles.includes(roleName)) redirect('/');

  // Still fetch user identity for downstream use (username, id, etc.)
  let user: StrapiUser;
  try {
    user = await getCurrentUser(token);
    // Patch role onto the user object since Strapi 5 doesn't return it
    if (!user.role) user = { ...user, role: { id: 0, name: roleName, type: roleName.toLowerCase() } };
  } catch {
    redirect('/');
  }

  return { user, token };
}

export function roleHomeRoute(role: UserRole): string {
  switch (role) {
    case 'Kitchen': return '/kitchen';
    case 'Cashier': return '/pos';
    case 'Manager': return '/menu';
    case 'Owner': return '/dashboard';
    default: return '/';
  }
}
