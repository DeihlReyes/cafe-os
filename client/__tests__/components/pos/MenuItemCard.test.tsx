import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MenuItemCard from '@/components/pos/MenuItemCard';

describe('MenuItemCard', () => {
  it('renders item name and formatted price', () => {
    render(<MenuItemCard name="Americano" price={110} isAvailable={true} onClick={vi.fn()} />);
    expect(screen.getByText('Americano')).toBeInTheDocument();
    expect(screen.getByText('₱110.00')).toBeInTheDocument();
  });

  it('calls onClick when available item is clicked', async () => {
    const onClick = vi.fn();
    render(<MenuItemCard name="Americano" price={110} isAvailable={true} onClick={onClick} />);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('does not call onClick when unavailable item is clicked', async () => {
    const onClick = vi.fn();
    render(<MenuItemCard name="Cold Brew" price={145} isAvailable={false} onClick={onClick} />);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('shows 86\'d badge when item is unavailable', () => {
    render(<MenuItemCard name="Cold Brew" price={145} isAvailable={false} onClick={vi.fn()} />);
    expect(screen.getByText("86'd")).toBeInTheDocument();
  });

  it('does not show 86\'d badge when item is available', () => {
    render(<MenuItemCard name="Americano" price={110} isAvailable={true} onClick={vi.fn()} />);
    expect(screen.queryByText("86'd")).not.toBeInTheDocument();
  });

  it('disables the button when item is unavailable', () => {
    render(<MenuItemCard name="Cold Brew" price={145} isAvailable={false} onClick={vi.fn()} />);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('formats price to 2 decimal places', () => {
    render(<MenuItemCard name="Brewed Coffee" price={80} isAvailable={true} onClick={vi.fn()} />);
    expect(screen.getByText('₱80.00')).toBeInTheDocument();
  });
});
