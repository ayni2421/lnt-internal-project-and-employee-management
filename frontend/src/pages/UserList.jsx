import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Users, Search, UserPlus, Edit, KeyRound, Power } from "lucide-react";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const ROLE_STYLES = {
  Admin: "bg-purple-100 text-purple-700",
  Manager: "bg-blue-100 text-blue-700",
  Employee: "bg-green-100 text-green-700",
  Intern: "bg-emerald-100 text-emerald-700",
};

const UserList = () => {
  const [users, setUsers] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const currentUser = JSON.parse(localStorage.getItem("authUser") || "{}");
  const userRole = currentUser?.role || "";

  const handleResetPassword = async (userId) => {
    if (!window.confirm("Reset this user's password? The temporary password will be shown in the server logs.")) return;
    const token = localStorage.getItem("authToken");
    const res = await fetch(`${API_BASE_URL}/api/users/${userId}/reset-password`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) {
      alert(data.message || "Password reset successfully. Check the server logs for the temporary password.");
    } else {
      alert(data.message || "Failed to reset password");
    }
  };

  const handleEditUser = async (user) => {
    const name = window.prompt("Update name:", user.name);
    if (name === null) return;

    const email = window.prompt("Update email:", user.email);
    if (email === null) return;

    const payload = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
    };

    if (userRole === "Admin") {
      const role = window.prompt(
        "Update role (Admin, Manager, Employee, Intern):",
        user.role,
      );
      if (role === null) return;
      payload.role = role.trim();
    }

    const token = localStorage.getItem("authToken");
    const res = await fetch(`${API_BASE_URL}/api/users/${user._id}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (!data.success) {
      alert(data.message || "Failed to update user");
      return;
    }

    setUsers((prev) =>
      prev.map((u) =>
        u._id === user._id
          ? {
              ...u,
              name: payload.name || u.name,
              email: payload.email || u.email,
              role: payload.role || u.role,
            }
          : u,
      ),
    );
    setFiltered((prev) =>
      prev.map((u) =>
        u._id === user._id
          ? {
              ...u,
              name: payload.name || u.name,
              email: payload.email || u.email,
              role: payload.role || u.role,
            }
          : u,
      ),
    );
    alert("User updated successfully");
  };

  const handleToggleUserStatus = async (userId, currentStatus) => {
    const action = currentStatus ? "deactivate" : "activate";
    if (!window.confirm(`Are you sure you want to ${action} this user?`)) return;
    
    const token = localStorage.getItem("authToken");
    const res = await fetch(`${API_BASE_URL}/api/users/${userId}/toggle-status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) {
      setUsers((prev) => prev.map((u) => 
        u._id === userId ? { ...u, isActive: !currentStatus } : u
      ));
      setFiltered((prev) => prev.map((u) => 
        u._id === userId ? { ...u, isActive: !currentStatus } : u
      ));
      alert(`User ${action}d successfully`);
    } else {
      alert(data.message || `Failed to ${action} user`);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      navigate("/login");
      return;
    }

    fetch(`${API_BASE_URL}/api/users`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setUsers(data.users);
          setFiltered(data.users);
        } else {
          setError(data.message || "Failed to load users");
        }
      })
      .catch(() => setError("Could not connect to server"))
      .finally(() => setLoading(false));
  }, [navigate]);

  const handleSearch = (e) => {
    const val = e.target.value.toLowerCase();
    setSearch(val);
    setFiltered(
      users.filter(
        (u) =>
          u.name.toLowerCase().includes(val) ||
          u.email.toLowerCase().includes(val) ||
          u.role.toLowerCase().includes(val),
      ),
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="min-h-screen transition-all duration-300 ease-in-out pt-16 lg:pt-0">
        <div className="p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Users size={24} className="text-lnt-navy" />
            <div>
              <h1 className="text-2xl font-bold text-slate-800">User List</h1>
              <p className="text-sm text-slate-500">
                {users.length} total users
              </p>
            </div>
          </div>

          {/* Search */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 w-full sm:w-72">
              <Search size={16} className="text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={handleSearch}
                placeholder="Search by name, email or role..."
                className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
              />
            </div>
            {(userRole === "Admin" || userRole === "Manager") && (
              <Link
                to="/register"
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <UserPlus size={16} />
                Add User
              </Link>
            )}
          </div>
        </div>

        {/* States */}
        {loading && (
          <div className="flex items-center justify-center py-20 text-slate-400 text-sm">
            Loading users...
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Table */}
        {!loading && !error && (
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold tracking-wide">
                <tr>
                  <th className="px-6 py-4">#</th>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Joined</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-10 text-center text-slate-400 text-sm"
                    >
                      No users found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((u, i) => (
                    <tr
                      key={u._id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-6 py-4 text-slate-400 text-xs">
                        {i + 1}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-800">
                        {u.name}
                      </td>
                      <td className="px-6 py-4 text-slate-500">{u.email}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2 py-1 rounded-md text-xs font-bold ${ROLE_STYLES[u.role] || "bg-slate-100 text-slate-600"}`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2 py-1 rounded-md text-xs font-bold ${u.isActive ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}
                        >
                          {u.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {(userRole === "Admin" || userRole === "Manager") && (
                            <>
                              <button
                                onClick={() => handleEditUser(u)}
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="Edit User"
                              >
                                <Edit size={14} />
                              </button>
                              <button
                                onClick={() => handleResetPassword(u._id)}
                                className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                title="Reset Password"
                              >
                                <KeyRound size={14} />
                              </button>
                            </>
                          )}
                          {userRole === "Admin" && (
                            <button
                              onClick={() => handleToggleUserStatus(u._id, u.isActive)}
                              className={`p-1.5 rounded-lg transition-colors ${
                                u.isActive 
                                  ? "text-amber-600 hover:bg-amber-50" 
                                  : "text-emerald-600 hover:bg-emerald-50"
                              }`}
                              title={u.isActive ? "Deactivate User" : "Activate User"}
                            >
                              <Power size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};

export default UserList;
