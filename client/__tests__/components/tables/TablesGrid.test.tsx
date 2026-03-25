import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import TablesGrid from '@/components/tables/TablesGrid';
import { mockTables } from '@/__tests__/fixtures';

describe('TablesGrid', () => {
  it('renders all tables', () => {
    render(<TablesGrid tables={mockTables} />);
    expect(screen.getByText('Table 1')).toBeInTheDocument();
    expect(screen.getByText('Table 2')).toBeInTheDocument();
    expect(screen.getByText('Table 3')).toBeInTheDocument();
  });

  it('shows empty state when no tables', () => {
    render(<TablesGrid tables={[]} />);
    expect(screen.getByText(/No tables configured/)).toBeInTheDocument();
  });

  it('navigates to POS with documentId when available table is clicked', async () => {
    const push = vi.fn();
    vi.mocked(useRouter).mockReturnValue({ push, refresh: vi.fn(), replace: vi.fn() } as unknown as ReturnType<typeof useRouter>);

    render(<TablesGrid tables={mockTables} />);
    await userEvent.click(screen.getByText('Table 1'));
    expect(push).toHaveBeenCalledWith('/pos?table=tbl-doc-1');
  });

  it('navigates to order receipt when occupied table is clicked', async () => {
    const push = vi.fn();
    vi.mocked(useRouter).mockReturnValue({ push, refresh: vi.fn(), replace: vi.fn() } as unknown as ReturnType<typeof useRouter>);

    render(<TablesGrid tables={mockTables} />);
    await userEvent.click(screen.getByText('Table 2'));
    expect(push).toHaveBeenCalledWith('/orders/ord-doc-active/receipt');
  });

  it('falls back to POS when occupied table has no active order', async () => {
    const push = vi.fn();
    vi.mocked(useRouter).mockReturnValue({ push, refresh: vi.fn(), replace: vi.fn() } as unknown as ReturnType<typeof useRouter>);

    const tables = [{ ...mockTables[1], orders: [] }];
    render(<TablesGrid tables={tables} />);
    await userEvent.click(screen.getByText('Table 2'));
    expect(push).toHaveBeenCalledWith('/pos?table=tbl-doc-2');
  });

  it('navigates to POS when billed table is clicked with no active order', async () => {
    const push = vi.fn();
    vi.mocked(useRouter).mockReturnValue({ push, refresh: vi.fn(), replace: vi.fn() } as unknown as ReturnType<typeof useRouter>);

    render(<TablesGrid tables={mockTables} />);
    await userEvent.click(screen.getByText('Table 3'));
    expect(push).toHaveBeenCalledWith('/pos?table=tbl-doc-3');
  });
});
