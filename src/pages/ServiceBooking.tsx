// Books a provider's real service: the customer asks for a date and time, the provider answers
// with the final price, and the customer accepts and pays from their statements page.
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { API_BASE } from '@/api/apiClient';
import LoadingSpinner from '@/components/LoadingSpinner';
import { useAuth } from '@/context/AuthContext';
import { useDarkMode } from '@/context/DarkMode';
import { usePhases } from '@/context/PhaseContext';
import { cachedFetch } from '@/utils/cachedFetch';
import { formatRwf } from '@/utils/formatRwf';
import { formatRwandaPhone, parseRwandaPhone } from '@/utils/rwandaPhone';

interface Service {
  id: string | number;
  title?: string;
  desc?: string;
  price?: string | number | null;
  url?: string | null;
  visible?: boolean;
}

const mediaUrl = (url: string) => (/^https?:/i.test(url) ? url : `${API_BASE}/${url.replace(/^\/+/, '')}`);
/** Today as yyyy-mm-dd in the visitor's own time zone. */
const today = () => {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
};

export default function ServiceBookingPage() {
  const { providerId, serviceId } = useParams<{ providerId: string; serviceId: string }>();
  const { darkMode } = useDarkMode();
  const { isLoggedIn, user, fetchWithAutoLogout } = useAuth();
  const { isPhaseEnabled, loading: phasesLoading } = usePhases();
  const navigate = useNavigate();
  const location = useLocation();

  const [service, setService] = useState<Service | null>(null);
  const [providerName, setProviderName] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [phone, setPhone] = useState('');
  const [place, setPlace] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setLoadError('');
      setService(null);
      try {
        const uploads = await cachedFetch<{ service?: Service[] }>(`${API_BASE}/api/providers/${providerId}/uploads/images`);
        const found = uploads.service?.find((s) => String(s.id) === serviceId && s.visible !== false);
        if (!active) return;
        if (!found) setLoadError('This service is no longer available.');
        else setService(found);
      } catch {
        if (active) setLoadError('The service could not be loaded. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
      // The name is only a label: the page works without it.
      cachedFetch<{ name?: string }>(`${API_BASE}/api/providers/${providerId}`)
        .then((p) => { if (active) setProviderName(p.name || ''); })
        .catch(() => {});
    })();
    return () => { active = false; };
  }, [providerId, serviceId]);

  const detailPath = `/product-or-service-detail/${providerId}/${serviceId}`;
  const title = service?.title?.trim() || 'Service';
  const price = Number(service?.price) > 0 ? formatRwf(service!.price!) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const validPhone = parseRwandaPhone(phone);
    if (!validPhone) return setError('Enter a valid Rwandan phone number, for example 078 123 4567.');
    if (new Date(`${date}T${time}`).getTime() <= Date.now()) return setError('Choose a date and time in the future.');
    setSubmitting(true);
    try {
      const res = await fetchWithAutoLogout(`${API_BASE}/api/custom-service-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Providers and customers see these lines as the details of the request.
        body: JSON.stringify({
          serviceId,
          customizations: [
            `Service: ${title}`,
            `Date: ${date} at ${time}`,
            ...(user?.name ? [`Customer: ${user.name}`] : []),
            `Phone: 0${validPhone}`,
            ...(place.trim() ? [`Place: ${place.trim()}`] : []),
            ...(notes.trim() ? [`Notes: ${notes.trim()}`] : []),
          ],
        }),
      });
      if (!res.ok) {
        setError('Your booking request could not be sent. Please try again.');
        return;
      }
      setSent(true);
      window.scrollTo?.(0, 0);
    } catch {
      setError('Your booking request could not be sent. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const muted = darkMode ? 'text-gray-400' : 'text-[#666666]';
  const card = `rounded-2xl border p-5 sm:p-6 ${darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-[#E5E5E5]'}`;
  const input = `w-full p-3 rounded-xl border text-sm focus:outline-none focus:ring-1 focus:ring-[#E5252A] ${
    darkMode ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500' : 'bg-[#F5F5F5] border-[#E5E5E5] text-[#151515] placeholder-gray-400'}`;
  const label = 'block text-sm font-bold mb-1';
  const primary = 'inline-flex items-center justify-center px-6 py-3 rounded-xl bg-[#E5252A] hover:bg-[#c91d22] text-white text-sm font-bold disabled:opacity-60';

  const page = (content: React.ReactNode) => (
    <div className={`min-h-screen py-8 px-4 ${darkMode ? 'bg-gray-950 text-white' : 'bg-[#F5F5F5] text-[#151515]'}`}>
      <div className="max-w-2xl mx-auto space-y-5">{content}</div>
    </div>
  );
  const message = (heading: string, text: string, action: React.ReactNode) => page(
    <div className={`${card} text-center`}>
      <h1 className="text-xl font-bold">{heading}</h1>
      <p className={`mt-2 mb-5 text-sm ${muted}`}>{text}</p>
      {action}
    </div>
  );

  if (loading || phasesLoading) return page(<LoadingSpinner size="lg" message="Loading service..." variant="dots" />);
  if (!service) {
    return message('Service not available', loadError, <Link to="/services" className={primary}>See all services</Link>);
  }
  // Admins switch online booking on in App Phases (Phase 2).
  if (!isPhaseEnabled('phase_2')) {
    return message('Online booking is not open yet', 'You can contact the provider from the service page.',
      <Link to={detailPath} className={primary}>Back to the service</Link>);
  }
  if (sent) {
    return page(
      <div className={`${card} text-center`} role="status">
        <CheckCircle2 className="w-12 h-12 mx-auto text-green-600" aria-hidden />
        <h1 className="mt-3 text-xl font-bold">Booking request sent</h1>
        <p className={`mt-2 mb-5 text-sm ${muted}`}>
          {providerName || 'The provider'} will reply with the final price for {title} on {date} at {time}. Nothing has been
          charged. You can accept the price and pay from your statements.
        </p>
        <Link to="/statements" className={primary}>View my requests</Link>
      </div>
    );
  }

  return page(
    <>
      <div className={`${card} flex flex-col sm:flex-row gap-4`}>
        {service.url && <img src={mediaUrl(service.url)} alt={title} className="w-full sm:w-40 h-40 object-cover rounded-xl" />}
        <div className="min-w-0">
          <h1 className="text-2xl font-bold break-words">{title}</h1>
          {providerName && <p className={`text-sm mt-1 ${muted}`}>By {providerName}</p>}
          {service.desc && <p className="text-sm mt-2 whitespace-pre-line break-words">{service.desc}</p>}
          <p className="mt-3 text-lg font-bold text-[#E5252A]">{price || 'Price on request'}</p>
        </div>
      </div>

      {!isLoggedIn ? (
        <div className={card}>
          <p className="text-sm mb-4">Sign in to book this service.</p>
          <button
            type="button"
            className={primary}
            onClick={() => navigate('/login', { state: { from: location.pathname, message: 'Please log in to book this service' } })}
          >
            Sign in
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={`${card} space-y-4`}>
          <h2 className="text-lg font-bold">When do you need it?</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="booking-date" className={label}>Date</label>
              <input id="booking-date" type="date" required min={today()} value={date} onChange={(e) => setDate(e.target.value)} className={input} />
            </div>
            <div>
              <label htmlFor="booking-time" className={label}>Time</label>
              <input id="booking-time" type="time" required value={time} onChange={(e) => setTime(e.target.value)} className={input} />
            </div>
          </div>
          <div>
            <label htmlFor="booking-phone" className={label}>Your phone number</label>
            <input id="booking-phone" type="tel" required placeholder="078 123 4567" value={phone} onChange={(e) => setPhone(formatRwandaPhone(e.target.value))} className={input} />
            <p className={`text-xs mt-1 ${muted}`}>The provider will see your name and number so they can reach you.</p>
          </div>
          <div>
            <label htmlFor="booking-place" className={label}>Place <span className={`font-normal ${muted}`}>(optional)</span></label>
            <input id="booking-place" type="text" maxLength={200} placeholder="District, sector or street" value={place} onChange={(e) => setPlace(e.target.value)} className={input} />
          </div>
          <div>
            <label htmlFor="booking-notes" className={label}>Notes <span className={`font-normal ${muted}`}>(optional)</span></label>
            <textarea id="booking-notes" rows={4} maxLength={1000} placeholder="Anything the provider should know" value={notes} onChange={(e) => setNotes(e.target.value)} className={input} />
          </div>
          <p className={`text-sm ${muted}`}>You don't pay now. The provider confirms the final price first, then you choose whether to accept it.</p>
          {error && <p role="alert" className="text-sm font-semibold text-[#E5252A]">{error}</p>}
          <button type="submit" disabled={submitting} className={`${primary} w-full`}>
            {submitting ? 'Sending…' : 'Send booking request'}
          </button>
        </form>
      )}
    </>
  );
}
