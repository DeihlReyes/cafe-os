import { requireAuth } from '@/lib/auth';
import TablesGrid from '@/components/tables/TablesGrid';
import AdminNav from '@/components/AdminNav';

type StrapiTable = {
  id: number;
  documentId: string;
  table_number: number;
  label: string;
  status: 'available' | 'occupied' | 'billed';
  capacity: number | null;
  orders: { documentId: string; status: string }[];
};

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? 'http://localhost:1337';
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN;

export default async function TablesPage() {
  const { user } = await requireAuth(['Cashier', 'Manager', 'Owner']);

  // Use the admin API token so orders populate regardless of the user's role permissions
  const query =
    '/api/tables?sort=table_number:asc&pagination[limit]=100' +
    '&populate[orders][filters][status][$notIn][0]=billed' +
    '&populate[orders][filters][status][$notIn][1]=cancelled' +
    '&populate[orders][sort]=createdAt:asc';

  const raw = await fetch(`${STRAPI_URL}${query}`, {
    headers: STRAPI_API_TOKEN ? { Authorization: `Bearer ${STRAPI_API_TOKEN}` } : {},
    cache: 'no-store',
  });
  const json = await raw.json();
  const res = json;
  const tables = (res.data as unknown as StrapiTable[]) ?? [];

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <AdminNav role={user.role.name} username={user.username} />
      <header className="border-b border-zinc-800 px-6 py-4">
        <h1 className="text-xl font-semibold">Tables</h1>
        <p className="text-sm text-zinc-400">Select a table to start or manage an order</p>
      </header>
      <main className="p-6">
        <TablesGrid tables={tables} />
      </main>
    </div>
  );
}
