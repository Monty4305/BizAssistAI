import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  CheckCircle2,
  Clock,
  MessageSquare,
  RefreshCw,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { adminApi } from "../services/api";
import { extractErrorMessage } from "../services/apiClient";
import { StatusBadge } from "../components/StatusBadge";
import type { DashboardOverview } from "../types";

export const AdminOverviewPage: React.FC = () => {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const overview = await adminApi.getOverview();
      setData(overview);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load dashboard overview."));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  if (isLoading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading dashboard metrics...</div>;
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
        {error || "Unable to load metrics."}
      </div>
    );
  }

  const statCards = [
    { label: "Total Leads", value: data.total_leads, icon: Users, accent: "text-blue-600 bg-blue-50" },
    { label: "Today's Leads", value: data.todays_leads, icon: TrendingUp, accent: "text-indigo-600 bg-indigo-50" },
    { label: "New Leads", value: data.new_leads, icon: UserCheck, accent: "text-amber-600 bg-amber-50" },
    { label: "Converted Leads", value: data.converted_leads, icon: CheckCircle2, accent: "text-emerald-600 bg-emerald-50" },
    { label: "Conversations", value: data.total_conversations, icon: MessageSquare, accent: "text-slate-700 bg-slate-100" },
    { label: "Successful Automations", value: data.successful_automations, icon: Activity, accent: "text-emerald-600 bg-emerald-50" },
    {
      label: "Pending Follow-ups",
      value: data.pending_follow_up_tasks,
      sub: data.overdue_follow_up_tasks > 0 ? `${data.overdue_follow_up_tasks} overdue` : undefined,
      icon: Clock,
      accent: "text-amber-600 bg-amber-50",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
          <p className="text-sm text-slate-600">
            Live database metrics across leads, AI conversations, and automation workflows
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map(({ label, value, sub, icon: Icon, accent }) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{label}</span>
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${accent}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">{value}</span>
              {sub && <span className="text-xs font-medium text-rose-600">{sub}</span>}
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Lead Generation Trend (14 Days)</h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.lead_trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickFormatter={(v) => String(v).slice(5)}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="count"
                  name="Leads"
                  stroke="#2563eb"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Lead Status Distribution</h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.status_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip />
                <Bar dataKey="count" name="Leads" fill="#1e3a8a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Enquiries & Recent Automations */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Enquiries</h2>
            <Link to="/admin/leads" className="text-xs font-semibold text-blue-600 hover:underline">
              View All
            </Link>
          </div>
          {data.recent_leads.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No enquiries captured yet. Submit a form on the public website or via the chatbot.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {data.recent_leads.map((lead) => (
                <div key={lead.id} className="flex items-center justify-between py-3 text-sm">
                  <div className="min-w-0 pr-3">
                    <div className="font-medium text-slate-900 truncate">{lead.full_name}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {lead.interested_service} • {lead.lead_reference}
                    </div>
                  </div>
                  <StatusBadge label={lead.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Automation Activities</h2>
            <Link
              to="/admin/automation-logs"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View Logs
            </Link>
          </div>
          {data.recent_automations.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No automation executions recorded yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {data.recent_automations.map((log) => (
                <div key={log.id} className="flex items-center justify-between py-3 text-sm">
                  <div className="min-w-0 pr-3">
                    <div className="font-medium text-slate-900 truncate">{log.workflow_name}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {log.lead_reference || "System"} • {new Date(log.executed_at).toLocaleString()}
                    </div>
                  </div>
                  <StatusBadge label={log.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
