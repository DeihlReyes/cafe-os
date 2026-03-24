'use client';

type Category = {
  id: number;
  name: string;
};

type Props = {
  categories: Category[];
  activeId: number | null;
  onSelect: (id: number) => void;
};

export default function CategoryTabs({ categories, activeId, onSelect }: Props) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
      {categories.map((cat) => (
        <button
          key={cat.id}
          onClick={() => onSelect(cat.id)}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
            activeId === cat.id
              ? 'bg-amber-500 text-black'
              : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
          }`}
        >
          {cat.name}
        </button>
      ))}
    </div>
  );
}
