// Question-based, mobile-first sign-up.
//
// 1. "How would you like to use HafiConnect?" (multiple choice)
// 2. "Let's get to know you" (name + phone, or continue with Google)
// 3. "Verify your email" (real code from the backend)
// 4+. Only the questions for the chosen activities
// then password, review, and one request that creates everything.
//
// Signed-in users get the same flow without the identity steps, to add activities to their
// account. Answers are kept (without passwords or codes) so the user can leave and come back.
import { API_BASE } from '@/api/apiClient';
import { useAuth } from '@/context/AuthContext';
import { useDarkMode } from '@/context/DarkMode';
import { CredentialResponse, GoogleLogin } from '@react-oauth/google';
import { ArrowLeft, ArrowRight, Briefcase, Building2, CheckCircle2, Clock, Handshake, Pencil, ShoppingBag, Store } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { cachedFetch } from '../utils/cachedFetch';
import { getNavigationPath } from '../utils/navigationUtils';
import EmailVerification from './onboarding/EmailVerification';
import {
  AGENT_ACTIVITY_OPTIONS,
  AGENT_TYPE_OPTIONS,
  BUSINESS_ROLE_OPTIONS,
  OTHER_SPECIALIZED,
  PASSWORD_RULES,
  PRODUCT_CATEGORY_OPTIONS,
  PROVIDER_TYPE_OPTIONS,
  PUBLISHER_TYPE_OPTIONS,
  SELLER_ENTITY_OPTIONS,
  buildSteps,
  clearDraft,
  clearTicket,
  emptyDraft,
  labelOf,
  loadDraft,
  loadTicket,
  saveDraft,
  saveTicket,
  stepForField,
  toPayload,
  validateStep,
  type Capability,
  type Draft,
  type Errors,
  type Mode,
  type StepId,
} from './onboarding/onboardingModel';
import { ChoiceCard, FieldError, Notice, PasswordField, PrimaryButton, Progress, SecondaryButton, StepHeading, TextField, useTone } from './onboarding/OnboardingUI';
import { AgentStep, PropertyStep, SellerStep, ServicesStep, type ServiceItem, type ShopType } from './onboarding/RoleSteps';

const ACTIVITY_OPTIONS: { value: Capability; title: string; description: string; icon: ReactNode }[] = [
  { value: 'customer', title: 'Find Products and Services', description: 'Discover products, find trusted service providers, and connect with businesses.', icon: <ShoppingBag className="w-5 h-5" /> },
  { value: 'seller', title: 'Sell My Products', description: 'Showcase your products and reach potential customers.', icon: <Store className="w-5 h-5" /> },
  { value: 'service_provider', title: 'Offer My Services', description: 'Showcase your skills and services and connect with customers.', icon: <Briefcase className="w-5 h-5" /> },
  { value: 'property_publisher', title: 'Publish Real Estate Properties', description: 'Promote properties, land, and real estate opportunities.', icon: <Building2 className="w-5 h-5" /> },
  { value: 'agent', title: 'Become a HafiConnect Agent', description: 'Help people discover products, services, properties, and business opportunities.', icon: <Handshake className="w-5 h-5" /> },
];
const activityTitle = (c: string) => ACTIVITY_OPTIONS.find((a) => a.value === c)?.title ?? c;

type CapabilityRecord = { capability: Capability; status: string; verification_status: string; details: Record<string, any> };
type Completed = { roles: string[]; capabilities: CapabilityRecord[] };

export default function RegisterPage() {
  const { darkMode } = useDarkMode();
  const t = useTone();
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const { isLoggedIn, token: authToken, user: authUser, login } = useAuth();

  // ---- mode -----------------------------------------------------------------
  const [mode, setMode] = useState<Mode>(() => (isLoggedIn ? 'add' : 'email'));
  const [googleSession, setGoogleSession] = useState<{ token: string; email: string } | null>(null);
  const [owned, setOwned] = useState<CapabilityRecord[] | null>(null);
  const [ownedError, setOwnedError] = useState('');

  // ---- answers ----------------------------------------------------------------
  const restored = useMemo(() => (isLoggedIn ? null : loadDraft()), [isLoggedIn]);
  const [draft, setDraft] = useState<Draft>(() => restored?.draft ?? emptyDraft());
  const [stepId, setStepId] = useState<StepId>(() => restored?.step ?? 'activities');
  const [resumed, setResumed] = useState(Boolean(restored && restored.step !== 'activities'));
  const [ticket, setTicket] = useState<string | null>(() => (restored ? loadTicket(restored.draft.email) : null));
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const [completed, setCompleted] = useState<Completed | null>(null);

  // ---- reference data -------------------------------------------------------
  const [shopTypes, setShopTypes] = useState<ShopType[]>([]);
  const [shopTypesLoading, setShopTypesLoading] = useState(true);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/api/shopping-types`)
      .then((r) => r.json())
      .then((data) => setShopTypes(Array.isArray(data) ? data : data.shopping_types || []))
      .catch(() => setShopTypes([]))
      .finally(() => setShopTypesLoading(false));
    cachedFetch<any>(`${API_BASE}/api/services`)
      .then((data) => {
        const list: any[] = Array.isArray(data) ? data : data?.services || [];
        setServices(
          list
            .filter((s) => s && s.is_active !== false && String(s.custom_type || '').toLowerCase() !== 'real_estate')
            .map((s) => ({ id: String(s.id), title: String(s.title || '').trim() || 'Untitled service' }))
            .sort((a, b) => a.title.localeCompare(b.title))
        );
      })
      .catch(() => setServices([]))
      .finally(() => setServicesLoading(false));
  }, []);

  // Signed-in users: which activities does the account already have?
  useEffect(() => {
    if (mode !== 'add' || !authToken) return;
    fetch(`${API_BASE}/api/onboarding/me`, { headers: { Authorization: `Bearer ${authToken}` } })
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data.error || 'Could not load your account.');
        setOwned(data.capabilities || []);
      })
      .catch((e) => setOwnedError(e.message || 'Could not load your account.'));
  }, [mode, authToken]);

  // ---- steps ------------------------------------------------------------------
  const steps = useMemo(() => buildSteps(mode, draft.capabilities), [mode, draft.capabilities]);
  const stepIndex = Math.max(0, steps.indexOf(stepId));
  const currentStep = steps[stepIndex];
  const emailVerified = mode !== 'email' || Boolean(ticket);

  useEffect(() => {
    if (mode !== 'add' && !completed) saveDraft(draft, currentStep);
  }, [draft, currentStep, mode, completed]);

  // Move focus to the new question for keyboard and screen-reader users.
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const heading = cardRef.current?.querySelector<HTMLElement>('[data-step-heading]');
    heading?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentStep, completed]);

  const update = useCallback(<K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => {
      const prefix = key === 'serviceProvider' || key === 'propertyPublisher' || key === 'agent' || key === 'seller' ? `${String(key)}.` : String(key);
      return Object.fromEntries(Object.entries(e).filter(([k]) => !k.startsWith(prefix)));
    });
  }, []);

  const goTo = (s: StepId) => {
    setErrors({});
    setSubmitError('');
    setStepId(s);
  };

  const next = () => {
    const found = validateStep(currentStep, draft, { emailVerified, password, confirmPassword });
    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }
    setResumed(false);
    goTo(steps[Math.min(stepIndex + 1, steps.length - 1)]);
  };
  const back = () => goTo(steps[Math.max(stepIndex - 1, 0)]);

  // ---- Google -----------------------------------------------------------------
  const handleGoogle = async (cred: CredentialResponse) => {
    setGoogleError('');
    try {
      const res = await fetch(`${API_BASE}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: cred.credential }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Google sign-in failed.');
      if (data.isExistingUser) {
        login(data.user, data.token, data.refreshToken || data.token);
        clearDraft();
        navigate((routerLocation.state as any)?.from || getNavigationPath(data.user?.roles || []));
        return;
      }
      if (!data.onboardingToken) throw new Error('Google sign-in could not be completed. Please use email instead.');
      setGoogleSession({ token: data.onboardingToken, email: data.user?.email || '' });
      setMode('google');
      setDraft((d) => ({ ...d, name: d.name || data.user?.name || '', email: data.user?.email || d.email }));
    } catch (e: any) {
      setGoogleError(e.message || 'Google sign-in failed.');
    }
  };

  // ---- submit -------------------------------------------------------------------
  const submit = async () => {
    if (mode !== 'add' && !draft.acceptTerms) {
      setErrors({ acceptTerms: 'Please accept the Terms & Conditions and Privacy Policy.' });
      return;
    }
    // Re-check every step before sending.
    for (const s of steps) {
      const found = validateStep(s, draft, { emailVerified, password, confirmPassword });
      if (Object.keys(found).length) {
        setErrors(found);
        setStepId(s);
        return;
      }
    }
    setSubmitting(true);
    setSubmitError('');
    try {
      const payload: any = toPayload(draft);
      let url = `${API_BASE}/api/onboarding/register`;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (mode === 'email') Object.assign(payload, { email: draft.email.trim().toLowerCase(), password, confirmPassword, verificationToken: ticket });
      if (mode === 'google') payload.onboardingToken = googleSession?.token;
      if (mode === 'add') {
        url = `${API_BASE}/api/onboarding/capabilities`;
        headers.Authorization = `Bearer ${authToken}`;
      }
      const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.code === 'EMAIL_NOT_VERIFIED') {
          clearTicket();
          setTicket(null);
        }
        if (data.fields && Object.keys(data.fields).length) {
          setErrors(data.fields);
          const target = stepForField(Object.keys(data.fields)[0]);
          if (steps.includes(target) && target !== currentStep) setStepId(target);
        }
        if (data.code === 'ONBOARDING_TOKEN_INVALID') {
          setGoogleSession(null);
          setMode('email');
        }
        setSubmitError(data.error || 'We could not finish creating your account. Please try again.');
        return;
      }
      login(data.user, data.token, data.refreshToken);
      clearDraft();
      setPassword('');
      setConfirmPassword('');
      setCompleted({ roles: data.user?.roles || [], capabilities: data.capabilities || [] });
    } catch {
      setSubmitError('We could not reach HafiConnect. Check your connection and try again. Your answers are saved.');
    } finally {
      setSubmitting(false);
    }
  };

  // ---- render -------------------------------------------------------------------
  const ownedSet = new Set((owned || []).map((c) => c.capability));
  const isLast = currentStep === 'review';

  let body: ReactNode = null;
  if (completed) {
    body = <Completion completed={completed} mode={mode} onContinue={() => navigate((routerLocation.state as any)?.from || getNavigationPath(completed.roles))} />;
  } else if (currentStep === 'activities') {
    body = (
      <div>
        <StepHeading
          title={mode === 'add' ? `Add to your account${authUser?.name ? `, ${authUser.name.split(' ')[0]}` : ''}` : 'Welcome to HafiConnect'}
          subtitle={mode === 'add' ? 'What else would you like to do on HafiConnect?' : 'How would you like to use HafiConnect?'}
          description="Choose what you want to do. You can select more than one option and change your choices later."
        />
        {mode === 'add' && ownedError && (
          <div className="mb-4">
            <Notice tone="error">{ownedError}</Notice>
          </div>
        )}
        <div role="group" aria-label="Ways to use HafiConnect" className="grid gap-3">
          {ACTIVITY_OPTIONS.map((a) => {
            const already = ownedSet.has(a.value);
            const status = owned?.find((c) => c.capability === a.value)?.status;
            return (
              <ChoiceCard
                key={a.value}
                multi
                icon={a.icon}
                title={a.title}
                description={a.description}
                disabled={already}
                badge={already ? (status === 'pending_review' ? 'Under review' : 'Active') : undefined}
                selected={already || draft.capabilities.includes(a.value)}
                onToggle={() =>
                  update(
                    'capabilities',
                    draft.capabilities.includes(a.value) ? draft.capabilities.filter((c) => c !== a.value) : [...draft.capabilities, a.value]
                  )
                }
              />
            );
          })}
        </div>
        {errors.capabilities && <FieldError>{errors.capabilities}</FieldError>}
      </div>
    );
  } else if (currentStep === 'about') {
    body = (
      <div>
        <StepHeading title="Let's get to know you" description="Provide your details to set up your HafiConnect profile." />
        {mode === 'google' && googleSession ? (
          <div className="mb-5">
            <Notice tone="success">
              Signed in with Google as <strong>{googleSession.email}</strong>. Your email is already verified.
            </Notice>
          </div>
        ) : (
          <div className="mb-5">
            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={handleGoogle}
                onError={() => setGoogleError('Google sign-in was cancelled or failed.')}
                theme={darkMode ? 'filled_black' : 'outline'}
                size="large"
                text="continue_with"
                shape="rectangular"
                logo_alignment="center"
              />
            </div>
            {googleError && <FieldError>{googleError}</FieldError>}
            <div className="relative flex items-center pt-4">
              <div className={`flex-grow border-t ${t.divider}`} />
              <span className={`mx-3 text-[11px] font-bold uppercase tracking-widest ${t.subtle}`}>or use your email</span>
              <div className={`flex-grow border-t ${t.divider}`} />
            </div>
          </div>
        )}
        <TextField
          label="What is your full name?"
          placeholder="Enter your full name"
          autoComplete="name"
          value={draft.name}
          onChange={(e) => update('name', e.target.value)}
          error={errors.name}
          maxLength={100}
        />
        <TextField
          label="What phone number can we use to reach you?"
          hint="A Rwandan mobile number."
          prefix="+250"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="78 812 3456"
          value={draft.phone}
          onChange={(e) => update('phone', e.target.value)}
          error={errors.phone}
          maxLength={16}
        />
      </div>
    );
  } else if (currentStep === 'email') {
    body = (
      <div>
        <StepHeading title="Verify your email" description="We'll send a code to confirm this address belongs to you." />
        <EmailVerification
          email={draft.email}
          onEmailChange={(v) => {
            update('email', v);
            if (ticket) {
              clearTicket();
              setTicket(null);
            }
          }}
          verified={Boolean(ticket)}
          onVerified={(tk, ttl) => {
            saveTicket(draft.email, tk, ttl);
            setTicket(tk);
            setErrors({});
          }}
          fieldError={errors.email}
        />
      </div>
    );
  } else if (currentStep === 'seller') {
    body = <SellerStep value={draft.seller} onChange={(v) => update('seller', v)} errors={errors} shopTypes={shopTypes} shopTypesLoading={shopTypesLoading} ownerName={draft.name || authUser?.name || ''} />;
  } else if (currentStep === 'services') {
    body = <ServicesStep value={draft.serviceProvider} onChange={(v) => update('serviceProvider', v)} errors={errors} services={services} servicesLoading={servicesLoading} ownerName={draft.name || authUser?.name || ''} />;
  } else if (currentStep === 'property') {
    body = <PropertyStep value={draft.propertyPublisher} onChange={(v) => update('propertyPublisher', v)} errors={errors} />;
  } else if (currentStep === 'agent') {
    body = <AgentStep value={draft.agent} onChange={(v) => update('agent', v)} errors={errors} />;
  } else if (currentStep === 'security') {
    body = (
      <div>
        <StepHeading title="Create a password" description="You'll use it with your email to sign in." />
        <PasswordField
          label="Create a password"
          value={password}
          onChange={(v) => {
            setPassword(v);
            setErrors({});
          }}
          error={errors.password}
          autoComplete="new-password"
        />
        <ul className="-mt-3 mb-5 grid gap-1 sm:grid-cols-2" aria-label="Password requirements">
          {PASSWORD_RULES.map((r) => {
            const ok = r.test(password);
            return (
              <li key={r.label} className={`flex items-center gap-1.5 text-xs ${ok ? 'text-green-600' : t.muted}`}>
                <CheckCircle2 className={`w-3.5 h-3.5 ${ok ? '' : 'opacity-40'}`} aria-hidden />
                <span>
                  {r.label}
                  <span className="sr-only">{ok ? ' (done)' : ' (missing)'}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <PasswordField
          label="Confirm your password"
          value={confirmPassword}
          onChange={(v) => {
            setConfirmPassword(v);
            setErrors({});
          }}
          error={errors.confirmPassword}
          autoComplete="new-password"
        />
      </div>
    );
  } else if (currentStep === 'review') {
    body = (
      <Review
        draft={draft}
        mode={mode}
        email={mode === 'google' ? googleSession?.email || '' : draft.email}
        shopTypes={shopTypes}
        services={services}
        onEdit={goTo}
        steps={steps}
        errors={errors}
        onAcceptTerms={(v) => update('acceptTerms', v)}
      />
    );
  }

  return (
    <div className={`min-h-screen pt-6 sm:pt-10 pb-16 px-4 transition-colors duration-200 ${darkMode ? 'bg-gray-950 text-white' : 'bg-[#F5F5F5] text-[#151515]'}`}>
      <div className="w-full max-w-xl mx-auto">
        <div ref={cardRef} className={`p-5 sm:p-8 rounded-2xl border shadow-xs ${t.card}`}>
          {!completed && <Progress current={stepIndex + 1} total={steps.length} />}

          {resumed && !completed && (
            <div className="mb-4">
              <Notice>
                Welcome back. We kept your answers so you can continue where you left off.{' '}
                <button
                  type="button"
                  className="font-bold underline"
                  onClick={() => {
                    clearDraft();
                    setDraft(emptyDraft());
                    setTicket(null);
                    setResumed(false);
                    goTo('activities');
                  }}
                >
                  Start over
                </button>
              </Notice>
            </div>
          )}

          <div key={completed ? 'done' : currentStep} className="motion-safe:animate-step-in">
            {body}
          </div>

          {!completed && (
            <>
              {submitError && (
                <div className="mt-4">
                  <Notice tone="error">{submitError}</Notice>
                </div>
              )}
              <div className={`mt-6 pt-5 border-t flex items-center gap-3 ${t.divider} ${stepIndex === 0 ? 'justify-end' : 'justify-between'}`}>
                {stepIndex > 0 && (
                  <SecondaryButton onClick={back} disabled={submitting}>
                    <ArrowLeft className="w-4 h-4" aria-hidden /> Back
                  </SecondaryButton>
                )}
                {isLast ? (
                  <PrimaryButton
                    onClick={submit}
                    loading={submitting}
                    disabled={(mode !== 'add' && !draft.acceptTerms) || (mode === 'add' && Boolean(ownedError))}
                    className="flex-1 sm:flex-none"
                  >
                    {submitting ? (mode === 'add' ? 'Saving…' : 'Creating your account…') : mode === 'add' ? 'Save changes' : 'Create my account'}
                  </PrimaryButton>
                ) : (
                  <PrimaryButton
                    onClick={next}
                    disabled={(currentStep === 'activities' && draft.capabilities.length === 0) || (currentStep === 'email' && !emailVerified)}
                    className="flex-1 sm:flex-none"
                  >
                    Continue <ArrowRight className="w-4 h-4" aria-hidden />
                  </PrimaryButton>
                )}
              </div>
            </>
          )}
        </div>

        {!completed && mode !== 'add' && (
          <p className={`mt-6 text-center text-sm ${t.muted}`}>
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#E5252A] hover:underline">
              Sign in
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
function Review({ draft, mode, email, shopTypes, services, onEdit, steps, errors, onAcceptTerms }: {
  draft: Draft;
  mode: Mode;
  email: string;
  shopTypes: ShopType[];
  services: ServiceItem[];
  onEdit: (s: StepId) => void;
  steps: StepId[];
  errors: Errors;
  onAcceptTerms: (v: boolean) => void;
}) {
  const t = useTone();
  const s = draft.seller;
  const sp = draft.serviceProvider;
  const pp = draft.propertyPublisher;
  const ag = draft.agent;
  const shopName = shopTypes.find((x) => String(x.id) === s.shopCategory)?.name;
  const serviceTitles = sp.serviceIds.map((id) => services.find((x) => x.id === id)?.title).filter(Boolean);

  const sections: { step: StepId; title: string; rows: [string, string | undefined | false][] }[] = [
    { step: 'activities', title: 'What you want to do', rows: [['Activities', draft.capabilities.map(activityTitle).join(', ')]] },
  ];
  if (mode !== 'add') {
    sections.push({ step: 'about', title: 'Your details', rows: [['Name', draft.name], ['Phone', draft.phone && `+250 ${draft.phone.replace(/^(\+?250|0)/, '')}`]] });
    sections.push({ step: mode === 'email' ? 'email' : 'about', title: 'Email', rows: [['Email', email], ['Status', 'Verified']] });
  }
  if (steps.includes('seller')) {
    sections.push({
      step: 'seller',
      title: 'Selling',
      rows:
        s.sellerType === 'specialized'
          ? [
              ['Seller type', 'Specialized shop'],
              ['Shop type', s.shopCategory === OTHER_SPECIALIZED ? `${s.otherShopCategory} (to be reviewed)` : shopName],
              ['Shop name', s.shopName],
              ['Your role', s.businessRole && labelOf(BUSINESS_ROLE_OPTIONS, s.businessRole)],
            ]
          : [
              ['Seller type', 'General products seller'],
              ['Selling as', labelOf(SELLER_ENTITY_OPTIONS, s.entityType)],
              ['Business name', s.businessName],
              ['Products', s.productCategories.map((c) => (c === 'other' ? s.otherProductCategory || 'Other' : labelOf(PRODUCT_CATEGORY_OPTIONS, c))).join(', ')],
            ],
    });
  }
  if (steps.includes('services')) {
    sections.push({
      step: 'services',
      title: 'Services',
      rows: [
        ['Provider type', labelOf(PROVIDER_TYPE_OPTIONS, sp.providerType)],
        ['Name', sp.serviceName],
        ['Owner / manager', sp.ownerName],
        ['Services', [...serviceTitles, sp.includesOther ? sp.otherService : ''].filter(Boolean).join(', ')],
        ['Credentials', sp.credentials.length ? `${sp.credentials.length} declared · not verified yet` : 'None declared'],
      ],
    });
  }
  if (steps.includes('property')) {
    sections.push({
      step: 'property',
      title: 'Real estate',
      rows: [
        ['Publishing as', labelOf(PUBLISHER_TYPE_OPTIONS, pp.publisherType)],
        ['Agency name', pp.agencyName],
        ['Verification', pp.publisherType === 'owner' ? 'Checked when you publish a property' : 'Not verified yet'],
      ],
    });
  }
  if (steps.includes('agent')) {
    sections.push({
      step: 'agent',
      title: 'Agent application',
      rows: [
        ['Activities', ag.activities.map((a) => (a === 'other' ? ag.otherActivity || 'Other' : labelOf(AGENT_ACTIVITY_OPTIONS, a))).join(', ')],
        ['You are', labelOf(AGENT_TYPE_OPTIONS, ag.agentType)],
        ['Agency', ag.agencyName],
        ['Approval', 'Reviewed by HafiConnect after you submit'],
      ],
    });
  }

  return (
    <div>
      <StepHeading title="Review and finish" description="Check your answers. You can edit any section before you finish." />
      <div className="grid gap-3">
        {sections.map((sec) => (
          <section key={sec.title} className={`rounded-xl border p-4 ${t.divider}`} aria-label={sec.title}>
            <div className="flex items-center justify-between mb-2">
              <h2 className={`text-sm font-bold ${t.heading}`}>{sec.title}</h2>
              {sec.step !== 'review' && (
                <button type="button" onClick={() => onEdit(sec.step)} className="inline-flex items-center gap-1 text-xs font-bold text-[#E5252A] hover:underline" aria-label={`Edit ${sec.title}`}>
                  <Pencil className="w-3.5 h-3.5" aria-hidden /> Edit
                </button>
              )}
            </div>
            <dl className="grid gap-1.5">
              {sec.rows
                .filter(([, v]) => Boolean(v))
                .map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-2 text-sm">
                    <dt className={t.muted}>{k}</dt>
                    <dd className={`${t.heading} min-w-0 [overflow-wrap:anywhere]`}>{v}</dd>
                  </div>
                ))}
            </dl>
          </section>
        ))}
      </div>

      {mode !== 'add' && (
        <div className="mt-5">
          <label className={`flex items-start gap-2.5 text-sm cursor-pointer ${t.muted}`}>
            <input
              type="checkbox"
              checked={draft.acceptTerms}
              onChange={(e) => onAcceptTerms(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#E5252A] cursor-pointer"
            />
            <span>
              I have read and agree to HafiConnect's{' '}
              <Link to="/terms" target="_blank" rel="noopener noreferrer" className="font-bold text-[#E5252A] hover:underline">
                Terms &amp; Conditions
              </Link>{' '}
              and{' '}
              <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="font-bold text-[#E5252A] hover:underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {errors.acceptTerms && <FieldError>{errors.acceptTerms}</FieldError>}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
function Completion({ completed, mode, onContinue }: { completed: Completed; mode: Mode; onContinue: () => void }) {
  const t = useTone();
  const statusText = (c: CapabilityRecord) => {
    if (c.status === 'pending_review') return { text: 'Waiting for review', pending: true };
    if (c.status === 'rejected') return { text: 'Not approved', pending: true };
    if (c.capability === 'seller' && c.details?.storefront_status === 'pending_review') {
      return { text: 'Active · storefront category under review', pending: true };
    }
    if (c.verification_status === 'not_submitted') return { text: 'Active · not verified yet', pending: true };
    return { text: 'Active', pending: false };
  };
  const hasPending = completed.capabilities.some((c) => statusText(c).pending);

  return (
    <div className="text-center">
      <div className="mx-auto w-14 h-14 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
        <CheckCircle2 className="w-8 h-8 text-green-600" aria-hidden />
      </div>
      <h1 className={`text-xl sm:text-2xl font-extrabold tracking-tight ${t.heading}`} tabIndex={-1} data-step-heading>
        {mode === 'add' ? 'Your account has been updated' : 'Welcome to HafiConnect!'}
      </h1>
      <p className={`mt-1 text-sm ${t.muted}`}>Here is what's set up on your account.</p>

      <ul className="mt-5 grid gap-2 text-left">
        {completed.capabilities.map((c) => {
          const st = statusText(c);
          return (
            <li key={c.capability} className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${t.divider}`}>
              <span className={`text-sm font-bold ${t.heading}`}>{activityTitle(c.capability)}</span>
              <span className={`inline-flex items-center gap-1 text-xs font-semibold ${st.pending ? 'text-amber-600' : 'text-green-600'}`}>
                {st.pending ? <Clock className="w-3.5 h-3.5" aria-hidden /> : <CheckCircle2 className="w-3.5 h-3.5" aria-hidden />}
                {st.text}
              </span>
            </li>
          );
        })}
      </ul>

      {hasPending && (
        <div className="mt-4 text-left">
          <Notice>
            You can already use everything marked Active. Items waiting for review are switched on once the HafiConnect team has checked them. Location, prices and
            listings are added from your dashboard when you're ready.
          </Notice>
        </div>
      )}

      <PrimaryButton onClick={onContinue} className="mt-6 w-full">
        Go to my dashboard <ArrowRight className="w-4 h-4" aria-hidden />
      </PrimaryButton>
    </div>
  );
}
