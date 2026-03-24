import { requireAuth } from '@/lib/auth';
import { strapiGet } from '@/lib/strapi';
import POSLayout from '@/components/pos/POSLayout';
import type { Category } from '@/components/pos/POSLayout';

type StrapiCategory = {
  id: number;
  name: string;
  sort_order: number;
  menu_items: {
    id: number;
    name: string;
    price: number;
    is_available: boolean;
    add_ons: { id: number; name: string; price: number }[];
  }[];
};

type StrapiTable = {
  id: number;
  table_number: number;
  label: string;
};

export default async function POSPage({
  searchParams,
}: {
  searchParams: Promise<{ table?: string }>;
}) {
  const { token } = await requireAuth(['Cashier', 'Manager', 'Owner']);
  const params = await searchParams;
  const tableId = params.table ?? null;

  if (!tableId) {
    // No table selected — redirect to tables page
    const { redirect } = await import('next/navigation');
    redirect('/tables');
  }

  const [categoriesRes, tableRes] = await Promise.all([
    strapiGet<StrapiCategory[]>(
      '/api/categories?populate[menu_items][populate]=add_ons&sort=sort_order:asc&pagination[limit]=100',
      token
    ),
    strapiGet<StrapiTable>(`/api/tables/${tableId}`, token),
  ]);

  const categories: Category[] = (
    categoriesRes.data as unknown as StrapiCategory[]
  ).map((cat) => ({
    id: cat.id,
    name: cat.name,
    menu_items: (cat.menu_items ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      is_available: item.is_available,
      add_ons: (item.add_ons ?? []).map((a) => ({
        id: a.id,
        name: a.name,
        price: a.price,
      })),
    })),
  }));

  const table = tableRes.data as unknown as StrapiTable;
  const tableLabel = table ? `${table.label}` : `Table ${tableId}`;

  return (
    <POSLayout
      tableId={tableId}
      tableLabel={tableLabel}
      categories={categories}
    />
  );
}
