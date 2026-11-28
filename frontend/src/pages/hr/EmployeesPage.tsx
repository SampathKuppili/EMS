import React, { useState, useEffect, useMemo } from 'react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { User, Department, Role, LeaveType } from '../../api/types';
import { Pagination } from '../../components/common/Pagination';
import {
  Users,
  UserPlus,
  Search,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  X,
  Power,
  WalletCards,
  Mail,
} from 'lucide-react';

export const EmployeesPage: React.FC = () => {
  const { user: currentUser } = useAuth();

  const [employees, setEmployees] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Create / Edit Modal states
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingEmp, setEditingEmp] = useState<User | null>(null);
  const [empEmail, setEmpEmail] = useState<string>('');
  const [empFirstName, setEmpFirstName] = useState<string>('');
  const [empLastName, setEmpLastName] = useState<string>('');
  const [empRole, setEmpRole] = useState<Role>('EMPLOYEE');
  const [empDeptId, setEmpDeptId] = useState<string>('');
  const [empManagerId, setEmpManagerId] = useState<string>('');
  const [empPassword, setEmpPassword] = useState<string>('WelcomePass123!');
  const [empDesignation, setEmpDesignation] = useState<string>('');
  const [empJoiningDate, setEmpJoiningDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [empPhone, setEmpPhone] = useState<string>('');
  const [empIsActive, setEmpIsActive] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string>('');

  // Allocate Leave Balance Modal
  const [showAllocModal, setShowAllocModal] = useState<boolean>(false);
  const [allocEmp, setAllocEmp] = useState<User | null>(null);
  const [allocTypeId, setAllocTypeId] = useState<number | ''>('');
  const [allocDays, setAllocDays] = useState<string>('15.0');
  const [allocCarryForward, setAllocCarryForward] = useState<string>('0.0');
  const [isAllocating, setIsAllocating] = useState<boolean>(false);
  const [allocError, setAllocError] = useState<string>('');

  // Delete modal
  const [deletingEmp, setDeletingEmp] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Toast
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const fetchData = async () => {
    setLoading(true);
    try {
      const [empRes, deptRes, typesRes] = await Promise.all([
        apiClient.get('/users/'),
        apiClient.get('/departments/'),
        apiClient.get('/leave/types/'),
      ]);
      setEmployees(empRes.data.results || empRes.data || []);
      setDepartments(deptRes.data.results || deptRes.data || []);
      setLeaveTypes(typesRes.data.results || typesRes.data || []);
    } catch (err: any) {
      console.error('Failed to load employee directory', err);
      setFeedback({ type: 'error', message: 'Failed to load employee records.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const showToast = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Filtered employees
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      // Status filter
      if (statusFilter === 'ACTIVE' && emp.is_active === false) return false;
      if (statusFilter === 'INACTIVE' && emp.is_active !== false) return false;

      // Role filter
      if (roleFilter !== 'ALL' && emp.role !== roleFilter) return false;

      // Department filter
      if (departmentFilter !== 'ALL') {
        const empDept = emp.profile?.department;
        if (String(empDept) !== departmentFilter) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = emp.full_name?.toLowerCase().includes(q) || false;
        const matchEmail = emp.email?.toLowerCase().includes(q) || false;
        const matchCode = emp.profile?.employee_code?.toLowerCase().includes(q) || false;
        const matchDesig = emp.profile?.designation?.toLowerCase().includes(q) || false;
        if (!matchName && !matchEmail && !matchCode && !matchDesig) return false;
      }

      return true;
    });
  }, [employees, statusFilter, roleFilter, departmentFilter, searchQuery]);

  // Reset page on filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, roleFilter, departmentFilter, statusFilter, pageSize]);

  const paginatedEmployees = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredEmployees.slice(start, start + pageSize);
  }, [filteredEmployees, currentPage, pageSize]);

  // Metrics
  const totalCount = employees.length;
  const activeCount = employees.filter((e) => e.is_active !== false).length;
  const inactiveCount = employees.filter((e) => e.is_active === false).length;
  const managersCount = employees.filter((e) =>
    ['MANAGER', 'HR_MANAGER', 'ADMIN'].includes(e.role)
  ).length;

  // Open Create
  const handleOpenCreate = () => {
    setEditingEmp(null);
    setEmpEmail('');
    setEmpFirstName('');
    setEmpLastName('');
    setEmpRole('EMPLOYEE');
    setEmpDeptId(departments[0]?.id ? String(departments[0].id) : '');
    setEmpManagerId('');
    setEmpPassword('WelcomePass123!');
    setEmpDesignation('');
    setEmpJoiningDate(new Date().toISOString().split('T')[0]);
    setEmpPhone('');
    setEmpIsActive(true);
    setModalError('');
    setShowModal(true);
  };

  // Open Edit
  const handleOpenEdit = (emp: User) => {
    setEditingEmp(emp);
    setEmpEmail(emp.email);
    setEmpFirstName(emp.first_name);
    setEmpLastName(emp.last_name);
    setEmpRole(emp.role);
    setEmpDeptId(emp.profile?.department ? String(emp.profile.department) : '');
    setEmpManagerId(emp.profile?.manager ? String(emp.profile.manager) : '');
    setEmpPassword(''); // leave blank to keep unchanged
    setEmpDesignation(emp.profile?.designation || '');
    setEmpJoiningDate(emp.profile?.joining_date || new Date().toISOString().split('T')[0]);
    setEmpPhone(emp.profile?.phone_number || '');
    setEmpIsActive(emp.is_active !== false);
    setModalError('');
    setShowModal(true);
  };

  // Save (Create / Update)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');

    if (!empEmail || !empFirstName || !empLastName) {
      setModalError('First name, last name, and email are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: Record<string, any> = {
        email: empEmail.trim(),
        first_name: empFirstName.trim(),
        last_name: empLastName.trim(),
        role: empRole,
        department_id: empDeptId ? Number(empDeptId) : null,
        manager_id: empManagerId ? Number(empManagerId) : null,
        designation: empDesignation.trim(),
        joining_date: empJoiningDate || null,
        phone_number: empPhone.trim(),
        is_active: empIsActive,
      };

      if (!editingEmp) {
        payload.password = empPassword || 'WelcomePass123!';
        await apiClient.post('/users/', payload);
        showToast('success', `Employee ${empFirstName} ${empLastName} onboarded successfully.`);
      } else {
        if (empPassword.trim()) {
          payload.password = empPassword.trim();
        }
        await apiClient.put(`/users/${editingEmp.id}/`, payload);
        showToast('success', `Employee ${empFirstName} ${empLastName} profile updated.`);
      }

      setShowModal(false);
      fetchData();
    } catch (err: any) {
      const msg =
        err.response?.data?.email?.[0] ||
        err.response?.data?.detail ||
        'Failed to save employee profile.';
      setModalError(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Active / Inactive
  const handleToggleActive = async (emp: User) => {
    if (emp.id === currentUser?.id) {
      showToast('error', 'You cannot deactivate your own account.');
      return;
    }
    try {
      await apiClient.post(`/users/${emp.id}/toggle-active/`);
      const newStatus = emp.is_active === false ? 'activated' : 'deactivated';
      showToast('success', `Employee ${emp.full_name} has been ${newStatus}.`);
      fetchData();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to toggle employee status.');
    }
  };

  // Delete
  const handleDeleteConfirm = async () => {
    if (!deletingEmp) return;
    if (deletingEmp.id === currentUser?.id) {
      showToast('error', 'You cannot delete your own account.');
      setDeletingEmp(null);
      return;
    }
    setIsDeleting(true);
    try {
      await apiClient.delete(`/users/${deletingEmp.id}/`);
      showToast('success', `Employee ${deletingEmp.full_name} deleted.`);
      setDeletingEmp(null);
      fetchData();
    } catch (err: any) {
      showToast(
        'error',
        err.response?.data?.detail || 'Cannot delete employee with related records. Deactivate instead.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  // Allocate Leave Balances
  const handleOpenAlloc = (emp: User) => {
    setAllocEmp(emp);
    setAllocTypeId(leaveTypes[0]?.id || '');
    setAllocDays('15.0');
    setAllocCarryForward('0.0');
    setAllocError('');
    setShowAllocModal(true);
  };

  const handleSaveAlloc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocEmp || !allocTypeId) return;
    setIsAllocating(true);
    setAllocError('');
    try {
      await apiClient.post('/leave/balances/allocate/', {
        employee_id: allocEmp.id,
        leave_type_id: allocTypeId,
        allocated_days: parseFloat(allocDays) || 0,
        carried_forward_days: parseFloat(allocCarryForward) || 0,
        year: new Date().getFullYear(),
      });
      showToast('success', `Leave balance allocated for ${allocEmp.full_name}.`);
      setShowAllocModal(false);
    } catch (err: any) {
      setAllocError(err.response?.data?.detail || 'Failed to allocate leave days.');
    } finally {
      setIsAllocating(false);
    }
  };

  const getRoleBadge = (role: Role) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'HR_MANAGER':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'MANAGER':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'INTERN':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between shadow-xs transition-all ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Users className="w-7 h-7 text-indigo-600" />
            Employee Directory & Workforce Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Onboard new personnel, assign managers, regulate security roles, and manage active employment status.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-sm shadow-indigo-600/20 transition-all focus:ring-2 focus:ring-indigo-500"
        >
          <UserPlus className="w-4 h-4" />
          Onboard Employee
        </button>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Workforce</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{totalCount}</p>
          <p className="text-xs text-slate-500 mt-1">Full-time staff, interns & contractors</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Active Staff</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{activeCount}</p>
          <p className="text-xs text-slate-500 mt-1">Enabled with system portal access</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">Inactive / Offboarded</p>
          <p className="text-2xl font-bold text-rose-600 mt-1">{inactiveCount}</p>
          <p className="text-xs text-slate-500 mt-1">Deactivated employment records</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Leadership & Admins</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{managersCount}</p>
          <p className="text-xs text-slate-500 mt-1">Managers, HR & System Admins</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Status, Role and Department Dropdowns */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Pills */}
          <div className="flex items-center gap-1">
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                  statusFilter === st
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st === 'ALL' ? 'All Status' : st === 'ACTIVE' ? 'Active' : 'Inactive'}
              </button>
            ))}
          </div>

          <div className="h-5 w-px bg-slate-200 hidden sm:block mx-1" />

          {/* Role Dropdown */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as any)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
          >
            <option value="ALL">All Roles</option>
            <option value="EMPLOYEE">Employees</option>
            <option value="INTERN">Interns</option>
            <option value="MANAGER">Managers</option>
            <option value="HR_MANAGER">HR Managers</option>
            <option value="ADMIN">System Admins</option>
          </select>

          {/* Department Dropdown */}
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={String(d.id)}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Search */}
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, code, designation..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Employees Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Loading employee directory...</div>
        ) : filteredEmployees.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">No employees match your criteria</p>
            <p className="text-xs text-slate-400">Try adjusting your filters or search query.</p>
          </div>
        ) : (
          <div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="px-5 py-3.5">Employee Name & Code</th>
                    <th className="px-5 py-3.5">Contact & Designation</th>
                    <th className="px-5 py-3.5">Department & Manager</th>
                    <th className="px-5 py-3.5">System Role</th>
                    <th className="px-5 py-3.5 text-center">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {paginatedEmployees.map((emp) => {
                    const isActive = emp.is_active !== false;
                    return (
                      <tr key={emp.id} className="hover:bg-slate-50/60 transition-colors">
                        {/* Name & Code */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs shrink-0">
                              {emp.first_name[0]}
                              {emp.last_name[0]}
                            </div>
                            <div>
                              <p className="font-bold text-slate-800 text-sm">{emp.full_name}</p>
                              <p className="text-[11px] text-slate-400 font-mono">
                                {emp.profile?.employee_code || `EMP-${emp.id}`}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Contact & Designation */}
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-slate-700">
                            {emp.profile?.designation || 'Staff Associate'}
                          </p>
                          <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3" />
                            {emp.email}
                          </p>
                        </td>

                        {/* Department & Manager */}
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-800">
                            {emp.profile?.department_name || 'Unassigned'}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Mgr: {emp.profile?.manager_name || 'None'}
                          </p>
                        </td>

                        {/* Role */}
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getRoleBadge(
                              emp.role
                            )}`}
                          >
                            {emp.role.replace('_', ' ')}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="px-5 py-3.5 text-center">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" /> Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                              <XCircle className="w-3 h-3" /> Inactive
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-3.5 text-right space-x-1.5">
                          {/* Leave Allocation */}
                          <button
                            onClick={() => handleOpenAlloc(emp)}
                            title="Allocate Leave Allowance"
                            className="p-1.5 text-slate-600 hover:text-indigo-600 border border-slate-200 hover:bg-indigo-50 rounded-lg transition-colors"
                          >
                            <WalletCards className="w-3.5 h-3.5" />
                          </button>

                          {/* Toggle Active Status */}
                          <button
                            onClick={() => handleToggleActive(emp)}
                            disabled={emp.id === currentUser?.id}
                            title={isActive ? 'Deactivate Employee' : 'Activate Employee'}
                            className={`p-1.5 rounded-lg border transition-colors disabled:opacity-30 disabled:pointer-events-none ${
                              isActive
                                ? 'text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                                : 'text-slate-400 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit Profile */}
                          <button
                            onClick={() => handleOpenEdit(emp)}
                            title="Edit Employee"
                            className="p-1.5 text-slate-600 hover:text-indigo-600 border border-slate-200 hover:bg-indigo-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => setDeletingEmp(emp)}
                            disabled={emp.id === currentUser?.id}
                            title="Delete Employee"
                            className="p-1.5 text-slate-400 hover:text-rose-600 border border-slate-200 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-30 disabled:pointer-events-none"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Component */}
            <Pagination
              currentPage={currentPage}
              totalItems={filteredEmployees.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[10, 20, 50]}
            />
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* MODAL: ONBOARD / EDIT EMPLOYEE */}
      {/* ============================================================== */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-indigo-600" />
                {editingEmp ? `Edit Profile: ${editingEmp.full_name}` : 'Onboard New Employee'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">First Name *</label>
                  <input
                    type="text"
                    required
                    value={empFirstName}
                    onChange={(e) => setEmpFirstName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Last Name *</label>
                  <input
                    type="text"
                    required
                    value={empLastName}
                    onChange={(e) => setEmpLastName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Work Email *</label>
                  <input
                    type="email"
                    required
                    value={empEmail}
                    onChange={(e) => setEmpEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">System Role *</label>
                  <select
                    value={empRole}
                    onChange={(e) => setEmpRole(e.target.value as Role)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden font-semibold"
                  >
                    <option value="EMPLOYEE">Employee</option>
                    <option value="INTERN">Intern</option>
                    <option value="MANAGER">Manager</option>
                    <option value="HR_MANAGER">HR Manager</option>
                    <option value="ADMIN">System Administrator</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={empDeptId}
                    onChange={(e) => setEmpDeptId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  >
                    <option value="">No Department Assigned</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Reporting Manager</label>
                  <select
                    value={empManagerId}
                    onChange={(e) => setEmpManagerId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  >
                    <option value="">No Reporting Manager</option>
                    {employees
                      .filter((e) => !editingEmp || e.id !== editingEmp.id)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.full_name} ({m.role})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Job Designation</label>
                  <input
                    type="text"
                    placeholder="e.g. Senior Backend Engineer"
                    value={empDesignation}
                    onChange={(e) => setEmpDesignation(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="e.g. +91 98765 43210"
                    value={empPhone}
                    onChange={(e) => setEmpPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={empJoiningDate}
                    onChange={(e) => setEmpJoiningDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {editingEmp ? 'Reset Password (Optional)' : 'Initial Password *'}
                  </label>
                  <input
                    type="password"
                    placeholder={editingEmp ? 'Leave blank to preserve password' : '••••••••'}
                    value={empPassword}
                    onChange={(e) => setEmpPassword(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <input
                  type="checkbox"
                  id="empActiveCheck"
                  checked={empIsActive}
                  onChange={(e) => setEmpIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="empActiveCheck" className="font-semibold text-slate-700">
                  Account is Active (Employee can log in and submit requests)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-xs transition-all disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : editingEmp ? 'Update Profile' : 'Onboard Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: ALLOCATE LEAVE BALANCES */}
      {/* ============================================================== */}
      {showAllocModal && allocEmp && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Allocate Leave Allowance</h3>
                <p className="text-xs text-slate-500 font-semibold">{allocEmp.full_name}</p>
              </div>
              <button
                onClick={() => setShowAllocModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {allocError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{allocError}</span>
              </div>
            )}

            <form onSubmit={handleSaveAlloc} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Leave Policy / Type *</label>
                <select
                  required
                  value={allocTypeId}
                  onChange={(e) => setAllocTypeId(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                >
                  {leaveTypes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.code}) - Standard {t.annual_allowance} Days
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Allocated Days *</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={allocDays}
                    onChange={(e) => setAllocDays(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Carried Forward</label>
                  <input
                    type="number"
                    step="0.5"
                    value={allocCarryForward}
                    onChange={(e) => setAllocCarryForward(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAllocModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAllocating}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-xs transition-all disabled:opacity-50"
                >
                  {isAllocating ? 'Allocating...' : 'Confirm Balance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: DELETE EMPLOYEE */}
      {/* ============================================================== */}
      {deletingEmp && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="p-3 bg-rose-50 rounded-full w-12 h-12 flex items-center justify-center text-rose-600 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">Delete Employee Account?</h3>
              <p className="text-xs text-slate-500">
                Are you sure you want to permanently delete{' '}
                <strong className="text-slate-800 font-semibold">{deletingEmp.full_name}</strong>?
              </p>
              <p className="text-[11px] text-slate-400">
                Tip: Deactivating the employee preserves historic attendance, payroll, and leave logs.
              </p>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingEmp(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium rounded-xl text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl text-xs transition-all disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete Employee'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
