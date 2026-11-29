
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Store } from "lucide-react";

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
          message: response.message +
            " You can now log in.",
        },
      });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create your account."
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
          className="mb-8 flex items-center justify-center gap-2"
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
            Create an Account
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Join SariSmart and start shopping.
          </p>

          {error && (
            <div className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="mt-7 space-y-4"
          >

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Full Name
              </label>

              <input
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                placeholder="Enter your full name"
                required
                minLength={2}
                maxLength={120}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35] focus:ring-2 focus:ring-green-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Email Address
              </label>

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="example@email.com"
                required
                maxLength={150}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35] focus:ring-2 focus:ring-green-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Phone Number
                <span className="ml-1 font-normal text-gray-400">
                  (Optional)
                </span>
              </label>

              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="09XXXXXXXXX"
                maxLength={20}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35] focus:ring-2 focus:ring-green-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Password
              </label>

              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Create a password"
                minLength={8}
                maxLength={72}
                required
                className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-[#244B35] focus:ring-2 focus:ring-green-100"
              />

              <p className="mt-2 text-xs text-gray-400">
                Use at least 8 characters.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#244B35] py-3.5 font-semibold text-white transition hover:bg-[#193A28] disabled:opacity-60"
            >
              {submitting
                ? "Creating Account..."
                : "Create Account"}
            </button>

          </form>

          <p className="mt-7 text-center text-sm text-gray-500">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-bold text-[#244B35] hover:underline"
            >
              Log In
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
