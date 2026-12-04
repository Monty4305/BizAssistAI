import React, { useCallback, useEffect, useState } from "react";
import { MessageSquare, Search } from "lucide-react";
import { adminApi } from "../services/api";
import { extractErrorMessage } from "../services/apiClient";
import { useDebounce } from "../hooks/useDebounce";
import { StatusBadge } from "../components/StatusBadge";
import type { AdminConversationDetail, AdminConversationSummary } from "../types";

export const AdminConversationsPage: React.FC = () => {
  const [sessions, setSessions] = useState<AdminConversationSummary[]>([]);
  const [selected, setSelected] = useState<AdminConversationDetail | null>(null);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.listConversations({
        q: debouncedSearch || undefined,
        page,
        page_size: 15,
      });
      setSessions(res.items);
      setTotalPages(res.total_pages);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load conversations."));
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, page]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const handleSelectSession = async (sessionId: string) => {
    try {
      const detail = await adminApi.getConversationDetail(sessionId);
      setSelected(detail);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load session transcript."));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Conversations</h1>
        <p className="text-sm text-slate-600">
          Monitor visitor chat sessions, AI intents, and linked lead submissions
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Session List */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col">
          <div className="border-b border-slate-200 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search session ID or message..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 divide-y divide-slate-100 overflow-y-auto max-h-[540px]">
            {isLoading ? (
              <div className="py-10 text-center text-sm text-slate-500">Loading sessions...</div>
            ) : sessions.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                No conversations recorded yet.
              </div>
            ) : (
              sessions.map((s) => (
                <button
                  key={s.session_id}
                  type="button"
                  onClick={() => handleSelectSession(s.session_id)}
                  className={`w-full p-4 text-left transition hover:bg-slate-50 ${
                    selected?.session_id === s.session_id ? "bg-blue-50/70" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-700 truncate">
                      {s.session_id.slice(0, 12)}...
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {s.message_count} msgs
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                    {s.last_message_preview || "Empty session"}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{new Date(s.last_activity_at).toLocaleString()}</span>
                    {s.linked_lead_reference && (
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
                        {s.linked_lead_reference}
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
            <span>
              Page {page} / {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded border border-slate-300 bg-white px-2.5 py-1 disabled:opacity-50"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded border border-slate-300 bg-white px-2.5 py-1 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* Transcript Viewer */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white shadow-sm flex flex-col min-h-[450px]">
          {!selected ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-slate-500">
              <MessageSquare className="h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-medium">Select a conversation to inspect messages</p>
            </div>
          ) : (
            <>
              <div className="border-b border-slate-200 px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Session: <span className="font-mono">{selected.session_id}</span>
                    </h2>
                    <p className="text-xs text-slate-500">
                      Started: {new Date(selected.started_at).toLocaleString()}
                    </p>
                  </div>
                  {selected.linked_leads.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {selected.linked_leads.map((lead) => (
                        <div
                          key={lead.id}
                          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs text-emerald-900"
                        >
                          <span className="font-semibold">{lead.full_name}</span>
                          <span className="font-mono">{lead.lead_reference}</span>
                          <StatusBadge label={lead.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-5 max-h-[500px]">
                {selected.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm ${
                        msg.role === "user"
                          ? "bg-blue-600 text-white"
                          : "border border-slate-200 bg-white text-slate-800"
                      }`}
                    >
                      <div className="whitespace-pre-wrap">{msg.content}</div>
                      <div
                        className={`mt-1.5 flex items-center gap-2 text-[10px] ${
                          msg.role === "user" ? "text-blue-100" : "text-slate-400"
                        }`}
                      >
                        <span>{new Date(msg.created_at).toLocaleString()}</span>
                        {msg.intent && <span>• intent: {msg.intent}</span>}
                        {msg.show_lead_form && <span>• lead form prompted</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
