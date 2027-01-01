import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { DarkModeProvider } from '@/context/DarkMode';
import { clearFetchCache } from '@/utils/cachedFetch';
import ServiceBookingPage from './ServiceBooking';

let phaseOn: boolean;
vi.mock('@/context/PhaseContext', () => ({ usePhases: () => ({ isPhaseEnabled: () => phaseOn, loading: false }) }));
const posts: { serviceId: string; customizations: string[] }[] = [];
let postStatus: number;
const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
  if (init?.method === 'POST') {
    posts.push(JSON.parse(String(init.body)));
    return new Response('{}', { status: postStatus });
  }
  if (url.endsWith('/uploads/images')) {
    return new Response(JSON.stringify({ service: [{ id: 'g1', title: 'Moving', desc: 'House moves', price: '3000', url: 'a.jpg', visible: true }] }));
  }
  return new Response(JSON.stringify({ name: 'Keza' }));
});
const auth = { isLoggedIn: true, user: { name: 'Ana' }, fetchWithAutoLogout: fetchMock };
vi.mock('@/context/AuthContext', () => ({ useAuth: () => auth }));

beforeEach(() => {
  clearFetchCache();
  phaseOn = true;
  postStatus = 201;
  posts.length = 0;
  auth.isLoggedIn = true;
  vi.stubGlobal('fetch', fetchMock);
  window.scrollTo = vi.fn();
});
afterEach(() => { vi.unstubAllGlobals(); });

const open = (id = 'g1') => render(
  <MemoryRouter initialEntries={[`/booking/service/90/${id}`]}>
    <DarkModeProvider>
      <Routes><Route path="/booking/service/:providerId/:serviceId" element={<ServiceBookingPage />} /></Routes>
    </DarkModeProvider>
  </MemoryRouter>
);
const fill = (date: string, phone = '0781234567') => {
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: date } });
  fireEvent.change(screen.getByLabelText('Time'), { target: { value: '14:00' } });
  fireEvent.change(screen.getByLabelText('Your phone number'), { target: { value: phone } });
  fireEvent.submit(screen.getByRole('button', { name: 'Send booking request' }).closest('form')!);
};

test('shows the real service and sends the booking to its provider', async () => {
  open();
  await screen.findByRole('heading', { name: 'Moving' });
  expect(screen.getByText('RWF 3,000')).toBeTruthy();
  fill('2099-02-01');
  await screen.findByText('Booking request sent');
  expect(posts).toEqual([{
    serviceId: 'g1',
    customizations: ['Service: Moving', 'Date: 2099-02-01 at 14:00', 'Customer: Ana', 'Phone: 0781234567'],
  }]);
});

test('refuses a past date or a bad phone number', async () => {
  open();
  await screen.findByRole('heading', { name: 'Moving' });
  fill('2020-01-01');
  expect(screen.getByRole('alert').textContent).toMatch(/future/);
  fill('2099-02-01', '123');
  expect(screen.getByRole('alert').textContent).toMatch(/phone number/);
  expect(posts).toEqual([]);
});

test('a failed request is never shown as booked', async () => {
  postStatus = 500;
  open();
  await screen.findByRole('heading', { name: 'Moving' });
  fill('2099-02-01');
  expect((await screen.findByRole('alert')).textContent).toMatch(/could not be sent/);
  expect(screen.queryByText('Booking request sent')).toBeNull();
});

test('unknown services, signed-out visitors and a closed Phase 2 get no form', async () => {
  const unknown = open('nope');
  await screen.findByText('This service is no longer available.');
  unknown.unmount();
  auth.isLoggedIn = false;
  const signedOut = open();
  await screen.findByRole('button', { name: 'Sign in' });
  expect(screen.queryByLabelText('Date')).toBeNull();
  signedOut.unmount();
  phaseOn = false;
  open();
  await screen.findByText('Online booking is not open yet');
});
