// Questions shown only for the activities the user picked.
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  categoryOptions,
  type SellerCategory,
  PROVIDER_CREDENTIAL_OPTIONS,
  PROVIDER_TYPE_OPTIONS,
  type Errors,
  type SellerAnswers,
  type ServiceAnswers,
} from './onboardingModel';
import { ChoiceCard, MultiChoice, Notice, Question, SingleChoice, StepHeading, TextField, useTone } from './OnboardingUI';

export type ServiceItem = { id: string; title: string };

const CREDENTIALS_NOTE =
  'Document upload is not available during sign-up. We only note what you have; your profile is shown as not verified until our team has reviewed your documents.';

// ---------------------------------------------------------------------------
export function SellerStep({ value, onChange, errors, categories, categoriesLoading }: {
  value: SellerAnswers;
  onChange: (v: SellerAnswers) => void;
  errors: Errors;
  categories: SellerCategory[];
  categoriesLoading: boolean;
}) {
  const set = (patch: Partial<SellerAnswers>) => onChange({ ...value, ...patch });

  return (
    <div>
      <StepHeading
        title="What would you like to sell?"
        description="Choose the categories of products you want to sell. Under each one you can see what it includes."
      />
      <div>
          <Question
            title="Product categories"
            hint="Choose all that apply. You can list other permitted products later too."
            error={errors['seller.productCategories']}
            id="product-categories"
          >
            {/* One category per row; what it includes is shown as its description. */}
            {categoriesLoading ? (
              <LoadingRow />
            ) : categories.length === 0 ? (
              <Notice>Product categories could not be loaded. Please refresh the page and try again.</Notice>
            ) : (
              <MultiChoice label="Product categories" options={categoryOptions(categories)} values={value.productCategories} onChange={(v) => set({ productCategories: v })} />
            )}
          </Question>
          {value.productCategories.includes('other') && (
            <TextField
              label="What other products do you sell?"
              hint="Optional"
              value={value.otherProductCategory}
              onChange={(e) => set({ otherProductCategory: e.target.value })}
              error={errors['seller.otherProductCategory']}
              maxLength={100}
            />
          )}
          <Notice>You can sell new and second-hand items. You'll mark each product's condition when you create the listing.</Notice>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
export function ServicesStep({ value, onChange, errors, services, servicesLoading, ownerName }: {
  value: ServiceAnswers;
  onChange: (v: ServiceAnswers) => void;
  errors: Errors;
  services: ServiceItem[];
  servicesLoading: boolean;
  ownerName: string;
}) {
  const t = useTone();
  const set = (patch: Partial<ServiceAnswers>) => onChange({ ...value, ...patch });
  const [filter, setFilter] = useState('');
  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return q ? services.filter((s) => s.title.toLowerCase().includes(q)) : services;
  }, [filter, services]);
  const isBusiness = value.providerType && value.providerType !== 'independent';
  const toggleService = (id: string) =>
    set({ serviceIds: value.serviceIds.includes(id) ? value.serviceIds.filter((x) => x !== id) : [...value.serviceIds, id] });

  return (
    <div>
      <StepHeading title="Tell us about your services" description="Help customers understand what you offer and who they will be working with." />
      <Question title="How do you provide your services?" error={errors['serviceProvider.providerType']} id="provider-type">
        <SingleChoice label="Provider type" options={PROVIDER_TYPE_OPTIONS} value={value.providerType} onChange={(v) => set({ providerType: v })} />
      </Question>

      {value.providerType && (
        <TextField
          label="What is your business or service name?"
          hint={isBusiness ? 'The name customers will see.' : 'Optional. A professional or service name, e.g. "Aline Photography".'}
          autoComplete="organization"
          value={value.serviceName}
          onChange={(e) => set({ serviceName: e.target.value })}
          error={errors['serviceProvider.serviceName']}
          maxLength={255}
        />
      )}
      {value.providerType === 'team_agency' && (
        <TextField
          label="Who owns or manages this service?"
          hint="The responsible contact for the team."
          placeholder={ownerName}
          value={value.ownerName}
          onChange={(e) => set({ ownerName: e.target.value })}
          error={errors['serviceProvider.ownerName']}
          maxLength={100}
        />
      )}

      <Question
        title="What services do you provide?"
        hint="Choose all that apply. You can add details, prices and hours later from your provider dashboard."
        error={errors['serviceProvider.serviceIds']}
        id="services"
      >
        {servicesLoading ? (
          <LoadingRow />
        ) : services.length === 0 ? (
          <Notice tone="warning">We couldn't load the list of services. Go back and try again in a moment.</Notice>
        ) : (
          <>
            {services.length > 8 && (
              <div className={`mb-2 flex items-center gap-2 rounded-xl border px-3 ${t.input}`}>
                <Search className="w-4 h-4 opacity-60" aria-hidden />
                <input
                  aria-label="Search services"
                  placeholder="Search services"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="w-full bg-transparent py-2.5 text-base sm:text-sm focus:outline-none"
                />
              </div>
            )}
            <div role="group" aria-label="Services" className="grid gap-2 sm:grid-cols-2 max-h-80 overflow-y-auto pr-0.5">
              {visible.map((s) => (
                <ChoiceCard key={s.id} compact multi selected={value.serviceIds.includes(s.id)} onToggle={() => toggleService(s.id)} title={s.title} />
              ))}
              <ChoiceCard compact multi selected={value.includesOther} onToggle={() => set({ includesOther: !value.includesOther })} title="Other services" description="Something not in this list" />
            </div>
          </>
        )}
      </Question>
      {value.includesOther && (
        <TextField
          label="Describe your other services"
          hint="Also pick the closest service above so customers can find you."
          value={value.otherService}
          onChange={(e) => set({ otherService: e.target.value })}
          error={errors['serviceProvider.otherService']}
          maxLength={255}
        />
      )}

      <Question
        title="Do you have credentials or work samples to support your services?"
        hint="Optional for most services. A license is only needed where your profession requires one."
        id="provider-credentials"
      >
        <MultiChoice label="Credentials" options={PROVIDER_CREDENTIAL_OPTIONS} values={value.credentials} onChange={(v) => set({ credentials: v })} />
      </Question>
      <Notice>{CREDENTIALS_NOTE}</Notice>
    </div>
  );
}

function LoadingRow() {
  return (
    <div className="flex items-center gap-2 py-3 text-sm text-gray-500" role="status">
      <span className="animate-spin rounded-full h-4 w-4 border-2 border-[#E5252A] border-t-transparent" aria-hidden />
      Loading options…
    </div>
  );
}
