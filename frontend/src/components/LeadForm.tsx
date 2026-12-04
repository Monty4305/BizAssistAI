import React, { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Loader2, Send } from "lucide-react";
import { leadApi } from "../services/api";
import { extractErrorMessage } from "../services/apiClient";
import type { LeadSource, LeadSubmissionResponse } from "../types";

interface LeadFormProps {
  source: LeadSource;
  serviceOptions: string[];
  defaultService?: string | null;
  chatSessionId?: string | null;
  chatSessionToken?: string | null;
  compact?: boolean;
  onSuccess?: (result: LeadSubmissionResponse) => void;
}

function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const LeadForm: React.FC<LeadFormProps> = ({
  source,
  serviceOptions,
  defaultService,
  chatSessionId = null,
  chatSessionToken = null,
  compact = false,
  onSuccess,
}) => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [interestedService, setInterestedService] = useState(
    defaultService || serviceOptions[0] || "General Business Enquiry"
  );
  const [message, setMessage] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => createIdempotencyKey());

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<LeadSubmissionResponse | null>(null);

  useEffect(() => {
    if (defaultService) {
      setInterestedService(defaultService);
    }
  }, [defaultService]);

  const allOptions = Array.from(
    new Set([
      ...(defaultService ? [defaultService] : []),
      ...serviceOptions,
      "General Business Enquiry",
      "Callback Request",
    ])
  );

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (fullName.trim().length < 2) {
      nextErrors.fullName = "Please enter your full name (at least 2 characters).";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Please enter a valid email address.";
    }
    const digits = mobile.replace(/[^\d]/g, "");
    if (digits.length < 7 || digits.length > 15) {
      nextErrors.mobile = "Please enter a valid mobile number (7 to 15 digits).";
    }
    if (!interestedService.trim()) {
      nextErrors.interestedService = "Please choose a course or service.";
    }
    if (!consentGiven) {
      nextErrors.consentGiven = "You must agree to be contacted before submitting.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await leadApi.submitLead({
        full_name: fullName.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        interested_service: interestedService.trim(),
        message: message.trim() || undefined,
        consent_given: consentGiven,
        source,
        chat_session_id: chatSessionId,
        chat_session_token: chatSessionToken,
        idempotency_key: idempotencyKey,
      });
      setSubmittedResult(result);
      onSuccess?.(result);
    } catch (err) {
      setSubmitError(extractErrorMessage(err, "Unable to submit your enquiry. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setFullName("");
    setEmail("");
    setMobile("");
    setMessage("");
    setConsentGiven(false);
    setErrors({});
    setSubmitError(null);
    setSubmittedResult(null);
    setIdempotencyKey(createIdempotencyKey());
  };

  if (submittedResult) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div className="space-y-1.5">
            <p className="font-semibold">Enquiry Submitted Successfully</p>
            <p className="text-emerald-800">{submittedResult.message}</p>
            <div className="rounded-lg bg-white/80 px-3 py-2 text-xs text-slate-700 border border-emerald-200">
              <div>
                <span className="font-medium">Reference ID:</span> {submittedResult.lead_reference}
              </div>
              <div>
                <span className="font-medium">Follow-up Scheduled:</span>{" "}
                {new Date(submittedResult.follow_up_due_at).toLocaleString()}
              </div>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="mt-1 inline-flex items-center text-xs font-medium text-emerald-700 underline hover:text-emerald-900"
            >
              Submit another enquiry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={compact ? "space-y-2.5" : "space-y-4"}>
      {submitError && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{submitError}</span>
        </div>
      )}

      <div className={compact ? "space-y-2.5" : "grid grid-cols-1 gap-4 sm:grid-cols-2"}>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Full Name <span className="text-rose-600">*</span>
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Aarav Sharma"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          {errors.fullName && <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Email Address <span className="text-rose-600">*</span>
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
        </div>
      </div>

      <div className={compact ? "space-y-2.5" : "grid grid-cols-1 gap-4 sm:grid-cols-2"}>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Mobile Number <span className="text-rose-600">*</span>
          </label>
          <input
            type="tel"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="+91 98765 43210"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          {errors.mobile && <p className="mt-1 text-xs text-rose-600">{errors.mobile}</p>}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Interested Course / Service <span className="text-rose-600">*</span>
          </label>
          <select
            value={interestedService}
            onChange={(e) => setInterestedService(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            {allOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          {errors.interestedService && (
            <p className="mt-1 text-xs text-rose-600">{errors.interestedService}</p>
          )}
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-slate-700">Message (Optional)</label>
        <textarea
          rows={compact ? 2 : 3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share your goals, preferred batch timing, or project requirements..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
        />
      </div>

      <div>
        <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={consentGiven}
            onChange={(e) => setConsentGiven(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>
            I explicitly consent to be contacted by the team regarding this enquiry via phone or email.
          </span>
        </label>
        {errors.consentGiven && <p className="mt-1 text-xs text-rose-600">{errors.consentGiven}</p>}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Submitting...
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            Submit Enquiry
          </>
        )}
      </button>
    </form>
  );
};
