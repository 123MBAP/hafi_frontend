import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { DarkModeProvider } from '@/context/DarkMode';
import UpgradePlans from '../UpgradePlans';

const auth = { token: 'test', user: null };
vi.mock('@/context/AuthContext', () => ({ useAuth: () => auth }));
afterEach(() => { vi.unstubAllGlobals(); });

const open = async (status: string) => {
  const replies: Record<string, unknown> = {
    '/api/provider/upgrade/plans': [{ id: 2, name: 'STANDARD', price_monthly: 5000 }],
    '/api/user/storage-pricing': { pricing: { price_per_gb_rwf: 500, min_purchase_gb: 0.1, max_purchase_gb: 100, available_units: ['GB'] } },
    '/api/user/plan-info': { plan_info: { current_plan: null, additional_storage_purchased_gb: 0, subscription_status: status } },
  };
  vi.stubGlobal('fetch', vi.fn(async (url: string) =>
    new Response(JSON.stringify(Object.entries(replies).find(([path]) => url.endsWith(path))?.[1] ?? {}))));
  render(<MemoryRouter><DarkModeProvider><UpgradePlans /></DarkModeProvider></MemoryRouter>);
  await screen.findByText(/Storage Add-ons/);
};
const banner = () => screen.queryByText('Active plan required to purchase extra storage');

test.each(['inactive', 'expired'])('the storage card explains why it is disabled when the plan is %s', async (status) => {
  await open(status);
  expect(banner()).toBeTruthy();
  expect((screen.getByRole('spinbutton') as HTMLInputElement).disabled).toBe(true);
});

test('no banner with an active plan', async () => {
  await open('active');
  expect(banner()).toBeNull();
  expect((screen.getByRole('spinbutton') as HTMLInputElement).disabled).toBe(false);
});
