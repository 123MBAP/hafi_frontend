// State, option catalogs, step order and client-side checks for the question-based sign-up.
// The server (hafi_backend/server/controllers/routes/onboarding.js) re-validates everything;
// these checks only give earlier, friendlier feedback.

export type Capability = 'customer' | 'seller' | 'service_provider' | 'property_publisher' | 'agent';
export type Mode = 'email' | 'google' | 'add';
export type StepId =
  | 'activities'
  | 'about'
  | 'email'
  | 'seller'
  | 'services'
  | 'property'
  | 'agent'
  | 'security'
  | 'review';

export interface SellerAnswers {
  sellerType: '' | 'specialized' | 'general';
  shopCategory: string;
  otherShopCategory: string;
  shopName: string;
  businessRole: string;
  entityType: string;
  productCategories: string[];
  otherProductCategory: string;
  businessName: string;
}
export interface ServiceAnswers {
  providerType: string;
  serviceName: string;
  ownerName: string;
  serviceIds: string[];
  includesOther: boolean;
  otherService: string;
  credentials: string[];
}
export interface PropertyAnswers {
  publisherType: string;
  agencyName: string;
  otherDescription: string;
  credentials: string[];
}
export interface AgentAnswers {
  activities: string[];
  otherActivity: string;
  agentType: string;
  agencyName: string;
  credentials: string[];
}
export interface Draft {
  capabilities: Capability[];
  name: string;
  phone: string;
  email: string;
  seller: SellerAnswers;
  serviceProvider: ServiceAnswers;
  propertyPublisher: PropertyAnswers;
  agent: AgentAnswers;
  acceptTerms: boolean;
}

export const emptyDraft = (): Draft => ({
  capabilities: [],
  name: '',
  phone: '',
  email: '',
  seller: {
    sellerType: '',
    shopCategory: '',
    otherShopCategory: '',
    shopName: '',
    businessRole: '',
    entityType: '',
    productCategories: [],
    otherProductCategory: '',
    businessName: '',
  },
  serviceProvider: {
    providerType: '',
    serviceName: '',
    ownerName: '',
    serviceIds: [],
    includesOther: false,
    otherService: '',
    credentials: [],
  },
  propertyPublisher: { publisherType: '', agencyName: '', otherDescription: '', credentials: [] },
  agent: { activities: [], otherActivity: '', agentType: '', agencyName: '', credentials: [] },
  acceptTerms: false,
});

export type Option = { value: string; label: string; description?: string };

export const SELLER_ENTITY_OPTIONS: Option[] = [
  { value: 'individual', label: 'Individual seller', description: 'You sell your own items.' },
  { value: 'business', label: 'Business', description: 'A registered business or company.' },
  { value: 'informal_business', label: 'Small or informal business', description: 'A small trade that is not formally registered.' },
];
export const BUSINESS_ROLE_OPTIONS: Option[] = [
  { value: 'owner', label: 'Owner' },
  { value: 'manager', label: 'Manager' },
  { value: 'staff', label: 'Staff member' },
];
export const PRODUCT_CATEGORY_OPTIONS: Option[] = [
  { value: 'phones_laptops', label: 'Phones and laptops' },
  { value: 'electronics', label: 'Electronics and accessories' },
  { value: 'clothing_fashion', label: 'Clothing and fashion' },
  { value: 'shoes', label: 'Shoes' },
  { value: 'home_furniture', label: 'Home and furniture' },
  { value: 'food_agriculture', label: 'Food and agricultural products' },
  { value: 'beauty_personal_care', label: 'Beauty and personal care' },
  { value: 'vehicles_automotive', label: 'Vehicles and automotive products' },
  { value: 'other', label: 'Other products' },
];
export const PROVIDER_TYPE_OPTIONS: Option[] = [
  { value: 'independent', label: 'Independent professional', description: 'You work for yourself.' },
  { value: 'registered_business', label: 'Registered business', description: 'A company with a registered name.' },
  { value: 'informal_business', label: 'Small or informal service business', description: 'A small team that is not formally registered.' },
  { value: 'team_agency', label: 'Team or agency', description: 'Several people working under one name.' },
];
export const PROVIDER_CREDENTIAL_OPTIONS: Option[] = [
  { value: 'professional_license', label: 'Professional certificate or license' },
  { value: 'business_registration', label: 'Business registration document' },
  { value: 'portfolio', label: 'Portfolio or examples of previous work' },
  { value: 'other', label: 'Other supporting documents' },
];
export const PUBLISHER_TYPE_OPTIONS: Option[] = [
  { value: 'owner', label: 'I am a property owner', description: 'You publish properties you own.' },
  { value: 'real_estate_agent', label: 'I am a real estate agent', description: 'You publish properties for clients.' },
  { value: 'real_estate_business', label: 'I represent a real estate business', description: 'An agency or property company.' },
  { value: 'other', label: 'Other property publisher' },
];
export const PUBLISHER_CREDENTIAL_OPTIONS: Option[] = [
  { value: 'business_registration', label: 'Business registration documents' },
  { value: 'agent_credentials', label: 'Real estate agent credentials' },
  { value: 'authorization_letters', label: 'Letters authorizing me to list for owners' },
];
export const AGENT_ACTIVITY_OPTIONS: Option[] = [
  { value: 'connect_buyers_sellers', label: 'Connect buyers with sellers' },
  { value: 'connect_customers_providers', label: 'Connect customers with service providers' },
  { value: 'real_estate', label: 'Help people discover real estate opportunities' },
  { value: 'promote_businesses', label: 'Promote businesses and opportunities' },
  { value: 'other', label: 'Something else' },
];
export const AGENT_TYPE_OPTIONS: Option[] = [
  { value: 'independent', label: 'Independent agent' },
  { value: 'agency_representative', label: 'Business or agency representative' },
  { value: 'other', label: 'Other' },
];
export const AGENT_CREDENTIAL_OPTIONS: Option[] = [
  { value: 'national_id', label: 'National ID or passport' },
  { value: 'business_registration', label: 'Business registration' },
  { value: 'references', label: 'References from people I have worked with' },
];
export const OTHER_SPECIALIZED = 'other_specialized';

export const labelOf = (options: Option[], value: string) => options.find((o) => o.value === value)?.label ?? value;

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------
export function buildSteps(mode: Mode, caps: Capability[]): StepId[] {
  const steps: StepId[] = ['activities'];
  if (mode !== 'add') steps.push('about');
  if (mode === 'email') steps.push('email');
  if (caps.includes('seller')) steps.push('seller');
  if (caps.includes('service_provider')) steps.push('services');
  if (caps.includes('property_publisher')) steps.push('property');
  if (caps.includes('agent')) steps.push('agent');
  if (mode === 'email') steps.push('security');
  steps.push('review');
  return steps;
}

/** Which step owns an error key returned by the server. */
export function stepForField(field: string): StepId {
  if (field === 'capabilities') return 'activities';
  if (field === 'name' || field === 'phone') return 'about';
  if (field === 'email') return 'email';
  if (field === 'password' || field === 'confirmPassword') return 'security';
  if (field.startsWith('seller.')) return 'seller';
  if (field.startsWith('serviceProvider.')) return 'services';
  if (field.startsWith('propertyPublisher.')) return 'property';
  if (field.startsWith('agent.')) return 'agent';
  return 'review';
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------
export type Errors = Record<string, string>;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function normalizePhone(raw: string): string | null {
  const compact = raw.replace(/[\s().-]/g, '');
  const m = compact.match(/^(?:\+?250|0)?(7\d{8})$/);
  return m ? `+250${m[1]}` : null;
}

// Mirrors securityConfig.password on the server.
export const PASSWORD_RULES: { test: (p: string) => boolean; label: string }[] = [
  { test: (p) => p.length >= 8, label: 'At least 8 characters' },
  { test: (p) => /[A-Z]/.test(p), label: 'An uppercase letter' },
  { test: (p) => /[a-z]/.test(p), label: 'A lowercase letter' },
  { test: (p) => /\d/.test(p), label: 'A number' },
  { test: (p) => /[^A-Za-z0-9]/.test(p), label: 'A special character, such as ! or #' },
];

export function validateStep(
  step: StepId,
  d: Draft,
  extra: { emailVerified: boolean; password: string; confirmPassword: string }
): Errors {
  const e: Errors = {};
  switch (step) {
    case 'activities':
      if (d.capabilities.length === 0) e.capabilities = 'Choose at least one option to continue.';
      break;
    case 'about':
      if (d.name.trim().length < 2) e.name = 'Enter your full name.';
      if (!normalizePhone(d.phone)) e.phone = 'Enter a valid Rwandan mobile number, e.g. 078 812 3456.';
      break;
    case 'email':
      if (!EMAIL_RE.test(d.email.trim())) e.email = 'Enter a valid email address.';
      else if (!extra.emailVerified) e.email = 'Verify your email address to continue.';
      break;
    case 'seller': {
      const s = d.seller;
      if (!s.sellerType) e['seller.sellerType'] = 'Choose the type of seller you are.';
      if (s.sellerType === 'specialized') {
        if (!s.shopCategory) e['seller.shopCategory'] = 'Choose the type of shop you operate.';
        if (s.shopCategory === OTHER_SPECIALIZED && !s.otherShopCategory.trim()) {
          e['seller.otherShopCategory'] = 'Tell us what kind of shop you run.';
        }
        if (!s.shopName.trim()) e['seller.shopName'] = 'Enter your shop or business name.';
      }
      if (s.sellerType === 'general') {
        if (!s.entityType) e['seller.entityType'] = 'Tell us whether you sell as an individual or a business.';
        if (s.entityType === 'business' && !s.businessName.trim()) e['seller.businessName'] = 'Enter your business name.';
        if (s.productCategories.length === 0) e['seller.productCategories'] = 'Choose at least one type of product.';
        if (s.productCategories.includes('other') && !s.otherProductCategory.trim()) {
          e['seller.otherProductCategory'] = 'Describe the other products you sell.';
        }
      }
      break;
    }
    case 'services': {
      const p = d.serviceProvider;
      if (!p.providerType) e['serviceProvider.providerType'] = 'Tell us how you provide your services.';
      if (p.providerType && p.providerType !== 'independent' && !p.serviceName.trim()) {
        e['serviceProvider.serviceName'] = 'Enter your business name.';
      }
      if (p.providerType === 'team_agency' && !p.ownerName.trim()) {
        e['serviceProvider.ownerName'] = 'Tell us who owns or manages this team.';
      }
      if (p.serviceIds.length === 0) e['serviceProvider.serviceIds'] = 'Choose at least one service you provide.';
      if (p.includesOther && !p.otherService.trim()) e['serviceProvider.otherService'] = 'Describe your other services.';
      break;
    }
    case 'property': {
      const r = d.propertyPublisher;
      if (!r.publisherType) e['propertyPublisher.publisherType'] = 'Tell us how you will publish properties.';
      if (r.publisherType === 'real_estate_business' && !r.agencyName.trim()) {
        e['propertyPublisher.agencyName'] = 'Enter your real estate business or agency name.';
      }
      if (r.publisherType === 'other' && !r.otherDescription.trim()) {
        e['propertyPublisher.otherDescription'] = 'Describe how you publish properties.';
      }
      break;
    }
    case 'agent': {
      const a = d.agent;
      if (a.activities.length === 0) e['agent.activities'] = 'Choose at least one way you would like to work.';
      if (a.activities.includes('other') && !a.otherActivity.trim()) e['agent.otherActivity'] = 'Describe the other activity.';
      if (!a.agentType) e['agent.agentType'] = 'Tell us what best describes you.';
      if (a.agentType === 'agency_representative' && !a.agencyName.trim()) {
        e['agent.agencyName'] = 'Enter the agency or business you represent.';
      }
      break;
    }
    case 'security':
      if (!PASSWORD_RULES.every((r) => r.test(extra.password))) e.password = 'Your password does not meet all the requirements yet.';
      else if (extra.password !== extra.confirmPassword) e.confirmPassword = 'The passwords do not match.';
      break;
    case 'review':
      break;
  }
  return e;
}

/** The request body sent to the server (only answers for the selected activities). */
export function toPayload(d: Draft) {
  const caps = d.capabilities;
  const s = d.seller;
  return {
    capabilities: caps,
    name: d.name.trim(),
    phone: d.phone,
    acceptTerms: d.acceptTerms,
    seller: caps.includes('seller')
      ? s.sellerType === 'specialized'
        ? {
            sellerType: s.sellerType,
            shopCategory: s.shopCategory,
            otherShopCategory: s.otherShopCategory,
            shopName: s.shopName,
            businessRole: s.businessRole || undefined,
          }
        : {
            sellerType: s.sellerType,
            entityType: s.entityType,
            productCategories: s.productCategories,
            otherProductCategory: s.otherProductCategory,
            businessName: s.businessName,
          }
      : undefined,
    serviceProvider: caps.includes('service_provider') ? d.serviceProvider : undefined,
    propertyPublisher: caps.includes('property_publisher') ? d.propertyPublisher : undefined,
    agent: caps.includes('agent') ? d.agent : undefined,
  };
}

// ---------------------------------------------------------------------------
// Draft persistence (never includes passwords or codes)
// ---------------------------------------------------------------------------
const DRAFT_KEY = 'hafi_onboarding_draft_v1';
const TICKET_KEY = 'hafi_onboarding_email_ticket';
const DRAFT_MAX_AGE_MS = 7 * 24 * 3600 * 1000;

export function loadDraft(): { draft: Draft; step: StepId } | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved?.draft || Date.now() - Number(saved.savedAt) > DRAFT_MAX_AGE_MS) return null;
    const base = emptyDraft();
    const draft: Draft = {
      ...base,
      ...saved.draft,
      seller: { ...base.seller, ...saved.draft.seller },
      serviceProvider: { ...base.serviceProvider, ...saved.draft.serviceProvider },
      propertyPublisher: { ...base.propertyPublisher, ...saved.draft.propertyPublisher },
      agent: { ...base.agent, ...saved.draft.agent },
    };
    return { draft, step: saved.step || 'activities' };
  } catch {
    return null;
  }
}
export function saveDraft(draft: Draft, step: StepId) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ draft, step, savedAt: Date.now() }));
  } catch {
    /* storage full or disabled: the flow still works, it just won't resume */
  }
}
export function clearDraft() {
  localStorage.removeItem(DRAFT_KEY);
  sessionStorage.removeItem(TICKET_KEY);
}

/** The email-verification ticket lives only for this browser tab session. */
export function loadTicket(email: string): string | null {
  try {
    const t = JSON.parse(sessionStorage.getItem(TICKET_KEY) || 'null');
    if (t && t.email === email.trim().toLowerCase() && Date.now() < t.expiresAt) return t.token;
  } catch {
    /* ignore */
  }
  return null;
}
export function saveTicket(email: string, token: string, expiresInSeconds: number) {
  sessionStorage.setItem(
    TICKET_KEY,
    JSON.stringify({ email: email.trim().toLowerCase(), token, expiresAt: Date.now() + expiresInSeconds * 1000 - 30_000 })
  );
}
export function clearTicket() {
  sessionStorage.removeItem(TICKET_KEY);
}
