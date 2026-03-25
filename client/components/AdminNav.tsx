'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

type Role = 'Owner' | 'Manager' | 'Cashier' | 'Kitchen';

type Props = {
  role: Role;
  username: string;
};

type NavItem = {
  href: string;
  label: string;
  roles: Role[];
};

const NAV_ITEMS: NavItem[] = [
  { href: '/tables',    label: 'Tables',    roles: ['Cashier', 'Manager', 'Owner'] },
  { href: '/dashboard', label: 'Dashboard', roles: ['Manager', 'Owner'] },
  { href: '/menu',      label: 'Menu',      roles: ['Manager', 'Owner'] },
  { href: '/settings',  label: 'Settings',  roles: ['Owner'] },
];

export default function AdminNav({ role, username }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role));

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
  }

  return (
    <nav className="sticky top-0 z-40 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur">
      <div className="flex items-center gap-1 px-4 h-12">
        <span className="text-sm font-bold text-amber-400 mr-3">CaféOS</span>

        <div className="flex items-center gap-1 flex-1">
          {visibleItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-zinc-500 hidden sm:block">{username}</span>
          <button
            onClick={handleLogout}
            className="rounded-md px-3 py-1.5 text-sm text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition-colors"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
