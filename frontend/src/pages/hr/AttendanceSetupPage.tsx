import React, { useEffect, useState } from 'react';
import { CalendarClock, Check, Clock3, Plus, Users } from 'lucide-react';
import { apiClient } from '../../api/client';
import type { EmployeeScheduleAssignment, Shift, User, WorkSchedule } from '../../api/types';

const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const AttendanceSetupPage: React.FC = () => {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [schedules, setSchedules] = useState<WorkSchedule[]>([]);
  const [assignments, setAssignments] = useState<EmployeeScheduleAssignment[]>([]);
  const [employees, setEmployees] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [shiftForm, setShiftForm] = useState({ name: '', code: '', start_time: '09:00', end_time: '18:00', break_duration_minutes: '60', grace_period_minutes: '15' });
  const [scheduleForm, setScheduleForm] = useState({ name: '', code: '', shift: '', working_days: [0, 1, 2, 3, 4] });
  const [assignmentForm, setAssignmentForm] = useState({ employee: '', work_schedule: '', effective_from: new Date().toISOString().slice(0, 10), effective_to: '', notes: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [shiftResponse, scheduleResponse, assignmentResponse, employeeResponse] = await Promise.all([
        apiClient.get('/attendance/shifts/'),
        apiClient.get('/attendance/work-schedules/'),
        apiClient.get('/attendance/schedule-assignments/'),
        apiClient.get('/users/'),
      ]);
      const list = <T,>(data: { results?: T[] } | T[]) => Array.isArray(data) ? data : data.results || [];
      setShifts(list(shiftResponse.data)); setSchedules(list(scheduleResponse.data));
      setAssignments(list(assignmentResponse.data)); setEmployees(list(employeeResponse.data));
    } catch { setError('Attendance setup data could not be loaded.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const submit = async (event: React.FormEvent, endpoint: string, payload: Record<string, unknown>, reset: () => void) => {
    event.preventDefault(); setSaving(true); setError(''); setMessage('');
    try { await apiClient.post(endpoint, payload); reset(); setMessage('Attendance setup saved.'); await load(); }
    catch (err: any) { setError(err.response?.data?.detail || 'Attendance setup could not be saved.'); }
    finally { setSaving(false); }
  };

  const toggleDay = (day: number) => setScheduleForm((current) => ({ ...current, working_days: current.working_days.includes(day) ? current.working_days.filter((value) => value !== day) : [...current.working_days, day].sort() }));

  return <div className="space-y-6">
    <header><p className="eyebrow">Administration / Attendance</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Attendance setup</h1><p className="mt-1 text-sm text-slate-500">Define shifts, working days, and effective-dated employee assignments.</p></header>
    {message && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">{message}</div>}
    {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">{error}</div>}
    <div className="grid gap-6 xl:grid-cols-3">
      <form onSubmit={(event) => submit(event, '/attendance/shifts/', { ...shiftForm, break_duration_minutes: Number(shiftForm.break_duration_minutes), grace_period_minutes: Number(shiftForm.grace_period_minutes) }, () => setShiftForm({ name: '', code: '', start_time: '09:00', end_time: '18:00', break_duration_minutes: '60', grace_period_minutes: '15' }))} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><PanelTitle icon={<Clock3 className="h-5 w-5" />} title="Shifts" /><Field label="Name" value={shiftForm.name} onChange={(value) => setShiftForm({ ...shiftForm, name: value })} required /><Field label="Code" value={shiftForm.code} onChange={(value) => setShiftForm({ ...shiftForm, code: value })} required /><div className="grid grid-cols-2 gap-3"><Field label="Start" type="time" value={shiftForm.start_time} onChange={(value) => setShiftForm({ ...shiftForm, start_time: value })} required /><Field label="End" type="time" value={shiftForm.end_time} onChange={(value) => setShiftForm({ ...shiftForm, end_time: value })} required /></div><div className="grid grid-cols-2 gap-3"><Field label="Break minutes" type="number" value={shiftForm.break_duration_minutes} onChange={(value) => setShiftForm({ ...shiftForm, break_duration_minutes: value })} /><Field label="Grace minutes" type="number" value={shiftForm.grace_period_minutes} onChange={(value) => setShiftForm({ ...shiftForm, grace_period_minutes: value })} /></div><button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"><Plus className="h-4 w-4" />Add shift</button><div className="border-t border-slate-100 pt-3 text-xs text-slate-500">{loading ? 'Loading…' : `${shifts.length} shift${shifts.length === 1 ? '' : 's'} configured`}</div></form>
      <form onSubmit={(event) => submit(event, '/attendance/work-schedules/', scheduleForm, () => setScheduleForm({ name: '', code: '', shift: '', working_days: [0, 1, 2, 3, 4] }))} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><PanelTitle icon={<CalendarClock className="h-5 w-5" />} title="Work schedules" /><Field label="Name" value={scheduleForm.name} onChange={(value) => setScheduleForm({ ...scheduleForm, name: value })} required /><Field label="Code" value={scheduleForm.code} onChange={(value) => setScheduleForm({ ...scheduleForm, code: value })} required /><label className="block text-sm font-semibold text-slate-700">Shift<select required value={scheduleForm.shift} onChange={(event) => setScheduleForm({ ...scheduleForm, shift: event.target.value })} className="mt-1 w-full px-3 py-2"><option value="">Select shift</option>{shifts.map((shift) => <option key={shift.id} value={shift.id}>{shift.name} ({shift.code})</option>)}</select></label><div><p className="text-sm font-semibold text-slate-700">Working days</p><div className="mt-2 flex flex-wrap gap-2">{weekdayLabels.map((label, day) => <button type="button" key={label} onClick={() => toggleDay(day)} className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${scheduleForm.working_days.includes(day) ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 text-slate-600'}`}>{scheduleForm.working_days.includes(day) && <Check className="mr-1 inline h-3 w-3" />}{label}</button>)}</div></div><button disabled={saving || !scheduleForm.shift} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"><Plus className="h-4 w-4" />Add schedule</button><div className="border-t border-slate-100 pt-3 text-xs text-slate-500">{schedules.length} schedule{schedules.length === 1 ? '' : 's'} configured</div></form>
      <form onSubmit={(event) => submit(event, '/attendance/schedule-assignments/', { ...assignmentForm, employee: Number(assignmentForm.employee), work_schedule: Number(assignmentForm.work_schedule), effective_to: assignmentForm.effective_to || null }, () => setAssignmentForm({ employee: '', work_schedule: '', effective_from: new Date().toISOString().slice(0, 10), effective_to: '', notes: '' }))} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><PanelTitle icon={<Users className="h-5 w-5" />} title="Employee assignment" /><label className="block text-sm font-semibold text-slate-700">Employee<select required value={assignmentForm.employee} onChange={(event) => setAssignmentForm({ ...assignmentForm, employee: event.target.value })} className="mt-1 w-full px-3 py-2"><option value="">Select employee</option>{employees.filter((employee) => employee.is_active !== false).map((employee) => <option key={employee.id} value={employee.id}>{employee.full_name}</option>)}</select></label><label className="block text-sm font-semibold text-slate-700">Work schedule<select required value={assignmentForm.work_schedule} onChange={(event) => setAssignmentForm({ ...assignmentForm, work_schedule: event.target.value })} className="mt-1 w-full px-3 py-2"><option value="">Select schedule</option>{schedules.filter((schedule) => schedule.is_active !== false).map((schedule) => <option key={schedule.id} value={schedule.id}>{schedule.name}</option>)}</select></label><div className="grid grid-cols-2 gap-3"><Field label="Effective from" type="date" value={assignmentForm.effective_from} onChange={(value) => setAssignmentForm({ ...assignmentForm, effective_from: value })} required /><Field label="Effective to" type="date" value={assignmentForm.effective_to} onChange={(value) => setAssignmentForm({ ...assignmentForm, effective_to: value })} /></div><Field label="Notes" value={assignmentForm.notes} onChange={(value) => setAssignmentForm({ ...assignmentForm, notes: value })} /><button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"><Plus className="h-4 w-4" />Assign schedule</button></form>
    </div>
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 px-5 py-4"><h2 className="text-base font-bold text-slate-900">Current assignments</h2></div><div className="divide-y divide-slate-100">{assignments.length ? assignments.map((assignment) => <div key={assignment.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"><span className="font-semibold text-slate-900">{assignment.employee_name}</span><span className="text-slate-600">{assignment.work_schedule_name}</span><span className="text-xs text-slate-500">{assignment.effective_from} → {assignment.effective_to || 'open-ended'}</span></div>) : <p className="px-5 py-8 text-sm text-slate-500">No employee schedules assigned yet.</p>}</div></section>
  </div>;
};

const PanelTitle = ({ icon, title }: { icon: React.ReactNode; title: string }) => <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">{icon}{title}</h2>;
const Field = ({ label, value, onChange, type = 'text', required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) => <label className="block text-sm font-semibold text-slate-700">{label}{required && ' *'}<input required={required} type={type} value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full px-3 py-2" /></label>;
