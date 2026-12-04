import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, RotateCcw } from "lucide-react";
import { adminApi } from "../services/api";
import { extractErrorMessage } from "../services/apiClient";
import { StatusBadge } from "../components/StatusBadge";
import type { FollowUpTask } from "../types";

export const AdminTasksPage: React.FC = () => {
  const [tasks, setTasks] = useState<FollowUpTask[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | "Pending" | "Completed">("all");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTasks = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.listTasks({
        status: statusFilter,
        overdue_only: overdueOnly,
        page,
        page_size: 15,
      });
      setTasks(res.items);
      setTotalPages(res.total_pages);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load follow-up tasks."));
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, overdueOnly, page]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const handleComplete = async (taskId: number) => {
    try {
      const updated = await adminApi.completeTask(taskId);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to complete task."));
    }
  };

  const handleReopen = async (taskId: number) => {
    try {
      const updated = await adminApi.reopenTask(taskId);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to reopen task."));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Follow-up Tasks</h1>
          <p className="text-sm text-slate-600">
            Tasks automatically scheduled 24 hours after each lead submission
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
            {(["all", "Pending", "Completed"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setStatusFilter(tab);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${
                  statusFilter === tab
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => {
                setOverdueOnly(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-slate-300 text-blue-600"
            />
            Overdue only
          </label>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No follow-up tasks found for the selected filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{task.title}</span>
                    <StatusBadge label={task.status} />
                    {task.is_overdue && <StatusBadge label="Overdue" />}
                  </div>
                  <p className="text-xs text-slate-600">{task.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                    <span>
                      Customer: <strong className="text-slate-700">{task.lead_name}</strong> ({task.lead_mobile})
                    </span>
                    <span>Ref: {task.lead_reference}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      Due: {new Date(task.due_at).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="shrink-0">
                  {task.status === "Pending" ? (
                    <button
                      type="button"
                      onClick={() => handleComplete(task.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Mark Completed
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleReopen(task.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reopen
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded border border-slate-300 bg-white px-3 py-1 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border border-slate-300 bg-white px-3 py-1 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
