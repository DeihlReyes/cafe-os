import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OrderCart from '@/components/pos/OrderCart';
import { mockCartItems } from '@/__tests__/fixtures';

const baseProps = {
  tableLabel: 'Table 1',
  items: mockCartItems,
  notes: '',
  onNotesChange: vi.fn(),
  onQuantityChange: vi.fn(),
  onRemove: vi.fn(),
  onSubmit: vi.fn(),
  submitting: false,
  disabled: false,
};

describe('OrderCart', () => {
  it('renders the table label', () => {
    render(<OrderCart {...baseProps} />);
    expect(screen.getByText('Table 1')).toBeInTheDocument();
  });

  it('renders all cart items', () => {
    render(<OrderCart {...baseProps} />);
    expect(screen.getByText('Americano')).toBeInTheDocument();
    expect(screen.getByText('Cappuccino')).toBeInTheDocument();
  });

  it('shows add-on names under item', () => {
    render(<OrderCart {...baseProps} />);
    expect(screen.getByText('+ Extra Shot')).toBeInTheDocument();
  });

  it('shows empty state when no items', () => {
    render(<OrderCart {...baseProps} items={[]} />);
    expect(screen.getByText('No items added yet')).toBeInTheDocument();
  });

  it('calculates subtotal correctly', () => {
    // Americano 110 + Extra Shot 30 = 140 × 2 = 280
    // Cappuccino 130 × 1 = 130
    // Total = 410
    render(<OrderCart {...baseProps} />);
    expect(screen.getByText('₱410.00')).toBeInTheDocument();
  });

  it('calls onQuantityChange with +1 when + is clicked', async () => {
    const onQuantityChange = vi.fn();
    render(<OrderCart {...baseProps} onQuantityChange={onQuantityChange} />);
    const plusButtons = screen.getAllByText('+');
    await userEvent.click(plusButtons[0]);
    expect(onQuantityChange).toHaveBeenCalledWith('line-1', 1);
  });

  it('calls onQuantityChange with -1 when − is clicked', async () => {
    const onQuantityChange = vi.fn();
    render(<OrderCart {...baseProps} onQuantityChange={onQuantityChange} />);
    const minusButtons = screen.getAllByText('−');
    await userEvent.click(minusButtons[0]);
    expect(onQuantityChange).toHaveBeenCalledWith('line-1', -1);
  });

  it('calls onRemove with lineId when × is clicked', async () => {
    const onRemove = vi.fn();
    render(<OrderCart {...baseProps} onRemove={onRemove} />);
    const removeButtons = screen.getAllByText('×');
    await userEvent.click(removeButtons[0]);
    expect(onRemove).toHaveBeenCalledWith('line-1');
  });

  it('calls onSubmit when Send to Kitchen is clicked', async () => {
    const onSubmit = vi.fn();
    render(<OrderCart {...baseProps} onSubmit={onSubmit} />);
    await userEvent.click(screen.getByText('Send to Kitchen'));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('disables submit button when cart is empty', () => {
    render(<OrderCart {...baseProps} items={[]} />);
    expect(screen.getByRole('button', { name: /send to kitchen/i })).toBeDisabled();
  });

  it('shows Sending… and disables button when submitting', () => {
    render(<OrderCart {...baseProps} submitting={true} />);
    expect(screen.getByText('Sending…')).toBeDisabled();
  });

  it('shows offline message and disables button when disabled', () => {
    render(<OrderCart {...baseProps} disabled={true} />);
    expect(screen.getByText('Offline — cannot send')).toBeDisabled();
  });

  it('updates notes when user types', async () => {
    const onNotesChange = vi.fn();
    render(<OrderCart {...baseProps} onNotesChange={onNotesChange} />);
    await userEvent.type(screen.getByPlaceholderText(/Order notes/), 'Less ice');
    expect(onNotesChange).toHaveBeenCalled();
  });
});
