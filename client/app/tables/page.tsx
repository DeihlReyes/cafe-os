import { requireAuth } from '@/lib/auth';
import { strapiGet } from '@/lib/strapi';
import TablesGrid from '@/components/tables/TablesGrid';

type StrapiTable = {
  id: number;
  documentId: string;
  table_number: number;
  label: string;
  status: 'available' | 'occupied' | 'billed';
  capacity: number | null;
  orders: { documentId: string; status: string }[];
};

export default async function TablesPage() {
  const { token } = await requireAuth(['Cashier', 'Manager', 'Owner']);

  const res = await strapiGet<StrapiTable[]>(
    '/api/tables?sort=table_number:asc&pagination[limit]=100&populate[orders][filters][status][$notIn][0]=billed&populate[orders][filters][status][$notIn][1]=cancelled&populate[orders][sort]=createdAt:desc',
    token
  );
  const tables = (res.data as unknown as StrapiTable[]) ?? [];

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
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
