import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { DarkModeProvider } from '@/context/DarkMode';
import SellerDashboardPage from './SellerDashboardPage';

const SHOES = { key: 'shoes', name: 'Shoes', subcategories: [{ id: '21', name: 'Sandals' }, { id: '22', name: 'Boots' }] };
const FOOD = { key: 'food', name: 'Food', subcategories: [{ id: '31', name: 'Seeds' }] };
const ALL = [SHOES, FOOD];
let chosen: string[];
let puts: string[][];
let products: object[];
let choiceStatus: number;

const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  if (init?.method === 'PUT' && url.endsWith('/api/seller/product-categories')) {
    chosen = JSON.parse(String(init.body)).productCategories;
    puts.push(chosen);
    return reply({ productCategories: chosen });
  }
  if (url.endsWith('/api/seller/upload-categories')) {
    return reply({ chosen: chosen.length > 0, groups: ALL.filter((c) => chosen.includes(c.key)) }, choiceStatus);
  }
  if (url.endsWith('/api/seller-product-categories')) {
    return reply({ categories: ALL.map((c) => ({ ...c, subcategories: c.subcategories.map((s) => s.name) })) });
  }
  if (url.includes('/api/upload/categories')) return reply({ uploadCategories: [{ id: 2, name: 'Women' }] });
  if (url.endsWith('/api/seller/products/images')) return reply({ products });
  if (url.endsWith('/api/profile')) return reply({ shopping_type_id: 1, shopping_type_key: 'other' });
  return reply({});
});
const auth = { token: 'test', fetchWithAutoLogout: fetchMock };
vi.mock('@/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../components/DashboardParts/AccountSummaryCard', () => ({ default: () => null }));
vi.mock('../components/DashboardParts/PlansScrollingBanner', () => ({ default: () => null }));
vi.mock('../components/PlansParts/RestrictionCards', () => ({ default: () => null }));

beforeEach(() => {
  chosen = [];
  puts = [];
  products = [];
  choiceStatus = 200;
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => { vi.unstubAllGlobals(); });
const open = () => render(<MemoryRouter><DarkModeProvider><SellerDashboardPage /></DarkModeProvider></MemoryRouter>);

test('a seller with no categories chooses them first, then gets their sub-categories', async () => {
  const user = userEvent.setup();
  products = [{ id: 1, title: 'Dress', description: 'x', price: '40000', image_url: 'a.jpg', category_id: 2 }];
  open();
  await screen.findByText('What would you like to sell?');
  expect(screen.queryByRole('button', { name: /Edit categories/ })).toBeNull();
  // Earlier products stay reachable, but nothing new can be added there.
  await user.click(await screen.findByRole('button', { name: /^Women/ }));
  expect(screen.queryByRole('button', { name: /Add Product/ })).toBeNull();

  await user.click(screen.getByRole('button', { name: 'Save categories' }));
  expect(screen.getByRole('alert').textContent).toMatch(/at least one/);
  expect(puts).toEqual([]);

  await user.click(await screen.findByRole('checkbox', { name: /Shoes/ }));
  await user.click(screen.getByRole('button', { name: 'Save categories' }));
  await user.click(await screen.findByRole('button', { name: /^Sandals/ }));
  expect(puts).toEqual([['shoes']]);
  expect(screen.queryByText('What would you like to sell?')).toBeNull();
  expect(screen.queryByRole('button', { name: /^Seeds/ })).toBeNull();
  expect(screen.getByRole('button', { name: /Add Product/ })).toBeTruthy();
});

test('a seller with categories can edit them', async () => {
  const user = userEvent.setup();
  chosen = ['shoes'];
  open();
  await user.click(await screen.findByRole('button', { name: /Edit categories/ }));
  expect((await screen.findByRole('checkbox', { name: /Shoes/ })).getAttribute('aria-checked')).toBe('true');
  await user.click(screen.getByRole('checkbox', { name: /Food/ }));
  await user.click(screen.getByRole('button', { name: 'Save categories' }));
  await screen.findByRole('button', { name: /^Seeds/ });
  expect(puts).toEqual([['shoes', 'food']]);
});

test('a failed load never asks the seller to choose again', async () => {
  choiceStatus = 500;
  open();
  await waitFor(() => expect(screen.getByRole('button', { name: /^Women/ })).toBeTruthy());
  expect(screen.queryByText('What would you like to sell?')).toBeNull();
  expect(screen.queryByRole('button', { name: /Edit categories/ })).toBeNull();
});

test('the category is read-only when uploading', async () => {
  const user = userEvent.setup();
  chosen = ['shoes', 'food'];
  open();
  await user.click(await screen.findByRole('button', { name: /^Sandals/ }));
  await user.click(screen.getByRole('button', { name: /Add Product/ }));
  const field = screen.getByLabelText('Category') as HTMLInputElement;
  expect(field.readOnly).toBe(true);
  expect(field.value).toBe('Shoes › Sandals');
});

test('editing offers only the sub-categories of the category the product is in', async () => {
  const user = userEvent.setup();
  chosen = ['shoes', 'food'];
  const product = { description: 'x', price: '40000', image_url: 'a.jpg' };
  products = [{ ...product, id: 1, title: 'Red sandals', category_id: 21 }, { ...product, id: 2, title: 'Old dress', category_id: 2 }];
  open();
  const options = async (title: string) => {
    const heading = await screen.findByText(title);
    let card = heading.parentElement!;
    while (!within(card).queryByRole('button', { name: /edit/i })) card = card.parentElement!;
    await user.click(within(card).getByRole('button', { name: /edit/i }));
    const names = within(screen.getByLabelText('Category')).getAllByRole('option').map((o) => o.textContent);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    return names;
  };
  expect(await options('Red sandals')).toEqual(['Sandals', 'Boots']);
  // A product in an old category can move to any sub-category the seller has.
  expect(await options('Old dress')).toEqual(['Women', 'Sandals', 'Boots', 'Seeds']);
});
