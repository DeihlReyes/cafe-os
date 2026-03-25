import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AddOnModal from '@/components/pos/AddOnModal';
import { mockAddOns } from '@/__tests__/fixtures';

describe('AddOnModal', () => {
  it('renders item name in heading', () => {
    render(<AddOnModal itemName="Americano" addOns={mockAddOns} onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText('Add-ons for Americano')).toBeInTheDocument();
  });

  it('renders all add-ons with prices', () => {
    render(<AddOnModal itemName="Americano" addOns={mockAddOns} onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText('Extra Shot')).toBeInTheDocument();
    expect(screen.getByText('+₱30.00')).toBeInTheDocument();
    expect(screen.getByText('Oat Milk')).toBeInTheDocument();
    expect(screen.getByText('+₱40.00')).toBeInTheDocument();
  });

  it('calls onCancel when Cancel is clicked', async () => {
    const onCancel = vi.fn();
    render(<AddOnModal itemName="Americano" addOns={mockAddOns} onConfirm={vi.fn()} onCancel={onCancel} />);
    await userEvent.click(screen.getByText('Cancel'));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('calls onConfirm with empty array when no add-ons selected', async () => {
    const onConfirm = vi.fn();
    render(<AddOnModal itemName="Americano" addOns={mockAddOns} onConfirm={onConfirm} onCancel={vi.fn()} />);
    await userEvent.click(screen.getByText('Add to Order'));
    expect(onConfirm).toHaveBeenCalledWith([]);
  });

  it('calls onConfirm with selected add-ons', async () => {
    const onConfirm = vi.fn();
    render(<AddOnModal itemName="Americano" addOns={mockAddOns} onConfirm={onConfirm} onCancel={vi.fn()} />);
    await userEvent.click(screen.getByLabelText(/Extra Shot/i) ?? screen.getAllByRole('checkbox')[0]);
    await userEvent.click(screen.getByText('Add to Order'));
    expect(onConfirm).toHaveBeenCalledWith([mockAddOns[0]]);
  });

  it('toggles add-on selection on repeated clicks', async () => {
    const onConfirm = vi.fn();
    render(<AddOnModal itemName="Americano" addOns={mockAddOns} onConfirm={onConfirm} onCancel={vi.fn()} />);
    const checkbox = screen.getAllByRole('checkbox')[0];
    await userEvent.click(checkbox); // select
    await userEvent.click(checkbox); // deselect
    await userEvent.click(screen.getByText('Add to Order'));
    expect(onConfirm).toHaveBeenCalledWith([]);
  });

  it('can select multiple add-ons', async () => {
    const onConfirm = vi.fn();
    render(<AddOnModal itemName="Americano" addOns={mockAddOns} onConfirm={onConfirm} onCancel={vi.fn()} />);
    const checkboxes = screen.getAllByRole('checkbox');
    await userEvent.click(checkboxes[0]);
    await userEvent.click(checkboxes[1]);
    await userEvent.click(screen.getByText('Add to Order'));
    expect(onConfirm).toHaveBeenCalledWith([mockAddOns[0], mockAddOns[1]]);
  });

  it('renders with no add-ons gracefully', () => {
    render(<AddOnModal itemName="Croissant" addOns={[]} onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(screen.getByText('Add to Order')).toBeInTheDocument();
  });
});
