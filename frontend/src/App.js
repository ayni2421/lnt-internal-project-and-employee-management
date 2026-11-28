import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

// Components
import Sidebar from "./components/Sidebar";

// Pages
import Login from "./pages/Login";
import Register from "./pages/Register";
import LandingPage from "./pages/LandingPage";
import Dashboard from "./pages/Dashboard";
import ManagerDashboard from "./pages/ManagerDashboard";
import EmployeeDashboard from "./pages/EmployeeDashboard";
import InternDashboard from "./pages/InternDashboard";
import ProjectsList from "./pages/ProjectsList";
import ProjectDetails from "./pages/ProjectDetails";
import UserList from "./pages/UserList";
import TaskBoard from "./pages/TaskBoard";
import TaskDetails from "./pages/TaskDetails";
import Profile from "./pages/Profile";
import PasswordReset from "./pages/PasswordReset";
import ChangePassword from "./pages/ChangePassword";
import AuditLog from "./pages/AuditLog";

// --- HELPERS ---
const getStoredUser = () => {
  try {
    const stored = localStorage.getItem("authUser");
    if (!stored) return null;
    return JSON.parse(stored);
  } catch (error) {
    return null;
  }
};

// --- AUTH GUARDS ---
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("authToken");
  const user = getStoredUser();
  if (!token || !user) return <Navigate to="/login" replace />;
  return children;
};

const AdminRoute = ({ children }) => {
  const user = getStoredUser();
  const role = user?.role?.toLowerCase().trim();
  if (role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
};

const ManagerRoute = ({ children }) => {
  const user = getStoredUser();
  const role = user?.role?.toLowerCase().trim();
  if (role !== "manager" && role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

const EmployeeRoute = ({ children }) => {
  const user = getStoredUser();
  const role = user?.role?.toLowerCase().trim();
  if (role !== "employee" && role !== "manager" && role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

const InternRoute = ({ children }) => {
  const user = getStoredUser();
  const role = user?.role?.toLowerCase().trim();
  if (!role) return <Navigate to="/dashboard" replace />;
  return children;
};

// --- LAYOUT WRAPPER (Static Sidebar Logic) ---
const Layout = ({ children }) => {
  const location = useLocation();
  const token = localStorage.getItem("authToken");
  const hideSidebar =
    location.pathname === "/" ||
    location.pathname === "/login" ||
    location.pathname === "/reset-password";

  return (
    <div className="flex min-h-screen bg-slate-50">
      {!hideSidebar && token && (
        <div className="w-64 lg:w-60 xl:w-64 fixed inset-y-0 left-0 z-50">
          <Sidebar />
        </div>
      )}
      <main className={`flex-1 ${!hideSidebar && token ? "lg:pl-60 xl:pl-64" : ""}`}>
        {children}
      </main>
    </div>
  );
};

// --- DASHBOARD ROUTER ---
const RoleBasedDashboard = () => {
  const user = getStoredUser();
  if (!user || !user.role) return <Navigate to="/login" replace />;
  const role = user.role.toLowerCase().trim();

  switch (role) {
    case "admin":
      return <Dashboard />;
    case "manager":
      return <ManagerDashboard />;
    case "employee":
      return <EmployeeDashboard />;
    case "intern":
      return <InternDashboard />;
    default:
      return <InternDashboard />;
  }
};

// --- MAIN APP ---
function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />

          <Route
            path="/register"
            element={
              <ManagerRoute>
                <Register />
              </ManagerRoute>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <RoleBasedDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/dashboard"
            element={
              <AdminRoute>
                <Dashboard />
              </AdminRoute>
            }
          />
          <Route
            path="/manager/dashboard"
            element={
              <ManagerRoute>
                <ManagerDashboard />
              </ManagerRoute>
            }
          />
          <Route
            path="/employee/dashboard"
            element={
              <EmployeeRoute>
                <EmployeeDashboard />
              </EmployeeRoute>
            }
          />
          <Route
            path="/intern/dashboard"
            element={
              <InternRoute>
                <InternDashboard />
              </InternRoute>
            }
          />

          <Route
            path="/users"
            element={
              <ManagerRoute>
                <UserList />
              </ManagerRoute>
            }
          />
          <Route
            path="/projects"
            element={
              <ProtectedRoute>
                <ProjectsList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects/:id"
            element={
              <ProtectedRoute>
                <ProjectDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tasks"
            element={
              <ProtectedRoute>
                <TaskBoard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tasks/:id"
            element={
              <ProtectedRoute>
                <TaskDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          <Route
            path="/change-password"
            element={
              <ProtectedRoute>
                <ChangePassword />
              </ProtectedRoute>
            }
          />

          <Route path="/reset-password" element={<PasswordReset />} />

          <Route
            path="/audit-log"
            element={
              <AdminRoute>
                <AuditLog />
              </AdminRoute>
            }
          />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
