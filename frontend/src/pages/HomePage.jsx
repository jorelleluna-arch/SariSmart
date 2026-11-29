
import { Link, Navigate } from "react-router-dom";
import {
  Store,
  Package,
  ShoppingBasket,
  ChartNoAxesCombined,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function HomePage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading SariSmart...
      </div>
    );
  }

  if (user) {
    return (
      <Navigate
        to={
          user.role === "customer"
            ? "/store"
            : "/dashboard"
        }
        replace
      />
    );
  }

  const features = [
    {
      icon: Package,
      title: "Smart Inventory",
      description:
        "Keep track of products, prices, and available stocks.",
    },
    {
      icon: ShoppingBasket,
      title: "Easy Ordering",
      description:
        "Browse everyday essentials and conveniently place orders.",
    },
    {
      icon: ChartNoAxesCombined,
      title: "Sales Insights",
      description:
        "Monitor daily transactions and discover your best-selling items.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F4] text-[#24372D]">

      {/* Navigation */}
      <nav className="flex items-center justify-between px-6 md:px-12 py-5 max-w-7xl mx-auto">

        <Link to="/" className="flex items-center gap-2">
          <div className="bg-[#244B35] text-white p-2 rounded-xl">
            <Store size={23} />
          </div>

          <span className="text-2xl font-extrabold tracking-tight">
            Sari<span className="text-[#D48A43]">Smart</span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="font-semibold text-sm hover:text-[#D48A43]"
          >
            Log In
          </Link>

          <Link
            to="/register"
            className="rounded-lg bg-[#244B35] px-4 py-2.5 text-white text-sm font-semibold hover:bg-[#193A28]"
          >
            Get Started
          </Link>
        </div>

      </nav>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-6 md:px-12">

        <section className="grid items-center gap-12 py-16 md:py-24 md:grid-cols-2">

          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#E8EFE8] px-4 py-2 text-sm font-semibold text-[#244B35]">
              <ShieldCheck size={16} />
              Smarter Store Management
            </span>

            <h1 className="mt-7 text-5xl md:text-6xl font-extrabold leading-tight">
              Your Store,
              <span className="block text-[#D48A43]">
                Made Smarter.
              </span>
            </h1>

            <p className="mt-6 max-w-lg leading-7 text-gray-600">
              A simpler way to manage your sari-sari store.
              Track inventory, organize customer orders,
              and monitor your daily sales in one place.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">

              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-[#244B35] px-6 py-3.5 font-semibold text-white shadow-sm hover:bg-[#193A28]"
              >
                Start Shopping
                <ArrowRight size={18} />
              </Link>

              <Link
                to="/login"
                className="rounded-xl border border-[#244B35] px-6 py-3.5 font-semibold text-[#244B35] hover:bg-[#E8EFE8]"
              >
                Store Owner Login
              </Link>

            </div>

            <p className="mt-5 text-xs text-gray-500">
              Designed for sari-sari stores and neighborhood mini-marts.
            </p>
          </div>

          {/* Illustration-style information panel */}
          <div className="relative">

            <div className="rounded-3xl bg-[#244B35] p-8 md:p-10 text-white shadow-xl">

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-100">
                    Welcome to
                  </p>

                  <h2 className="mt-1 text-3xl font-bold">
                    SariSmart
                  </h2>
                </div>

                <Store size={42} className="text-[#E8C08D]" />
              </div>

              <div className="mt-10 rounded-2xl bg-white/10 p-5">
                <ShoppingBasket
                  size={35}
                  className="text-[#E8C08D]"
                />

                <h3 className="mt-4 text-xl font-bold">
                  Everyday Essentials
                </h3>

                <p className="mt-2 text-sm leading-6 text-green-100">
                  A more organized shopping and store
                  management experience for your neighborhood.
                </p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">

                <div className="rounded-xl bg-white/10 p-4">
                  <Package size={22} className="text-[#E8C08D]" />
                  <p className="mt-3 text-sm font-semibold">
                    Organized Stock
                  </p>
                </div>

                <div className="rounded-xl bg-white/10 p-4">
                  <ChartNoAxesCombined
                    size={22}
                    className="text-[#E8C08D]"
                  />
                  <p className="mt-3 text-sm font-semibold">
                    Sales Monitoring
                  </p>
                </div>

              </div>

            </div>
          </div>

        </section>

        {/* Features */}
        <section className="border-t border-[#E7E4D9] py-16">

          <div className="text-center mb-10">
            <p className="text-sm font-bold uppercase tracking-wider text-[#D48A43]">
              What SariSmart offers
            </p>

            <h2 className="mt-3 text-3xl font-bold">
              Everything in One Place
            </h2>

            <p className="mt-3 text-gray-500">
              Simple tools for everyday retail operations.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">

            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-[#E7E4D9] bg-white p-6 hover:shadow-md transition"
                >
                  <div className="inline-flex rounded-xl bg-[#E8EFE8] p-3 text-[#244B35]">
                    <Icon size={25} />
                  </div>

                  <h3 className="mt-5 text-lg font-bold">
                    {feature.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    {feature.description}
                  </p>
                </div>
              );
            })}

          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-[#E7E4D9] py-6 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} SariSmart. All rights reserved.
      </footer>

    </div>
  );
}
