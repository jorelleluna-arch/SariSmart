
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Store, Eye, EyeOff } from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSubmitting(true);

    try {
      const user = await login(
        form.email,
        form.password
      );

      const roleHome =
        user.role === "customer"
          ? "/store"
          : "/dashboard";

      const requestedPath = location.state?.from;

      // Only redirect to a page belonging to this role
      const destination =
        user.role === "customer"
          ? requestedPath === "/store" ? requestedPath : roleHome
          : requestedPath === "/dashboard" ? requestedPath : roleHome;

      navigate(destination, { replace: true });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to log in. Please try again."
      );

    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F4] flex items-center justify-center p-5">

      <div className="w-full max-w-md">

        <Link
          to="/"
          className="flex items-center justify-center gap-2 mb-8"
        >
          <div className="rounded-xl bg-[#244B35] p-2 text-white">
            <Store size={23} />
          </div>

          <span className="text-2xl font-extrabold text-[#244B35]">
            Sari<span className="text-[#D48A43]">Smart</span>
          </span>
        </Link>

        <div className="rounded-2xl border border-[#E7E4D9] bg-white p-7 shadow-sm md:p-9">

          <h1 className="text-2xl font-bold text-[#24372D]">
            Welcome Back!
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Log in to your SariSmart account.
          </p>

          {location.state?.message && (
            <div className="mt-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {location.state.message}
            </div>
          )}

          {error && (
            <div className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="mt-7 space-y-5"
          >

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Email Address
              </label>

              <input
                type="email"
                value={form.email}
                onChange={(e) =>
                  setForm({
                    ...form,
                    email: e.target.value,
                  })
                }
                placeholder="Enter your email"
                required
                className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35] focus:ring-2 focus:ring-green-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      password: e.target.value,
                    })
                  }
                  placeholder="Enter your password"
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 pr-12 outline-none focus:border-[#244B35] focus:ring-2 focus:ring-green-100"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                  aria-label="Toggle password visibility"
                >
                  {showPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />
                  }
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#244B35] py-3.5 font-semibold text-white transition hover:bg-[#193A28] disabled:opacity-60"
            >
              {submitting ? "Logging in..." : "Log In"}
            </button>

          </form>

          <p className="mt-7 text-center text-sm text-gray-500">
            Don't have a customer account?{" "}
            <Link
              to="/register"
              className="font-bold text-[#244B35] hover:underline"
            >
              Register here
            </Link>
          </p>

        </div>

        <Link
          to="/"
          className="mt-6 block text-center text-sm text-gray-500 hover:text-[#244B35]"
        >
          Back to Homepage
        </Link>

      </div>

    </div>
  );
}
