import { apiClient } from "./apiClient";
import type {
  AdminConversationDetail,
  AdminConversationSummary,
  AdminUser,
  AutomationLog,
  BusinessSettings,
  ChatAIResponse,
  ChatSession,
  DashboardOverview,
  FollowUpTask,
  KnowledgeCategory,
  KnowledgeEntry,
  Lead,
  LeadDetail,
  LeadStatus,
  LeadSubmissionPayload,
  LeadSubmissionResponse,
  PaginatedResponse,
  PublicBusinessInfo,
} from "../types";

export const publicApi = {
  async getBusinessInfo(): Promise<PublicBusinessInfo> {
    const { data } = await apiClient.get<PublicBusinessInfo>("/api/public/business-info");
    return data;
  },
};

export const chatApi = {
  async createSession(visitorLanguage = "auto"): Promise<ChatSession> {
    const { data } = await apiClient.post<ChatSession>("/api/chat/sessions", {
      visitor_language: visitorLanguage,
    });
    return data;
  },

  async sendMessage(sessionId: string, sessionToken: string, message: string): Promise<ChatAIResponse> {
    const { data } = await apiClient.post<ChatAIResponse>("/api/chat/message", {
      session_id: sessionId,
      session_token: sessionToken,
      message,
    });
    return data;
  },
};

export const leadApi = {
  async submitLead(payload: LeadSubmissionPayload): Promise<LeadSubmissionResponse> {
    const { data } = await apiClient.post<LeadSubmissionResponse>("/api/leads", payload);
    return data;
  },
};

export const adminApi = {
  async login(email: string, password: string) {
    const { data } = await apiClient.post<{
      access_token: string;
      token_type: string;
      expires_in_seconds: number;
      admin: AdminUser;
    }>("/api/auth/login", { email, password });
    return data;
  },

  async getMe(): Promise<AdminUser> {
    const { data } = await apiClient.get<AdminUser>("/api/auth/me");
    return data;
  },

  async logout(): Promise<void> {
    await apiClient.post("/api/auth/logout");
  },

  async getOverview(): Promise<DashboardOverview> {
    const { data } = await apiClient.get<DashboardOverview>("/api/admin/dashboard/overview");
    return data;
  },

  async listLeads(params: {
    q?: string;
    status?: string;
    service?: string;
    source?: string;
    date_from?: string;
    date_to?: string;
    page?: number;
    page_size?: number;
  }): Promise<PaginatedResponse<Lead>> {
    const { data } = await apiClient.get<PaginatedResponse<Lead>>("/api/admin/leads", { params });
    return data;
  },

  async getLeadDetail(leadId: number): Promise<LeadDetail> {
    const { data } = await apiClient.get<LeadDetail>(`/api/admin/leads/${leadId}`);
    return data;
  },

  async updateLeadStatus(leadId: number, status: LeadStatus): Promise<Lead> {
    const { data } = await apiClient.patch<Lead>(`/api/admin/leads/${leadId}/status`, { status });
    return data;
  },

  async exportLeadsCsv(params: {
    q?: string;
    status?: string;
    service?: string;
    date_from?: string;
    date_to?: string;
  }): Promise<Blob> {
    const { data } = await apiClient.get("/api/admin/leads/export", {
      params,
      responseType: "blob",
    });
    return data;
  },

  async listConversations(params: { q?: string; page?: number; page_size?: number }) {
    const { data } = await apiClient.get<PaginatedResponse<AdminConversationSummary>>(
      "/api/admin/conversations",
      { params }
    );
    return data;
  },

  async getConversationDetail(sessionId: string): Promise<AdminConversationDetail> {
    const { data } = await apiClient.get<AdminConversationDetail>(`/api/admin/conversations/${sessionId}`);
    return data;
  },

  async listAutomationLogs(params: { status?: string; workflow_name?: string; page?: number; page_size?: number }) {
    const { data } = await apiClient.get<PaginatedResponse<AutomationLog>>("/api/admin/automation-logs", {
      params,
    });
    return data;
  },

  async listTasks(params: { status?: string; overdue_only?: boolean; page?: number; page_size?: number }) {
    const { data } = await apiClient.get<PaginatedResponse<FollowUpTask>>("/api/admin/tasks", { params });
    return data;
  },

  async completeTask(taskId: number): Promise<FollowUpTask> {
    const { data } = await apiClient.patch<FollowUpTask>(`/api/admin/tasks/${taskId}/complete`);
    return data;
  },

  async reopenTask(taskId: number): Promise<FollowUpTask> {
    const { data } = await apiClient.patch<FollowUpTask>(`/api/admin/tasks/${taskId}/reopen`);
    return data;
  },

  async listKnowledge(params?: { category?: string; is_active?: boolean; q?: string }): Promise<KnowledgeEntry[]> {
    const { data } = await apiClient.get<KnowledgeEntry[]>("/api/admin/knowledge", { params });
    return data;
  },

  async createKnowledge(payload: {
    title: string;
    category: KnowledgeCategory;
    content: string;
    tags: string;
    is_active: boolean;
    display_order: number;
  }): Promise<KnowledgeEntry> {
    const { data } = await apiClient.post<KnowledgeEntry>("/api/admin/knowledge", payload);
    return data;
  },

  async updateKnowledge(
    entryId: number,
    payload: Partial<{
      title: string;
      category: KnowledgeCategory;
      content: string;
      tags: string;
      is_active: boolean;
      display_order: number;
    }>
  ): Promise<KnowledgeEntry> {
    const { data } = await apiClient.patch<KnowledgeEntry>(`/api/admin/knowledge/${entryId}`, payload);
    return data;
  },

  async deleteKnowledge(entryId: number): Promise<void> {
    await apiClient.delete(`/api/admin/knowledge/${entryId}`);
  },

  async getSettings(): Promise<BusinessSettings> {
    const { data } = await apiClient.get<BusinessSettings>("/api/admin/settings");
    return data;
  },

  async updateSettings(payload: Partial<BusinessSettings>): Promise<BusinessSettings> {
    const { data } = await apiClient.put<BusinessSettings>("/api/admin/settings", payload);
    return data;
  },
};
