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
  const token = await getSessionToken();
  if (!token) redirect('/');

  let user: StrapiUser;
  try {
    user = await getCurrentUser(token);
  } catch {
    redirect('/');
  }

  if (!allowedRoles.includes(user.role?.name)) {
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
