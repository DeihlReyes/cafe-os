import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import BillOutButton from '@/components/receipt/BillOutButton';
import { mockDiscounts } from '@/__tests__/fixtures';

const mockFetch = vi.fn();

beforeEach(() => {
  mockFetch.mockReset();
  vi.stubGlobal('fetch', mockFetch);
  // Default: discounts load successfully
  mockFetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ data: mockDiscounts }),
  });
});

describe('BillOutButton', () => {
  it('renders payment method options', async () => {
    render(<BillOutButton orderId="ord-doc-1" subtotal={350} />);
    expect(screen.getByText('Cash')).toBeInTheDocument();
    expect(screen.getByText('GCash')).toBeInTheDocument();
    expect(screen.getByText('Card')).toBeInTheDocument();
  });

  it('renders subtotal', () => {
    render(<BillOutButton orderId="ord-doc-1" subtotal={350} />);
    expect(screen.getAllByText('₱350.00').length).toBeGreaterThanOrEqual(1);
  });

  it('loads and renders discounts from API', async () => {
    render(<BillOutButton orderId="ord-doc-1" subtotal={350} />);
    await waitFor(() => {
      expect(screen.getByText(/Senior Citizen/)).toBeInTheDocument();
    });
  });

  it('selects Cash payment method by default', () => {
    render(<BillOutButton orderId="ord-doc-1" subtotal={350} />);
    const cashBtn = screen.getByText('Cash');
    expect(cashBtn.className).toContain('bg-amber-500');
  });

  it('switches payment method when another is clicked', async () => {
    render(<BillOutButton orderId="ord-doc-1" subtotal={350} />);
    await userEvent.click(screen.getByText('GCash'));
    expect(screen.getByText('GCash').className).toContain('bg-amber-500');
    expect(screen.getByText('Cash').className).toContain('bg-zinc-800');
  });

  it('applies percentage discount correctly', async () => {
    render(<BillOutButton orderId="ord-doc-1" subtotal={350} />);
    await waitFor(() => screen.getByText(/Senior Citizen/));

    await userEvent.selectOptions(
      screen.getByRole('combobox'),
      screen.getByText(/Senior Citizen/)
    );
    // 20% of 350 = 70, total = 280
    await waitFor(() => {
      expect(screen.getByText('−₱70.00')).toBeInTheDocument();
      expect(screen.getByText('₱280.00')).toBeInTheDocument();
    });
  });

  it('applies fixed discount correctly', async () => {
    render(<BillOutButton orderId="ord-doc-1" subtotal={350} />);
    await waitFor(() => screen.getByText(/₱50 Off/));

    await userEvent.selectOptions(
      screen.getByRole('combobox'),
      screen.getByText(/₱50 Off/)
    );
    // 350 - 50 = 300
    await waitFor(() => {
      expect(screen.getByText('−₱50.00')).toBeInTheDocument();
      expect(screen.getByText('₱300.00')).toBeInTheDocument();
    });
  });

  it('calls bill API with correct payload on submit', async () => {
    const refresh = vi.fn();
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), refresh, replace: vi.fn() } as unknown as ReturnType<typeof useRouter>);

    // First call: load discounts. Second call: bill out.
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: [] }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ ok: true }) });

    render(<BillOutButton orderId="ord-doc-1" subtotal={350} />);
    await userEvent.click(screen.getByText('Generate Receipt'));

    await waitFor(() => {
      const billCall = mockFetch.mock.calls.find((c) => String(c[0]).includes('/bill'));
      expect(billCall).toBeDefined();
      const body = JSON.parse(billCall![1].body);
      expect(body.payment_method).toBe('cash');
      expect(body.discount_applied).toBe(0);
    });
  });

  it('calls router.refresh after successful bill out', async () => {
    const refresh = vi.fn();
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), refresh, replace: vi.fn() } as unknown as ReturnType<typeof useRouter>);

    mockFetch
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ data: [] }) })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ ok: true }) });

    render(<BillOutButton orderId="ord-doc-1" subtotal={350} />);
    await userEvent.click(screen.getByText('Generate Receipt'));

    await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  });
});
