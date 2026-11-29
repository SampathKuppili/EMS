import React, { useEffect, useState } from 'react';
import { BriefcaseBusiness, Building2, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { apiClient } from '../../api/client';
import type { Branch, Designation } from '../../api/types';

type ReferenceKind = 'branch' | 'designation';

export const OrganizationSetupPage: React.FC = () => {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [kind, setKind] = useState<ReferenceKind>('branch');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: '', code: '', description: '', city: '', address: '', level: '1' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [branchResponse, designationResponse] = await Promise.all([
        apiClient.get('/branches/'), apiClient.get('/designations/'),
      ]);
      setBranches(branchResponse.data.results || branchResponse.data || []);
      setDesignations(designationResponse.data.results || designationResponse.data || []);
    } catch { setError('Reference data could not be loaded.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const reset = () => {
    setEditingId(null);
    setForm({ name: '', code: '', description: '', city: '', address: '', level: '1' });
  };

  const edit = (item: Branch | Designation, nextKind: ReferenceKind) => {
    setKind(nextKind);
    setEditingId(item.id);
    if (nextKind === 'branch') {
      const branch = item as Branch;
      setForm({ name: branch.name, code: branch.code, description: '', city: branch.city || '', address: branch.address || '', level: '1' });
    } else {
      const designation = item as Designation;
      setForm({ name: designation.name, code: designation.code, description: designation.description || '', city: '', address: '', level: String(designation.level) });
    }
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true); setError('');
    try {
      const payload = kind === 'branch'
        ? { name: form.name, code: form.code, city: form.city, address: form.address }
        : { name: form.name, code: form.code, description: form.description, level: Number(form.level) || 1 };
      const url = `/${kind === 'branch' ? 'branches' : 'designations'}/${editingId ? `${editingId}/` : ''}`;
      await (editingId ? apiClient.patch(url, payload) : apiClient.post(url, payload));
      reset(); await load();
    } catch (err: any) {
      const detail = err.response?.data?.detail || err.response?.data?.name?.[0] || 'The reference data could not be saved.';
      setError(String(detail));
    } finally { setSaving(false); }
  };

  const remove = async (item: Branch | Designation, itemKind: ReferenceKind) => {
    if (!window.confirm(`Delete ${item.name}? Existing employee links will be preserved.`)) return;
    try { await apiClient.delete(`/${itemKind === 'branch' ? 'branches' : 'designations'}/${item.id}/`); await load(); }
    catch { setError('The reference cannot be deleted while it is in use. Deactivate it instead.'); }
  };

  return <div className="space-y-6">
    <header>
      <p className="eyebrow">Administration / Organization</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Organization setup</h1>
      <p className="mt-1 text-sm text-slate-500">Maintain the reference data used by employee onboarding and workforce records.</p>
    </header>
    {error && <div role="alert" className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}<button onClick={() => setError('')} aria-label="Dismiss error"><X className="h-4 w-4" /></button></div>}
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="space-y-6">
        <ReferenceList title="Branches" icon={<Building2 className="h-5 w-5" />} items={branches} onAdd={() => { reset(); setKind('branch'); }} onEdit={(item) => edit(item, 'branch')} onRemove={(item) => remove(item, 'branch')} empty="No branches configured." render={(item) => { const branch = item as Branch; return <><span className="font-semibold text-slate-900">{branch.name}</span><span className="text-xs text-slate-500">{branch.code}{branch.city ? ` · ${branch.city}` : ''}</span></>; }} />
        <ReferenceList title="Designations" icon={<BriefcaseBusiness className="h-5 w-5" />} items={designations} onAdd={() => { reset(); setKind('designation'); }} onEdit={(item) => edit(item, 'designation')} onRemove={(item) => remove(item, 'designation')} empty="No designations configured." render={(item) => { const designation = item as Designation; return <><span className="font-semibold text-slate-900">{designation.name}</span><span className="text-xs text-slate-500">{designation.code} · Level {designation.level}</span></>; }} />
      </section>
      <form onSubmit={save} className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div><h2 className="text-base font-bold text-slate-900">{editingId ? 'Edit reference' : 'Add reference'}</h2><p className="mt-1 text-xs text-slate-500">Changes are available immediately in onboarding.</p></div>
        <label className="block text-sm font-semibold text-slate-700">Type<select value={kind} onChange={(event) => { reset(); setKind(event.target.value as ReferenceKind); }} className="mt-1 w-full px-3 py-2"><option value="branch">Branch</option><option value="designation">Designation</option></select></label>
        <Field label="Name" value={form.name} onChange={(value) => setForm({ ...form, name: value })} required />
        <Field label="Code" value={form.code} onChange={(value) => setForm({ ...form, code: value })} required />
        {kind === 'branch' ? <><Field label="City" value={form.city} onChange={(value) => setForm({ ...form, city: value })} /><Field label="Address" value={form.address} onChange={(value) => setForm({ ...form, address: value })} /></> : <><Field label="Career level" type="number" value={form.level} onChange={(value) => setForm({ ...form, level: value })} /><Field label="Description" value={form.description} onChange={(value) => setForm({ ...form, description: value })} /></>}
        <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={reset} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700">Clear</button><button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"><Save className="h-4 w-4" />{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add reference'}</button></div>
      </form>
    </div>
    {loading && <p className="text-sm text-slate-500">Loading organization references…</p>}
  </div>;
};

type ReferenceItem = Branch | Designation;
type ReferenceListProps = { title: string; icon: React.ReactNode; items: ReferenceItem[]; onAdd: () => void; onEdit: (item: ReferenceItem) => void; onRemove: (item: ReferenceItem) => void; empty: string; render: (item: ReferenceItem) => React.ReactNode };

const ReferenceList = ({ title, icon, items, onAdd, onEdit, onRemove, empty, render }: ReferenceListProps) => <section className="rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="flex items-center gap-2 text-base font-bold text-slate-900">{icon}{title}</h2><button onClick={onAdd} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Plus className="h-3.5 w-3.5" />Add</button></div><div className="divide-y divide-slate-100">{items.length ? items.map((item) => <div key={item.id} className="flex items-center justify-between gap-4 px-5 py-3"><div className="flex min-w-0 flex-col">{render(item)}</div><div className="flex shrink-0 gap-1"><button onClick={() => onEdit(item)} className="rounded-md p-2 text-slate-500 hover:bg-slate-100" aria-label={`Edit ${item.name}`}><Pencil className="h-4 w-4" /></button><button onClick={() => onRemove(item)} className="rounded-md p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700" aria-label={`Delete ${item.name}`}><Trash2 className="h-4 w-4" /></button></div></div>) : <p className="px-5 py-8 text-sm text-slate-500">{empty}</p>}</div></section>;

const Field = ({ label, value, onChange, type = 'text', required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) => <label className="block text-sm font-semibold text-slate-700">{label}{required && ' *'}<input required={required} type={type} value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full px-3 py-2" /></label>;
