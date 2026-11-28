import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LockKeyhole, ArrowRight } from "lucide-react";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const ChangePassword = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [status, setStatus] = useState({
    loading: false,
    error: "",
    success: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, error: "", success: "" });

    if (form.newPassword !== form.confirmPassword) {
      setStatus({ loading: false, error: "New passwords do not match", success: "" });
      return;
    }

    try {
      const token = localStorage.getItem("authToken");
      const res = await fetch(`${API_BASE_URL}/api/auth/change-password`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to change password");
      }

      if (data.token) {
        localStorage.setItem("authToken", data.token);
      }
      // Only replace the cached profile when the API returns one
      if (data.user) {
        localStorage.setItem("authUser", JSON.stringify(data.user));
      }
      setStatus({
        loading: false,
        error: "",
        success: "Password changed successfully. Redirecting...",
      });
      setTimeout(() => navigate("/dashboard"), 800);
    } catch (error) {
      setStatus({ loading: false, error: error.message, success: "" });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-black text-slate-900">Change Password</h1>
        <p className="mt-2 text-sm text-slate-500">
          For security, you must change your password before continuing.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Field
            label="Current password"
            name="currentPassword"
            value={form.currentPassword}
            onChange={handleChange}
          />
          <Field
            label="New password"
            name="newPassword"
            value={form.newPassword}
            onChange={handleChange}
          />
          <Field
            label="Confirm new password"
            name="confirmPassword"
            value={form.confirmPassword}
            onChange={handleChange}
          />

          {status.error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
              {status.error}
            </div>
          )}
          {status.success && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
              {status.success}
            </div>
          )}

          <button
            type="submit"
            disabled={status.loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-black text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            {status.loading ? "Saving..." : "Update Password"}
            <ArrowRight size={16} />
          </button>
        </form>
      </div>
    </div>
  );
};

const Field = ({ label, name, value, onChange }) => (
  <div>
    <label className="mb-2 block text-xs font-black uppercase tracking-widest text-slate-600">
      {label}
    </label>
    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
      <LockKeyhole size={16} className="text-slate-400" />
      <input
        type="password"
        name={name}
        value={value}
        onChange={onChange}
        required
        className="w-full bg-transparent text-sm outline-none text-slate-800"
      />
    </div>
  </div>
);

export default ChangePassword;
