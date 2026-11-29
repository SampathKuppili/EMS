import React, { useEffect, useState } from 'react';
import { ArrowLeft, ImagePlus, Save, UserPlus, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../api/client';
import type { Branch, Department, Designation, Role, User } from '../../api/types';

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const EmployeeOnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [employees, setEmployees] = useState<User[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [avatar, setAvatar] = useState('');
  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '', role: 'EMPLOYEE' as Role,
    department_id: '', branch_id: '', designation_id: '', manager_id: '', designation: '', joining_date: new Date().toISOString().split('T')[0],
    phone_number: '', emergency_contact: '', blood_group: '', password: 'WelcomePass123!', is_active: true,
  });

  useEffect(() => {
    Promise.all([
      apiClient.get('/departments/'), apiClient.get('/users/'),
      apiClient.get('/branches/'), apiClient.get('/designations/'),
    ])
      .then(([deptRes, empRes, branchRes, designationRes]) => {
        setDepartments(deptRes.data.results || deptRes.data || []);
        setEmployees(empRes.data.results || empRes.data || []);
        setBranches(branchRes.data.results || branchRes.data || []);
        setDesignations(designationRes.data.results || designationRes.data || []);
      })
      .catch(() => setError('We could not load departments and reporting managers.'));
  }, []);

  const update = (key: keyof typeof form, value: string | boolean) => setForm((current) => ({ ...current, [key]: value }));

  const handleAvatar = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Choose a PNG, JPG, WEBP, or GIF image.'); return; }
    if (file.size > 2 * 1024 * 1024) { setError('Profile image must be smaller than 2MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => setAvatar(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await apiClient.post('/users/', {
        ...form,
        department_id: form.department_id ? Number(form.department_id) : null,
        branch_id: form.branch_id ? Number(form.branch_id) : null,
        designation_id: form.designation_id ? Number(form.designation_id) : null,
        manager_id: form.manager_id ? Number(form.manager_id) : null,
        avatar,
      });
      navigate('/hr/employees', { state: { message: `Employee ${form.first_name} ${form.last_name} onboarded successfully.` } });
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Employee could not be onboarded. Check the fields and try again.');
    } finally { setIsSubmitting(false); }
  };

  return (
    <div className="w-full space-y-6">
      <button type="button" onClick={() => navigate('/hr/employees')} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Employee directory
      </button>

      <header className="flex items-start gap-3">
        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-700"><UserPlus className="h-5 w-5" /></div>
        <div><p className="eyebrow">Administration / Employees</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Onboard employee</h1><p className="mt-1 text-sm text-slate-500">Create the employee account and capture the information HR needs on day one.</p></div>
      </header>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-slate-400">
              {avatar ? <img src={avatar} alt="Profile preview" className="h-full w-full object-cover" /> : <ImagePlus className="h-7 w-7" />}
              {avatar && <button type="button" onClick={() => setAvatar('')} className="absolute right-0 top-0 rounded-full bg-slate-900 p-1 text-white" aria-label="Remove profile image"><X className="h-3 w-3" /></button>}
            </div>
            <div><label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><ImagePlus className="h-4 w-4" /> Upload profile photo<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={(e) => handleAvatar(e.target.files?.[0])} /></label><p className="mt-2 text-xs text-slate-500">PNG, JPG, WEBP, or GIF. Maximum 2MB.</p></div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-base font-bold text-slate-900">Identity and access</h2><div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="First name" required value={form.first_name} onChange={(v) => update('first_name', v)} />
          <Field label="Last name" required value={form.last_name} onChange={(v) => update('last_name', v)} />
          <Field label="Work email" required type="email" value={form.email} onChange={(v) => update('email', v)} />
          <Field label="Initial password" required type="password" value={form.password} onChange={(v) => update('password', v)} />
          <label className="space-y-1 text-sm font-semibold text-slate-700">System role<select value={form.role} onChange={(e) => update('role', e.target.value)} className="mt-1 w-full px-3 py-2"><option value="EMPLOYEE">Employee</option><option value="INTERN">Intern</option><option value="MANAGER">Manager</option><option value="HR_MANAGER">HR Manager</option><option value="ADMIN">System Administrator</option></select></label>
          <label className="space-y-1 text-sm font-semibold text-slate-700">Job designation<select value={form.designation_id} onChange={(e) => update('designation_id', e.target.value)} className="mt-1 w-full px-3 py-2"><option value="">Select designation</option>{designations.filter((designation) => designation.is_active !== false).map((designation) => <option key={designation.id} value={designation.id}>{designation.name}</option>)}</select></label>
        </div></section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-base font-bold text-slate-900">Employment and contacts</h2><div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm font-semibold text-slate-700">Department<select value={form.department_id} onChange={(e) => update('department_id', e.target.value)} className="mt-1 w-full px-3 py-2"><option value="">No department assigned</option>{departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}</select></label>
          <label className="space-y-1 text-sm font-semibold text-slate-700">Branch<select value={form.branch_id} onChange={(e) => update('branch_id', e.target.value)} className="mt-1 w-full px-3 py-2"><option value="">No branch assigned</option>{branches.filter((branch) => branch.is_active !== false).map((branch) => <option key={branch.id} value={branch.id}>{branch.name} ({branch.code})</option>)}</select></label>
          <label className="space-y-1 text-sm font-semibold text-slate-700">Reporting manager<select value={form.manager_id} onChange={(e) => update('manager_id', e.target.value)} className="mt-1 w-full px-3 py-2"><option value="">No reporting manager</option>{employees.filter((employee) => ['MANAGER', 'HR_MANAGER', 'ADMIN'].includes(employee.role)).map((employee) => <option key={employee.id} value={employee.id}>{employee.full_name}</option>)}</select></label>
          <Field label="Joining date" type="date" value={form.joining_date} onChange={(v) => update('joining_date', v)} />
          <Field label="Phone number" type="tel" value={form.phone_number} onChange={(v) => update('phone_number', v)} />
          <Field label="Emergency contact number" type="tel" value={form.emergency_contact} onChange={(v) => update('emergency_contact', v)} placeholder="Name and number" />
          <label className="space-y-1 text-sm font-semibold text-slate-700">Blood group<select value={form.blood_group} onChange={(e) => update('blood_group', e.target.value)} className="mt-1 w-full px-3 py-2"><option value="">Select blood group</option>{bloodGroups.map((group) => <option key={group} value={group}>{group}</option>)}</select></label>
        </div></section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><button type="button" onClick={() => navigate('/hr/employees')} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button><button type="submit" disabled={isSubmitting} className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"><Save className="h-4 w-4" />{isSubmitting ? 'Creating account…' : 'Create employee account'}</button></div>
      </form>
    </div>
  );
};

const Field = ({ label, value, onChange, type = 'text', placeholder, required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string; required?: boolean }) => (
  <label className="space-y-1 text-sm font-semibold text-slate-700">{label}{required && ' *'}<input required={required} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full px-3 py-2" /></label>
);
