import React from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";

const COLORS = ["#06b6d4", "#3b82f6", "#f59e0b", "#ef4444", "#10b981"];

/**
 * Task Status Pie Chart
 * data: [{ name, value }]
 */
export const TaskStatusPie = ({ completed, inProgress, todo }) => {
  const data = [
    { name: "Done",        value: completed  },
    { name: "In Progress", value: inProgress },
    { name: "To Do",       value: todo       },
  ].filter((d) => d.value > 0);

  if (!data.length) return (
    <div className="flex items-center justify-center h-40 text-slate-400 text-sm">No task data</div>
  );

  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie data={data} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
          paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
          labelLine={false}>
          {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
};

/**
 * Tasks Per User Bar Chart
 * data: [{ name, totalTasks, completedTasks }]
 */
export const TasksPerUserBar = ({ data = [] }) => {
  if (!data.length) return (
    <div className="flex items-center justify-center h-40 text-slate-400 text-sm">No data</div>
  );

  const chartData = data.slice(0, 8).map((u) => ({
    name: u.name?.split(" ")[0] || "User",
    Total: u.totalTasks,
    Done:  u.completedTasks,
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
        <Tooltip />
        <Legend />
        <Bar dataKey="Total" fill="#e2e8f0" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Done"  fill="#06b6d4" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
};

/**
 * Project Progress Bar Chart
 * data: [{ title, progress }]
 */
export const ProjectProgressBar = ({ data = [] }) => {
  if (!data.length) return (
    <div className="flex items-center justify-center h-40 text-slate-400 text-sm">No projects</div>
  );

  const chartData = data.slice(0, 6).map((p) => ({
    name:     p.title?.length > 14 ? p.title.slice(0, 14) + "…" : p.title,
    Progress: p.progress || 0,
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
        <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={90} />
        <Tooltip formatter={(v) => `${v}%`} />
        <Bar dataKey="Progress" fill="#3b82f6" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
};
