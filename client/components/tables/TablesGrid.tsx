'use client';

import { useRouter } from 'next/navigation';
import TableCard from './TableCard';

type Table = {
  id: number;
  documentId: string;
  table_number: number;
  label: string;
  status: 'available' | 'occupied' | 'billed';
  capacity: number | null;
  orders: { documentId: string; status: string }[];
};

type Props = {
  tables: Table[];
};

export default function TablesGrid({ tables }: Props) {
  const router = useRouter();

  function handleTableClick(table: Table) {
    if (table.status === 'available') {
      router.push(`/pos?table=${table.documentId}`);
    } else {
      // Occupied or billed — go to the active order receipt/billing page
      const activeOrder = table.orders?.[0];
      if (activeOrder) {
        router.push(`/orders/${activeOrder.documentId}/receipt`);
      } else {
        // Fallback: start new order (edge case — table marked occupied but no active order)
        router.push(`/pos?table=${table.documentId}`);
      }
    }
  }

  if (tables.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-zinc-500">
        No tables configured. Add tables in the Strapi admin.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {tables.map((table) => (
        <TableCard
          key={table.id}
          id={table.id}
          tableNumber={table.table_number}
          label={table.label}
          status={table.status}
          capacity={table.capacity}
          onClick={() => handleTableClick(table)}
        />
      ))}
    </div>
  );
}
