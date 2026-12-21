// Questions shown only for the activities the user picked.
import { Search, Store, Tag } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  AGENT_ACTIVITY_OPTIONS,
  AGENT_CREDENTIAL_OPTIONS,
  AGENT_TYPE_OPTIONS,
  BUSINESS_ROLE_OPTIONS,
  OTHER_SPECIALIZED,
  PRODUCT_CATEGORY_OPTIONS,
  PROVIDER_CREDENTIAL_OPTIONS,
  PROVIDER_TYPE_OPTIONS,
  PUBLISHER_CREDENTIAL_OPTIONS,
  PUBLISHER_TYPE_OPTIONS,
  SELLER_ENTITY_OPTIONS,
  type AgentAnswers,
  type Errors,
  type PropertyAnswers,
  type SellerAnswers,
  type ServiceAnswers,
} from './onboardingModel';
import { ChoiceCard, FieldError, MultiChoice, Notice, Question, SingleChoice, StepHeading, TextField, useTone } from './OnboardingUI';

export type ShopType = { id: number; name: string; key?: string | null };
export type ServiceItem = { id: string; title: string };

const CREDENTIALS_NOTE =
  'Document upload is not available during sign-up. We only note what you have; your profile is shown as not verified until our team has reviewed your documents.';

// ---------------------------------------------------------------------------
export function SellerStep({ value, onChange, errors, shopTypes, shopTypesLoading, ownerName }: {
  value: SellerAnswers;
  onChange: (v: SellerAnswers) => void;
  errors: Errors;
  shopTypes: ShopType[];
  shopTypesLoading: boolean;
  ownerName: string;
}) {
  const set = (patch: Partial<SellerAnswers>) => onChange({ ...value, ...patch });
  const specialized = shopTypes.filter((s) => s.key !== 'other');
  const shopOptions = [
    ...specialized.map((s) => ({ value: String(s.id), label: s.name })),
    { value: OTHER_SPECIALIZED, label: 'Other specialized shop', description: 'Tell us the category and we will review it.' },
  ];

  return (
    <div>
      <StepHeading title="What type of seller are you?" description="Choose the selling experience that best matches your business." />
      <div role="radiogroup" aria-label="Seller type" className="grid gap-3 mb-5">
        <ChoiceCard
          selected={value.sellerType === 'specialized'}
          onToggle={() => set({ sellerType: 'specialized' })}
          icon={<Store className="w-5 h-5" />}
          title="Specialized shop"
          description="Create a dedicated storefront for a shop focused on a specific product category."
        />
        <ChoiceCard
          selected={value.sellerType === 'general'}
          onToggle={() => set({ sellerType: 'general' })}
          icon={<Tag className="w-5 h-5" />}
          title="General products seller"
          description="Sell different types of products from one account, including new and second-hand items."
        />
      </div>
      {errors['seller.sellerType'] && <FieldError>{errors['seller.sellerType']}</FieldError>}

      {value.sellerType === 'specialized' && (
        <div className="motion-safe:animate-step-in">
          <Question title="What type of shop do you operate?" error={errors['seller.shopCategory']} id="shop-category">
            {shopTypesLoading ? <LoadingRow /> : <SingleChoice label="Shop type" options={shopOptions} value={value.shopCategory} onChange={(v) => set({ shopCategory: v })} />}
          </Question>
          {value.shopCategory === OTHER_SPECIALIZED && (
            <TextField
              label="What kind of shop is it?"
              placeholder="e.g. Collection shop, bookshop"
              value={value.otherShopCategory}
              onChange={(e) => set({ otherShopCategory: e.target.value })}
              error={errors['seller.otherShopCategory']}
              maxLength={100}
            />
          )}
          <TextField
            label="What is your shop or business name?"
            placeholder="Enter your shop name"
            autoComplete="organization"
            value={value.shopName}
            onChange={(e) => set({ shopName: e.target.value })}
            error={errors['seller.shopName']}
            maxLength={255}
          />
          <Question title={`What is your role in the business${ownerName ? `, ${ownerName.split(' ')[0]}` : ''}?`} hint="Optional" id="business-role">
            <SingleChoice label="Role in the business" options={BUSINESS_ROLE_OPTIONS} value={value.businessRole} onChange={(v) => set({ businessRole: value.businessRole === v ? '' : v })} />
          </Question>
          <Notice>
            Specialized storefronts use HafiConnect's shop features. Any premium plan or payment it needs is handled separately from your dashboard; nothing is charged by signing up.
          </Notice>
        </div>
      )}

      {value.sellerType === 'general' && (
        <div className="motion-safe:animate-step-in">
          <Question title="Are you selling as an individual or a business?" error={errors['seller.entityType']} id="entity-type">
            <SingleChoice label="Seller type" options={SELLER_ENTITY_OPTIONS} value={value.entityType} onChange={(v) => set({ entityType: v })} />
          </Question>
          {value.entityType && value.entityType !== 'individual' && (
            <TextField
              label="What is your business name?"
              hint={value.entityType === 'business' ? undefined : 'Optional'}
              autoComplete="organization"
              value={value.businessName}
              onChange={(e) => set({ businessName: e.target.value })}
              error={errors['seller.businessName']}
              maxLength={255}
            />
          )}
          <Question
            title="What types of products would you like to sell?"
            hint="Choose all that apply. You can list other permitted products later too."
            error={errors['seller.productCategories']}
            id="product-categories"
          >
            <MultiChoice columns label="Product types" options={PRODUCT_CATEGORY_OPTIONS} values={value.productCategories} onChange={(v) => set({ productCategories: v })} />
          </Question>
          {value.productCategories.includes('other') && (
            <TextField
              label="What other products do you sell?"
              value={value.otherProductCategory}
              onChange={(e) => set({ otherProductCategory: e.target.value })}
              error={errors['seller.otherProductCategory']}
              maxLength={100}
            />
          )}
          <Notice>You can sell new and second-hand items. You'll mark each product's condition when you create the listing.</Notice>
        </div>
      )}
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

// ---------------------------------------------------------------------------
export function PropertyStep({ value, onChange, errors }: { value: PropertyAnswers; onChange: (v: PropertyAnswers) => void; errors: Errors }) {
  const set = (patch: Partial<PropertyAnswers>) => onChange({ ...value, ...patch });
  const showAgency = value.publisherType === 'real_estate_agent' || value.publisherType === 'real_estate_business' || value.publisherType === 'other';
  const credentialOptions = value.publisherType === 'owner'
    ? []
    : PUBLISHER_CREDENTIAL_OPTIONS.filter((o) => value.publisherType !== 'real_estate_agent' || o.value !== 'business_registration');

  return (
    <div>
      <StepHeading
        title="How will you publish properties on HafiConnect?"
        description="Property details, photos and prices come later, when you publish your first property."
      />
      <Question title="Which describes you best?" error={errors['propertyPublisher.publisherType']} id="publisher-type">
        <SingleChoice label="Publisher type" options={PUBLISHER_TYPE_OPTIONS} value={value.publisherType} onChange={(v) => set({ publisherType: v })} />
      </Question>
      {value.publisherType === 'other' && (
        <TextField
          label="How do you publish properties?"
          value={value.otherDescription}
          onChange={(e) => set({ otherDescription: e.target.value })}
          error={errors['propertyPublisher.otherDescription']}
          maxLength={255}
        />
      )}
      {showAgency && (
        <TextField
          label="What is your real estate business or agency name?"
          hint={value.publisherType === 'real_estate_business' ? undefined : 'Optional'}
          autoComplete="organization"
          value={value.agencyName}
          onChange={(e) => set({ agencyName: e.target.value })}
          error={errors['propertyPublisher.agencyName']}
          maxLength={255}
        />
      )}
      {value.publisherType && credentialOptions.length > 0 && (
        <Question title="Which supporting documents do you have?" hint="Optional now. Needed before your profile can be marked as verified." id="publisher-credentials">
          <MultiChoice label="Supporting documents" options={credentialOptions} values={value.credentials} onChange={(v) => set({ credentials: v })} />
        </Question>
      )}
      {value.publisherType === 'owner' && (
        <Notice>You may be asked for proof of ownership when you publish a property, not now.</Notice>
      )}
      {value.publisherType && value.publisherType !== 'owner' && <Notice>{CREDENTIALS_NOTE}</Notice>}
    </div>
  );
}

// ---------------------------------------------------------------------------
export function AgentStep({ value, onChange, errors }: { value: AgentAnswers; onChange: (v: AgentAnswers) => void; errors: Errors }) {
  const set = (patch: Partial<AgentAnswers>) => onChange({ ...value, ...patch });
  return (
    <div>
      <StepHeading title="How would you like to work as a HafiConnect agent?" description="Agent applications are reviewed by the HafiConnect team before agent features are switched on." />
      <Question title="Choose the activities you're interested in" error={errors['agent.activities']} id="agent-activities">
        <MultiChoice label="Agent activities" options={AGENT_ACTIVITY_OPTIONS} values={value.activities} onChange={(v) => set({ activities: v })} />
      </Question>
      {value.activities.includes('other') && (
        <TextField
          label="What else would you like to do?"
          value={value.otherActivity}
          onChange={(e) => set({ otherActivity: e.target.value })}
          error={errors['agent.otherActivity']}
          maxLength={255}
        />
      )}
      <Question title="What best describes you?" error={errors['agent.agentType']} id="agent-type">
        <SingleChoice label="Agent type" options={AGENT_TYPE_OPTIONS} value={value.agentType} onChange={(v) => set({ agentType: v })} />
      </Question>
      {value.agentType === 'agency_representative' && (
        <TextField
          label="Which agency or business do you represent?"
          autoComplete="organization"
          value={value.agencyName}
          onChange={(e) => set({ agencyName: e.target.value })}
          error={errors['agent.agencyName']}
          maxLength={255}
        />
      )}
      <Question title="Which of these could you provide if asked?" hint="Optional. The team will tell you exactly what they need during review." id="agent-credentials">
        <MultiChoice label="Agent documents" options={AGENT_CREDENTIAL_OPTIONS} values={value.credentials} onChange={(v) => set({ credentials: v })} />
      </Question>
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
