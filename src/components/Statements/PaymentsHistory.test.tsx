import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import PaymentHistory from './PaymentsHistory';

vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ token: 'test' }) }));
afterEach(() => { vi.unstubAllGlobals(); });

test('payment history shows every amount in RWF', async () => {
  const payment = {
    id: 'p1', type: 'direct', status: 'completed', is_disbursed: true, total: '2000.00', created_at: '2026-12-20T10:00:00Z',
    items: [{ name: 'Sandals', type: 'product', price: '1000.00', quantity: 2 }],
  };
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ payments: [payment] }))));
  const { container } = render(<PaymentHistory darkMode={false} />);
  await userEvent.click(await screen.findByText('RWF 2,000'));
  expect(await screen.findByText(/RWF 1,000 each/)).toBeTruthy();
  expect(screen.getAllByText('RWF 2,000')).toHaveLength(3); // payment, item and total
  expect(container.textContent).not.toContain('$');
});
