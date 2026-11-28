import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  User,
  CheckSquare,
  FolderOpen,
  LogOut,
  Bell,
  Check,
  Menu,
  X,
  ShieldAlert,
} from "lucide-react";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      const userData = JSON.parse(localStorage.getItem("authUser") || "null");
      setUser(userData);
    } catch (error) {
      console.error("Error parsing user data:", error);
      setUser(null);
    }
  }, []);

  // Auto-fetch notifications on mount so the badge shows immediately
  useEffect(() => {
    fetchNotifications();
    // Refresh every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem("authToken");
      const res = await fetch(`${API_BASE_URL}/api/notifications/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (Array.isArray(data)) setNotifications(data);
      else setNotifications([]);
    } catch (e) {
      setNotifications([]);
    }
  };

  const markNotificationRead = async (id) => {
    try {
      const token = localStorage.getItem("authToken");
      await fetch(`${API_BASE_URL}/api/notifications/${id}/read`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)),
      );
    } catch (e) {
      // ignore
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const navItems = [
    {
      to: "/dashboard",
      label: "Dashboard",
      icon: <LayoutDashboard size={18} />,
    },
    { to: "/tasks", label: "Task Board", icon: <CheckSquare size={18} /> },
    { to: "/projects", label: "Projects", icon: <FolderOpen size={18} /> },
    { to: "/profile", label: "My Profile", icon: <User size={18} /> },
    ...(user?.role === "Admin" || user?.role === "Manager"
      ? [{ to: "/users", label: "User List", icon: <Users size={18} /> }]
      : []),
    ...(user?.role === "Admin"
      ? [
          {
            to: "/register",
            label: "Register User",
            icon: <UserPlus size={18} />,
          },
          {
            to: "/audit-log",
            label: "Audit Log",
            icon: <ShieldAlert size={18} />,
          },
        ]
      : []),
  ];

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="fixed top-4 left-4 z-50 lg:hidden bg-white p-2 rounded-lg shadow-md border border-slate-200"
      >
        {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed left-0 top-0 h-screen w-64 lg:w-60 xl:w-64 flex flex-col border-r border-slate-200 bg-white px-4 py-6 shadow-sm z-40 transform transition-transform duration-300 ease-in-out ${
        isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>
      <div className="mb-8 px-2">
        <span className="text-xl font-black tracking-tight text-slate-900">
          LNT <span className="text-cyan-600">Workspace</span>
        </span>
        {user?.name && (
          <div className="mt-2 rounded-lg bg-slate-50 p-2">
            <p className="text-xs font-bold text-slate-700 truncate">
              {user.name}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
              {user.role}
            </p>
          </div>
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        <button
          type="button"
          onClick={async () => {
            const next = !showNotifications;
            setShowNotifications(next);
            if (next) await fetchNotifications();
          }}
          className="relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all"
        >
          <span className="text-slate-400">
            <Bell size={18} />
          </span>
          Notifications
          {unreadCount > 0 && (
            <span className="ml-auto inline-flex min-w-[20px] justify-center rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-black text-white">
              {unreadCount}
            </span>
          )}
        </button>

        {showNotifications && (
          <div className="mb-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
            {notifications.length === 0 ? (
              <p className="px-2 py-3 text-xs font-semibold text-slate-500">
                No notifications
              </p>
            ) : (
              <div className="max-h-64 overflow-y-auto">
                {notifications.slice(0, 20).map((n) => (
                  <div
                    key={n._id}
                    className={`rounded-lg px-2 py-2 text-xs ${
                      n.isRead ? "text-slate-500" : "text-slate-900 bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <p className="flex-1 font-semibold leading-snug">{n.message}</p>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => markNotificationRead(n._id)}
                          className="rounded-md p-1 text-slate-500 hover:bg-white"
                          title="Mark as read"
                        >
                          <Check size={14} />
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                      {n.createdAt ? new Date(n.createdAt).toLocaleString() : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {navItems.map((item) => {
          const isActive = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? "bg-cyan-50 text-cyan-700 shadow-sm border border-cyan-100"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span className={isActive ? "text-cyan-600" : "text-slate-400"}>
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => {
            localStorage.removeItem("authUser");
            localStorage.removeItem("authToken");
            navigate("/login");
          }}
          className="mt-auto flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all"
        >
          <span className="text-slate-400">
            <LogOut size={18} />
          </span>
          Logout
        </button>
      </nav>
    </aside>
    </>
  );
};

export default Sidebar;
