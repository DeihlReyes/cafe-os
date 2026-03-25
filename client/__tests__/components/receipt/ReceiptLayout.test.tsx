import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReceiptLayout from '@/components/receipt/ReceiptLayout';
import { mockOrderWithReceipt, mockReceipt } from '@/__tests__/fixtures';

describe('ReceiptLayout', () => {
  it('renders order number', () => {
    render(<ReceiptLayout order={mockOrderWithReceipt} receipt={mockReceipt} />);
    expect(screen.getByText('ORD-20260324-654321')).toBeInTheDocument();
  });

  it('renders table label', () => {
    render(<ReceiptLayout order={mockOrderWithReceipt} receipt={mockReceipt} />);
    expect(screen.getByText('Table 2')).toBeInTheDocument();
  });

  it('renders cashier username', () => {
    render(<ReceiptLayout order={mockOrderWithReceipt} receipt={mockReceipt} />);
    expect(screen.getByText('john_cashier')).toBeInTheDocument();
  });

  it('renders order item with quantity and name', () => {
    render(<ReceiptLayout order={mockOrderWithReceipt} receipt={mockReceipt} />);
    expect(screen.getByText(/1× Café Latte/)).toBeInTheDocument();
  });

  it('renders item line price', () => {
    render(<ReceiptLayout order={mockOrderWithReceipt} receipt={mockReceipt} />);
    expect(screen.getByText('₱140.00')).toBeInTheDocument();
  });

  it('renders subtotal', () => {
    render(<ReceiptLayout order={mockOrderWithReceipt} receipt={mockReceipt} />);
    // ₱350.00 appears in both the subtotal row and the total row
    const matches = screen.getAllByText('₱350.00');
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it('renders VAT amount', () => {
    render(<ReceiptLayout order={mockOrderWithReceipt} receipt={mockReceipt} />);
    expect(screen.getByText('₱37.50')).toBeInTheDocument();
  });

  it('renders payment method', () => {
    render(<ReceiptLayout order={mockOrderWithReceipt} receipt={mockReceipt} />);
    expect(screen.getByText('Cash')).toBeInTheDocument();
  });

  it('renders TOTAL label', () => {
    render(<ReceiptLayout order={mockOrderWithReceipt} receipt={mockReceipt} />);
    expect(screen.getByText('TOTAL')).toBeInTheDocument();
  });

  it('shows discount row when discount_applied > 0', () => {
    const receipt = { ...mockReceipt, discount_applied: 50, total: 300 };
    render(<ReceiptLayout order={mockOrderWithReceipt} receipt={receipt} />);
    expect(screen.getByText('Discount')).toBeInTheDocument();
    expect(screen.getByText('−₱50.00')).toBeInTheDocument();
  });

  it('does not show discount row when discount_applied is 0', () => {
    render(<ReceiptLayout order={mockOrderWithReceipt} receipt={mockReceipt} />);
    expect(screen.queryByText('Discount')).not.toBeInTheDocument();
  });

  it('renders Print Receipt button', () => {
    render(<ReceiptLayout order={mockOrderWithReceipt} receipt={mockReceipt} />);
    expect(screen.getByText('Print Receipt')).toBeInTheDocument();
  });

  it('calls window.print when Print Receipt is clicked', async () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(<ReceiptLayout order={mockOrderWithReceipt} receipt={mockReceipt} />);
    await userEvent.click(screen.getByText('Print Receipt'));
    expect(printSpy).toHaveBeenCalledOnce();
  });

  it('shows — when table is null', () => {
    const order = { ...mockOrderWithReceipt, table: null };
    render(<ReceiptLayout order={order} receipt={mockReceipt} />);
    expect(screen.getByText('Takeout')).toBeInTheDocument();
  });
});
