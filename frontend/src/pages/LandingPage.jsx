import { Link } from "react-router-dom";
import { useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  ShieldCheck,
  Users,
  FolderKanban,
  Menu,
  X,
} from "lucide-react";


const LandingPage = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50 text-slate-900 overflow-x-hidden">
      {/* Enhanced Animated Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-gradient-to-r from-indigo-400 to-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-gradient-to-r from-cyan-400 to-indigo-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[32rem] h-[32rem] bg-gradient-to-r from-blue-300 to-cyan-300/8 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      {/* Enhanced Navbar */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-200/50 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center space-x-4">
              <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 p-3 shadow-2xl hover:shadow-indigo-600/25 transition-all">
                <BriefcaseBusiness className="w-7 h-7 text-white" />
              </div>
              <div>
                <span className="text-2xl font-black tracking-tight">
                  LNT <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-cyan-600">Enterprise</span>
                </span>
                <p className="text-xs text-slate-500 font-medium mt-1">Management Platform</p>
              </div>
            </div>

            <div className="hidden md:flex items-center space-x-8">
              <Link to="/login" className="text-slate-600 hover:text-indigo-600 font-medium transition-colors hover:underline">
                Login
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-3 rounded-xl text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition-all"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>

          {/* Mobile Menu */}
          {isMenuOpen && (
            <div className="md:hidden absolute top-20 left-0 right-0 bg-white/95 backdrop-blur-xl border-t border-slate-200 shadow-2xl">
              <div className="px-6 py-6">
                <Link
                  to="/login"
                  className="block w-full text-center bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-semibold px-6 py-3 rounded-xl transition-all"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Access Portal
                </Link>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Enhanced Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          <div className="space-y-8">
            <div className="space-y-4">
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight text-slate-900 leading-tight">
                Transform Your
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-cyan-600">
                  Business Operations
                </span>
              </h1>
              <p className="text-xl text-slate-600 max-w-2xl leading-relaxed font-medium">
                Experience the future of enterprise management with LNT's cutting-edge platform. Streamline workflows, enhance collaboration, and drive productivity with intelligent automation.
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-3 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-black px-8 py-4 rounded-2xl text-lg transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-indigo-600/25 transform hover:-translate-y-1"
              >
                Access Portal <ArrowRight className="w-5 h-5" />
              </Link>
              <div className="flex items-center justify-center gap-2 px-6 py-4 bg-white/80 backdrop-blur-sm rounded-2xl border border-slate-200">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-bold text-green-600">System Online</span>
              </div>
            </div>

            {/* Key Features */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8">
              <div className="text-center">
                <div className="text-3xl font-black text-indigo-600 mb-1">10K+</div>
                <div className="text-sm text-slate-600 font-medium">Active Users</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-black text-cyan-600 mb-1">99.9%</div>
                <div className="text-sm text-slate-600 font-medium">Uptime</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-black text-blue-600 mb-1">24/7</div>
                <div className="text-sm text-slate-600 font-medium">Support</div>
              </div>
            </div>
          </div>

          <div className="relative">
            {/* Enhanced Platform Card */}
            <div className="rounded-3xl bg-gradient-to-br from-white to-slate-50 p-8 shadow-2xl border border-slate-200/50 relative overflow-hidden">
              {/* Decorative Elements */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-100 to-transparent rounded-full blur-2xl opacity-60"></div>
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-br from-cyan-100 to-transparent rounded-full blur-xl opacity-40"></div>
              
              <div className="relative z-10 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-black text-slate-900">Platform Capabilities</h3>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-lg shadow-green-500/50"></div>
                    <span className="text-xs font-bold text-green-600">LIVE</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <EnhancedCapability
                    icon={<Users className="w-6 h-6 text-indigo-600" />}
                    title="Advanced User Management"
                    description="Comprehensive role-based access control with automated onboarding and enterprise-grade security protocols."
                    color="indigo"
                  />
                  <EnhancedCapability
                    icon={<FolderKanban className="w-6 h-6 text-cyan-600" />}
                    title="Strategic Project Planning"
                    description="End-to-end project lifecycle management with intelligent resource allocation and real-time milestone tracking."
                    color="cyan"
                  />
                  <EnhancedCapability
                    icon={<ShieldCheck className="w-6 h-6 text-blue-600" />}
                    title="Enterprise Security"
                    description="Bank-level encryption, compliance frameworks, and advanced threat protection for complete data security."
                    color="blue"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Enhanced Footer */}
      <footer className="relative z-10 border-t border-slate-200/50 bg-gradient-to-br from-slate-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex items-center space-x-4">
              <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 p-3 shadow-lg">
                <BriefcaseBusiness className="w-6 h-6 text-white" />
              </div>
              <div>
                <span className="text-xl font-black text-slate-900">
                  LNT Enterprise
                </span>
                <p className="text-sm text-slate-600 font-medium">Management Solutions</p>
              </div>
            </div>
            <div className="flex flex-col md:flex-row items-center gap-6 text-sm">
              <span className="flex items-center gap-2 font-medium text-slate-600">
                <ShieldCheck className="w-5 h-5 text-green-500" />
                Enterprise Security
              </span>
              <span className="flex items-center gap-2 font-medium text-slate-600">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                System Status: Operational
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

const EnhancedCapability = ({ icon, title, description, color }) => {
  const colorClasses = {
    indigo: 'from-indigo-50 to-indigo-100 border-indigo-200',
    cyan: 'from-cyan-50 to-cyan-100 border-cyan-200',
    blue: 'from-blue-50 to-blue-100 border-blue-200'
  };

  return (
    <div className={`flex items-start gap-4 p-4 rounded-2xl bg-gradient-to-br ${colorClasses[color]} border hover:shadow-lg transition-all duration-300 group`}>
      <div className="flex-shrink-0 p-2 bg-white rounded-xl shadow-sm group-hover:shadow-md transition-shadow">
        {icon}
      </div>
      <div className="flex-1">
        <h4 className="font-black text-slate-900 text-base mb-2">{title}</h4>
        <p className="text-slate-600 text-sm leading-relaxed">{description}</p>
      </div>
    </div>
  );
};

export default LandingPage;
