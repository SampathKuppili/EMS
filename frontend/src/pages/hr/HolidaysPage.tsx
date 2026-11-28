import React, { useState, useEffect, useMemo } from 'react';
import { apiClient } from '../../api/client';
import type { Holiday } from '../../api/types';
import { Pagination } from '../../components/common/Pagination';
import {
  CalendarDays,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Calendar,
  X,
  Power,
  Clock,
  CalendarClock,
} from 'lucide-react';

export const HolidaysPage: React.FC = () => {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [timelineFilter, setTimelineFilter] = useState<'ALL' | 'UPCOMING' | 'PAST'>('ALL');
  const [yearFilter, setYearFilter] = useState<string>('ALL');

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Modal states
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingHoliday, setEditingHoliday] = useState<Holiday | null>(null);
  const [holidayDate, setHolidayDate] = useState<string>('');
  const [holidayName, setHolidayName] = useState<string>('');
  const [holidayDescription, setHolidayDescription] = useState<string>('');
  const [holidayIsActive, setHolidayIsActive] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string>('');

  // Delete modal
  const [deletingHoliday, setDeletingHoliday] = useState<Holiday | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Feedback Toast
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const fetchHolidays = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/holidays/');
      setHolidays(res.data.results || res.data || []);
    } catch (err: any) {
      console.error('Failed to load corporate holidays', err);
      setFeedback({ type: 'error', message: 'Failed to load holidays.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  const showToast = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Distinct Years
  const availableYears = useMemo(() => {
    const years = new Set<string>();
    holidays.forEach((h) => {
      if (h.date) years.add(h.date.split('-')[0]);
    });
    return Array.from(years).sort().reverse();
  }, [holidays]);

  const todayIso = new Date().toISOString().split('T')[0];

  // Filtered holidays
  const filteredHolidays = useMemo(() => {
    return holidays.filter((h) => {
      // Status
      if (statusFilter === 'ACTIVE' && h.is_active === false) return false;
      if (statusFilter === 'INACTIVE' && h.is_active !== false) return false;

      // Year
      if (yearFilter !== 'ALL' && !h.date.startsWith(yearFilter)) return false;

      // Timeline
      if (timelineFilter === 'UPCOMING' && h.date < todayIso) return false;
      if (timelineFilter === 'PAST' && h.date >= todayIso) return false;

      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = h.name.toLowerCase().includes(q);
        const matchDesc = h.description?.toLowerCase().includes(q) || false;
        const matchDate = h.date.includes(q);
        if (!matchName && !matchDesc && !matchDate) return false;
      }

      return true;
    });
  }, [holidays, statusFilter, yearFilter, timelineFilter, searchQuery, todayIso]);

  // Reset page
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, yearFilter, timelineFilter, pageSize]);

  const paginatedHolidays = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredHolidays.slice(start, start + pageSize);
  }, [filteredHolidays, currentPage, pageSize]);

  // Metrics
  const totalCount = holidays.length;
  const activeCount = holidays.filter((h) => h.is_active !== false).length;
  const upcomingCount = holidays.filter((h) => h.date >= todayIso && h.is_active !== false).length;
  const inactiveCount = holidays.filter((h) => h.is_active === false).length;

  // Open Create
  const handleOpenCreate = () => {
    setEditingHoliday(null);
    setHolidayDate(new Date().toISOString().split('T')[0]);
    setHolidayName('');
    setHolidayDescription('');
    setHolidayIsActive(true);
    setModalError('');
    setShowModal(true);
  };

  // Open Edit
  const handleOpenEdit = (h: Holiday) => {
    setEditingHoliday(h);
    setHolidayDate(h.date);
    setHolidayName(h.name);
    setHolidayDescription(h.description || '');
    setHolidayIsActive(h.is_active !== false);
    setModalError('');
    setShowModal(true);
  };

  // Save (Create / Update)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');

    if (!holidayDate || !holidayName.trim()) {
      setModalError('Date and Holiday Name are mandatory.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        date: holidayDate,
        name: holidayName.trim(),
        description: holidayDescription.trim(),
        is_active: holidayIsActive,
      };

      if (editingHoliday) {
        await apiClient.put(`/holidays/${editingHoliday.id}/`, payload);
        showToast('success', `Holiday "${holidayName}" updated successfully.`);
      } else {
        await apiClient.post('/holidays/', payload);
        showToast('success', `Holiday "${holidayName}" scheduled successfully.`);
      }

      setShowModal(false);
      fetchHolidays();
    } catch (err: any) {
      const msg =
        err.response?.data?.date?.[0] ||
        err.response?.data?.name?.[0] ||
        err.response?.data?.detail ||
        'Failed to save holiday.';
      setModalError(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Active / Inactive
  const handleToggleActive = async (h: Holiday) => {
    try {
      await apiClient.post(`/holidays/${h.id}/toggle-active/`);
      const newStatus = h.is_active === false ? 'activated' : 'deactivated';
      showToast('success', `Holiday "${h.name}" ${newStatus}.`);
      fetchHolidays();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to toggle holiday status.');
    }
  };

  // Delete
  const handleDeleteConfirm = async () => {
    if (!deletingHoliday) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/holidays/${deletingHoliday.id}/`);
      showToast('success', `Holiday "${deletingHoliday.name}" deleted.`);
      setDeletingHoliday(null);
      fetchHolidays();
    } catch (err: any) {
      showToast('error', err.response?.data?.detail || 'Failed to delete holiday.');
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDateDisplay = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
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
            <CalendarDays className="w-7 h-7 text-indigo-600" />
            Corporate Holidays Calendar & Observances
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Maintain paid national public holidays, mandatory company closures, and optional observances.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl shadow-sm shadow-indigo-600/20 transition-all focus:ring-2 focus:ring-indigo-500"
        >
          <Plus className="w-4 h-4" />
          Add Holiday
        </button>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Holidays</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{totalCount}</p>
          <p className="text-xs text-slate-500 mt-1">Configured calendar dates</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Upcoming Holidays</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{upcomingCount}</p>
          <p className="text-xs text-slate-500 mt-1">Ahead in current calendar</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Active Observances</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{activeCount}</p>
          <p className="text-xs text-slate-500 mt-1">Enforced company-wide</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">Inactive / Suspended</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{inactiveCount}</p>
          <p className="text-xs text-slate-500 mt-1">Disabled for current cycle</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {/* Timeline Pills */}
          <div className="flex items-center gap-1">
            {(['ALL', 'UPCOMING', 'PAST'] as const).map((tl) => (
              <button
                key={tl}
                onClick={() => setTimelineFilter(tl)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                  timelineFilter === tl
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tl === 'ALL' ? 'All Dates' : tl === 'UPCOMING' ? 'Upcoming Only' : 'Past Holidays'}
              </button>
            ))}
          </div>

          <div className="h-5 w-px bg-slate-200 hidden sm:block mx-1" />

          {/* Status Pills */}
          <div className="flex items-center gap-1">
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                  statusFilter === st
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st === 'ALL' ? 'All Status' : st}
              </button>
            ))}
          </div>

          {/* Year Dropdown */}
          {availableYears.length > 0 && (
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:ring-1 focus:ring-indigo-500 focus:outline-hidden"
            >
              <option value="ALL">All Years</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Search */}
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search holiday name, date (YYYY-MM-DD)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Holidays Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Loading corporate calendar...</div>
        ) : filteredHolidays.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <CalendarDays className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">No holidays match your criteria</p>
            <p className="text-xs text-slate-400">Try adjusting your timeline, year, or search filters.</p>
          </div>
        ) : (
          <div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="px-5 py-3.5">Calendar Date</th>
                    <th className="px-5 py-3.5">Holiday Name & Description</th>
                    <th className="px-5 py-3.5">Timeline Status</th>
                    <th className="px-5 py-3.5 text-center">Active Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {paginatedHolidays.map((h) => {
                    const isActive = h.is_active !== false;
                    const isUpcoming = h.date >= todayIso;
                    return (
                      <tr key={h.id} className="hover:bg-slate-50/60 transition-colors">
                        {/* Date */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl shrink-0">
                              <Calendar className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="font-bold text-slate-800 text-sm">{formatDateDisplay(h.date)}</p>
                              <p className="text-[11px] text-slate-400 font-mono">{h.date}</p>
                            </div>
                          </div>
                        </td>

                        {/* Name & Desc */}
                        <td className="px-5 py-3.5 max-w-md">
                          <p className="font-bold text-slate-800 text-sm">{h.name}</p>
                          <p className="text-slate-500 text-xs mt-0.5 truncate">
                            {h.description || 'Public company observance.'}
                          </p>
                        </td>

                        {/* Timeline */}
                        <td className="px-5 py-3.5">
                          {isUpcoming ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              <CalendarClock className="w-3 h-3" /> Upcoming
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-500">
                              <Clock className="w-3 h-3" /> Past Holiday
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
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-200">
                              <XCircle className="w-3 h-3" /> Suspended
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-3.5 text-right space-x-1.5">
                          {/* Toggle Active */}
                          <button
                            onClick={() => handleToggleActive(h)}
                            title={isActive ? 'Suspend Holiday' : 'Activate Holiday'}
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
                            onClick={() => handleOpenEdit(h)}
                            title="Edit Holiday"
                            className="p-1.5 text-slate-600 hover:text-indigo-600 border border-slate-200 hover:bg-indigo-50 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => setDeletingHoliday(h)}
                            title="Delete Holiday"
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
              totalItems={filteredHolidays.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[10, 20, 50]}
            />
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* MODAL: CREATE / EDIT HOLIDAY */}
      {/* ============================================================== */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-indigo-600" />
                {editingHoliday ? 'Edit Corporate Holiday' : 'Schedule Public Holiday'}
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
                <label className="block font-semibold text-slate-700 mb-1">Holiday Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Independence Day, Diwali, Christmas"
                  value={holidayName}
                  onChange={(e) => setHolidayName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Holiday Date *</label>
                <input
                  type="date"
                  required
                  value={holidayDate}
                  onChange={(e) => setHolidayDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Description / Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Optional details, statutory declaration, or notes..."
                  value={holidayDescription}
                  onChange={(e) => setHolidayDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <input
                  type="checkbox"
                  id="holActiveCheck"
                  checked={holidayIsActive}
                  onChange={(e) => setHolidayIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="holActiveCheck" className="font-semibold text-slate-700">
                  Holiday is Active (Observed across work shifts)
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
                  {isSubmitting ? 'Saving...' : editingHoliday ? 'Update Holiday' : 'Save Holiday'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: DELETE HOLIDAY */}
      {/* ============================================================== */}
      {deletingHoliday && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="p-3 bg-rose-50 rounded-full w-12 h-12 flex items-center justify-center text-rose-600 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">Delete Corporate Holiday?</h3>
              <p className="text-xs text-slate-500">
                Are you sure you want to remove{' '}
                <strong className="text-slate-800 font-semibold">{deletingHoliday.name}</strong> on{' '}
                {deletingHoliday.date}?
              </p>
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingHoliday(null)}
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
                {isDeleting ? 'Deleting...' : 'Delete Holiday'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
