import { requireAuth } from "@/lib/auth";
import { strapiGet } from "@/lib/strapi";
import DiscountManager from "@/components/settings/DiscountManager";
import StoreInfo from "@/components/settings/StoreInfo";
import AdminNav from "@/components/AdminNav";

type Discount = {
  id: number;
  name: string;
  type: "percentage" | "fixed";
  value: number;
  is_active: boolean;
  applies_to: string | null;
};

type StoreSetting = {
  store_name: string;
  address: string | null;
  tin: string | null;
  receipt_footer: string | null;
};

export default async function SettingsPage() {
  const { token, user } = await requireAuth(["Owner"]);

  const [discountsRes, storeRes] = await Promise.all([
    strapiGet<Discount[]>(
      "/api/discounts?sort=name:asc&pagination[limit]=100",
      token,
    ),
    strapiGet<StoreSetting>("/api/store-setting", token).catch(() => ({
      data: null,
      meta: {},
    })),
  ]);

  const discounts = (discountsRes.data as unknown as Discount[]) ?? [];
  const store = (storeRes.data as unknown as StoreSetting) ?? {
    store_name: "CaféOS",
    address: null,
    tin: null,
    receipt_footer: "Thank you for dining with us!",
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <AdminNav role={user.role.name} username={user.username} />
      <header className="border-b border-zinc-800 px-6 py-4">
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="text-sm text-zinc-400">
          Store configuration and discounts
        </p>
      </header>

      <main className="p-6 max-w-3xl space-y-10 mx-auto">
        <StoreInfo initial={store} />
        <DiscountManager initial={discounts} />
      </main>
    </div>
  );
}
