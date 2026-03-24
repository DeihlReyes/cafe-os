'use client';

import { useOnlineStatus } from '@/hooks/useOnlineStatus';

export default function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="flex items-center gap-2 bg-red-900/80 border-b border-red-700 px-4 py-2 text-sm text-red-200">
      <span className="h-2 w-2 rounded-full bg-red-400 shrink-0" />
      You are offline. Menu is available but orders cannot be sent until connection is restored.
    </div>
  );
}
