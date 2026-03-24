import { requireAuth } from '@/lib/auth';
import KitchenBoard from '@/components/kitchen/KitchenBoard';

export default async function KitchenPage() {
  await requireAuth(['Kitchen', 'Manager', 'Owner']);
  return <KitchenBoard />;
}
