import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  Phone,
  UserRound,
  Sparkles,
  LoaderCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { registerCustomer } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSubmitting(true);

    try {
      const response = await registerCustomer(form);

      navigate("/login", {
        replace: true,
        state: {
          message: response.message + " You can now log in.",
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create your account."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="register-page min-h-screen bg-[#FAF9F4] p-0 text-[#24372D] sm:flex sm:items-center sm:justify-center sm:p-5 lg:p-8">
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

      <main className="auth-shell-enter grid min-h-screen w-full max-w-5xl overflow-hidden bg-white shadow-xl shadow-[#244B35]/10 sm:min-h-[500px] sm:rounded-[24px] lg:grid-cols-[0.85fr_1.15fr]">
        {/* PHOTO PANEL */}
        <section className="relative flex min-h-[210px] flex-col justify-between overflow-hidden bg-[#244B35] px-6 py-6 text-white sm:min-h-[235px] sm:px-9 sm:py-8 lg:min-h-[700px] lg:px-10 lg:py-10">
          <img
            src="/sarismart-background.webp"
            alt=""
            className="auth-photo-enter absolute inset-0 h-full w-full object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-br from-[#173D2B]/90 via-[#244B35]/80 to-[#244B35]/75" />

          <div className="relative z-10">
            <Link to="/" className="inline-flex items-center gap-3">
              <img
                src="/real-icon.png"
                alt="SariSmart"
                className="h-10 w-10 rounded-xl object-contain"
              />
              <span className="text-lg font-extrabold tracking-tight">
                Sari<span className="text-[#E8C08D]">Smart</span>
              </span>
            </Link>
          </div>

          <div className="relative z-10 mt-6 max-w-sm lg:mt-0">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[9px] font-bold tracking-wide text-white/90 backdrop-blur-sm">
              <Sparkles size={12} className="text-[#E8C08D]" />
              A LITTLE STORE, A SMARTER WAY
            </div>

            <h1 className="max-w-sm text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
              Your neighborhood,
              <span className="block text-[#E8C08D]">made smarter.</span>
            </h1>

            <p className="mt-3 max-w-xs text-xs leading-6 text-white/75 sm:text-sm">
              Create your account and enjoy a simpler way to browse and order
              your everyday essentials.
            </p>
          </div>

          <p className="relative z-10 mt-5 hidden text-[10px] font-medium tracking-wider text-white/50 lg:block">
            © {new Date().getFullYear()} SariSmart
          </p>
        </section>

        {/* REGISTRATION FORM */}
        <section className="flex items-center justify-center px-6 py-8 sm:px-10 sm:py-10 lg:px-14 xl:px-16">
          <div className="auth-content-enter w-full max-w-md">
            <div className="mb-7 flex items-center justify-between gap-3">
              <Link
                to="/"
                className="text-xs font-semibold text-gray-400 transition hover:text-[#244B35]"
              >
                ← Back to Homepage
              </Link>

              <p className="text-xs text-gray-400">
                Have an account?{" "}
                <Link
                  to="/login"
                  className="font-bold text-[#244B35] transition hover:text-[#D48A43]"
                >
                  Log in
                </Link>
              </p>
            </div>

            <div className="mb-6">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#D48A43]">
                JOIN SARISMART
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#244B35] sm:text-3xl">
                Create your account
              </h2>
              <p className="mt-2 text-xs leading-6 text-gray-500 sm:text-sm">
                Just a few details and you're ready to get started.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-red-100 bg-red-50 p-3.5 text-sm text-red-600"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* FULL NAME */}
              <div>
                <label
                  htmlFor="full_name"
                  className="mb-1.5 block text-xs font-bold text-[#24372D]"
                >
                  Full Name
                </label>
                <div className="relative">
                  <UserRound
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    id="full_name"
                    name="full_name"
                    type="text"
                    value={form.full_name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={120}
                    className="w-full rounded-xl border border-[#E7E4D9] bg-[#FBFCF9] py-3 pl-10 pr-4 text-sm outline-none transition-all duration-200 placeholder:text-gray-400 focus:border-[#244B35] focus:bg-white focus:ring-4 focus:ring-[#244B35]/10"
                  />
                </div>
              </div>

              {/* EMAIL */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-bold text-[#24372D]"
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
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="example@email.com"
                    autoComplete="email"
                    required
                    maxLength={150}
                    className="w-full rounded-xl border border-[#E7E4D9] bg-[#FBFCF9] py-3 pl-10 pr-4 text-sm outline-none transition-all duration-200 placeholder:text-gray-400 focus:border-[#244B35] focus:bg-white focus:ring-4 focus:ring-[#244B35]/10"
                  />
                </div>
              </div>

              {/* PHONE */}
              <div>
                <label
                  htmlFor="phone"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#24372D]"
                >
                  Phone Number
                  <span className="font-normal text-gray-400">(Optional)</span>
                </label>
                <div className="relative">
                  <Phone
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    id="phone"
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="09XXXXXXXXX"
                    autoComplete="tel"
                    maxLength={20}
                    className="w-full rounded-xl border border-[#E7E4D9] bg-[#FBFCF9] py-3 pl-10 pr-4 text-sm outline-none transition-all duration-200 placeholder:text-gray-400 focus:border-[#244B35] focus:bg-white focus:ring-4 focus:ring-[#244B35]/10"
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-bold text-[#24372D]"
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
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Create a password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    required
                    className="w-full rounded-xl border border-[#E7E4D9] bg-[#FBFCF9] py-3 pl-10 pr-11 text-sm outline-none transition-all duration-200 placeholder:text-gray-400 focus:border-[#244B35] focus:bg-white focus:ring-4 focus:ring-[#244B35]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-[#244B35]"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <p className="mt-1.5 text-[10px] text-gray-400">
                  Use at least 8 characters.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#244B35] py-3.5 text-sm font-bold text-white shadow-md shadow-[#244B35]/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#193A28] hover:shadow-lg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Creating account...
                  </>
                ) : (
                  <>
                    Create Account
                    <ArrowRight
                      size={17}
                      className="transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-[11px] leading-5 text-gray-400">
              Your neighborhood store, made a little smarter.{" "}
              <span className="text-[#D48A43]">♡</span>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
