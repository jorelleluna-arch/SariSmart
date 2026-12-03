import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Mail, LockKeyhole } from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const user = await login(form.email, form.password);
      const roleHome = user.role === "customer" ? "/store" : "/dashboard";
      const requestedPath = location.state?.from;
      const allowedPath = user.role === "customer" ? "/store" : "/dashboard";
      const destination = requestedPath === allowedPath ? requestedPath : roleHome;

      navigate(destination, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to log in. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#24372D] sm:flex sm:items-center sm:justify-center sm:p-5 lg:p-8">
      <style>{`
        @keyframes authShellEnter {
          from { opacity: 0; transform: translateY(9px) scale(0.995); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes authPhotoEnter {
          from { opacity: 0.72; transform: scale(1.035); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes authContentEnter {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .auth-shell-enter {
          animation: authShellEnter 380ms cubic-bezier(0.2, 0.7, 0.2, 1) both;
        }
        .auth-photo-enter { animation: authPhotoEnter 700ms ease-out both; }
        .auth-content-enter {
          animation: authContentEnter 460ms cubic-bezier(0.2, 0.7, 0.2, 1) 60ms both;
        }
        @media (prefers-reduced-motion: reduce) {
          .auth-shell-enter, .auth-photo-enter, .auth-content-enter {
            animation: none !important;
          }
        }
      `}</style>

      <main className="auth-shell-enter grid min-h-screen w-full max-w-5xl overflow-hidden bg-white sm:min-h-[590px] sm:rounded-[24px] sm:shadow-lg sm:shadow-[#244B35]/8 lg:grid-cols-[0.85fr_1.15fr]">
        {/* Compact photo panel */}
        <section className="relative flex min-h-[190px] flex-col justify-between overflow-hidden bg-[#244B35] px-6 py-6 text-white sm:min-h-[220px] sm:px-8 lg:min-h-[590px] lg:px-9 lg:py-9">
          <img
            src="/sarismart-background.webp"
            alt=""
            className="auth-photo-enter absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[#173D2B]/75" />

          <Link to="/" className="relative z-10 inline-flex w-fit items-center gap-2.5">
            <img
              src="/real-icon.png"
              alt=""
              className="h-9 w-9 rounded-lg object-contain"
            />
            <span className="text-lg font-extrabold tracking-tight">
              Sari<span className="text-[#E8C08D]">Smart</span>
            </span>
          </Link>

          <div className="relative z-10 mt-6 max-w-xs lg:mb-5 lg:mt-0">
            <p className="text-[9px] font-bold tracking-[0.18em] text-[#E8C08D]">
              YOUR NEIGHBORHOOD STORE
            </p>
            <h1 className="mt-2 text-2xl font-extrabold leading-tight sm:text-3xl">
              Good to see you
              <span className="block text-[#E8C08D]">again.</span>
            </h1>
            <p className="mt-2 max-w-xs text-xs leading-5 text-white/80 sm:text-sm sm:leading-6">
              Your everyday store essentials, all in one place.
            </p>
          </div>
        </section>

        {/* Clean login form */}
        <section className="flex items-center justify-center px-6 py-8 sm:px-9 sm:py-10 lg:px-14 xl:px-16">
          <div className="auth-content-enter w-full max-w-sm">
            <div className="mb-8 flex items-center justify-between gap-3">
              <Link
                to="/"
                className="text-xs font-medium text-gray-400 transition hover:text-[#244B35]"
              >
                ← Home
              </Link>
              <p className="text-xs text-gray-400">
                New here?{" "}
                <Link
                  to="/register"
                  className="font-bold text-[#244B35] transition hover:text-[#D48A43]"
                >
                  Register
                </Link>
              </p>
            </div>

            <div className="mb-7">
              <p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-[#D48A43]">
                ACCOUNT ACCESS
              </p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#244B35]">
                Welcome back!
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Sign in to continue to SariSmart.
              </p>
            </div>

            {location.state?.message && (
              <div className="mb-4 rounded-xl border border-green-100 bg-green-50 px-3.5 py-3 text-xs leading-5 text-green-700">
                {location.state.message}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-red-100 bg-red-50 px-3.5 py-3 text-xs leading-5 text-red-600"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-xs font-bold text-[#24372D]"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="Enter your email"
                    autoComplete="email"
                    required
                    className="w-full rounded-xl border border-[#E7E4D9] bg-[#FBFCF9] py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#244B35] focus:bg-white focus:ring-2 focus:ring-[#244B35]/10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-xs font-bold text-[#24372D]"
                >
                  Password
                </label>
                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-xl border border-[#E7E4D9] bg-[#FBFCF9] py-3 pl-10 pr-11 text-sm outline-none transition focus:border-[#244B35] focus:bg-white focus:ring-2 focus:ring-[#244B35]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-[#244B35]"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#244B35] py-3.5 text-sm font-bold text-white transition hover:bg-[#193A28] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Signing in..." : "Log In"}
                {!submitting && (
                  <ArrowRight
                    size={16}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                )}
              </button>
            </form>

            <p className="mt-7 text-center text-xs text-gray-400">
              Your neighborhood store, made a little smarter. <span className="text-[#D48A43]">♡</span>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
