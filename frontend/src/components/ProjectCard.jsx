import React from "react";
import { Link } from "react-router-dom";
import { Calendar, Users, CheckCircle } from "lucide-react";

const ProjectCard = ({ project }) => {
  return (
    <Link
      to={`/projects/${project.id}`}
      className="block bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow"
    >
      <div className="flex justify-between items-start mb-4">
        <h3 className="font-bold text-lg text-slate-800">{project.title}</h3>
        <span
          className={`px-2 py-1 rounded-md text-xs font-bold ${
            project.status === "Completed"
              ? "bg-emerald-100 text-emerald-700"
              : project.status === "In Progress"
                ? "bg-amber-100 text-amber-700"
                : "bg-slate-100 text-slate-600"
          }`}
        >
          {project.status}
        </span>
      </div>

      <p className="text-slate-600 text-sm mb-4 line-clamp-2">
        {project.description}
      </p>

      <div className="flex items-center justify-between text-sm text-slate-500">
        <div className="flex items-center gap-1">
          <Users size={16} />
          <span>{project.managerId?.name || "Unassigned"}</span>
        </div>
        <div className="flex items-center gap-1">
          <Calendar size={16} />
          <span>{project.deadline}</span>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs font-medium text-slate-500">Progress</span>
          <span className="text-xs font-bold text-slate-600">
            {project.progress}%
          </span>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-2">
          <div
            className="bg-blue-900 h-2 rounded-full"
            style={{ width: `${project.progress}%` }}
          ></div>
        </div>
      </div>
    </Link>
  );
};

export default ProjectCard;
