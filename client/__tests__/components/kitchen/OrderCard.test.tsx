import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OrderCard from '@/components/kitchen/OrderCard';
import { mockOrder } from '@/__tests__/fixtures';

describe('OrderCard', () => {
  it('renders order number', () => {
    render(<OrderCard order={mockOrder} onItemStatusChange={vi.fn()} />);
    expect(screen.getByText('ORD-20260324-123456')).toBeInTheDocument();
  });

  it('renders table label', () => {
    render(<OrderCard order={mockOrder} onItemStatusChange={vi.fn()} />);
    expect(screen.getByText(/Table 1/)).toBeInTheDocument();
  });

  it('renders all order items', () => {
    render(<OrderCard order={mockOrder} onItemStatusChange={vi.fn()} />);
    expect(screen.getByText(/2× Americano/)).toBeInTheDocument();
    expect(screen.getByText(/1× Cappuccino/)).toBeInTheDocument();
  });

  it('renders add-on names for items that have them', () => {
    render(<OrderCard order={mockOrder} onItemStatusChange={vi.fn()} />);
    expect(screen.getByText(/Extra Shot/)).toBeInTheDocument();
  });

  it('renders notes when present', () => {
    render(<OrderCard order={mockOrder} onItemStatusChange={vi.fn()} />);
    expect(screen.getByText(/Less ice please/)).toBeInTheDocument();
  });

  it('does not render notes section when notes is null', () => {
    const order = { ...mockOrder, notes: null };
    render(<OrderCard order={order} onItemStatusChange={vi.fn()} />);
    expect(screen.queryByText(/📝/)).not.toBeInTheDocument();
  });

  it('shows Start button for pending items', () => {
    render(<OrderCard order={mockOrder} onItemStatusChange={vi.fn()} />);
    expect(screen.getByText('Start')).toBeInTheDocument();
  });

  it('shows Done button for preparing items', () => {
    render(<OrderCard order={mockOrder} onItemStatusChange={vi.fn()} />);
    expect(screen.getByText('Done')).toBeInTheDocument();
  });

  it('calls onItemStatusChange with preparing when Start is clicked', async () => {
    const onItemStatusChange = vi.fn();
    render(<OrderCard order={mockOrder} onItemStatusChange={onItemStatusChange} />);
    await userEvent.click(screen.getByText('Start'));
    expect(onItemStatusChange).toHaveBeenCalledWith('oi-doc-1', 'preparing');
  });

  it('calls onItemStatusChange with done when Done is clicked', async () => {
    const onItemStatusChange = vi.fn();
    render(<OrderCard order={mockOrder} onItemStatusChange={onItemStatusChange} />);
    await userEvent.click(screen.getByText('Done'));
    expect(onItemStatusChange).toHaveBeenCalledWith('oi-doc-2', 'done');
  });

  it('shows Ready badge when all items are done', () => {
    const order = {
      ...mockOrder,
      order_items: mockOrder.order_items.map((i) => ({ ...i, item_status: 'done' as const })),
    };
    render(<OrderCard order={order} onItemStatusChange={vi.fn()} />);
    expect(screen.getByText('Ready')).toBeInTheDocument();
  });

  it('disables status button for done items', () => {
    const order = {
      ...mockOrder,
      order_items: [{ ...mockOrder.order_items[0], item_status: 'done' as const }],
    };
    render(<OrderCard order={order} onItemStatusChange={vi.fn()} />);
    expect(screen.getByText('✓')).toBeDisabled();
  });

  it('shows Takeout when table is null', () => {
    const order = { ...mockOrder, table: null };
    render(<OrderCard order={order} onItemStatusChange={vi.fn()} />);
    expect(screen.getByText(/Takeout/)).toBeInTheDocument();
  });
});
