import { redirect } from 'next/navigation';
import { requireAuth } from '@/lib/auth';
import { strapiGet } from '@/lib/strapi';
import POSLayout from '@/components/pos/POSLayout';
import type { Category } from '@/components/pos/POSLayout';

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? 'http://localhost:1337';
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN;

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
  status: 'available' | 'occupied' | 'billed';
  orders: { documentId: string; status: string }[];
};

export default async function POSPage({
  searchParams,
}: {
  searchParams: Promise<{ table?: string }>;
}) {
  const { token } = await requireAuth(['Cashier', 'Manager', 'Owner']);
  const params = await searchParams;
  const tableId = params.table ?? null;

  if (!tableId) redirect('/tables');

  // Fetch table with active orders using admin token to bypass role permissions
  const tableQuery =
    `/api/tables/${tableId}` +
    '?populate[orders][filters][status][$notIn][0]=billed' +
    '&populate[orders][filters][status][$notIn][1]=cancelled' +
    '&populate[orders][sort]=createdAt:asc';

  const tableRaw = await fetch(`${STRAPI_URL}${tableQuery}`, {
    headers: STRAPI_API_TOKEN ? { Authorization: `Bearer ${STRAPI_API_TOKEN}` } : {},
    cache: 'no-store',
  });
  const tableJson = await tableRaw.json();
  const table = tableJson?.data as StrapiTable | null;

  const activeOrderId = table?.orders?.[0]?.documentId ?? null;

  const categoriesRes = await strapiGet<StrapiCategory[]>(
    '/api/categories?populate[menu_items][populate]=add_ons&sort=sort_order:asc&pagination[limit]=100',
    token
  );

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

  const tableLabel = table ? table.label : `Table ${tableId}`;

  return (
    <POSLayout
      tableId={tableId!}
      tableLabel={tableLabel}
      categories={categories}
      activeOrderId={activeOrderId}
    />
  );
}
