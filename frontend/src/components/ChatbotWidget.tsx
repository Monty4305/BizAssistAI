import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Maximize2,
  MessageSquare,
  Minimize2,
  PhoneCall,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import { chatApi } from "../services/api";
import { extractErrorMessage } from "../services/apiClient";
import { useBusinessInfo } from "../context/BusinessContext";
import type { ChatMessageItem, ChatSession, LeadSubmissionResponse } from "../types";
import { LeadForm } from "./LeadForm";

export const ChatbotWidget: React.FC = () => {
  const { businessInfo } = useBusinessInfo();
  const [isOpen, setIsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [session, setSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [inputText, setInputText] = useState("");
  const [isInitializing, setIsInitializing] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [showInlineLeadForm, setShowInlineLeadForm] = useState(false);
  const [suggestedService, setSuggestedService] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const serviceOptions = (businessInfo?.knowledge || [])
    .filter((k) => k.category === "courses" || k.category === "services")
    .map((k) => k.title);

  const initSession = async () => {
    setIsInitializing(true);
    setErrorMsg(null);
    setShowInlineLeadForm(false);
    setSuggestedService(null);
    try {
      const created = await chatApi.createSession("auto");
      setSession(created);
      setSuggestedQuestions(created.suggested_questions);
      setMessages([
        {
          id: `welcome-${created.session_id}`,
          role: "assistant",
          content: created.welcome_message,
          created_at: created.started_at,
        },
      ]);
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, "Failed to initialize chat session."));
    } finally {
      setIsInitializing(false);
    }
  };

  useEffect(() => {
    if (isOpen && !session && !isInitializing) {
      initSession();
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending, showInlineLeadForm]);

  const handleSendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? inputText).trim();
    if (!text || isSending) return;

    let activeSession = session;
    if (!activeSession) {
      try {
        activeSession = await chatApi.createSession("auto");
        setSession(activeSession);
      } catch (err) {
        setErrorMsg(extractErrorMessage(err, "Unable to start a chat session."));
        return;
      }
    }

    setInputText("");
    setErrorMsg(null);

    const optimisticUserMsg: ChatMessageItem = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);
    setIsSending(true);

    try {
      const res = await chatApi.sendMessage(
        activeSession.session_id,
        activeSession.session_token,
        text
      );
      const assistantMsg: ChatMessageItem = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: res.reply,
        intent: res.intent,
        show_lead_form: res.show_lead_form,
        suggested_service: res.suggested_service,
        created_at: res.created_at,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      if (res.suggested_questions?.length) {
        setSuggestedQuestions(res.suggested_questions);
      }
      if (res.show_lead_form) {
        setShowInlineLeadForm(true);
        setSuggestedService(res.suggested_service);
      }
    } catch (err) {
      setErrorMsg(
        extractErrorMessage(
          err,
          "Unable to get a response from the AI assistant. Please check backend configuration or try again."
        )
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleLeadSuccess = (result: LeadSubmissionResponse) => {
    setMessages((prev) => [
      ...prev,
      {
        id: `lead-confirm-${Date.now()}`,
        role: "assistant",
        content: `Your enquiry (${result.lead_reference}) is confirmed! A follow-up is scheduled for ${new Date(
          result.follow_up_due_at
        ).toLocaleString()}.`,
        created_at: new Date().toISOString(),
      },
    ]);
  };

  const containerClasses = isFullscreen
    ? "fixed inset-0 z-50 flex flex-col bg-white"
    : "fixed bottom-0 right-0 z-50 flex h-[100dvh] w-full flex-col bg-white shadow-2xl sm:bottom-5 sm:right-5 sm:h-[610px] sm:w-[410px] sm:rounded-2xl sm:border sm:border-slate-200";

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open BizAssist AI chat"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-200"
        >
          <MessageSquare className="h-5 w-5 text-blue-300" />
          <span>Ask BizAssist AI</span>
        </button>
      )}

      {isOpen && (
        <div className={containerClasses} role="dialog" aria-label="BizAssist AI Chatbot">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3 text-white sm:rounded-t-2xl">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold leading-tight">
                  {businessInfo?.settings.business_name || "BizAssist AI"}
                </h3>
                <p className="text-[11px] text-slate-300">
                  AI Assistant • EN / हिंदी / Hinglish
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={initSession}
                title="Start new conversation"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen((prev) => !prev)}
                title={isFullscreen ? "Exit fullscreen" : "Expand chat"}
                className="hidden rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white sm:inline-flex"
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Missing AI Config Warning */}
          {businessInfo && !businessInfo.ai_configured && (
            <div className="flex items-start gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                GEMINI_API_KEY is not configured on the server. AI chat replies will report a configuration error until set.
              </span>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
            {isInitializing && (
              <div className="text-center text-xs text-slate-500 py-4">Starting conversation...</div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-blue-600 text-white rounded-br-sm"
                      : "bg-white text-slate-800 border border-slate-200 rounded-bl-sm shadow-sm"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  {msg.role === "assistant" && msg.show_lead_form && !showInlineLeadForm && (
                    <button
                      type="button"
                      onClick={() => {
                        setSuggestedService(msg.suggested_service || null);
                        setShowInlineLeadForm(true);
                      }}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      Open Callback / Enquiry Form
                    </button>
                  )}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500 shadow-sm">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-blue-600" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-blue-600 [animation-delay:150ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-blue-600 [animation-delay:300ms]" />
                  <span className="ml-1">Thinking...</span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{errorMsg}</span>
                </div>
              </div>
            )}

            {showInlineLeadForm && (
              <div className="rounded-xl border border-blue-200 bg-white p-3.5 shadow-sm">
                <div className="mb-2.5 flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-800">
                    Request Callback / Submit Enquiry
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowInlineLeadForm(false)}
                    className="text-xs text-slate-500 hover:text-slate-700"
                  >
                    Hide
                  </button>
                </div>
                <LeadForm
                  source="chatbot"
                  compact
                  serviceOptions={serviceOptions}
                  defaultService={suggestedService}
                  chatSessionId={session?.session_id || null}
                  chatSessionToken={session?.session_token || null}
                  onSuccess={handleLeadSuccess}
                />
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Questions & Quick Callback Action */}
          <div className="border-t border-slate-200 bg-white px-3 pt-2.5 pb-1.5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-500">Suggested questions</span>
              <button
                type="button"
                onClick={() => setShowInlineLeadForm((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-800"
              >
                <PhoneCall className="h-3 w-3" />
                {showInlineLeadForm ? "Hide Form" : "Request Callback"}
              </button>
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {suggestedQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isSending}
                  onClick={() => handleSendMessage(q)}
                  className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-2.5 sm:rounded-b-2xl"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              maxLength={1000}
              placeholder="Ask in English, Hindi, or Hinglish..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isSending}
              aria-label="Send message"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
