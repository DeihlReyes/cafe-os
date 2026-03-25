import { requireAuth } from '@/lib/auth';
import MetricsBoard from '@/components/dashboard/MetricsBoard';
import AdminNav from '@/components/AdminNav';

export default async function DashboardPage() {
  const { user } = await requireAuth(['Manager', 'Owner']);
  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <AdminNav role={user.role.name} username={user.username} />
      <MetricsBoard />
    </div>
  );
}
