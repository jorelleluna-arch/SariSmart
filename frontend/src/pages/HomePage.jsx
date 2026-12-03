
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
  ShoppingCart,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function HomePage() {
  const { user, loading } = useAuth();

  // Preserve existing authentication redirects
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
        "Manage products, monitor stock levels, and keep your inventory organized.",
      color: "green",
    },
    {
      icon: ShoppingBasket,
      title: "Easy Ordering",
      description:
        "Give customers a convenient way to browse products and place orders online.",
      color: "orange",
    },
    {
      icon: ChartNoAxesCombined,
      title: "Sales Insights",
      description:
        "Review daily sales, track popular products, and understand store performance.",
      color: "green",
    },
  ];

  const steps = [
    {
      number: "01",
      icon: Boxes,
      title: "Organize",
      description:
        "Add products, set prices, manage variants, and monitor stock.",
    },
    {
      number: "02",
      icon: ShoppingBasket,
      title: "Manage Orders",
      description:
        "Receive customer orders and track their fulfillment.",
    },
    {
      number: "03",
      icon: ChartNoAxesCombined,
      title: "Track Progress",
      description:
        "Review reports and understand your store's performance.",
    },
  ];

  return (
    <div className="min-h-screen overflow-hidden bg-[#FAF9F4] text-[#24372D]">

      {/* Homepage Animations */}
      <style>{`
        @keyframes homeFadeUp {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes homeFloat {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-6px);
          }
        }

        @keyframes homeHeroPhotoFade {
          from {
            opacity: 0;
            transform: scale(1.035);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .home-hero-photo {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(
              90deg,
              rgba(250, 249, 244, 0.80) 0%,
              rgba(250, 249, 244, 0.64) 48%,
              rgba(250, 249, 244, 0.70) 100%
            ),
            linear-gradient(
              0deg,
              #FAF9F4 0%,
              rgba(250, 249, 244, 0.02) 34%
            ),
            url('/sarismart-background.webp');
          background-size: cover;
          background-position: center 52%;
          opacity: 0;
          animation: homeHeroPhotoFade 1.25s ease-out 100ms forwards;
          will-change: opacity, transform;
        }

        .home-fade {
          animation: homeFadeUp 550ms ease-out both;
        }

        .home-float {
          animation: homeFloat 4s ease-in-out infinite;
        }

        .home-card {
          animation: homeFadeUp 500ms ease-out both;
        }

        @media (prefers-reduced-motion: reduce) {
          .home-fade,
          .home-float,
          .home-card {
            animation: none !important;
          }

          .home-hero-photo {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>

      {/* NAVIGATION */}
      <header className="sticky top-0 z-40 border-b border-[#E7E4D9] bg-[#FAF9F4]/95 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">

          {/* Brand */}
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <img
              src="/real-icon.png"
              alt="SariSmart"
              className="h-10 w-10 rounded-xl object-contain transition-transform duration-200 hover:rotate-3 hover:scale-105"
            />

            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#244B35] sm:text-xl">
                Sari<span className="text-[#D48A43]">Smart</span>
              </h1>

              <p className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">
                Your Neighborhood Store
              </p>
            </div>
          </Link>

          {/* Navigation Actions */}
          <div className="flex items-center gap-2 sm:gap-5">
            <Link
              to="/login"
              className="rounded-lg px-3 py-2 text-xs font-bold text-[#244B35] transition hover:bg-[#E8EFE8] hover:text-[#D48A43] sm:text-sm"
            >
              Log In
            </Link>

            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#244B35] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#193A28] hover:shadow-md active:scale-95 sm:px-5 sm:text-sm"
            >
              Get Started
              <ArrowRight size={15} />
            </Link>
          </div>

        </nav>
      </header>

      <main>

        {/* HERO SECTION */}
        <section className="home-hero relative isolate overflow-hidden">
          {/* Soft neighborhood-store photo behind the hero content */}
          <div className="home-hero-photo" aria-hidden="true" />

          <div className="relative z-10 mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6 sm:pb-14 sm:pt-12 lg:px-10 lg:pt-16">

          {/* Subtle Decorative Shapes */}
          <div className="pointer-events-none absolute -right-20 top-10 h-64 w-64 rounded-full bg-[#D48A43]/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-0 h-64 w-64 rounded-full bg-[#244B35]/10 blur-3xl" />

          <div className="relative grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">

            {/* Hero Content */}
            <div className="home-fade">

              <div className="inline-flex items-center gap-2 rounded-full border border-[#244B35]/10 bg-[#E8EFE8] px-3.5 py-2 text-[10px] font-bold text-[#244B35] sm:text-xs">
                <Sparkles size={14} className="text-[#D48A43]" />
                A smarter way to run your store
              </div>

              <h2 className="mt-5 max-w-xl text-4xl font-extrabold leading-[1.12] tracking-tight text-[#244B35] sm:text-5xl lg:text-6xl">
                Your Store,
                <span className="mt-1 block text-[#D48A43]">
                  Made Smarter.
                </span>
              </h2>

              <p className="mt-5 max-w-lg text-sm leading-7 text-gray-600 sm:text-base sm:leading-8">
                Simplify everyday store operations with SariSmart.
                Manage inventory, process customer orders, and keep
                your neighborhood store organized.
              </p>

              {/* Buttons */}
              <div className="mt-7 flex flex-wrap gap-3">

                <Link
                  to="/register"
                  className="group inline-flex items-center gap-2 rounded-xl bg-[#244B35] px-5 py-3 text-sm font-bold text-white shadow-md transition-all duration-200 hover:-translate-y-1 hover:bg-[#193A28] hover:shadow-lg active:scale-95"
                >
                  Get Started
                  <ArrowRight
                    size={17}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </Link>

                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#244B35]/20 bg-white px-5 py-3 text-sm font-bold text-[#244B35] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#E8EFE8] active:scale-95"
                >
                  Log In
                </Link>

              </div>

              {/* Quick Benefits */}
              <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3">

                {["Organized Inventory", "Easy Ordering"].map((item) => (
                  <span
                    key={item}
                    className="flex items-center gap-2 text-[10px] font-semibold text-gray-500 sm:text-xs"
                  >
                    <CheckCircle2
                      size={15}
                      className="text-[#244B35]"
                    />
                    {item}
                  </span>
                ))}

              </div>

            </div>

            {/* SIMPLE STOREFRONT PREVIEW */}
            <div className="home-fade relative mx-auto w-full max-w-md lg:pl-4">

              <div className="home-float relative rounded-[28px] border border-[#244B35]/10 bg-[#E8EFE8] p-3 shadow-sm sm:p-5">

                {/* Preview Card */}
                <div className="rounded-2xl border border-[#E7E4D9] bg-white p-4 shadow-lg sm:p-5">

                  {/* Preview Header */}
                  <div className="flex items-center justify-between border-b border-gray-100 pb-4">

                    <div className="flex items-center gap-2.5">
                      <img
                        src="/real-icon.png"
                        alt=""
                        className="h-10 w-10 rounded-xl object-contain"
                      />

                      <div>
                        <p className="text-sm font-extrabold text-[#244B35]">
                          SariSmart
                        </p>
                        <p className="text-[9px] text-gray-400">
                          Store Overview
                        </p>
                      </div>
                    </div>

                    <span className="rounded-full bg-[#E8EFE8] px-3 py-1.5 text-[9px] font-bold text-[#244B35]">
                      SMART & SIMPLE
                    </span>

                  </div>

                  {/* Preview Message */}
                  <div className="mt-5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#D48A43]">
                      Everything in one place
                    </p>

                    <h3 className="mt-1 text-xl font-extrabold text-[#244B35] sm:text-2xl">
                      A little more organized. ♡
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-gray-500">
                      Your store essentials, simplified.
                    </p>
                  </div>

                  {/* Feature Tiles */}
                  <div className="mt-5 grid grid-cols-2 gap-3">

                    <div className="rounded-2xl bg-[#F4F6F1] p-3.5 transition duration-300 hover:-translate-y-1">
                      <div className="inline-flex rounded-xl bg-[#244B35]/10 p-2 text-[#244B35]">
                        <Package size={20} />
                      </div>
                      <p className="mt-3 text-xs font-extrabold text-[#244B35]">
                        Products
                      </p>
                      <p className="mt-1 text-[10px] text-gray-500">
                        Organized catalog
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#FFF4E8] p-3.5 transition duration-300 hover:-translate-y-1">
                      <div className="inline-flex rounded-xl bg-[#D48A43]/15 p-2 text-[#B76D32]">
                        <Boxes size={20} />
                      </div>
                      <p className="mt-3 text-xs font-extrabold text-[#244B35]">
                        Inventory
                      </p>
                      <p className="mt-1 text-[10px] text-gray-500">
                        Stock monitoring
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#FFF4E8] p-3.5 transition duration-300 hover:-translate-y-1">
                      <div className="inline-flex rounded-xl bg-[#D48A43]/15 p-2 text-[#B76D32]">
                        <ClipboardList size={20} />
                      </div>
                      <p className="mt-3 text-xs font-extrabold text-[#244B35]">
                        Orders
                      </p>
                      <p className="mt-1 text-[10px] text-gray-500">
                        Order processing
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#F4F6F1] p-3.5 transition duration-300 hover:-translate-y-1">
                      <div className="inline-flex rounded-xl bg-[#244B35]/10 p-2 text-[#244B35]">
                        <ChartNoAxesCombined size={20} />
                      </div>
                      <p className="mt-3 text-xs font-extrabold text-[#244B35]">
                        Reports
                      </p>
                      <p className="mt-1 text-[10px] text-gray-500">
                        Sales insights
                      </p>
                    </div>

                  </div>

                  {/* Bottom Message */}
                  <div className="mt-4 flex items-center gap-3 rounded-xl bg-[#244B35] p-3.5 text-white">

                    <div className="rounded-lg bg-white/10 p-2">
                      <ShieldCheck
                        size={21}
                        className="text-[#E8C08D]"
                      />
                    </div>

                    <div>
                      <p className="text-xs font-bold">
                        Organized Store Operations
                      </p>
                      <p className="mt-0.5 text-[10px] text-green-100">
                        Manage your store with confidence.
                      </p>
                    </div>

                  </div>

                </div>
              </div>

              {/* Decorative Floating Badge */}
              <div className="absolute -right-2 -top-3 flex items-center gap-2 rounded-xl border border-[#E7E4D9] bg-white px-3 py-2 shadow-md sm:-right-4 sm:top-4">
                <ShoppingCart size={16} className="text-[#D48A43]" />
                <span className="text-[10px] font-bold text-[#244B35]">
                  Shop with ease ♡
                </span>
              </div>

            </div>

          </div>
          </div>
        </section>

        {/* FEATURES SECTION */}
        <section className="border-t border-[#E7E4D9] bg-white py-12 sm:py-16">

          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">

            <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">

              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#D48A43]">
                  What SariSmart offers
                </p>

                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#244B35] sm:text-3xl">
                  Everything Your Store Needs
                </h2>
              </div>

              <p className="max-w-sm text-xs leading-6 text-gray-500">
                Simple digital tools designed for more organized
                neighborhood retail operations.
              </p>

            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

              {features.map((feature, index) => {
                const Icon = feature.icon;

                return (
                  <article
                    key={feature.title}
                    style={{
                      animationDelay: `${index * 100}ms`,
                    }}
                    className="home-card group rounded-2xl border border-[#E7E4D9] bg-[#FAF9F4] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#244B35]/20 hover:bg-white hover:shadow-lg sm:p-6"
                  >

                    <div
                      className={`inline-flex rounded-xl p-3 transition-transform duration-300 group-hover:rotate-3 group-hover:scale-105 ${
                        feature.color === "orange"
                          ? "bg-[#FFF0DE] text-[#B76D32]"
                          : "bg-[#E8EFE8] text-[#244B35]"
                      }`}
                    >
                      <Icon size={23} />
                    </div>

                    <h3 className="mt-4 text-base font-extrabold text-[#244B35]">
                      {feature.title}
                    </h3>

                    <p className="mt-2 text-xs leading-6 text-gray-500">
                      {feature.description}
                    </p>

                    <div className="mt-4 h-1 w-8 rounded-full bg-[#D48A43] transition-all duration-300 group-hover:w-14" />

                  </article>
                );
              })}

            </div>

          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-10">

          <div className="mb-8 text-center">

            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#D48A43]">
              Simple and convenient
            </p>

            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#244B35] sm:text-3xl">
              How SariSmart Works
            </h2>

            <p className="mt-2 text-xs text-gray-500 sm:text-sm">
              Three simple steps to a more organized store.
            </p>

          </div>

          <div className="grid gap-4 md:grid-cols-3">

            {steps.map((step, index) => {
              const Icon = step.icon;

              return (
                <article
                  key={step.number}
                  style={{
                    animationDelay: `${index * 100}ms`,
                  }}
                  className="home-card rounded-2xl border border-[#E7E4D9] bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-md sm:p-6"
                >

                  <div className="flex items-center justify-between">

                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8EFE8] text-[#244B35] transition-transform duration-300 hover:rotate-3">
                      <Icon size={22} />
                    </div>

                    <span className="text-3xl font-extrabold text-[#D48A43]/30">
                      {step.number}
                    </span>

                  </div>

                  <h3 className="mt-4 text-base font-extrabold text-[#244B35]">
                    {step.title}
                  </h3>

                  <p className="mt-2 text-xs leading-6 text-gray-500">
                    {step.description}
                  </p>

                </article>
              );
            })}

          </div>

        </section>

        {/* CALL TO ACTION */}
        <section className="px-4 pb-12 sm:px-6 sm:pb-16 lg:px-10">

          <div className="home-fade relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-[#244B35] px-6 py-9 text-center text-white shadow-lg sm:px-10 sm:py-11">

            <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full border-[25px] border-white/5" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 h-52 w-52 rounded-full bg-white/5" />

            <div className="relative z-10">

              <div className="mx-auto inline-flex rounded-xl bg-white/10 p-3">
                <Truck size={25} className="text-[#E8C08D]" />
              </div>

              <h2 className="mx-auto mt-4 max-w-2xl text-2xl font-extrabold leading-tight sm:text-3xl">
                Ready to Make Your Store Smarter?
              </h2>

              <p className="mx-auto mt-2 max-w-lg text-xs leading-6 text-green-100 sm:text-sm">
                Discover a more convenient way to manage everyday
                neighborhood retail operations.
              </p>

              <Link
                to="/register"
                className="group mt-6 inline-flex items-center gap-2 rounded-xl bg-[#D48A43] px-5 py-3 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:bg-[#BD783A] hover:shadow-lg active:scale-95"
              >
                Get Started Today
                <ArrowRight
                  size={17}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </Link>

            </div>

          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="border-t border-[#E7E4D9] bg-white">

        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6 lg:px-10">

          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/real-icon.png"
              alt="SariSmart"
              className="h-8 w-8 rounded-lg object-contain"
            />

            <span className="font-extrabold text-[#244B35]">
              Sari<span className="text-[#D48A43]">Smart</span>
            </span>
          </Link>

          <p className="text-center text-[10px] text-gray-500 sm:text-xs">
            © {new Date().getFullYear()} SariSmart. All rights reserved.
          </p>

          <Link
            to="/login"
            className="text-xs font-bold text-[#244B35] transition hover:text-[#D48A43]"
          >
            Store Login
          </Link>

        </div>

      </footer>

    </div>
  );
}
