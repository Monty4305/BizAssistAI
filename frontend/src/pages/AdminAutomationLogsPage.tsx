import React, { useCallback, useEffect, useState } from "react";
import { adminApi } from "../services/api";
import { extractErrorMessage } from "../services/apiClient";
import { StatusBadge } from "../components/StatusBadge";
import type { AutomationLog } from "../types";

export const AdminAutomationLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AutomationLog[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.listAutomationLogs({
        status: statusFilter !== "all" ? statusFilter : undefined,
        page,
        page_size: 15,
      });
      setLogs(res.items);
      setTotalPages(res.total_pages);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load automation logs."));
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Automation Logs</h1>
          <p className="text-sm text-slate-600">
            Real execution audit trail for primary lead follow-up and optional email notifications
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="Success">Success</option>
          <option value="Failed">Failed</option>
          <option value="Skipped">Skipped</option>
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading logs...</div>
        ) : logs.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No automation logs recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Workflow</th>
                  <th className="px-4 py-3">Lead Reference</th>
                  <th className="px-4 py-3">Execution Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Details / Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{log.workflow_name}</div>
                      <div className="text-xs text-slate-500">Trigger: {log.trigger_event}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {log.lead_reference || "-"}
                      {log.lead_name && (
                        <div className="font-sans text-slate-500">{log.lead_name}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {new Date(log.executed_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={log.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-md">
                      <div>{log.details}</div>
                      {log.error_details && (
                        <div className="mt-1 font-medium text-rose-600">
                          Error: {log.error_details}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
