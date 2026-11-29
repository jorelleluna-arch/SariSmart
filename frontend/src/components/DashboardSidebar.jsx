
import { NavLink, useNavigate } from "react-router-dom";

import {
  Store,
  LayoutDashboard,
  Package,
  Boxes,
  ClipboardList,
  ChartNoAxesCombined,
  Users,
  LogOut,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function DashboardSidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();


const navigation = [
  {
    name: "Dashboard",
    icon: LayoutDashboard,
    path: "/dashboard",
    active: true,
  },
  {
    name: "Products",
    icon: Package,
    path: "/dashboard/products",
    active: true,
  },
  {
    name: "Inventory",
    icon: Boxes,
    path: "/dashboard/inventory",
    active: true,
  },
  {
    name: "Orders",
    icon: ClipboardList,
    path: "/dashboard/orders",
    active: true,
  },
  {
    name: "Sales Reports",
    icon: ChartNoAxesCombined,
    path: "/dashboard/reports",
    active: true,
  },
];

if (user?.role === "owner") {
  navigation.push({
    name: "Staff Management",
    icon: Users,
    path: "/dashboard/staff",
    active: true,
  });
}


  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-[#E7E4D9] bg-white md:sticky md:top-0 md:h-screen md:w-64 md:border-b-0 md:border-r">

      {/* Brand */}
      <div className="flex items-center gap-3 border-b border-[#E7E4D9] px-6 py-5">
        <div className="rounded-xl bg-[#244B35] p-2 text-white">
          <Store size={23} />
        </div>

        <div>
          <h1 className="text-xl font-extrabold text-[#244B35]">
            Sari<span className="text-[#D48A43]">Smart</span>
          </h1>

          <p className="text-xs text-gray-400">
            Store Management
          </p>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 px-4 py-5">

        <p className="mb-3 px-3 text-xs font-bold uppercase tracking-wider text-gray-400">
          Main Menu
        </p>

        <nav className="space-y-1">

          {navigation.map((item) => {
            const Icon = item.icon;

            return item.active ? (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.path === "/dashboard"}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                    isActive
                      ? "bg-[#E8EFE8] text-[#244B35]"
                      : "text-gray-500 hover:bg-gray-50"
                  }`
                }
              >
                <Icon size={19} />
                {item.name}
              </NavLink>
            ) : (
              <div
                key={item.name}
                className="flex items-center justify-between rounded-xl px-3 py-3 text-sm text-gray-400"
                title="This module will be implemented in an upcoming phase."
              >
                <span className="flex items-center gap-3">
                  <Icon size={19} />
                  {item.name}
                </span>

                <span className="text-[9px] uppercase tracking-wide">
                  Soon
                </span>
              </div>
            );
          })}

        </nav>
      </div>

      {/* Account */}
      <div className="border-t border-[#E7E4D9] p-4">

        <div className="mb-4 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8EFE8] font-bold text-[#244B35]">
            {user?.full_name?.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-[#24372D]">
              {user?.full_name}
            </p>

            <p className="text-xs uppercase text-gray-400">
              {user?.role}
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
        >
          <LogOut size={19} />
          Log Out
        </button>

      </div>

    </aside>
  );
}
