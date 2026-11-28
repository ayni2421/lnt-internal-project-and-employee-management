import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ShieldPlus, UserPlus } from "lucide-react";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const getCurrentRole = () => {
  try {
    return JSON.parse(localStorage.getItem("authUser") || "null")?.role || "";
  } catch {
    return "";
  }
};

const Register = () => {
  const currentRole = getCurrentRole();
  // Managers may only create Employee/Intern accounts; the API enforces this too.
  const roleOptions =
    currentRole === "Manager"
      ? ["Intern", "Employee"]
      : ["Intern", "Employee", "Manager", "Admin"];

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "Employee",
  });
  const [status, setStatus] = useState({
    loading: false,
    error: "",
    success: "",
  });

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ loading: true, error: "", success: "" });

    try {
      const token = localStorage.getItem("authToken");

      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to create user right now.");
      }

      setFormData({
        name: "",
        email: "",
        password: "",
        role: "Employee",
      });
      setStatus({
        loading: false,
        error: "",
        success: `${data.user.name} was registered successfully as ${data.user.role}.`,
      });
    } catch (error) {
      setStatus({
        loading: false,
        error: error.message,
        success: "",
      });
    }
  };

  return (
    <div className="min-h-screen bg-login-shell px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl overflow-hidden rounded-[2rem] border border-white/70 bg-white/85 shadow-panel backdrop-blur">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
          <section className="bg-lnt-ink px-8 py-10 text-white sm:px-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-400/10 px-4 py-2 text-sm font-semibold tracking-wide text-cyan-100">
              <ShieldPlus size={18} />
              Admin Registration
            </span>
            <h1 className="mt-6 text-3xl font-bold leading-tight">
              Create employee accounts with the right level of access.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-slate-300">
              This registration screen is reserved for admins. Use it to add
              new staff and assign their starting role in the system.
            </p>

            <div className="mt-10 space-y-4 text-sm">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <p className="font-semibold text-white">Who can use this page</p>
                <p className="mt-2 text-slate-300">
                  Only logged-in admins can access this page or submit the form.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <p className="font-semibold text-white">Available roles</p>
                <p className="mt-2 text-slate-300">
                  New users can be created as Admin, Manager,  Intern or employ.
                </p>
              </div>
            </div>
          </section>

          <section className="px-6 py-10 sm:px-10">
            <div className="mb-8 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
                  Employee Setup
                </p>
                <h2 className="mt-2 text-3xl font-bold text-slate-900">
                  Register user
                </h2>
              </div>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
              >
                <ArrowLeft size={16} />
                Dashboard
              </Link>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Full name
                </span>
                <input
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-lnt-sky focus:bg-white focus:ring-4 focus:ring-cyan-100"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Employee name"
                  required
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Email address
                </span>
                <input
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-lnt-sky focus:bg-white focus:ring-4 focus:ring-cyan-100"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="employee@company.com"
                  required
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Temporary password
                </span>
                <input
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-lnt-sky focus:bg-white focus:ring-4 focus:ring-cyan-100"
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a password"
                  required
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700">
                  Role
                </span>
                <select
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-lnt-sky focus:bg-white focus:ring-4 focus:ring-cyan-100"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                >
                  {roleOptions.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </label>

              {status.error ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {status.error}
                </div>
              ) : null}

              {status.success ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  {status.success}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={status.loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-lnt-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-lnt-ocean disabled:cursor-not-allowed disabled:opacity-70"
              >
                {status.loading ? "Creating account..." : "Create employee"}
                <UserPlus size={18} />
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Register;