
import { Link, Navigate } from "react-router-dom";

import {
  Store,
  Package,
  ShoppingBasket,
  ChartNoAxesCombined,
  ArrowRight,
  ShieldCheck,
  Boxes,
  ClipboardList,
  CheckCircle2,
  Truck,
  Sparkles,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function HomePage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F4] text-[#244B35]">
        Loading SariSmart...
      </div>
    );
  }

  if (user) {
    return (
      <Navigate
        to={user.role === "customer" ? "/store" : "/dashboard"}
        replace
      />
    );
  }

  const features = [
    {
      icon: Package,
      title: "Smart Inventory",
      description:
        "Manage your products, monitor stock levels, and keep your inventory organized.",
    },
    {
      icon: ShoppingBasket,
      title: "Easy Ordering",
      description:
        "Give customers a convenient way to browse products and submit orders online.",
    },
    {
      icon: ChartNoAxesCombined,
      title: "Sales Insights",
      description:
        "Review daily sales, track popular products, and understand store performance.",
    },
  ];

  const steps = [
    {
      number: "01",
      icon: Boxes,
      title: "Organize your store",
      description:
        "Add products, set prices, manage variants, and monitor available stocks.",
    },
    {
      number: "02",
      icon: ShoppingBasket,
      title: "Manage customer orders",
      description:
        "Receive online orders and keep track of fulfillment from one place.",
    },
    {
      number: "03",
      icon: ChartNoAxesCombined,
      title: "Track your progress",
      description:
        "Review sales reports and use store information to make better decisions.",
    },
  ];

  return (
    <div className="min-h-screen overflow-hidden bg-[#FAF9F4] text-[#24372D]">

      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E7E4D9] bg-[#FAF9F4]/95 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 md:px-10">

          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <div className="rounded-xl bg-[#244B35] p-2.5 text-white shadow-sm">
              <Store size={23} />
            </div>

            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#244B35]">
                Sari<span className="text-[#D48A43]">Smart</span>
              </h1>
              <p className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
                Store Management
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3 sm:gap-6">
            <Link
              to="/login"
              className="text-sm font-semibold text-[#244B35] transition hover:text-[#D48A43]"
            >
              Log In
            </Link>

            <Link
              to="/register"
              className="rounded-xl bg-[#244B35] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#193A28] sm:px-5"
            >
              Get Started
            </Link>
          </div>

        </nav>
      </header>

      <main>

        {/* Hero Section */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#D48A43]/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-[#244B35]/10 blur-3xl" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 md:px-10 md:py-24 lg:grid-cols-2">

            {/* Hero Text */}
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#244B35]/10 bg-[#E8EFE8] px-4 py-2 text-xs font-bold text-[#244B35]">
                <Sparkles size={15} className="text-[#D48A43]" />
                A smarter way to run your store
              </div>

              <h2 className="mt-7 text-4xl font-extrabold leading-[1.15] tracking-tight text-[#244B35] sm:text-5xl lg:text-6xl">
                Your Store,
                <span className="mt-1 block text-[#D48A43]">
                  Made Smarter.
                </span>
              </h2>

              <p className="mt-6 max-w-xl text-base leading-8 text-gray-600">
                Simplify your everyday store operations with SariSmart.
                Manage inventory, organize customer orders, and monitor
                your sales — all in one convenient platform.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#244B35] px-6 py-3.5 font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#193A28]"
                >
                  Start Shopping
                  <ArrowRight size={18} />
                </Link>

                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-xl border border-[#244B35]/25 bg-white px-6 py-3.5 font-semibold text-[#244B35] transition hover:bg-[#E8EFE8]"
                >
                  Store Owner Login
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs font-medium text-gray-500">
                <span className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-[#244B35]" />
                  Organized inventory
                </span>

                <span className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-[#244B35]" />
                  Convenient ordering
                </span>
              </div>
            </div>

            {/* Decorative Dashboard Preview */}
            <div className="relative mx-auto w-full max-w-lg">

              <div className="absolute -right-5 -top-5 h-28 w-28 rounded-3xl bg-[#D48A43]/20" />
              <div className="absolute -bottom-5 -left-5 h-24 w-24 rounded-full bg-[#244B35]/10" />

              <div className="relative overflow-hidden rounded-3xl border border-[#244B35]/10 bg-white p-5 shadow-2xl sm:p-7">

                {/* Preview Header */}
                <div className="flex items-center justify-between border-b border-gray-100 pb-5">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-[#244B35] p-2.5 text-white">
                      <Store size={21} />
                    </div>

                    <div>
                      <p className="font-bold text-[#244B35]">
                        SariSmart
                      </p>
                      <p className="text-xs text-gray-400">
                        Store Overview
                      </p>
                    </div>
                  </div>

                  <span className="rounded-full bg-[#E8EFE8] px-3 py-1.5 text-[10px] font-bold text-[#244B35]">
                    MANAGEMENT
                  </span>
                </div>

                {/* Preview Title */}
                <div className="mt-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D48A43]">
                    Your Store at a Glance
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-[#244B35]">
                    Everything in one place.
                  </h3>
                </div>

                {/* Preview Features */}
                <div className="mt-6 grid grid-cols-2 gap-3">

                  <div className="rounded-2xl bg-[#F4F6F1] p-4">
                    <div className="inline-flex rounded-xl bg-[#244B35]/10 p-2 text-[#244B35]">
                      <Package size={20} />
                    </div>
                    <p className="mt-3 text-sm font-bold text-[#244B35]">
                      Products
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Organized catalog
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#FFF4E8] p-4">
                    <div className="inline-flex rounded-xl bg-[#D48A43]/15 p-2 text-[#B76D32]">
                      <Boxes size={20} />
                    </div>
                    <p className="mt-3 text-sm font-bold text-[#244B35]">
                      Inventory
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Stock monitoring
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#FFF4E8] p-4">
                    <div className="inline-flex rounded-xl bg-[#D48A43]/15 p-2 text-[#B76D32]">
                      <ClipboardList size={20} />
                    </div>
                    <p className="mt-3 text-sm font-bold text-[#244B35]">
                      Orders
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Order processing
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#F4F6F1] p-4">
                    <div className="inline-flex rounded-xl bg-[#244B35]/10 p-2 text-[#244B35]">
                      <ChartNoAxesCombined size={20} />
                    </div>
                    <p className="mt-3 text-sm font-bold text-[#244B35]">
                      Reports
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Sales insights
                    </p>
                  </div>

                </div>

                {/* Preview Bottom */}
                <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#244B35] p-4 text-white">
                  <div className="rounded-xl bg-white/10 p-2.5">
                    <ShieldCheck size={22} className="text-[#E8C08D]" />
                  </div>

                  <div>
                    <p className="text-sm font-bold">
                      Organized Store Operations
                    </p>
                    <p className="mt-0.5 text-xs text-green-100">
                      Manage your store with confidence.
                    </p>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </section>

        {/* Feature Section */}
        <section className="border-t border-[#E7E4D9] bg-white py-16 md:py-20">
          <div className="mx-auto max-w-7xl px-5 md:px-10">

            <div className="mx-auto mb-12 max-w-2xl text-center">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#D48A43]">
                What SariSmart offers
              </p>

              <h2 className="mt-3 text-3xl font-extrabold text-[#244B35] md:text-4xl">
                Everything Your Store Needs
              </h2>

              <p className="mt-4 text-sm leading-7 text-gray-500">
                Simple digital tools designed to make neighborhood
                retail operations more organized and convenient.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {features.map((feature, index) => {
                const Icon = feature.icon;

                return (
                  <article
                    key={feature.title}
                    className="group rounded-2xl border border-[#E7E4D9] bg-[#FAF9F4] p-7 transition duration-300 hover:-translate-y-1 hover:border-[#244B35]/20 hover:bg-white hover:shadow-lg"
                  >
                    <div
                      className={`inline-flex rounded-2xl p-3 ${
                        index === 1
                          ? "bg-[#FFF0DE] text-[#B76D32]"
                          : "bg-[#E8EFE8] text-[#244B35]"
                      }`}
                    >
                      <Icon size={26} />
                    </div>

                    <h3 className="mt-6 text-lg font-bold text-[#244B35]">
                      {feature.title}
                    </h3>

                    <p className="mt-3 text-sm leading-7 text-gray-500">
                      {feature.description}
                    </p>

                    <div className="mt-5 h-1 w-10 rounded-full bg-[#D48A43] transition-all group-hover:w-16" />
                  </article>
                );
              })}
            </div>

          </div>
        </section>

        {/* How It Works */}
        <section className="py-16 md:py-20">
          <div className="mx-auto max-w-7xl px-5 md:px-10">

            <div className="mb-12 text-center">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#D48A43]">
                Simple and convenient
              </p>

              <h2 className="mt-3 text-3xl font-extrabold text-[#244B35] md:text-4xl">
                A Better Way to Manage Your Store
              </h2>
            </div>

            <div className="grid gap-8 md:grid-cols-3">
              {steps.map((step) => {
                const Icon = step.icon;

                return (
                  <div key={step.number} className="relative">
                    <div className="flex items-center justify-between">
                      <div className="rounded-2xl bg-[#244B35] p-3.5 text-white">
                        <Icon size={25} />
                      </div>

                      <span className="text-4xl font-extrabold text-[#D48A43]/30">
                        {step.number}
                      </span>
                    </div>

                    <h3 className="mt-5 text-lg font-bold text-[#244B35]">
                      {step.title}
                    </h3>

                    <p className="mt-2 text-sm leading-7 text-gray-500">
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>

          </div>
        </section>

        {/* Call to Action */}
        <section className="px-5 pb-16 md:px-10 md:pb-20">
          <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-[#244B35] px-6 py-12 text-center text-white shadow-xl md:px-12 md:py-16">

            <div className="mx-auto inline-flex rounded-2xl bg-white/10 p-3">
              <Truck size={29} className="text-[#E8C08D]" />
            </div>

            <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-extrabold leading-tight md:text-4xl">
              Ready to Make Your Store Smarter?
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-green-100">
              Experience a more organized way to manage everyday
              retail operations and customer shopping.
            </p>

            <Link
              to="/register"
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#D48A43] px-6 py-3.5 font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#BD783A]"
            >
              Get Started Today
              <ArrowRight size={18} />
            </Link>

          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-[#E7E4D9] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-7 sm:flex-row md:px-10">

          <Link to="/" className="flex items-center gap-2">
            <Store size={20} className="text-[#244B35]" />

            <span className="font-extrabold text-[#244B35]">
              Sari<span className="text-[#D48A43]">Smart</span>
            </span>
          </Link>

          <p className="text-center text-xs text-gray-500">
            © {new Date().getFullYear()} SariSmart. All rights reserved.
          </p>

          <Link
            to="/login"
            className="text-xs font-semibold text-[#244B35] transition hover:text-[#D48A43]"
          >
            Store Login
          </Link>

        </div>
      </footer>

    </div>
  );
}
