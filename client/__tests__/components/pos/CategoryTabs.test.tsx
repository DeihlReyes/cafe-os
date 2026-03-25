import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CategoryTabs from '@/components/pos/CategoryTabs';

const categories = [
  { id: 1, name: 'Coffee' },
  { id: 2, name: 'Pastries' },
  { id: 3, name: 'Drinks' },
];

describe('CategoryTabs', () => {
  it('renders all category names', () => {
    render(<CategoryTabs categories={categories} activeId={1} onSelect={vi.fn()} />);
    expect(screen.getByText('Coffee')).toBeInTheDocument();
    expect(screen.getByText('Pastries')).toBeInTheDocument();
    expect(screen.getByText('Drinks')).toBeInTheDocument();
  });

  it('calls onSelect with the correct id when a tab is clicked', async () => {
    const onSelect = vi.fn();
    render(<CategoryTabs categories={categories} activeId={1} onSelect={onSelect} />);
    await userEvent.click(screen.getByText('Pastries'));
    expect(onSelect).toHaveBeenCalledWith(2);
  });

  it('applies active styles to the active category', () => {
    render(<CategoryTabs categories={categories} activeId={2} onSelect={vi.fn()} />);
    const activeBtn = screen.getByText('Pastries');
    expect(activeBtn.className).toContain('bg-amber-500');
  });

  it('applies inactive styles to non-active categories', () => {
    render(<CategoryTabs categories={categories} activeId={1} onSelect={vi.fn()} />);
    const inactiveBtn = screen.getByText('Pastries');
    expect(inactiveBtn.className).toContain('bg-zinc-800');
  });

  it('renders nothing when categories array is empty', () => {
    const { container } = render(<CategoryTabs categories={[]} activeId={null} onSelect={vi.fn()} />);
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });
});
