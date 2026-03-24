'use client';

type Props = {
  name: string;
  price: number;
  isAvailable: boolean;
  onClick: () => void;
};

export default function MenuItemCard({ name, price, isAvailable, onClick }: Props) {
  return (
    <button
      onClick={isAvailable ? onClick : undefined}
      disabled={!isAvailable}
      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all min-h-[88px] ${
        isAvailable
          ? 'border-zinc-700 bg-zinc-800 hover:border-amber-600 hover:bg-zinc-700 active:scale-95'
          : 'border-zinc-800 bg-zinc-900 opacity-40 cursor-not-allowed'
      }`}
    >
      <span className="text-sm font-medium text-white leading-snug">{name}</span>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-sm font-semibold text-amber-400">₱{price.toFixed(2)}</span>
        {!isAvailable && (
          <span className="text-xs text-zinc-500">86'd</span>
        )}
      </div>
    </button>
  );
}
