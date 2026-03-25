import { requireAuth } from '@/lib/auth';
import { strapiGet } from '@/lib/strapi';
import AdminNav from '@/components/AdminNav';
import MenuEditor from '@/components/menu/MenuEditor';

type StrapiCategory = { id: number; name: string; sort_order: number };
type StrapiAddOn = { id: number; name: string; price: number };
type StrapiMenuItem = {
  id: number;
  name: string;
  description: string;
  price: number;
  is_available: boolean;
  category: { id: number; name: string } | null;
  add_ons: StrapiAddOn[];
};

export default async function MenuPage() {
  const { token, user } = await requireAuth(['Manager', 'Owner']);

  const [categoriesRes, itemsRes, addOnsRes] = await Promise.all([
    strapiGet<StrapiCategory[]>('/api/categories?sort=sort_order:asc&pagination[limit]=100', token),
    strapiGet<StrapiMenuItem[]>(
      '/api/menu-items?populate[category]=true&populate[add_ons]=true&sort=name:asc&pagination[limit]=1000',
      token
    ),
    strapiGet<StrapiAddOn[]>('/api/add-ons?sort=name:asc&pagination[limit]=100', token),
  ]);

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <AdminNav role={user.role.name} username={user.username} />
      <MenuEditor
        initialCategories={(categoriesRes.data as unknown as StrapiCategory[]) ?? []}
        initialItems={(itemsRes.data as unknown as StrapiMenuItem[]) ?? []}
        initialAddOns={(addOnsRes.data as unknown as StrapiAddOn[]) ?? []}
      />
    </div>
  );
}
