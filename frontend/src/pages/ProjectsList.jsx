import React, { useState, useEffect } from "react";
import API_BASE_URL from "../config/api";
import { useNavigate } from "react-router-dom";
import { Layers, Loader2, ArrowRight, Trash2, Pencil } from "lucide-react";

const ProjectsList = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const authUser = JSON.parse(localStorage.getItem("authUser") || "{}");
    const token = localStorage.getItem("authToken");
    if (!token) {
      navigate("/login");
      return;
    }
    setUser(authUser);
    fetchProjects();
  }, [navigate]);

  const fetchProjects = async () => {
    try {
      const token = localStorage.getItem("authToken");
      const storedUser = JSON.parse(localStorage.getItem("authUser") || "{}");
      const isElevated =
        storedUser?.role === "Admin" || storedUser?.role === "Manager";
      // Employees/Interns can only read the projects they belong to
      const endpoint = isElevated
        ? `${API_BASE_URL}/api/projects`
        : `${API_BASE_URL}/api/projects/assigned`;
      const response = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      const data = await response.json();
      setProjects(
        data.success && data.projects
          ? data.projects
          : Array.isArray(data)
            ? data
            : [],
      );
      setLoading(false);
    } catch (err) {
      setError("Failed to load projects.");
      setLoading(false);
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this project?"))
      return;
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(`${API_BASE_URL}/api/projects/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) setProjects(projects.filter((p) => p._id !== id));
    } catch (err) {
      alert("Delete failed.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans flex">
      <main className="flex-1 min-h-screen">
        <div className="p-4 md:p-8">
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex justify-between items-center mb-8 border-b pb-6">
              <div>
                <h1 className="text-3xl font-bold text-blue-900 flex items-center gap-3">
                  <Layers size={32} /> Company Projects
                </h1>
                <p className="text-slate-500 mt-1">Full management directory</p>
              </div>
              <span className="bg-blue-100 text-blue-800 text-sm font-bold px-4 py-1.5 rounded-full">
                Total: {projects.length}
              </span>
            </div>

            {loading ? (
              <div className="flex flex-col items-center py-20 text-slate-400">
                <Loader2 className="animate-spin mb-2" size={40} />
                <p>Loading...</p>
              </div>
            ) : error ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            ) : projects.length === 0 ? (
              <div className="text-center py-16 text-slate-400 text-sm">
                No projects found.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map((project) => (
                  <div
                    key={project._id}
                    className="group p-6 bg-white rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-xl transition-all cursor-pointer relative"
                  >
                    {/* ADMIN ACTIONS: Edit & Delete */}
                    {(user?.role === "Admin" || user?.role === "Manager") && (
                      <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/projects/${project._id}`);
                          }}
                          className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={(e) => handleDelete(e, project._id)}
                          className="p-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-lg"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}

                    <div onClick={() => navigate(`/projects/${project._id}`)}>
                      <span className="text-[10px] font-bold uppercase px-2 py-1 rounded bg-slate-100 text-slate-600 mb-3 inline-block">
                        {project.status}
                      </span>
                      <h3 className="text-lg font-bold text-slate-800 mb-4">
                        {project.title}
                      </h3>
                      <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                        <span className="text-xs font-bold text-blue-600">
                          View Details
                        </span>
                        <ArrowRight
                          size={16}
                          className="text-slate-300 group-hover:text-blue-600"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProjectsList;
