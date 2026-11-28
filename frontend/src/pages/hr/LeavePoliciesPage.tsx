import React, { useState, useEffect, useMemo } from 'react';
import { apiClient } from '../../api/client';
import type { LeaveType } from '../../api/types';
import { Pagination } from '../../components/common/Pagination';
import {
  Briefcase,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  X,
  Power,
  ShieldCheck,
  DollarSign,
} from 'lucide-react';

export const LeavePoliciesPage: React.FC = () => {
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [paidFilter, setPaidFilter] = useState<'ALL' | 'PAID' | 'UNPAID'>('ALL');
  const [approvalFilter, setApprovalFilter] = useState<'ALL' | 'REQUIRES_APPROVAL' | 'AUTO_APPROVED'>(
    'ALL'
  );

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Create / Edit Modal states
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingType, setEditingType] = useState<LeaveType | null>(null);
  const [typeName, setTypeName] = useState<string>('');
  const [typeCode, setTypeCode] = useState<string>('');
  const [typeAllowance, setTypeAllowance] = useState<string>('12.0');
  const [typeDescription, setTypeDescription] = useState<string>('');
  const [typeRequiresApproval, setTypeRequiresApproval] = useState<boolean>(true);
  const [typeIsPaid, setTypeIsPaid] = useState<boolean>(true);
  const [typeIsActive, setTypeIsActive] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string>('');

  // Delete modal
  const [deletingType, setDeletingType] = useState<LeaveType | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Feedback Toast
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const fetchLeaveTypes = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/leave/types/');
      setLeaveTypes(res.data.results || res.data || []);
    } catch (err: any) {
      console.error('Failed to load leave types', err);
      setFeedback({ type: 'error', message: 'Failed to load leave policies.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaveTypes();
  }, []);

  const showToast = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Filtered Leave Types
  const filteredLeaveTypes = useMemo(() => {
    return leaveTypes.filter((t) => {
      // Status
      if (statusFilter === 'ACTIVE' && t.is_active === false) return false;
      if (statusFilter === 'INACTIVE' && t.is_active !== false) return false;

      // Paid / Unpaid
      if (paidFilter === 'PAID' && !t.is_paid) return false;
      if (paidFilter === 'UNPAID' && t.is_paid) return false;

      // Approval requirement
      if (approvalFilter === 'REQUIRES_APPROVAL' && !t.requires_approval) return false;
      if (approvalFilter === 'AUTO_APPROVED' && t.requires_approval) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = t.name.toLowerCase().includes(q);
        const matchCode = t.code.toLowerCase().includes(q);
        const matchDesc = t.description?.toLowerCase().includes(q) || false;
        if (!matchName && !matchCode && !matchDesc) return false;
      }

      return true;
    });
  }, [leaveTypes, statusFilter, paidFilter, approvalFilter, searchQuery]);

  // Reset page
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, paidFilter, approvalFilter, pageSize]);

  const paginatedTypes = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredLeaveTypes.slice(start, start + pageSize);
  }, [filteredLeaveTypes, currentPage, pageSize]);

  // Metrics
  const totalCount = leaveTypes.length;
  const activeCount = leaveTypes.filter((t) => t.is_active !== false).length;
  const inactiveCount = leaveTypes.filter((t) => t.is_active === false).length;
  const paidCount = leaveTypes.filter((t) => t.is_paid).length;

  // Open Create
  const handleOpenCreate = () => {
    setEditingType(null);
    setTypeName('');
    setTypeCode('');
    setTypeAllowance('12.0');
    setTypeDescription('');
    setTypeRequiresApproval(true);
    setTypeIsPaid(true);
    setTypeIsActive(true);
    setModalError('');
    setShowModal(true);
  };

  // Open Edit
  const handleOpenEdit = (t: LeaveType) => {
    setEditingType(t);
    setTypeName(t.name);
    setTypeCode(t.code);
    setTypeAllowance(String(t.annual_allowance));
    setTypeDescription(t.description || '');
    setTypeRequiresApproval(t.requires_approval);
    setTypeIsPaid(t.is_paid);
    setTypeIsActive(t.is_active !== false);
    setModalError('');
    setShowModal(true);
  };

  // Save (Create / Update)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');

    if (!typeName.trim() || !typeCode.trim()) {
      setModalError('Policy Name and Policy Code are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: typeName.trim(),
        code: typeCode.trim().toUpperCase(),
        annual_allowance: parseFloat(typeAllowance) || 0,
        description: typeDescription.trim(),
        requires_approval: typeRequiresApproval,
        is_paid: typeIsPaid,
        is_active: typeIsActive,
      };

      if (editingType) {
        await apiClient.put(`/leave/types/${editingType.id}/`, payload);
        showToast('success', `Policy "${typeName}" updated successfully.`);
      } else {
        await apiClient.post('/leave/types/', payload);
        showToast('success', `Policy "${typeName}" created successfully.`);
      }

      setShowModal(false);
      fetchLeaveTypes();
    } catch (err: any) {
      const msg =
        err.response?.data?.code?.[0] ||
        err.response?.data?.name?.[0] ||
        err.response?.data?.detail ||
        'Failed to save leave policy.';
      setModalError(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Active / Inactive
  const handleToggleActive = async (t: LeaveType) => {
    try {
      await apiClient.post(`/leave/types/${t.id}/toggle-active/`);
      const newStatus = t.is_active === false ? 'activated' : 'deactivated';
      showToast('success', `Policy "${t.name}" ${newStatus}.`);
      fetchLeaveTypes();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to toggle policy status.');
    }
  };

  // Delete
  const handleDeleteConfirm = async () => {
    if (!deletingType) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/leave/types/${deletingType.id}/`);
      showToast('success', `Policy "${deletingType.name}" deleted.`);
      setDeletingType(null);
      fetchLeaveTypes();
    } catch (err: any) {
      showToast(
        'error',
        err.response?.data?.detail ||
          'Cannot delete policy with existing leave records. You can deactivate it instead.'
      );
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
            <Briefcase className="w-7 h-7 text-indigo-600" />
            Leave Policies & Entitlements
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Configure statutory annual allowances, paid vs unpaid schemes, approval workflows, and active policies.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-sm shadow-indigo-600/20 transition-all focus:ring-2 focus:ring-indigo-500"
        >
          <Plus className="w-4 h-4" />
          Create Leave Policy
        </button>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Policies</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{totalCount}</p>
          <p className="text-xs text-slate-500 mt-1">All leave categories</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Active Policies</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{activeCount}</p>
          <p className="text-xs text-slate-500 mt-1">Available on leave applications</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">Inactive Policies</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{inactiveCount}</p>
          <p className="text-xs text-slate-500 mt-1">Archived or seasonal leaves</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Paid Leave Types</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{paidCount}</p>
          <p className="text-xs text-slate-500 mt-1">Salary protected time-off</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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

          {/* Paid / Unpaid */}
          <select
            value={paidFilter}
            onChange={(e) => setPaidFilter(e.target.value as any)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
          >
            <option value="ALL">All Compensation</option>
            <option value="PAID">Paid Leave</option>
            <option value="UNPAID">Unpaid Leave</option>
          </select>

          {/* Approval */}
          <select
            value={approvalFilter}
            onChange={(e) => setApprovalFilter(e.target.value as any)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
          >
            <option value="ALL">All Approval Rules</option>
            <option value="REQUIRES_APPROVAL">Requires Manager Approval</option>
            <option value="AUTO_APPROVED">Auto-Approved</option>
          </select>
        </div>

        {/* Search */}
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search policy name, code, description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Leave Policies Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Loading leave policies...</div>
        ) : filteredLeaveTypes.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">No leave policies found</p>
            <p className="text-xs text-slate-400">Try adjusting your filters or search query.</p>
          </div>
        ) : (
          <div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="px-5 py-3.5">Policy Name & Code</th>
                    <th className="px-5 py-3.5 text-center">Annual Allowance</th>
                    <th className="px-5 py-3.5">Compensation</th>
                    <th className="px-5 py-3.5">Approval Flow</th>
                    <th className="px-5 py-3.5 text-center">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {paginatedTypes.map((t) => {
                    const isActive = t.is_active !== false;
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/60 transition-colors">
                        {/* Name & Code */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl shrink-0">
                              <Briefcase className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="font-bold text-slate-800 text-sm">{t.name}</p>
                              <p className="text-[11px] text-slate-400 font-mono font-semibold">
                                CODE: {t.code}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Annual Allowance */}
                        <td className="px-5 py-3.5 text-center">
                          <span className="inline-block px-3 py-1 bg-slate-100 text-slate-800 font-bold rounded-lg text-xs font-mono">
                            {t.annual_allowance} Days / Year
                          </span>
                        </td>

                        {/* Compensation */}
                        <td className="px-5 py-3.5">
                          {t.is_paid ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <DollarSign className="w-3 h-3" /> Paid Leave
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                              Unpaid / LOP
                            </span>
                          )}
                        </td>

                        {/* Approval Flow */}
                        <td className="px-5 py-3.5">
                          {t.requires_approval ? (
                            <span className="inline-flex items-center gap-1 text-slate-700 text-xs font-medium">
                              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                              Manager Approval Required
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Auto-Approved
                            </span>
                          )}
                        </td>

                        {/* Status */}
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

                        {/* Actions */}
                        <td className="px-5 py-3.5 text-right space-x-1.5">
                          {/* Toggle Active */}
                          <button
                            onClick={() => handleToggleActive(t)}
                            title={isActive ? 'Deactivate Policy' : 'Activate Policy'}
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
                            onClick={() => handleOpenEdit(t)}
                            title="Edit Policy"
                            className="p-1.5 text-slate-600 hover:text-indigo-600 border border-slate-200 hover:bg-indigo-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => setDeletingType(t)}
                            title="Delete Policy"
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
              totalItems={filteredLeaveTypes.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[10, 20, 50]}
            />
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* MODAL: CREATE / EDIT LEAVE POLICY */}
      {/* ============================================================== */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-indigo-600" />
                {editingType ? 'Edit Leave Policy' : 'Create Leave Policy'}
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
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Policy Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Annual Vacation, Sick Leave"
                    value={typeName}
                    onChange={(e) => setTypeName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="AL / SL"
                    value={typeCode}
                    onChange={(e) => setTypeCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden uppercase font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Annual Allowance (Days) *
                </label>
                <input
                  type="number"
                  step="0.5"
                  required
                  placeholder="12.0"
                  value={typeAllowance}
                  onChange={(e) => setTypeAllowance(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Description / Guidelines
                </label>
                <textarea
                  rows={2}
                  placeholder="Eligibility rules, notice requirements, or carry-forward terms..."
                  value={typeDescription}
                  onChange={(e) => setTypeDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={typeIsPaid}
                    onChange={(e) => setTypeIsPaid(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="font-semibold text-slate-700">Paid Leave (Salary compensated)</span>
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={typeRequiresApproval}
                    onChange={(e) => setTypeRequiresApproval(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="font-semibold text-slate-700">
                    Requires Reporting Manager Signoff
                  </span>
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={typeIsActive}
                    onChange={(e) => setTypeIsActive(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="font-semibold text-slate-700">Policy is Active</span>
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
                  {isSubmitting ? 'Saving...' : editingType ? 'Update Policy' : 'Create Policy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: DELETE LEAVE POLICY */}
      {/* ============================================================== */}
      {deletingType && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="p-3 bg-rose-50 rounded-full w-12 h-12 flex items-center justify-center text-rose-600 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">Delete Leave Policy?</h3>
              <p className="text-xs text-slate-500">
                Are you sure you want to delete policy{' '}
                <strong className="text-slate-800 font-semibold">{deletingType.name}</strong>?
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Note: If historical employee leave requests exist for this policy, deactivate it instead to retain audit trails.
              </p>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingType(null)}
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
                {isDeleting ? 'Deleting...' : 'Delete Policy'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
