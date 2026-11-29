import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import type { HRDashboardAnalytics } from '../api/types';

// Modular Dashboard Cards
import { HRGreetingSection } from '../components/dashboard/HRGreetingSection';
import { HRAttendanceSummaryCard } from '../components/dashboard/HRAttendanceSummaryCard';
import { HRUpcomingHolidaysCard } from '../components/dashboard/HRUpcomingHolidaysCard';
import { HRStaffByDepartmentCard } from '../components/dashboard/HRStaffByDepartmentCard';
import { StaffDashboard } from '../components/dashboard/StaffDashboard';

// Real-time Widgets & Deep Analytics Components
import { AttendancePunchWidget } from '../components/AttendancePunchWidget';

import { Clock, ArrowRight } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<HRDashboardAnalytics | null>(null);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  // Role validation: Restrict executive overview to HR Managers and Admins
  const isAdmin = Boolean(user?.role === 'ADMIN' || user?.is_admin);
  const isHR = Boolean(isAdmin || user?.role === 'HR_MANAGER' || user?.is_hr);
  const [viewMode, setViewMode] = useState<'EXECUTIVE' | 'STAFF'>(isHR ? 'EXECUTIVE' : 'STAFF');

  const fetchHRAnalytics = async () => {
    try {
      setLoading(true);
      const [analyticsRes, pendingRes] = await Promise.all([
        apiClient.get('/reports/hr-dashboard/'),
        apiClient.get('/leave/requests/?status=PENDING'),
      ]);

      if (analyticsRes?.data) {
        setAnalytics(analyticsRes.data);
      }

      const pendingList = pendingRes.data.results || pendingRes.data || [];
      setPendingApprovalsCount(pendingList.length);
    } catch (err) {
      console.error('Failed to load HR dashboard analytics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isHR) {
      fetchHRAnalytics();
    } else {
      setLoading(false);
    }
  }, [user, isHR]);

  useEffect(() => {
    const handleUpdate = () => {
      if (isHR) {
        fetchHRAnalytics();
      }
    };
    window.addEventListener('attendance-updated', handleUpdate);
    return () => window.removeEventListener('attendance-updated', handleUpdate);
  }, [isHR]);

  // Loading state
  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center py-32 space-y-3">
        <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-slate-500">Loading HR dashboard analytics...</p>
      </div>
    );
  }

  // If regular staff (Employee, Intern), directly display the Staff Dashboard
  if (!isHR) {
    return <StaffDashboard />;
  }

  // If HR/Admin chooses personal staff view
  if (viewMode === 'STAFF') {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Currently viewing:</span>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
              Personal Staff Dashboard
            </span>
          </div>
          <button
            onClick={() => setViewMode('EXECUTIVE')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition active:scale-98 cursor-pointer"
          >
            <span>&larr; Switch to HR Executive Overview</span>
          </button>
        </div>
        <StaffDashboard />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* View Switcher for HR & Admins */}
      <div className="flex items-center justify-between pb-1">
        <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs font-bold">
          <button
            onClick={() => setViewMode('EXECUTIVE')}
            className="px-3 py-1.5 rounded-lg transition cursor-pointer bg-white text-slate-900 shadow-2xs"
          >
            HR Executive Overview
          </button>
          <button
            onClick={() => setViewMode('STAFF')}
            className="px-3 py-1.5 rounded-lg transition cursor-pointer text-slate-500 hover:text-slate-900"
          >
            My Staff View
          </button>
        </div>
      </div>

      {/* 1. PERSONALIZED TIME-BASED GREETING SECTION */}
      <HRGreetingSection onboardLink="/hr" calendarLink="/calendar" />

      {/* Real-time Personal Attendance & Punch Timing Clock */}
      <AttendancePunchWidget onStatusChange={fetchHRAnalytics} />

      {/* PENDING APPROVALS ALERT BANNER */}
      {pendingApprovalsCount > 0 && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in duration-200 shadow-2xs">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 shadow-2xs">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm sm:text-base font-bold text-amber-950">
                {pendingApprovalsCount} {pendingApprovalsCount === 1 ? 'Leave Request' : 'Leave Requests'} Awaiting Review
              </p>
              <p className="text-xs sm:text-sm text-amber-800 mt-0.5">
                Staff members are awaiting approval before scheduled absences commence.
              </p>
            </div>
          </div>
          <Link
            to="/approvals"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition active:scale-95 self-start sm:self-auto shrink-0 cursor-pointer"
          >
            <span>Open Approval Inbox</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* 2. TODAY'S ATTENDANCE SUMMARY CARD */}
      <HRAttendanceSummaryCard initialStats={analytics?.today} />

      {/* 3 & 4. TWO-COLUMN RESPONSIVE GRID: UPCOMING HOLIDAYS & STAFF BY DEPARTMENT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 3: Upcoming Holidays & Scheduled Leaves */}
        <HRUpcomingHolidaysCard />

        {/* Card 4: Staff by Department Headcount (Sorted Descending) */}
        <HRStaffByDepartmentCard initialDepartments={analytics?.department_distribution} />
      </div>
    </div>
  );
};
