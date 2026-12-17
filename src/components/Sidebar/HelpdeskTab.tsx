import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Headset, ChevronDown, Wrench, Monitor, Plus, Ticket } from "lucide-react";
import { getUser } from "@/features/auth-login/services/authStorage";

export default function HelpdeskTab() {
  const location = useLocation();
  const isActive = location.pathname.includes("/helpdesk");
  const [isOpen, setIsOpen] = useState(isActive);

  const user = getUser();
  const role = user?.role || "";

  const renderNavLink = (to: string, label: string, Icon: React.ElementType) => (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center justify-between pl-12 pr-4 py-2 text-sm transition-colors ${
          isActive
            ? "text-blue-700 dark:text-blue-400 font-medium"
            : "text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200"
        }`
      }
    >
      {({ isActive }) => (
        <>
          <div className="flex items-center gap-3">
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </div>

          {isActive && <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />}
        </>
      )}
    </NavLink>
  );

  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className={`flex items-center justify-between px-4 py-2.5 text-sm font-medium transition-colors border-l-2 w-full ${
          isActive
            ? "border-blue-700 text-blue-700 dark:text-blue-400 dark:border-blue-500"
            : "border-transparent text-gray-600 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800/50"
        }`}
      >
        <div className="flex items-center gap-3">
          <Headset className="h-5 w-5" />
          <span>Helpdesk</span>
        </div>

        <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="flex flex-col bg-gray-50/50 dark:bg-slate-800/30 py-1">
          {role === "super-admin" ? (
            <>
              {renderNavLink("/helpdesk/tik", "Helpdesk TIK", Monitor)}
              {renderNavLink("/helpdesk/sarpras", "Helpdesk Sarpras", Wrench)}
            </>
          ) : (
            renderNavLink("/helpdesk", "Helpdesk", Ticket)
          )}

          {renderNavLink("/helpdesk/create", "Buat Tiket", Plus)}
        </div>
      )}
    </div>
  );
}
