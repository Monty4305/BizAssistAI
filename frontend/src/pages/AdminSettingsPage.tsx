import React, { useEffect, useState } from "react";
import { CheckCircle2, Save } from "lucide-react";
import { adminApi } from "../services/api";
import { extractErrorMessage } from "../services/apiClient";
import { useBusinessInfo } from "../context/BusinessContext";
import type { BusinessSettings } from "../types";

export const AdminSettingsPage: React.FC = () => {
  const { refreshBusinessInfo } = useBusinessInfo();
  const [form, setForm] = useState<Partial<BusinessSettings>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await adminApi.getSettings();
        setForm(data);
      } catch (err) {
        setError(extractErrorMessage(err, "Failed to load business settings."));
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      const updated = await adminApi.updateSettings({
        business_name: form.business_name,
        tagline: form.tagline,
        business_description: form.business_description,
        business_email: form.business_email,
        business_phone: form.business_phone,
        address: form.address,
        operating_hours: form.operating_hours,
        chatbot_welcome_message: form.chatbot_welcome_message,
        demo_notice: form.demo_notice,
      });
      setForm(updated);
      setSavedNotice(true);
      await refreshBusinessInfo();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update settings."));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading settings...</div>;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Business Settings</h1>
        <p className="text-sm text-slate-600">
          Customize business identity, contact info, hours, and chatbot greeting without code changes
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          Business settings saved. Changes are now live on the public site and chatbot.
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Business Name</label>
            <input
              type="text"
              required
              value={form.business_name || ""}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Tagline</label>
            <input
              type="text"
              required
              value={form.tagline || ""}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Business Description
          </label>
          <textarea
            rows={3}
            required
            value={form.business_description || ""}
            onChange={(e) => setForm({ ...form, business_description: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Business Email</label>
            <input
              type="email"
              required
              value={form.business_email || ""}
              onChange={(e) => setForm({ ...form, business_email: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Business Phone</label>
            <input
              type="text"
              required
              value={form.business_phone || ""}
              onChange={(e) => setForm({ ...form, business_phone: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Address</label>
          <input
            type="text"
            required
            value={form.address || ""}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Operating Hours</label>
          <input
            type="text"
            required
            value={form.operating_hours || ""}
            onChange={(e) => setForm({ ...form, operating_hours: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Chatbot Welcome Message
          </label>
          <textarea
            rows={2}
            required
            value={form.chatbot_welcome_message || ""}
            onChange={(e) => setForm({ ...form, chatbot_welcome_message: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Demonstration Data Notice
          </label>
          <input
            type="text"
            required
            value={form.demo_notice || ""}
            onChange={(e) => setForm({ ...form, demo_notice: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {isSaving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
};
