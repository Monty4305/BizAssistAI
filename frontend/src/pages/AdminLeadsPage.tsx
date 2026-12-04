import React, { useCallback, useEffect, useState } from "react";
import { Download, Eye, Search, X } from "lucide-react";
import { adminApi } from "../services/api";
import { extractErrorMessage } from "../services/apiClient";
import { useDebounce } from "../hooks/useDebounce";
import { StatusBadge } from "../components/StatusBadge";
import type { Lead, LeadDetail, LeadStatus } from "../types";

const STATUS_OPTIONS: LeadStatus[] = ["New", "Contacted", "Qualified", "Converted", "Closed"];

export const AdminLeadsPage: React.FC = () => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 350);
  const [statusFilter, setStatusFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("");
  const debouncedService = useDebounce(serviceFilter, 350);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [selectedLead, setSelectedLead] = useState<LeadDetail | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadLeads = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.listLeads({
        q: debouncedSearch || undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        service: debouncedService || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        page,
        page_size: 10,
      });
      setLeads(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load leads."));
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, statusFilter, debouncedService, dateFrom, dateTo, page]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const handleStatusChange = async (leadId: number, nextStatus: LeadStatus) => {
    setUpdatingId(leadId);
    try {
      const updated = await adminApi.updateLeadStatus(leadId, nextStatus);
      setLeads((prev) => prev.map((l) => (l.id === leadId ? updated : l)));
      if (selectedLead && selectedLead.id === leadId) {
        setSelectedLead({ ...selectedLead, status: updated.status });
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update lead status."));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleOpenDetail = async (leadId: number) => {
    try {
      const detail = await adminApi.getLeadDetail(leadId);
      setSelectedLead(detail);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load lead details."));
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await adminApi.exportLeadsCsv({
        q: debouncedSearch || undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        service: debouncedService || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "bizassist-leads-export.csv";
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to export CSV."));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Lead Management</h1>
          <p className="text-sm text-slate-600">
            Search, filter, update lead statuses, and export enquiries ({total} total)
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, ref..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        >
          <option value="all">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={serviceFilter}
          onChange={(e) => {
            setServiceFilter(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by service/course"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        />

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          aria-label="Date from"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          aria-label="Date to"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
        />
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading leads...</div>
        ) : leads.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No leads match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Interested Service</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {lead.lead_reference}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{lead.full_name}</div>
                      <div className="text-xs text-slate-500">
                        {lead.email} • {lead.mobile}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{lead.interested_service}</td>
                    <td className="px-4 py-3 capitalize text-slate-600">{lead.source}</td>
                    <td className="px-4 py-3">
                      <select
                        value={lead.status}
                        disabled={updatingId === lead.id}
                        onChange={(e) => handleStatusChange(lead.id, e.target.value as LeadStatus)}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(lead.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(lead.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded border border-slate-300 bg-white px-3 py-1 font-medium disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border border-slate-300 bg-white px-3 py-1 font-medium disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{selectedLead.full_name}</h2>
                <p className="text-xs font-mono text-slate-500">{selectedLead.lead_reference}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <span className="text-xs text-slate-500">Email:</span>
                <div className="font-medium text-slate-900">{selectedLead.email}</div>
              </div>
              <div>
                <span className="text-xs text-slate-500">Mobile:</span>
                <div className="font-medium text-slate-900">{selectedLead.mobile}</div>
              </div>
              <div>
                <span className="text-xs text-slate-500">Interested Service:</span>
                <div className="font-medium text-slate-900">{selectedLead.interested_service}</div>
              </div>
              <div>
                <span className="text-xs text-slate-500">Status &amp; Source:</span>
                <div className="mt-1 flex items-center gap-2">
                  <StatusBadge label={selectedLead.status} />
                  <span className="text-xs capitalize text-slate-600">via {selectedLead.source}</span>
                </div>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-slate-500">Consent Recorded:</span>
                <div className="text-xs text-slate-700">
                  Explicitly consented at {new Date(selectedLead.consent_timestamp).toLocaleString()}
                </div>
              </div>
              {selectedLead.message && (
                <div className="sm:col-span-2">
                  <span className="text-xs text-slate-500">Customer Message:</span>
                  <div className="mt-1 rounded-lg bg-slate-50 p-3 text-sm text-slate-800">
                    {selectedLead.message}
                  </div>
                </div>
              )}
            </div>

            {selectedLead.follow_up_task && (
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase text-slate-700">Follow-up Task</h3>
                  <StatusBadge label={selectedLead.follow_up_task.status} />
                </div>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {selectedLead.follow_up_task.title}
                </p>
                <p className="text-xs text-slate-600">
                  Due: {new Date(selectedLead.follow_up_task.due_at).toLocaleString()}
                </p>
              </div>
            )}

            <div className="mt-5">
              <h3 className="text-xs font-semibold uppercase text-slate-700">Automation Logs</h3>
              <div className="mt-2 space-y-2">
                {selectedLead.automation_logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start justify-between rounded-lg border border-slate-200 p-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">{log.workflow_name}</div>
                      <div className="text-slate-600">{log.details}</div>
                      {log.error_details && (
                        <div className="mt-1 text-rose-600">Error: {log.error_details}</div>
                      )}
                    </div>
                    <StatusBadge label={log.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
