type TableStatus = 'available' | 'occupied' | 'billed';

type Props = {
  id: number;
  tableNumber: number;
  label: string;
  status: TableStatus;
  capacity: number | null;
  onClick: () => void;
};

const STATUS_STYLES: Record<TableStatus, string> = {
  available: 'bg-emerald-500/10 border-emerald-600 text-emerald-400',
  occupied: 'bg-amber-500/10 border-amber-600 text-amber-400',
  billed: 'bg-red-500/10 border-red-700 text-red-400',
};

const STATUS_BADGE: Record<TableStatus, string> = {
  available: 'bg-emerald-500 text-black',
  occupied: 'bg-amber-500 text-black',
  billed: 'bg-red-500 text-white',
};

export default function TableCard({ tableNumber, label, status, capacity, onClick }: Props) {
  return (
    <button
      onClick={onClick}
      className={`w-full rounded-xl border-2 p-5 text-left transition-all hover:scale-[1.02] active:scale-100 ${STATUS_STYLES[status]}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-2xl font-bold">T{tableNumber}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${STATUS_BADGE[status]}`}>
          {status}
        </span>
      </div>
      <p className="mt-1 text-sm font-medium opacity-80">{label}</p>
      {capacity && (
        <p className="mt-0.5 text-xs opacity-60">{capacity} seats</p>
      )}
    </button>
  );
}
