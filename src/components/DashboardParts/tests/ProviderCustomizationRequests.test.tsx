import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { DarkModeProvider } from '@/context/DarkMode';
import ProviderCustomizationRequests from '../ProviderCustomizationRequests';

vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ token: 'test' }) }));
const request = {
  id: 'r1', service_id: 's1', customer_id: 'c1', customizations: ['Blue'], created_at: '2027-01-01', updated_at: '2027-01-01',
};
const quotes: unknown[] = [];
const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
  if (init?.method === 'PUT') { quotes.push(JSON.parse(String(init.body))); return new Response('{}'); }
  return new Response(JSON.stringify([
    { ...request, status: 'pending', custom_price: null },
    { ...request, id: 'r2', status: 'quoted', custom_price: '40000.00' },
  ]));
});
beforeEach(() => { quotes.length = 0; vi.stubGlobal('fetch', fetchMock); });
afterEach(() => { vi.unstubAllGlobals(); });

test('offers are quoted and shown in whole RWF', async () => {
  const user = userEvent.setup();
  render(<MemoryRouter><DarkModeProvider><ProviderCustomizationRequests /></DarkModeProvider></MemoryRouter>);
  await screen.findByText('RWF 40,000');
  const input = screen.getByPlaceholderText(/custom price \(RWF\)/);
  await user.type(input, '29.99');
  await user.click(screen.getByRole('button', { name: /Quote Price/ }));
  expect(quotes).toEqual([]);
  await user.clear(input);
  await user.type(input, '25000');
  await user.click(screen.getByRole('button', { name: /Quote Price/ }));
  await waitFor(() => expect(quotes).toEqual([{ custom_price: 25000 }]));
  await screen.findByText('RWF 25,000');
});
