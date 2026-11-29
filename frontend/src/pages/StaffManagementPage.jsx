import { useCallback, useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  RefreshCw,
  Search,
  Mail,
  Phone,
  ShieldCheck,
  UserCheck,
  UserX,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";

import api from "../services/api";
import DashboardSidebar from "../components/DashboardSidebar";

const initialForm = {
  full_name: "",
  email: "",
  phone: "",
  password: "",
};

function isActive(value) {
  return value === true || Number(value) === 1;
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function StaffManagementPage() {
  const [staff, setStaff] = useState([]);
  const [form, setForm] = useState(initialForm);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [actionId, setActionId] = useState(null);

  const [search, setSearch] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadStaff = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setLoading(true);
      }

      setError("");

      const response = await api.get("/auth/staff");

      setStaff(
        Array.isArray(response.data?.staff)
          ? response.data.staff
          : []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to retrieve staff accounts."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const filteredStaff = staff.filter((member) => {
    const searchTerm = search.toLowerCase();

    return (
      String(member.full_name || "")
        .toLowerCase()
        .includes(searchTerm) ||
      String(member.email || "")
        .toLowerCase()
        .includes(searchTerm) ||
      String(member.phone || "")
        .toLowerCase()
        .includes(searchTerm)
    );
  });

  const activeCount = staff.filter((member) =>
    isActive(member.is_active)
  ).length;

  const inactiveCount = staff.length - activeCount;

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleCreateStaff = async (event) => {
    event.preventDefault();

    setError("");
    setMessage("");

    if (
      !form.full_name.trim() ||
      !form.email.trim() ||
      !form.password
    ) {
      setError("Please complete the name, email, and password fields.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await api.post("/auth/staff", {
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim() || null,
        password: form.password,
      });

      setMessage(
        response.data?.message ||
          "Staff account created successfully."
      );

      setForm(initialForm);
      setShowPassword(false);

      await loadStaff();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create the staff account."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStaffStatus = async (member) => {
    const currentlyActive = isActive(member.is_active);
    const newStatus = !currentlyActive;

    const confirmed = window.confirm(
      newStatus
        ? `Activate the account of ${member.full_name}?`
        : `Deactivate the account of ${member.full_name}?`
    );

    if (!confirmed) return;

    try {
      setActionId(member.id);
      setError("");
      setMessage("");

      const response = await api.patch(
        `/auth/staff/${member.id}/status`,
        {
          is_active: newStatus,
        }
      );

      setMessage(
        response.data?.message ||
          "Staff account status updated successfully."
      );

      await loadStaff();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update staff account status."
      );
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F4] md:flex">
      <DashboardSidebar />

      <main className="min-w-0 flex-1 p-5 md:p-8">
        <div className="mx-auto max-w-7xl">

          {/* Page Header */}
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="mb-1 text-sm font-semibold text-[#D48A43]">
                Account Administration
              </p>

              <h1 className="text-2xl font-bold text-[#244B35] md:text-3xl">
                Staff Management
              </h1>

              <p className="mt-1 text-sm text-gray-500">
                Create and manage your store's staff accounts.
              </p>
            </div>

            <button
              onClick={() => loadStaff(true)}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#244B35]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#244B35] transition hover:bg-[#244B35]/5 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>

          {/* Notifications */}
          {error && (
            <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {message && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
              <CheckCircle2 size={18} />
              <p>{message}</p>

              <button
                onClick={() => setMessage("")}
                className="ml-auto text-xs underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Summary Cards */}
          <div className="mb-7 grid gap-4 sm:grid-cols-3">
            <SummaryCard
              title="Total Staff"
              value={staff.length}
              icon={Users}
            />

            <SummaryCard
              title="Active Accounts"
              value={activeCount}
              icon={UserCheck}
            />

            <SummaryCard
              title="Inactive Accounts"
              value={inactiveCount}
              icon={UserX}
            />
          </div>

          {/* Create Staff Form */}
          <section className="mb-7 rounded-2xl border border-[#244B35]/10 bg-white p-5 shadow-sm md:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-[#244B35]/10 p-2.5 text-[#244B35]">
                <UserPlus size={21} />
              </div>

              <div>
                <h2 className="font-bold text-[#244B35]">
                  Create Staff Account
                </h2>

                <p className="text-xs text-gray-500">
                  Add a new member to your store team.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateStaff}>
              <div className="grid gap-4 md:grid-cols-2">

                {/* Full Name */}
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-600">
                    Full Name *
                  </label>

                  <input
                    type="text"
                    name="full_name"
                    value={form.full_name}
                    onChange={handleChange}
                    placeholder="Enter staff full name"
                    maxLength={120}
                    required
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none transition focus:border-[#244B35]"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-600">
                    Email Address *
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="staff@example.com"
                    maxLength={150}
                    required
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none transition focus:border-[#244B35]"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-600">
                    Phone Number
                  </label>

                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter contact number (optional)"
                    maxLength={20}
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none transition focus:border-[#244B35]"
                  />
                </div>

                {/* Password */}
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-600">
                    Temporary Password *
                  </label>

                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="Create a staff password"
                      required
                      className="w-full rounded-xl border border-gray-200 px-3 py-3 pr-11 text-sm outline-none transition focus:border-[#244B35]"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword((current) => !current)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#244B35]"
                      title={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                    >
                      {showPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Role */}
              <div className="mt-4 rounded-xl bg-[#FAF9F4] p-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={18} className="text-[#244B35]" />

                  <div>
                    <p className="text-sm font-semibold text-[#244B35]">
                      Assigned Role: Staff
                    </p>

                    <p className="mt-0.5 text-xs text-gray-500">
                      Staff accounts are automatically assigned the staff
                      role. Customers cannot create staff accounts.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#244B35] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#193926] disabled:cursor-not-allowed disabled:bg-gray-300 sm:w-auto"
                >
                  {submitting ? (
                    <>
                      <RefreshCw size={17} className="animate-spin" />
                      Creating Account...
                    </>
                  ) : (
                    <>
                      <UserPlus size={17} />
                      Create Staff Account
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* Staff Directory */}
          <section className="overflow-hidden rounded-2xl border border-[#244B35]/10 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 md:flex-row md:items-center">
              <div>
                <h2 className="font-bold text-[#244B35]">
                  Staff Directory
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  View and manage registered staff accounts.
                </p>
              </div>

              <div className="relative w-full md:max-w-xs">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search staff..."
                  className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#244B35]"
                />
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
                <RefreshCw size={18} className="animate-spin" />
                Loading staff accounts...
              </div>
            ) : filteredStaff.length === 0 ? (
              <div className="p-12 text-center">
                <Users
                  size={38}
                  className="mx-auto mb-3 text-gray-300"
                />

                <p className="font-semibold text-gray-600">
                  {staff.length === 0
                    ? "No staff accounts yet"
                    : "No matching staff accounts"}
                </p>

                <p className="mt-1 text-sm text-gray-400">
                  {staff.length === 0
                    ? "Create your first staff account using the form above."
                    : "Try searching with another name, email, or phone number."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left text-sm">
                  <thead className="bg-[#FAF9F4] text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-5 py-4">Staff Member</th>
                      <th className="px-5 py-4">Contact</th>
                      <th className="px-5 py-4">Date Created</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {filteredStaff.map((member) => {
                      const active = isActive(member.is_active);

                      return (
                        <tr
                          key={member.id}
                          className="transition hover:bg-[#FAF9F4]/70"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#244B35]/10 font-bold text-[#244B35]">
                                {member.full_name
                                  ?.charAt(0)
                                  .toUpperCase() || "S"}
                              </div>

                              <div>
                                <p className="font-semibold text-[#244B35]">
                                  {member.full_name}
                                </p>

                                <p className="mt-0.5 text-xs text-gray-400">
                                  Staff ID: {member.id}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="space-y-1.5">
                              <p className="flex items-center gap-2 text-gray-600">
                                <Mail size={14} className="text-gray-400" />
                                {member.email}
                              </p>

                              <p className="flex items-center gap-2 text-xs text-gray-500">
                                <Phone size={13} className="text-gray-400" />
                                {member.phone || "No phone provided"}
                              </p>
                            </div>
                          </td>

                          <td className="px-5 py-4 text-gray-500">
                            {formatDate(member.created_at)}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                active
                                  ? "bg-green-100 text-green-800"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {active ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <button
                              onClick={() =>
                                toggleStaffStatus(member)
                              }
                              disabled={actionId === member.id}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                                active
                                  ? "border border-red-200 text-red-600 hover:bg-red-50"
                                  : "border border-green-200 text-green-700 hover:bg-green-50"
                              }`}
                            >
                              {actionId === member.id ? (
                                <RefreshCw
                                  size={14}
                                  className="animate-spin"
                                />
                              ) : active ? (
                                <UserX size={14} />
                              ) : (
                                <UserCheck size={14} />
                              )}

                              {active ? "Deactivate" : "Activate"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && staff.length > 0 && (
              <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
                Showing {filteredStaff.length} of {staff.length} staff accounts
              </div>
            )}
          </section>

          <div className="mt-5 flex items-start gap-2 rounded-xl bg-[#244B35]/5 p-4 text-xs leading-relaxed text-gray-600">
            <ShieldCheck
              size={17}
              className="mt-0.5 shrink-0 text-[#244B35]"
            />

            <p>
              Only the owner can create, view, activate, or deactivate staff
              accounts. Deactivated staff members will no longer be able to
              access protected parts of the system.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

function SummaryCard({ title, value, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-[#244B35]/10 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{title}</p>

        <div className="rounded-xl bg-[#244B35]/10 p-2.5 text-[#244B35]">
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-3 text-2xl font-bold text-[#244B35]">
        {value}
      </p>
    </div>
  );
}