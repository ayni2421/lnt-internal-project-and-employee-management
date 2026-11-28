import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  LockKeyhole,
  Mail,
} from "lucide-react";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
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
      // Real API call for all logins - no mock fallbacks
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Invalid credentials.");
      }

      localStorage.setItem("authToken", data.token);
      localStorage.setItem("authUser", JSON.stringify(data.user));

      setStatus({
        loading: false,
        error: "",
        success: `Welcome back, ${data.user.name}.`,
      });

      // ROLE BASED ROUTING - Use the unified dashboard route
      setTimeout(() => {
        navigate(data.user?.mustChangePassword ? "/change-password" : "/dashboard");
      }, 800);
    } catch (error) {
      setStatus({ loading: false, error: error.message, success: "" });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50 text-slate-900 overflow-hidden">
      {/* Enhanced Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-gradient-to-r from-cyan-400 to-blue-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-gradient-to-r from-indigo-400 to-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[32rem] h-[32rem] bg-gradient-to-r from-blue-300 to-indigo-300/10 rounded-full blur-3xl animate-pulse delay-500"></div>
        <div className="absolute top-20 left-20 w-64 h-64 bg-cyan-200/15 rounded-full blur-2xl animate-bounce"></div>
        <div className="absolute bottom-20 right-20 w-64 h-64 bg-indigo-200/15 rounded-full blur-2xl animate-bounce delay-1000"></div>
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-8">
        <div className="mx-auto flex w-full max-w-6xl overflow-hidden rounded-[3rem] bg-white/80 backdrop-blur-xl shadow-2xl border border-white/20">
          {/* Left Side: Enhanced Branding */}
          <section className="hidden w-1/2 flex-col justify-between bg-gradient-to-br from-indigo-600 via-blue-600 to-cyan-600 px-12 py-16 text-white lg:flex relative overflow-hidden">
            {/* Decorative Elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-2xl"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full blur-xl"></div>
            
            <div className="relative space-y-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                  <BriefcaseBusiness className="w-7 h-7 text-white" />
                </div>
                <span className="text-3xl font-black tracking-tight">
                  LNT <span className="text-cyan-200">Enterprise</span>
                </span>
              </div>
              <h1 className="text-5xl font-black leading-tight">
                Streamline Your
                <span className="block text-cyan-200">Project Management</span>
              </h1>
              <p className="text-slate-100 text-lg leading-relaxed">
                Access powerful tools for task tracking, team collaboration, and project oversight - all in one unified platform.
              </p>
              
              {/* Feature Highlights */}
              <div className="space-y-4">
                <div className="flex items-center gap-3 rounded-2xl bg-white/10 backdrop-blur-lg p-4 border border-white/20 hover:bg-white/15 transition-all">
                  <BadgeCheck size={20} className="text-cyan-200" />
                  <div>
                    <p className="font-bold text-white">Advanced Task Management</p>
                    <p className="text-slate-200 text-sm">Kanban boards, real-time updates</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-2xl bg-white/10 backdrop-blur-lg p-4 border border-white/20 hover:bg-white/15 transition-all">
                  <BriefcaseBusiness size={20} className="text-cyan-200" />
                  <div>
                    <p className="font-bold text-white">Project Oversight</p>
                    <p className="text-slate-200 text-sm">Track progress, deadlines, teams</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Right Side: Enhanced Form */}
          <section className="flex w-full items-center justify-center px-12 py-16 lg:w-1/2 bg-gradient-to-br from-white to-slate-50">
            <div className="w-full max-w-md">
              <div className="text-center mb-8">
                <h2 className="text-4xl font-black text-slate-900 mb-3">
                  Welcome Back
                </h2>
                <p className="text-slate-600 text-lg font-medium">
                  Enter your credentials to access your workspace
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-slate-700 uppercase tracking-wide">
                    Email Address
                  </label>
                  <div className="group relative">
                    <div className="flex items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white px-5 py-4 focus-within:border-indigo-500 focus-within:bg-slate-50 transition-all shadow-sm hover:shadow-md">
                      <Mail size={20} className="text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                      <input
                        className="w-full bg-transparent text-base outline-none text-slate-900 placeholder-slate-400 font-medium"
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="your.email@company.com"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-slate-700 uppercase tracking-wide">
                    Password
                  </label>
                  <div className="group relative">
                    <div className="flex items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white px-5 py-4 focus-within:border-indigo-500 focus-within:bg-slate-50 transition-all shadow-sm hover:shadow-md">
                      <LockKeyhole size={20} className="text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
                      <input
                        className="w-full bg-transparent text-base outline-none text-slate-900 placeholder-slate-400 font-medium"
                        type="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="Enter your secure password"
                        required
                      />
                    </div>
                  </div>
                </div>

                {status.error && (
                  <div className="p-4 bg-red-50 border-2 border-red-200 text-red-600 rounded-2xl text-sm font-bold flex items-center gap-2">
                    <span>⚠️</span> {status.error}
                  </div>
                )}

                {status.success && (
                  <div className="p-4 bg-green-50 border-2 border-green-200 text-green-600 rounded-2xl text-sm font-bold flex items-center gap-2">
                    <span>✅</span> {status.success}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={status.loading}
                  className="w-full flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 px-6 py-4 text-lg font-bold text-white transition-all disabled:opacity-50 shadow-xl hover:shadow-2xl hover:shadow-indigo-600/25 transform hover:-translate-y-0.5"
                >
                  {status.loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In to Workspace
                      <ArrowRight size={20} />
                    </>
                  )}
                </button>
                
                <div className="text-center pt-4">
                  <Link
                    to="/reset-password"
                    className="text-indigo-600 hover:text-indigo-700 font-medium text-sm transition-colors hover:underline"
                  >
                    Forgot your password? Reset it here
                  </Link>
                </div>
              </form>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Login;
