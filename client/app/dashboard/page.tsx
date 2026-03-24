import { requireAuth } from '@/lib/auth';
import MetricsBoard from '@/components/dashboard/MetricsBoard';

export default async function DashboardPage() {
  await requireAuth(['Manager', 'Owner']);
  return <MetricsBoard />;
}
