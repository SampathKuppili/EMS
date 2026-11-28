import React, { useState, useEffect, useMemo } from 'react';
import { apiClient } from '../../api/client';
import type { Department } from '../../api/types';
import { Pagination } from '../../components/common/Pagination';
import {
  Building,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Users,
  X,
  Power,
} from 'lucide-react';

export const DepartmentsPage: React.FC = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Modal states
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deptName, setDeptName] = useState<string>('');
  const [deptDescription, setDeptDescription] = useState<string>('');
  const [deptIsActive, setDeptIsActive] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string>('');

  // Delete modal
  const [deletingDept, setDeletingDept] = useState<Department | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Success / Error notification banner
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/departments/');
      setDepartments(res.data.results || res.data || []);
    } catch (err: any) {
      console.error('Failed to load departments', err);
      setFeedback({ type: 'error', message: 'Failed to load departments from server.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const showToast = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Filtered & Paginated records
  const filteredDepartments = useMemo(() => {
    return departments.filter((dept) => {
      // Status filter
      if (statusFilter === 'ACTIVE' && dept.is_active === false) return false;
      if (statusFilter === 'INACTIVE' && dept.is_active !== false) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = dept.name.toLowerCase().includes(q);
        const matchDesc = dept.description?.toLowerCase().includes(q) || false;
        if (!matchName && !matchDesc) return false;
      }
      return true;
    });
  }, [departments, statusFilter, searchQuery]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, pageSize]);

  const paginatedDepartments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDepartments.slice(start, start + pageSize);
  }, [filteredDepartments, currentPage, pageSize]);

  // Metrics
  const totalCount = departments.length;
  const activeCount = departments.filter((d) => d.is_active !== false).length;
  const inactiveCount = departments.filter((d) => d.is_active === false).length;
  const totalEmployeesAllocated = departments.reduce((acc, d) => acc + (d.employee_count || 0), 0);

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingDept(null);
    setDeptName('');
    setDeptDescription('');
    setDeptIsActive(true);
    setModalError('');
    setShowModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (dept: Department) => {
    setEditingDept(dept);
    setDeptName(dept.name);
    setDeptDescription(dept.description || '');
    setDeptIsActive(dept.is_active !== false);
    setModalError('');
    setShowModal(true);
  };

  // Save (Create / Update)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    if (!deptName.trim()) {
      setModalError('Department name is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: deptName.trim(),
        description: deptDescription.trim(),
        is_active: deptIsActive,
      };

      if (editingDept) {
        await apiClient.put(`/departments/${editingDept.id}/`, payload);
        showToast('success', `Department "${deptName}" updated successfully.`);
      } else {
        await apiClient.post('/departments/', payload);
        showToast('success', `Department "${deptName}" created successfully.`);
      }

      setShowModal(false);
      fetchDepartments();
    } catch (err: any) {
      const msg = err.response?.data?.name?.[0] || err.response?.data?.detail || 'Failed to save department.';
      setModalError(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Active / Inactive
  const handleToggleActive = async (dept: Department) => {
    try {
      await apiClient.post(`/departments/${dept.id}/toggle-active/`);
      const newStatus = dept.is_active === false ? 'activated' : 'deactivated';
      showToast('success', `Department "${dept.name}" ${newStatus}.`);
      fetchDepartments();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to toggle status.');
    }
  };

  // Delete
  const handleDeleteConfirm = async () => {
    if (!deletingDept) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/departments/${deletingDept.id}/`);
      showToast('success', `Department "${deletingDept.name}" deleted successfully.`);
      setDeletingDept(null);
      fetchDepartments();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Cannot delete department with assigned employees.');
    } finally {
      setIsDeleting(false);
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
            <Building className="w-7 h-7 text-indigo-600" />
            Departments Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Organize business divisions, assign team members, and toggle operational department status.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-sm shadow-indigo-600/20 transition-all focus:ring-2 focus:ring-indigo-500"
        >
          <Plus className="w-4 h-4" />
          Add Department
        </button>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Departments</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{totalCount}</p>
          <p className="text-xs text-slate-500 mt-1">Configured organizational units</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Active Departments</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{activeCount}</p>
          <p className="text-xs text-slate-500 mt-1">Available for staff allocation</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">Inactive / Archived</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{inactiveCount}</p>
          <p className="text-xs text-slate-500 mt-1">Restricted from new allocations</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Staff Assigned</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{totalEmployeesAllocated}</p>
          <p className="text-xs text-slate-500 mt-1">Across all departments</p>
        </div>
      </div>

      {/* Control Bar: Search & Status Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Status Pills */}
        <div className="flex items-center gap-1.5">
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
              {st === 'ALL' ? 'All Departments' : st === 'ACTIVE' ? 'Active Only' : 'Inactive Only'}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search departments by name or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Departments Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Loading departments...</div>
        ) : filteredDepartments.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Building className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">No departments found</p>
            <p className="text-xs text-slate-400">
              {searchQuery || statusFilter !== 'ALL'
                ? 'Try adjusting your filters or search query.'
                : 'Click "Add Department" to configure your first business division.'}
            </p>
          </div>
        ) : (
          <div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="px-5 py-3.5">Department Name</th>
                    <th className="px-5 py-3.5">Description</th>
                    <th className="px-5 py-3.5 text-center">Assigned Staff</th>
                    <th className="px-5 py-3.5 text-center">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {paginatedDepartments.map((dept) => {
                    const isActive = dept.is_active !== false;
                    return (
                      <tr key={dept.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`p-2 rounded-xl shrink-0 ${
                                isActive ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-100 text-slate-400'
                              }`}
                            >
                              <Building className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="font-bold text-slate-800 text-sm">{dept.name}</p>
                              <p className="text-[11px] text-slate-400 font-mono">ID: #{dept.id}</p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-3.5 max-w-md">
                          <p className="text-slate-600 truncate">{dept.description || 'No description provided.'}</p>
                        </td>

                        <td className="px-5 py-3.5 text-center">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 text-slate-800 rounded-full font-bold text-xs">
                            <Users className="w-3.5 h-3.5 text-slate-500" />
                            {dept.employee_count || 0} Members
                          </span>
                        </td>

                        <td className="px-5 py-3.5 text-center">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" /> Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                              <XCircle className="w-3 h-3" /> Inactive
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-3.5 text-right space-x-1.5">
                          {/* Toggle Active Switch */}
                          <button
                            onClick={() => handleToggleActive(dept)}
                            title={isActive ? 'Deactivate Department' : 'Activate Department'}
                            className={`p-1.5 rounded-lg border transition-colors ${
                              isActive
                                ? 'text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                                : 'text-slate-400 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit */}
                          <button
                            onClick={() => handleOpenEdit(dept)}
                            title="Edit Department"
                            className="p-1.5 text-slate-600 hover:text-indigo-600 border border-slate-200 hover:bg-indigo-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => setDeletingDept(dept)}
                            title="Delete Department"
                            className="p-1.5 text-slate-400 hover:text-rose-600 border border-slate-200 hover:bg-rose-50 rounded-lg transition-colors"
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
              totalItems={filteredDepartments.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[10, 20, 50]}
            />
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* MODAL: CREATE / EDIT DEPARTMENT */}
      {/* ============================================================== */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Building className="w-5 h-5 text-indigo-600" />
                {editingDept ? 'Edit Department' : 'Create New Department'}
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
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Department Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Engineering, People Operations, Sales"
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Description / Charter
                </label>
                <textarea
                  rows={3}
                  placeholder="Outline responsibilities and key goals for this department..."
                  value={deptDescription}
                  onChange={(e) => setDeptDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="deptActiveCheck"
                  checked={deptIsActive}
                  onChange={(e) => setDeptIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="deptActiveCheck" className="font-semibold text-slate-700">
                  Department is Active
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
                  {isSubmitting ? 'Saving...' : editingDept ? 'Update Department' : 'Create Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: DELETE CONFIRMATION */}
      {/* ============================================================== */}
      {deletingDept && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="p-3 bg-rose-50 rounded-full w-12 h-12 flex items-center justify-center text-rose-600 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">Delete Department?</h3>
              <p className="text-xs text-slate-500">
                Are you sure you want to permanently delete{' '}
                <strong className="text-slate-800 font-semibold">{deletingDept.name}</strong>?
                {deletingDept.employee_count && deletingDept.employee_count > 0 ? (
                  <span className="block text-rose-600 mt-1 font-semibold">
                    Warning: There are {deletingDept.employee_count} active employees in this department.
                  </span>
                ) : null}
              </p>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingDept(null)}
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
                {isDeleting ? 'Deleting...' : 'Delete Department'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
