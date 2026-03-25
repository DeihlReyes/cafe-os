import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TableCard from '@/components/tables/TableCard';

describe('TableCard', () => {
  it('renders table number and label', () => {
    render(<TableCard id={1} tableNumber={3} label="Table 3" status="available" capacity={4} onClick={vi.fn()} />);
    expect(screen.getByText('T3')).toBeInTheDocument();
    expect(screen.getByText('Table 3')).toBeInTheDocument();
  });

  it('renders capacity when provided', () => {
    render(<TableCard id={1} tableNumber={1} label="Table 1" status="available" capacity={4} onClick={vi.fn()} />);
    expect(screen.getByText('4 seats')).toBeInTheDocument();
  });

  it('does not render capacity when null', () => {
    render(<TableCard id={1} tableNumber={1} label="Takeout" status="available" capacity={null} onClick={vi.fn()} />);
    expect(screen.queryByText(/seats/)).not.toBeInTheDocument();
  });

  it('shows Available badge with correct style', () => {
    render(<TableCard id={1} tableNumber={1} label="Table 1" status="available" capacity={4} onClick={vi.fn()} />);
    const badge = screen.getByText('available');
    expect(badge.className).toContain('bg-emerald-500');
  });

  it('shows Occupied badge with correct style', () => {
    render(<TableCard id={2} tableNumber={2} label="Table 2" status="occupied" capacity={4} onClick={vi.fn()} />);
    const badge = screen.getByText('occupied');
    expect(badge.className).toContain('bg-amber-500');
  });

  it('shows Billed badge with correct style', () => {
    render(<TableCard id={3} tableNumber={3} label="Table 3" status="billed" capacity={4} onClick={vi.fn()} />);
    const badge = screen.getByText('billed');
    expect(badge.className).toContain('bg-red-500');
  });

  it('calls onClick when clicked', async () => {
    const onClick = vi.fn();
    render(<TableCard id={1} tableNumber={1} label="Table 1" status="available" capacity={4} onClick={onClick} />);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
