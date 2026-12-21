// Admin: the product categories sellers choose from at sign-up. Each category has a list of
// sub-categories, shown to sellers as a description of what the category includes.
import { API_BASE } from '@/api/apiClient';
import { notify } from '@/utils/notify';
import { Edit3, Eye, EyeOff, Plus, Save, Tags, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

type SellerCategory = {
  id: number;
  key: string;
  name: string;
  subcategories: string[];
  sort_order: number;
  is_active: boolean;
};

type FormState = { id: number | null; name: string; subcategories: string; sort_order: string };
const emptyForm: FormState = { id: null, name: '', subcategories: '', sort_order: '' };

export default function AdminSellerCategories({ token, darkMode }: { token: string | null; darkMode: boolean }) {
  const [categories, setCategories] = useState<SellerCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  const headers = useCallback(
    () => ({ 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }),
    [token]
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/seller-product-categories`, { headers: headers() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load categories.');
      setCategories(data.categories || []);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load categories.');
    } finally {
      setLoading(false);
    }
  }, [headers]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setForm(emptyForm);
    setFieldErrors({});
    setFormOpen(true);
  };
  const openEdit = (c: SellerCategory) => {
    setForm({ id: c.id, name: c.name, subcategories: c.subcategories.join('\n'), sort_order: String(c.sort_order) });
    setFieldErrors({});
    setFormOpen(true);
  };
  const closeForm = () => {
    setFormOpen(false);
    setForm(emptyForm);
    setFieldErrors({});
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setFieldErrors({ name: 'Enter a category name.' });
      return;
    }
    setSaving(true);
    setFieldErrors({});
    try {
      const body: Record<string, unknown> = {
        name,
        subcategories: form.subcategories.split('\n').map((s) => s.trim()).filter(Boolean),
      };
      if (form.sort_order.trim() !== '') body.sort_order = form.sort_order.trim();
      const res = await fetch(
        form.id ? `${API_BASE}/api/admin/seller-product-categories/${form.id}` : `${API_BASE}/api/admin/seller-product-categories`,
        { method: form.id ? 'PUT' : 'POST', headers: headers(), body: JSON.stringify(body) }
      );
      const data = await res.json();
      if (!res.ok) {
        if (data.fields) setFieldErrors(data.fields);
        throw new Error(data.error || 'Could not save the category.');
      }
      notify(form.id ? 'Category updated.' : 'Category created.');
      closeForm();
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save the category.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c: SellerCategory) => {
    setBusyId(c.id);
    try {
      const res = await fetch(`${API_BASE}/api/admin/seller-product-categories/${c.id}`, {
        method: 'PUT',
        headers: headers(),
        body: JSON.stringify({ is_active: !c.is_active }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update the category.');
      setCategories((list) => list.map((x) => (x.id === c.id ? data.category : x)));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update the category.');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (c: SellerCategory) => {
    if (!window.confirm(`Delete "${c.name}"? New sellers will no longer see it. Sellers who already chose it keep it on their profile.`)) return;
    setBusyId(c.id);
    try {
      const res = await fetch(`${API_BASE}/api/admin/seller-product-categories/${c.id}`, { method: 'DELETE', headers: headers() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete the category.');
      notify('Category deleted.');
      setCategories((list) => list.filter((x) => x.id !== c.id));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete the category.');
    } finally {
      setBusyId(null);
    }
  };

  const card = darkMode ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-gray-200';
  const heading = darkMode ? 'text-white' : 'text-[#151515]';
  const muted = darkMode ? 'text-zinc-400' : 'text-[#666666]';
  const input = darkMode
    ? 'bg-zinc-800 border-zinc-700 text-white placeholder-zinc-500'
    : 'bg-[#F5F5F5] border-[#E5E5E5] text-[#151515] placeholder-gray-400';

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className={`p-6 rounded-2xl border shadow-sm flex flex-col sm:flex-row sm:items-center gap-4 ${card}`}>
        <div className="flex items-center flex-1 min-w-0">
          <div className="p-2.5 rounded-xl bg-[#E5252A] text-white shrink-0">
            <Tags className="w-5 h-5" />
          </div>
          <div className="ml-3.5 min-w-0">
            <h2 className={`text-lg font-extrabold uppercase tracking-tight ${heading}`}>Seller product categories</h2>
            <p className={`text-xs mt-0.5 ${muted}`}>
              Sellers choose from these when they sign up. The sub-categories are shown under each category as what it includes.
            </p>
          </div>
        </div>
        {!formOpen && (
          <button
            type="button"
            onClick={openCreate}
            className="bg-[#E5252A] hover:bg-black text-white px-4 py-2.5 font-bold text-xs uppercase tracking-wider rounded-xl transition-colors flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" /> New category
          </button>
        )}
      </div>

      {formOpen && (
        <form onSubmit={save} className={`p-6 rounded-2xl border shadow-sm space-y-4 ${card}`}>
          <div className="flex items-center justify-between">
            <h3 className={`text-sm font-extrabold uppercase tracking-wider ${heading}`}>
              {form.id ? 'Edit category' : 'New category'}
            </h3>
            <button type="button" onClick={closeForm} aria-label="Close" className={`p-1.5 rounded-lg ${muted} hover:text-[#E5252A]`}>
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label htmlFor="seller-cat-name" className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${heading}`}>
              Category name
            </label>
            <input
              id="seller-cat-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              maxLength={120}
              placeholder="e.g. Electronics and devices"
              className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:border-[#E5252A] ${input}`}
            />
            {fieldErrors.name && <p className="mt-1 text-xs font-semibold text-[#E5252A]">{fieldErrors.name}</p>}
          </div>

          <div>
            <label htmlFor="seller-cat-subs" className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${heading}`}>
              Sub-categories
            </label>
            <p className={`text-xs mb-1.5 ${muted}`}>One per line.</p>
            <textarea
              id="seller-cat-subs"
              value={form.subcategories}
              onChange={(e) => setForm({ ...form, subcategories: e.target.value })}
              rows={7}
              placeholder={'Phones and tablets\nLaptops and computers\nTVs and audio'}
              className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:border-[#E5252A] ${input}`}
            />
            {fieldErrors.subcategories && <p className="mt-1 text-xs font-semibold text-[#E5252A]">{fieldErrors.subcategories}</p>}
          </div>

          <div className="max-w-[12rem]">
            <label htmlFor="seller-cat-order" className={`block text-xs font-bold uppercase tracking-wider mb-1.5 ${heading}`}>
              Display order
            </label>
            <input
              id="seller-cat-order"
              type="number"
              min={0}
              value={form.sort_order}
              onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
              placeholder={form.id ? '' : 'Last'}
              className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:border-[#E5252A] ${input}`}
            />
            {fieldErrors.sort_order && <p className="mt-1 text-xs font-semibold text-[#E5252A]">{fieldErrors.sort_order}</p>}
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="bg-[#E5252A] hover:bg-black disabled:opacity-60 text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider rounded-xl transition-colors flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving…' : form.id ? 'Save changes' : 'Create category'}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className={`px-5 py-2.5 font-bold text-xs uppercase tracking-wider rounded-xl border transition-colors ${
                darkMode ? 'border-zinc-700 text-zinc-300 hover:border-[#E5252A]' : 'border-gray-200 text-[#151515] hover:border-[#E5252A]'
              }`}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className={`text-sm ${muted}`}>Loading categories…</p>
      ) : categories.length === 0 ? (
        <div className={`p-8 rounded-2xl border text-center text-sm ${card} ${muted}`}>
          No categories yet. Create the first one so sellers can choose it at sign-up.
        </div>
      ) : (
        <div className="grid gap-3">
          {categories.map((c) => (
            <div key={c.id} className={`p-5 rounded-2xl border shadow-sm ${card} ${c.is_active ? '' : 'opacity-60'}`}>
              <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className={`text-base font-extrabold ${heading}`}>{c.name}</h3>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full border ${
                        c.is_active
                          ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                          : darkMode ? 'bg-zinc-800 text-zinc-400 border-zinc-700' : 'bg-gray-100 text-gray-500 border-gray-200'
                      }`}
                    >
                      {c.is_active ? 'Shown' : 'Hidden'}
                    </span>
                    <span className={`text-[10px] font-semibold ${muted}`}>Order {c.sort_order}</span>
                  </div>
                  <p className={`text-sm mt-1.5 ${muted}`}>
                    {c.subcategories.length ? c.subcategories.join(' · ') : 'No sub-categories yet.'}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleActive(c)}
                    disabled={busyId === c.id}
                    title={c.is_active ? 'Hide from sign-up' : 'Show at sign-up'}
                    className={`p-2 rounded-xl border transition-colors ${darkMode ? 'border-zinc-700 text-zinc-300' : 'border-gray-200 text-[#151515]'} hover:border-[#E5252A] hover:text-[#E5252A]`}
                  >
                    {c.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(c)}
                    title="Edit"
                    className={`p-2 rounded-xl border transition-colors ${darkMode ? 'border-zinc-700 text-zinc-300' : 'border-gray-200 text-[#151515]'} hover:border-[#E5252A] hover:text-[#E5252A]`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(c)}
                    disabled={busyId === c.id}
                    title="Delete"
                    className="p-2 rounded-xl border border-red-200 dark:border-red-900/50 text-[#E5252A] hover:bg-[#E5252A] hover:text-white transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
