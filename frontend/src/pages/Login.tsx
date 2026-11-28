import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, ShieldCheck, UserCheck, Users, GraduationCap } from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showDemoRoles, setShowDemoRoles] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Invalid email or password. Please verify your credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0d0f14] flex items-center font-sans">
      {/* 1. CLEAN FULL-BLEED BACKGROUND IMAGE */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <img
          src="/images/login-page-background.jpg"
          alt="LeaveFlow Background"
          className="w-full h-full object-cover object-center"
        />
        {/* Subtle dark gradient overlay to ensure perfect contrast */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
      </div>

      {/* 2. RIGHT DIAGONAL DARK GEOMETRIC SPLIT (Desktop) */}
      <div
        className="hidden md:block absolute inset-y-0 right-0 w-[55%] xl:w-[50%] z-0 bg-[#0d0f14]"
        style={{
          clipPath: 'polygon(24% 0, 100% 0, 100% 100%, 0% 100%)',
        }}
      />

      {/* 3. TOP-RIGHT DEMO ACCESS TOGGLE */}
      <div className="absolute top-6 sm:top-8 right-6 sm:right-10 z-20 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setShowDemoRoles((prev) => !prev)}
          className="px-4 py-1.5 rounded-full border border-white/20 bg-black/60 backdrop-blur-md text-xs font-semibold text-white hover:bg-black/85 hover:border-white/40 transition cursor-pointer shadow-md"
        >
          {showDemoRoles ? 'Hide Demo Logins' : 'Quick Demo Logins'}
        </button>
      </div>

      {/* 4. BOTTOM-LEFT EMS TESTIMONIAL QUOTE */}
      <div className="hidden md:flex absolute bottom-8 sm:bottom-12 left-6 sm:left-12 z-20 max-w-lg flex-col space-y-3">
        <blockquote className="text-2xl sm:text-3xl lg:text-[2.2rem] font-black text-white tracking-tight leading-snug drop-shadow-lg">
          &ldquo;The all-in-one platform for attendance, instant leave approvals, and daily workforce operations.&rdquo;
        </blockquote>
        <div className="space-y-0.5">
          <p className="text-sm font-bold text-white tracking-wide drop-shadow-md">&mdash; LeaveFlow Enterprise</p>
          <p className="text-xs font-medium text-white/80 drop-shadow-md">Workforce Management &amp; HR Intelligence</p>
        </div>
      </div>

      {/* 5. CRISP WHITE LOGIN CARD (Positioned comfortably towards the right) */}
      <div className="relative z-10 w-full flex justify-end px-4 sm:px-8 lg:pr-16 xl:pr-24 py-8">
        <div
          style={{ colorScheme: 'light', backgroundColor: '#ffffff', color: '#000000' }}
          className="login-card w-full max-w-[490px] sm:max-w-[515px] bg-white! text-black! rounded-[28px] p-8 sm:p-11 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.55)] border border-neutral-100 transition-all duration-200"
        >
          
          {/* Card Heading & Subtitle */}
          <div className="text-center mb-7">
            <h1 className="text-2xl sm:text-[1.85rem] font-black text-black! tracking-tight">
              Hi there, great to see you
            </h1>
            <p className="text-xs text-neutral-500 mt-1.5 font-medium">
              Welcome back! Please enter your corporate credentials to sign in.
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form className="space-y-4.5" onSubmit={handleSubmit}>
            {/* Work Email Field */}
            <div>
              <label className="block text-xs font-bold text-black! mb-1.5">
                Work Email*
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                style={{ backgroundColor: '#f8fafc', color: '#000000', borderColor: '#cbd5e1' }}
                className="w-full px-4 py-3.5 rounded-xl border border-slate-300 bg-slate-50 text-sm text-black! placeholder:text-slate-400 focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition font-semibold"
              />
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-bold text-black! mb-1.5">
                Password*
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  style={{ backgroundColor: '#f8fafc', color: '#000000', borderColor: '#cbd5e1' }}
                  className="w-full px-4 py-3.5 pr-11 rounded-xl border border-slate-300 bg-slate-50 text-sm text-black! placeholder:text-slate-400 focus:outline-none focus:border-black focus:ring-1 focus:ring-black transition font-mono font-bold tracking-wider"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black transition cursor-pointer p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4 text-black" /> : <Eye className="w-4 h-4 text-neutral-400" />}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password Row */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none text-neutral-800! font-medium">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-neutral-300 text-black focus:ring-black accent-black cursor-pointer"
                />
                <span>Remember me</span>
              </label>

              <Link
                to="/forgot-password"
                className="font-semibold text-neutral-900! hover:underline cursor-pointer"
              >
                Forgot password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-3 py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-black hover:bg-neutral-800 active:scale-[0.98] transition shadow-md disabled:opacity-50 flex items-center justify-center cursor-pointer"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                'Log In'
              )}
            </button>
          </form>

          {/* Footer Link */}
          <div className="mt-6 text-center text-xs text-neutral-500 font-medium">
            Don&apos;t have an account?{' '}
            <button
              type="button"
              onClick={() => setShowDemoRoles((prev) => !prev)}
              className="font-bold text-neutral-900! hover:underline cursor-pointer"
            >
              SignUp
            </button>
          </div>

          {/* Quick Demo Access Accordion */}
          {showDemoRoles && (
            <div className="mt-6 pt-5 border-t border-neutral-100 space-y-2.5 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
                  One-Click Demo Roles
                </p>
                <span className="text-[10px] text-indigo-600 font-semibold">Auto-fills credentials</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin@ems.local', 'AdminPass123!')}
                  className="p-2.5 rounded-xl border border-neutral-200 bg-neutral-50/70 hover:bg-neutral-100 text-left transition flex items-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <div>
                    <span className="block font-bold text-neutral-900 text-[11px]">Admin</span>
                    <span className="text-[10px] text-neutral-500">Depts & Policies</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('hr@ems.local', 'HrPass123!')}
                  className="p-2.5 rounded-xl border border-neutral-200 bg-neutral-50/70 hover:bg-neutral-100 text-left transition flex items-center gap-2 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                  <div>
                    <span className="block font-bold text-neutral-900 text-[11px]">HR Manager</span>
                    <span className="text-[10px] text-neutral-500">Approvals & Quota</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('employee@ems.local', 'EmployeePass123!')}
                  className="p-2.5 rounded-xl border border-neutral-200 bg-neutral-50/70 hover:bg-neutral-100 text-left transition flex items-center gap-2 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <div>
                    <span className="block font-bold text-neutral-900 text-[11px]">Employee</span>
                    <span className="text-[10px] text-neutral-500">Punch & Leave</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('intern@ems.local', 'InternPass123!')}
                  className="p-2.5 rounded-xl border border-neutral-200 bg-neutral-50/70 hover:bg-neutral-100 text-left transition flex items-center gap-2 cursor-pointer"
                >
                  <GraduationCap className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <div>
                    <span className="block font-bold text-neutral-900 text-[11px]">Intern</span>
                    <span className="text-[10px] text-neutral-500">Mentorship</span>
                  </div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
