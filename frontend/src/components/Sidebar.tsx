import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  CalendarPlus,
  History,
  WalletCards,
  CheckCheck,
  CalendarDays,
  ShieldCheck,
  BarChart3,
  UserCheck,
  Bell,
  LogOut,
  X,
  Clock,
  Briefcase,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  FileText,
  DollarSign,
  ChevronDown,
  Building,
  Users,
} from 'lucide-react';

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  pendingApprovalsCount?: number;
  unreadNotificationsCount?: number;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface NavSubItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavItem {
  label: string;
  to?: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
  badge?: number;
  badgeColor?: string;
  children?: NavSubItem[];
}

interface NavSection {
  title: string;
  items: NavItem[];
}

// Keep Admin & HR Management dropdown closed by default until user clicks to open,
// preserving the toggle across SPA route transitions without auto-opening.
let persistedAdminDropdownOpen = false;

export const Sidebar: React.FC<SidebarProps> = ({
  mobileOpen = false,
  onCloseMobile,
  pendingApprovalsCount = 0,
  unreadNotificationsCount = 0,
  collapsed = false,
  onToggleCollapse,
}) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [adminDropdownOpen, setAdminDropdownOpen] = useState(persistedAdminDropdownOpen);

  const handleToggleAdminDropdown = () => {
    setAdminDropdownOpen((prev) => {
      const next = !prev;
      persistedAdminDropdownOpen = next;
      return next;
    });
  };

  const handleLogout = () => {
    persistedAdminDropdownOpen = false;
    setAdminDropdownOpen(false);
    logout();
  };

  const savedAvatar = user?.profile?.avatar || null;

  if (!user) return null;

  const isAdmin = user.role === 'ADMIN' || user.is_admin;
  const isHR = isAdmin || user.role === 'HR_MANAGER' || Boolean(user.is_hr);
  const isManager = user.role === 'MANAGER' || isHR;

  const sections: NavSection[] = [
    {
      title: 'Workspace',
      items: [
        { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
        { label: 'Attendance', to: '/attendance', icon: Clock },
        { label: 'Apply for Leave', to: '/apply', icon: CalendarPlus },
        { label: 'My Requests', to: '/requests', icon: History },
        { label: 'Leave Balances', to: '/balances', icon: WalletCards },
        { label: 'Reimbursements', to: '/reimbursements', icon: Receipt },
        { label: 'Documents', to: '/documents', icon: FileText },
        { label: 'Payroll & Payslips', to: '/payroll', icon: DollarSign },
      ],
    },
    ...(isManager
      ? [
        {
          title: 'Team Management',
          items: [
            {
              label: 'Approval Inbox',
              to: '/approvals',
              icon: CheckCheck,
              badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
              badgeColor: 'bg-amber-100 text-amber-800 font-bold',
            },
            { label: 'Team Calendar', to: '/calendar', icon: CalendarDays },
            { label: 'Analytics & Reports', to: '/reports', icon: BarChart3 },
          ],
        },
      ]
      : []),
    ...(isHR
      ? [
        {
          title: 'Administration',
          items: [
            {
              label: 'Admin & HR Management',
              icon: ShieldCheck,
              children: [
                { label: 'Departments', to: '/hr/departments', icon: Building },
                { label: 'Organization Setup', to: '/hr/organization', icon: Building },
                { label: 'Attendance Setup', to: '/hr/attendance-setup', icon: Clock },
                { label: 'Employees', to: '/hr/employees', icon: Users },
                { label: 'Holidays', to: '/hr/holidays', icon: CalendarDays },
                { label: 'Leave Policies', to: '/hr/leave-policies', icon: Briefcase },
              ],
            },
          ],
        },
      ]
      : []),
    {
      title: 'Account',
      items: [
        {
          label: 'Notifications',
          to: '/notifications',
          icon: Bell,
          badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined,
          badgeColor: 'bg-indigo-100 text-indigo-800 font-bold',
        },
        { label: 'Profile Settings', to: '/profile', icon: UserCheck },
      ],
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 select-none transition-colors duration-150">
      {/* Brand Header */}
      <div
        className={`h-16 border-b border-slate-100 dark:border-slate-800 flex items-center ${collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
      >
        {collapsed ? (
          <button
            onClick={onToggleCollapse}
            className="w-9 h-9 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center font-bold text-xs tracking-tight shadow-xs transition group cursor-pointer"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <span className="group-hover:hidden transition-all">LF</span>
            <PanelLeftOpen className="w-4 h-4 hidden group-hover:block transition-all" />
          </button>
        ) : (
          <>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs tracking-tight shadow-xs shrink-0">
                LF
              </div>
              <div className="min-w-0">
                <span className="font-bold text-base text-slate-900 dark:text-white tracking-tight block truncate">LeaveFlow</span>
                <span className="block text-[11px] text-slate-400 dark:text-slate-500 font-semibold tracking-wider uppercase truncate">
                  Enterprise EMS
                </span>
              </div>
            </div>

            {onToggleCollapse && (
              <button
                onClick={onToggleCollapse}
                className="hidden md:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </>
        )}

        {/* Mobile close button */}
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Sections */}
      <nav
        className={`flex-1 py-4 space-y-4 overflow-y-auto overflow-x-hidden ${collapsed ? 'px-2' : 'px-3'
          }`}
      >
        {sections.map((sec) => (
          <div key={sec.title}>
            {!collapsed ? (
              <p className="px-3 mb-1.5 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                {sec.title}
              </p>
            ) : (
              <div className="border-t border-slate-100 dark:border-slate-800 my-2 mx-1" />
            )}

            <div className="space-y-0.5">
              {sec.items.map((item) => {
                const Icon = item.icon;

                // Handle Submenu Dropdown Items (e.g. Admin & HR Management)
                if (item.children && item.children.length > 0) {
                  const isAnyChildActive = item.children.some((c) =>
                    location.pathname.startsWith(c.to)
                  );

                  if (collapsed) {
                    return (
                      <NavLink
                        key={item.label}
                        to={item.children[0].to}
                        onClick={onCloseMobile}
                        title={item.label}
                        className={
                          `relative flex items-center justify-center p-2.5 rounded-lg text-sm font-semibold transition ${isAnyChildActive
                            ? 'bg-indigo-50/90 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-200/60 dark:border-indigo-800/60'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`
                        }
                      >
                        <Icon
                          className={`w-4.5 h-4.5 shrink-0 ${isAnyChildActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'
                            }`}
                        />
                      </NavLink>
                    );
                  }

                  return (
                    <div key={item.label} className="space-y-0.5">
                      <button
                        type="button"
                        onClick={handleToggleAdminDropdown}
                        className={`w-full flex items-center justify-between rounded-lg text-sm font-semibold px-3 py-2 transition duration-150 cursor-pointer ${isAnyChildActive
                            ? 'bg-indigo-50/70 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 font-bold'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon
                            className={`w-4.5 h-4.5 shrink-0 transition ${isAnyChildActive ? 'text-indigo-600' : 'text-slate-400'
                              }`}
                          />
                          <span className="whitespace-nowrap">{item.label}</span>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${adminDropdownOpen ? 'rotate-180 text-indigo-600' : ''
                            }`}
                        />
                      </button>

                      {adminDropdownOpen && (
                        <div className="pl-3.5 pr-1 py-1 space-y-0.5 border-l-2 border-indigo-100 dark:border-indigo-900/60 ml-4 my-0.5">
                          {item.children.map((child) => {
                            const ChildIcon = child.icon;
                            return (
                              <NavLink
                                key={child.to}
                                to={child.to}
                                onClick={onCloseMobile}
                                className={({ isActive }) =>
                                  `flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition ${isActive
                                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold shadow-2xs border border-indigo-100 dark:border-indigo-800/60'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                                  }`
                                }
                              >
                                <ChildIcon className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" />
                                <span>{child.label}</span>
                              </NavLink>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                // Standard Flat NavLink
                return (
                  <NavLink
                    key={item.to}
                    to={item.to!}
                    end={item.end}
                    onClick={onCloseMobile}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg text-sm font-semibold transition duration-150 ${collapsed
                        ? 'justify-center p-2.5'
                        : 'justify-between px-3 py-2'
                      } ${isActive
                        ? 'bg-indigo-50/90 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-200/60 dark:border-indigo-800/60 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`
                    }
                  >
                    <div className={`flex items-center gap-2.5 ${collapsed ? 'justify-center' : ''}`}>
                      <Icon
                        className={`w-4.5 h-4.5 shrink-0 transition ${item.badge !== undefined && collapsed ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'
                          }`}
                      />
                      {!collapsed && <span>{item.label}</span>}
                    </div>

                    {/* Badge when expanded */}
                    {!collapsed && item.badge !== undefined && (
                      <span
                        className={`text-[11px] px-1.5 py-0.5 rounded-full ${item.badgeColor || 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                      >
                        {item.badge}
                      </span>
                    )}

                    {/* Small badge dot when collapsed */}
                    {collapsed && item.badge !== undefined && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-900" />
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User Card at Bottom */}
      <div className={`p-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 ${collapsed ? 'flex flex-col items-center' : ''}`}>
        {!collapsed ? (
          <div className="p-2 rounded-lg bg-white dark:bg-slate-805 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {savedAvatar ? (
                <img
                  src={savedAvatar}
                  alt={user.full_name}
                  className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-900 dark:bg-slate-700 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  {user.first_name ? user.first_name[0] : user.email[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-slate-900 dark:text-white truncate">
                  {user.full_name}
                </p>
                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 truncate block">
                  {user.role === 'ADMIN' ? 'Administrator' : user.role === 'HR_MANAGER' ? 'HR Manager' : user.role === 'MANAGER' ? 'Team Lead' : 'Staff'}
                </span>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition shrink-0 cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-1">
            <div
              className="relative cursor-pointer"
              title={`${user.full_name} (${user.role})`}
            >
              {savedAvatar ? (
                <img
                  src={savedAvatar}
                  alt={user.full_name}
                  className="w-8 h-8 rounded-full object-cover border border-indigo-600"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-900 dark:bg-slate-700 text-white flex items-center justify-center font-bold text-xs">
                  {user.first_name ? user.first_name[0] : user.email[0].toUpperCase()}
                </div>
              )}
            </div>

            <button
              onClick={handleLogout}
              className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Fixed Left with Collapsible Width) */}
      <aside
        className={`hidden md:block shrink-0 h-screen sticky top-0 z-20 transition-all duration-300 ease-in-out ${collapsed ? 'w-18' : 'w-68'
          }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative w-68 max-w-xs h-full z-10 animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
