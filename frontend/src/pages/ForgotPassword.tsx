import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, Mail, CheckCircle2, ShieldAlert } from 'lucide-react';
import { apiClient } from '../api/client';

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await apiClient.post('/auth/forgot-password/', { email });
      setSubmitted(true);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        'Unable to process password reset request. Please verify your email and try again.'
      );
    } finally {
      setLoading(false);
    }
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
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
      </div>

      {/* 2. RIGHT DIAGONAL DARK GEOMETRIC SPLIT (Desktop) */}
      <div
        className="hidden md:block absolute inset-y-0 right-0 w-[55%] xl:w-[50%] z-0 bg-[#0d0f14]"
        style={{
          clipPath: 'polygon(24% 0, 100% 0, 100% 100%, 0% 100%)',
        }}
      />

      {/* 3. BOTTOM-LEFT EMS TESTIMONIAL QUOTE */}
      <div className="hidden md:flex absolute bottom-8 sm:bottom-12 left-6 sm:left-12 z-20 max-w-lg flex-col space-y-3">
        <blockquote className="text-2xl sm:text-3xl lg:text-[2.2rem] font-black text-white tracking-tight leading-snug drop-shadow-lg">
          &ldquo;The all-in-one platform for attendance, instant leave approvals, and daily workforce operations.&rdquo;
        </blockquote>
        <div className="space-y-0.5">
          <p className="text-sm font-bold text-white tracking-wide drop-shadow-md">&mdash; LeaveFlow Enterprise</p>
          <p className="text-xs font-medium text-white/80 drop-shadow-md">Workforce Management &amp; HR Intelligence</p>
        </div>
      </div>

      {/* 4. CRISP WHITE CARD (Placed towards the right) */}
      <div className="relative z-10 w-full flex justify-end px-4 sm:px-8 lg:pr-16 xl:pr-24 py-8">
        <div
          style={{ colorScheme: 'light', backgroundColor: '#ffffff', color: '#000000' }}
          className="login-card w-full max-w-[490px] sm:max-w-[515px] bg-white! text-black! rounded-[28px] p-8 sm:p-11 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.55)] border border-neutral-100 transition-all duration-200"
        >
          {/* Back to sign in link */}
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-xs font-bold text-neutral-500 hover:text-black mb-6 transition group cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            <span>Back to sign in</span>
          </Link>

          {!submitted ? (
            <>
              {/* Icon badge */}
              <div className="w-12 h-12 rounded-2xl bg-black text-white flex items-center justify-center mb-5 shadow-md">
                <KeyRound className="w-6 h-6 text-white" />
              </div>

              {/* Heading & Subtitle */}
              <div className="mb-7">
                <h1 className="text-2xl sm:text-[1.85rem] font-black text-black! tracking-tight">
                  Forgot Password?
                </h1>
                <p className="text-xs text-neutral-500 mt-2 font-medium leading-relaxed">
                  No worries! Enter your registered work email and we&apos;ll send you a secure recovery link to reset your credentials.
                </p>
              </div>

              {/* Error Message */}
              {error && (
                <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Form */}
              <form className="space-y-5" onSubmit={handleSubmit}>
                <div>
                  <label className="block text-xs font-bold text-black! mb-1.5">
                    Work Email Address*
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

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-black hover:bg-neutral-800 active:scale-[0.98] transition shadow-md disabled:opacity-50 flex items-center justify-center cursor-pointer"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    'Send Recovery Link'
                  )}
                </button>
              </form>

              {/* Security info footnote */}
              <div className="mt-8 pt-6 border-t border-neutral-100 flex items-center gap-2 text-[11px] text-neutral-400">
                <Mail className="w-4 h-4 shrink-0 text-neutral-400" />
                <span>Instructions will only be sent to verified employee email addresses.</span>
              </div>
            </>
          ) : (
            /* Success confirmation state */
            <div className="text-center py-4 space-y-5 animate-in fade-in duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl font-black text-black tracking-tight">Check Your Inbox</h2>
                <p className="text-xs text-neutral-600 leading-relaxed max-w-sm mx-auto font-medium">
                  We have dispatched password reset instructions to:
                  <span className="block font-bold text-black text-sm mt-1">{email}</span>
                </p>
              </div>

              <p className="text-xs text-neutral-400">
                Didn&apos;t receive the email? Check your spam folder or{' '}
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="font-bold text-black hover:underline cursor-pointer"
                >
                  try another email
                </button>
              </p>

              <div className="pt-4">
                <Link
                  to="/login"
                  className="inline-flex w-full items-center justify-center py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-black hover:bg-neutral-800 active:scale-[0.98] transition shadow-md cursor-pointer"
                >
                  Return to Sign In
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
