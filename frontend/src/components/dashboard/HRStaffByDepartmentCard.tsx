import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/client';
import {
  Building,
  RefreshCw,
  AlertCircle,
  Briefcase,
  BarChart2,
  PieChart,
} from 'lucide-react';

const COLOR_PALETTE = [
  '#6366F1', // Indigo
  '#06B6D4', // Cyan
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#3B82F6', // Blue
  '#14B8A6', // Teal
];

interface DepartmentHeadcount {
  id: number;
  name: string;
  count: number;
  color: string;
  percentage: number;
}

interface HRStaffByDepartmentCardProps {
  initialDepartments?: any[];
}

export const HRStaffByDepartmentCard: React.FC<HRStaffByDepartmentCardProps> = ({
  initialDepartments,
}) => {
  const [departments, setDepartments] = useState<DepartmentHeadcount[]>([]);
  const [totalStaff, setTotalStaff] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(!initialDepartments || initialDepartments.length === 0);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'bars' | 'donut'>('bars');
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const processDepartmentList = (rawList: any[]) => {
    const mapped = rawList.map((d, index) => {
      const count =
        typeof d.count === 'number'
          ? d.count
          : typeof d.employee_count === 'number'
          ? d.employee_count
          : 0;

      return {
        id: d.id,
        name: d.name,
        count,
        color: d.color || COLOR_PALETTE[index % COLOR_PALETTE.length],
        percentage: 0,
      };
    });

    // Sort descending by headcount count
    mapped.sort((a, b) => b.count - a.count);

    const total = mapped.reduce((sum, item) => sum + item.count, 0);

    // Compute percentages
    const withPercentage: DepartmentHeadcount[] = mapped.map((d) => ({
      ...d,
      percentage: total > 0 ? Math.round((d.count / total) * 100) : 0,
    }));

    setDepartments(withPercentage);
    setTotalStaff(total);
  };

  const fetchDepartmentStaff = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await apiClient.get('/departments/');
      const rawList: any[] =
        Array.isArray(res.data?.results)
          ? res.data.results
          : (Array.isArray(res.data) ? res.data : []);

      processDepartmentList(rawList);
    } catch (err: any) {
      console.error('Failed to load department staff', err);
      if (!initialDepartments || initialDepartments.length === 0) {
        setError('Unable to load department headcounts.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialDepartments && initialDepartments.length > 0) {
      processDepartmentList(initialDepartments);
      setLoading(false);
    } else {
      fetchDepartmentStaff();
    }
  }, [initialDepartments]);

  // Donut geometry calculations for interactive graphics
  const activeDepartments = departments.filter((d) => d.count > 0);
  const size = 190;
  const center = size / 2;
  const outerRadius = 80;
  const innerRadius = 50;
  const hoveredOuterRadius = 86;

  let currentAngle = -Math.PI / 2;
  const slices = activeDepartments.map((dept) => {
    const sliceAngle = totalStaff > 0 ? (dept.count / totalStaff) * 2 * Math.PI : 0;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sliceAngle;
    currentAngle = endAngle;

    const isHovered = hoveredId === dept.id;
    const currentOuterRadius = isHovered ? hoveredOuterRadius : outerRadius;

    const x1 = center + currentOuterRadius * Math.cos(startAngle);
    const y1 = center + currentOuterRadius * Math.sin(startAngle);
    const x2 = center + currentOuterRadius * Math.cos(endAngle);
    const y2 = center + currentOuterRadius * Math.sin(endAngle);

    const x3 = center + innerRadius * Math.cos(endAngle);
    const y3 = center + innerRadius * Math.sin(endAngle);
    const x4 = center + innerRadius * Math.cos(startAngle);
    const y4 = center + innerRadius * Math.sin(startAngle);

    const largeArcFlag = sliceAngle > Math.PI ? 1 : 0;

    const path = [
      `M ${x1} ${y1}`,
      `A ${currentOuterRadius} ${currentOuterRadius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
      `L ${x3} ${y3}`,
      `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${x4} ${y4}`,
      'Z',
    ].join(' ');

    return {
      ...dept,
      path,
      isHovered,
    };
  });

  const activeHoveredDept = hoveredId !== null ? departments.find((d) => d.id === hoveredId) : null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs flex flex-col justify-between">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-2xs">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Staff by Department
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Headcount distribution across operating business divisions.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {totalStaff > 0 && (
              <span className="hidden sm:inline-flex text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                {totalStaff} Total Staff
              </span>
            )}

            {/* Interactive View Mode Switcher */}
            <div className="inline-flex p-0.5 bg-slate-100 rounded-xl border border-slate-200/80">
              <button
                type="button"
                onClick={() => setViewMode('bars')}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'bars'
                    ? 'bg-white text-indigo-600 shadow-2xs font-semibold'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
                title="Bar Progress View"
              >
                <BarChart2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('donut')}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  viewMode === 'donut'
                    ? 'bg-white text-indigo-600 shadow-2xs font-semibold'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
                title="Interactive Donut Chart View"
              >
                <PieChart className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={fetchDepartmentStaff}
              disabled={loading}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
              title="Refresh department staffing"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Content */}
        {loading && departments.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2.5">
            <div className="w-7 h-7 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-slate-400">Loading department allocations...</span>
          </div>
        ) : error && departments.length === 0 ? (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchDepartmentStaff}
              className="text-xs sm:text-sm font-semibold text-rose-700 underline hover:text-rose-900 cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : departments.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <Briefcase className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
            <p className="text-sm font-bold text-slate-700">No departments found</p>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Active company departments and team allocations will appear here.
            </p>
          </div>
        ) : viewMode === 'donut' ? (
          /* INTERACTIVE GRAPHICS: DONUT CHART VIEW */
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex justify-center items-center relative py-1">
              <svg
                width={size}
                height={size}
                viewBox={`0 0 ${size} ${size}`}
                className="overflow-visible select-none drop-shadow-xs"
              >
                <defs>
                  <filter id="dept-donut-shadow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="3" stdDeviation="4" floodOpacity="0.18" />
                  </filter>
                </defs>

                {activeDepartments.length === 0 ? (
                  <circle
                    cx={center}
                    cy={center}
                    r={(outerRadius + innerRadius) / 2}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth={outerRadius - innerRadius}
                    strokeDasharray="4 4"
                  />
                ) : activeDepartments.length === 1 ? (
                  <circle
                    cx={center}
                    cy={center}
                    r={(outerRadius + innerRadius) / 2}
                    fill="none"
                    stroke={activeDepartments[0].color}
                    strokeWidth={outerRadius - innerRadius}
                    filter={hoveredId === activeDepartments[0].id ? 'url(#dept-donut-shadow)' : undefined}
                    className="transition-all duration-300 cursor-pointer"
                    style={{
                      transformOrigin: `${center}px ${center}px`,
                      transform: hoveredId === activeDepartments[0].id ? 'scale(1.03)' : 'scale(1)',
                    }}
                    onMouseEnter={() => setHoveredId(activeDepartments[0].id)}
                    onMouseLeave={() => setHoveredId(null)}
                  />
                ) : (
                  slices.map((slice) => (
                    <path
                      key={slice.id}
                      d={slice.path}
                      fill={slice.color}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                      filter={slice.isHovered ? 'url(#dept-donut-shadow)' : undefined}
                      className="transition-all duration-200 cursor-pointer hover:opacity-95"
                      style={{
                        transformOrigin: `${center}px ${center}px`,
                        transform: slice.isHovered ? 'scale(1.03)' : 'scale(1)',
                      }}
                      onMouseEnter={() => setHoveredId(slice.id)}
                      onMouseLeave={() => setHoveredId(null)}
                    />
                  ))
                )}

                {/* Center Donut Dynamic Metrics */}
                <g
                  className="pointer-events-none select-none transition-all duration-300"
                  transform={`translate(${center}, ${center})`}
                >
                  <circle r={innerRadius - 4} fill="#FFFFFF" />
                  {activeHoveredDept ? (
                    <>
                      <text
                        textAnchor="middle"
                        y="-10"
                        className="fill-slate-400 text-[10px] font-bold uppercase tracking-wider"
                      >
                        {activeHoveredDept.name.length > 15
                          ? activeHoveredDept.name.slice(0, 14) + '…'
                          : activeHoveredDept.name}
                      </text>
                      <text
                        textAnchor="middle"
                        y="12"
                        className="fill-slate-900 text-xl font-black tracking-tight"
                      >
                        {activeHoveredDept.count}
                      </text>
                      <text
                        textAnchor="middle"
                        y="26"
                        className="fill-indigo-600 text-[10px] font-bold"
                      >
                        {activeHoveredDept.percentage}% share
                      </text>
                    </>
                  ) : (
                    <>
                      <text
                        textAnchor="middle"
                        y="-10"
                        className="fill-slate-400 text-[10px] font-bold uppercase tracking-wider"
                      >
                        Total Staff
                      </text>
                      <text
                        textAnchor="middle"
                        y="14"
                        className="fill-slate-900 text-2xl font-black tracking-tight"
                      >
                        {totalStaff}
                      </text>
                      <text
                        textAnchor="middle"
                        y="28"
                        className="fill-slate-400 text-[10px] font-medium"
                      >
                        {departments.length} Divisions
                      </text>
                    </>
                  )}
                </g>
              </svg>
            </div>

            {/* Interactive Legend with Slice Hover Sync */}
            <div className="space-y-2 max-h-[150px] overflow-y-auto pr-1">
              {departments.map((dept) => {
                const isHovered = hoveredId === dept.id;
                const isZero = dept.count === 0;
                return (
                  <div
                    key={dept.id}
                    onMouseEnter={() => setHoveredId(dept.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className={`p-2 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-between ${
                      isHovered
                        ? 'bg-slate-50 border-slate-300 shadow-2xs ring-1 ring-slate-200'
                        : 'bg-white border-slate-100 hover:border-slate-200 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                        style={{ backgroundColor: dept.color }}
                      />
                      <span
                        className={`text-xs font-bold truncate ${
                          isZero ? 'text-slate-500' : 'text-slate-800'
                        }`}
                        title={dept.name}
                      >
                        {dept.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      <span
                        className={`text-xs font-bold ${
                          isZero ? 'text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {dept.count} {dept.count === 1 ? 'member' : 'members'}
                      </span>
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-md border"
                        style={{
                          color: isZero ? '#94A3B8' : dept.color,
                          backgroundColor: isZero ? '#F8FAFC' : `${dept.color}14`,
                          borderColor: isZero ? '#E2E8F0' : `${dept.color}30`,
                        }}
                      >
                        {dept.percentage}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* INTERACTIVE GRAPHICS: BARS VIEW */
          <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1 animate-in fade-in duration-200">
            {departments.map((dept, index) => {
              const maxCount = departments[0]?.count || 1;
              const isZero = dept.count === 0;
              // If count is 0, progress bar level is 0% (empty!)
              const relativeBarWidth = isZero ? 0 : Math.max(5, Math.round((dept.count / maxCount) * 100));
              const isHovered = hoveredId === dept.id;

              return (
                <div
                  key={dept.id || index}
                  onMouseEnter={() => setHoveredId(dept.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`p-2.5 -mx-2.5 rounded-xl transition-all duration-200 cursor-default ${
                    isHovered ? 'bg-slate-50/80 shadow-2xs' : ''
                  }`}
                >
                  <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs transition-transform duration-200"
                        style={{
                          backgroundColor: dept.color,
                          transform: isHovered ? 'scale(1.25)' : 'scale(1)',
                        }}
                      />
                      {/* Clean department name with no descriptions */}
                      <span
                        className={`font-bold truncate ${
                          isZero ? 'text-slate-500' : 'text-slate-900'
                        }`}
                        title={dept.name}
                      >
                        {dept.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 ml-3">
                      <span
                        className={`font-bold ${
                          isZero ? 'text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {dept.count} {dept.count === 1 ? 'member' : 'members'}
                      </span>
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-md min-w-11 text-center border transition-colors ${
                          isZero
                            ? 'bg-slate-50 text-slate-400 border-slate-200'
                            : 'text-indigo-700 bg-indigo-50 border-indigo-100'
                        }`}
                      >
                        {dept.percentage}%
                      </span>
                    </div>
                  </div>

                  {/* Visual Progress Bar: If 0%, level is completely empty! */}
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    {!isZero ? (
                      <div
                        className="h-2.5 rounded-full transition-all duration-500 ease-out"
                        style={{
                          width: `${relativeBarWidth}%`,
                          backgroundColor: dept.color || '#6366F1',
                          boxShadow: isHovered ? `0 0 8px ${dept.color}80` : undefined,
                        }}
                      />
                    ) : (
                      <div className="h-2.5 w-0" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {departments.length > 0 && (
        <div className="pt-3.5 border-t border-slate-100 mt-5 flex items-center justify-between text-xs sm:text-sm text-slate-500">
          <span>{viewMode === 'donut' ? 'Interactive Donut Share' : 'Ranked by team headcount'}</span>
          <span className="font-semibold text-slate-700">{departments.length} Active Divisions</span>
        </div>
      )}
    </div>
  );
};
