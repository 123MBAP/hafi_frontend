// Lets a seller choose the product categories they sell, or change them later.
import { useCallback, useEffect, useState } from 'react';
import { API_BASE } from '@/api/apiClient';
import { useAuth } from '@/context/AuthContext';
import { MultiChoice, useTone } from '@/pages/onboarding/OnboardingUI';
import { categoryOptions, type SellerCategory } from '@/pages/onboarding/onboardingModel';

type Props = {
  /** The seller's current categories; empty when they have not chosen yet. */
  current: SellerCategory[];
  onSaved: () => void;
  /** Left out when the seller must choose first. */
  onCancel?: () => void;
};

export default function SellerCategoryPicker({ current, onSaved, onCancel }: Props) {
  const t = useTone();
  const { fetchWithAutoLogout } = useAuth();
  const [available, setAvailable] = useState<SellerCategory[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [values, setValues] = useState<string[]>(() => current.map((c) => c.key));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      const res = await fetch(`${API_BASE}/api/seller-product-categories`);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.categories)) throw new Error('Unexpected response');
      setAvailable(data.categories);
    } catch {
      setLoadFailed(true);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  // A category the admin has since hidden stays listed for a seller who already has it.
  const options = available && [...available, ...current.filter((c) => !available.some((a) => a.key === c.key))];

  const save = async () => {
    if (values.length === 0) return setError('Choose at least one product category.');
    setSaving(true);
    setError('');
    try {
      const res = await fetchWithAutoLogout(`${API_BASE}/api/seller/product-categories`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productCategories: values }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Could not save your product categories.');
        return;
      }
      onSaved();
    } catch {
      setError('Could not save your product categories. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`border rounded-2xl p-4 sm:p-6 mb-6 ${t.card}`}>
      <h2 className={`text-xl font-bold tracking-tight ${t.heading}`}>
        {onCancel ? 'Edit your product categories' : 'What would you like to sell?'}
      </h2>
      <p className={`text-sm mt-1 mb-4 ${t.muted}`}>
        {onCancel
          ? 'Choose all that apply. Products in a category you remove stay listed under "Earlier uploads".'
          : 'Choose one or more categories. You will then upload products under their sub-categories.'}
      </p>
      {loadFailed ? (
        <p className={`text-sm ${t.muted}`}>
          Product categories could not be loaded.{' '}
          <button type="button" onClick={load} className="font-bold text-[#E5252A] underline">Try again</button>
        </p>
      ) : !options ? (
        <p className={`text-sm ${t.muted}`}>Loading categories…</p>
      ) : (
        <MultiChoice
          columns
          label="Product categories"
          options={categoryOptions(options)}
          values={values}
          onChange={(v) => { setValues(v); setError(''); }}
        />
      )}
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-[#E5252A]">{error}</p>}
      <div className="flex gap-3 mt-5">
        <button
          type="button"
          onClick={save}
          disabled={saving || !options}
          className="px-5 py-2.5 rounded-xl bg-[#E5252A] hover:bg-red-700 text-white text-sm font-bold disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save categories'}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className={`px-5 py-2.5 rounded-xl border text-sm font-bold ${t.card} ${t.heading}`}
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
