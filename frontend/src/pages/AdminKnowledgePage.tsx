import React, { useCallback, useEffect, useState } from "react";
import { Edit2, Plus, Trash2, X } from "lucide-react";
import { adminApi } from "../services/api";
import { extractErrorMessage } from "../services/apiClient";
import { useBusinessInfo } from "../context/BusinessContext";
import type { KnowledgeCategory, KnowledgeEntry } from "../types";

const CATEGORIES: { value: KnowledgeCategory; label: string }[] = [
  { value: "company_info", label: "Company Information" },
  { value: "services", label: "Services" },
  { value: "courses", label: "Courses" },
  { value: "pricing", label: "Pricing" },
  { value: "business_hours", label: "Business Hours" },
  { value: "faqs", label: "FAQs" },
  { value: "contact_info", label: "Contact Information" },
  { value: "policies", label: "Policies" },
];

export const AdminKnowledgePage: React.FC = () => {
  const { refreshBusinessInfo } = useBusinessInfo();
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<KnowledgeEntry | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<KnowledgeCategory>("services");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [displayOrder, setDisplayOrder] = useState(10);
  const [isActive, setIsActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const loadKnowledge = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await adminApi.listKnowledge({
        category: categoryFilter !== "all" ? categoryFilter : undefined,
      });
      setEntries(data);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load knowledge base entries."));
    } finally {
      setIsLoading(false);
    }
  }, [categoryFilter]);

  useEffect(() => {
    loadKnowledge();
  }, [loadKnowledge]);

  const openCreateModal = () => {
    setEditingEntry(null);
    setTitle("");
    setCategory("services");
    setContent("");
    setTags("");
    setDisplayOrder(entries.length + 1);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (entry: KnowledgeEntry) => {
    setEditingEntry(entry);
    setTitle(entry.title);
    setCategory(entry.category);
    setContent(entry.content);
    setTags(entry.tags);
    setDisplayOrder(entry.display_order);
    setIsActive(entry.is_active);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      if (editingEntry) {
        await adminApi.updateKnowledge(editingEntry.id, {
          title,
          category,
          content,
          tags,
          display_order: displayOrder,
          is_active: isActive,
        });
      } else {
        await adminApi.createKnowledge({
          title,
          category,
          content,
          tags,
          display_order: displayOrder,
          is_active: isActive,
        });
      }
      setModalOpen(false);
      await loadKnowledge();
      await refreshBusinessInfo();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to save knowledge entry."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (entry: KnowledgeEntry) => {
    try {
      const updated = await adminApi.updateKnowledge(entry.id, { is_active: !entry.is_active });
      setEntries((prev) => prev.map((e) => (e.id === entry.id ? updated : e)));
      await refreshBusinessInfo();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to toggle entry status."));
    }
  };

  const handleDelete = async (entry: KnowledgeEntry) => {
    if (!window.confirm(`Delete "${entry.title}"?`)) return;
    try {
      await adminApi.deleteKnowledge(entry.id);
      setEntries((prev) => prev.filter((e) => e.id !== entry.id));
      await refreshBusinessInfo();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to delete knowledge entry."));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Knowledge Base</h1>
          <p className="text-sm text-slate-600">
            Manage business knowledge used directly by the website and Gemini AI assistant
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Entry
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading knowledge base...</div>
      ) : entries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          No knowledge entries found. Click &ldquo;Add Entry&rdquo; to create one.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className={`rounded-xl border p-5 shadow-sm transition ${
                entry.is_active ? "border-slate-200 bg-white" : "border-slate-200 bg-slate-50 opacity-75"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold uppercase text-blue-700">
                    {entry.category.replace("_", " ")}
                  </span>
                  <h3 className="mt-2 text-base font-semibold text-slate-900">{entry.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleActive(entry)}
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    entry.is_active
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {entry.is_active ? "Active" : "Inactive"}
                </button>
              </div>

              <p className="mt-2 text-sm leading-relaxed text-slate-600">{entry.content}</p>
              {entry.tags && (
                <p className="mt-2 text-xs text-slate-400">Tags: {entry.tags}</p>
              )}

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openEditModal(entry)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(entry)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {editingEntry ? "Edit Knowledge Entry" : "New Knowledge Entry"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as KnowledgeCategory)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Content</label>
                <textarea
                  rows={4}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Keywords / Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="python, fees, batch, syllabus"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                Active (visible on website and used by AI assistant)
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : "Save Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
