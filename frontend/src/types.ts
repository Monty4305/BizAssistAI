export type LeadSource = "website" | "chatbot";
export type LeadStatus = "New" | "Contacted" | "Qualified" | "Converted" | "Closed";
export type KnowledgeCategory =
  | "company_info"
  | "services"
  | "courses"
  | "pricing"
  | "business_hours"
  | "faqs"
  | "contact_info"
  | "policies";

export interface BusinessSettings {
  id: number;
  business_name: string;
  tagline: string;
  business_description: string;
  business_email: string;
  business_phone: string;
  address: string;
  operating_hours: string;
  chatbot_welcome_message: string;
  demo_notice: string;
  updated_at: string;
}

export interface KnowledgeEntry {
  id: number;
  title: string;
  category: KnowledgeCategory;
  content: string;
  tags: string;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface PublicBusinessInfo {
  settings: BusinessSettings;
  knowledge: KnowledgeEntry[];
  suggested_questions: string[];
  ai_configured: boolean;
}

export interface ChatSession {
  session_id: string;
  session_token: string;
  welcome_message: string;
  suggested_questions: string[];
  started_at: string;
}

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  intent?: string | null;
  show_lead_form?: boolean;
  suggested_service?: string | null;
  created_at: string;
}

export interface ChatAIResponse {
  session_id: string;
  reply: string;
  intent: string;
  show_lead_form: boolean;
  suggested_service: string | null;
  suggested_questions: string[];
  created_at: string;
}

export interface LeadSubmissionPayload {
  full_name: string;
  email: string;
  mobile: string;
  interested_service: string;
  message?: string;
  consent_given: boolean;
  source: LeadSource;
  chat_session_id?: string | null;
  chat_session_token?: string | null;
  idempotency_key: string;
}

export interface LeadSubmissionResponse {
  lead_id: number;
  lead_reference: string;
  status: LeadStatus;
  follow_up_due_at: string;
  duplicate_prevented: boolean;
  message: string;
}

export interface FollowUpTaskBrief {
  id: number;
  title: string;
  status: "Pending" | "Completed";
  due_at: string;
  completed_at: string | null;
}

export interface Lead {
  id: number;
  lead_reference: string;
  full_name: string;
  email: string;
  mobile: string;
  interested_service: string;
  message: string | null;
  consent_given: boolean;
  consent_timestamp: string;
  source: LeadSource;
  chat_session_id: string | null;
  status: LeadStatus;
  created_at: string;
  updated_at: string;
  follow_up_task: FollowUpTaskBrief | null;
}

export interface AutomationLog {
  id: number;
  workflow_name: string;
  trigger_event: string;
  lead_id: number | null;
  lead_reference: string | null;
  lead_name: string | null;
  status: "Success" | "Failed" | "Skipped";
  details: string | null;
  error_details: string | null;
  executed_at: string;
}

export interface LeadDetail extends Lead {
  automation_logs: AutomationLog[];
}

export interface FollowUpTask {
  id: number;
  lead_id: number;
  lead_reference: string;
  lead_name: string;
  lead_email: string;
  lead_mobile: string;
  interested_service: string;
  title: string;
  description: string;
  status: "Pending" | "Completed";
  due_at: string;
  completed_at: string | null;
  created_at: string;
  is_overdue: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface DashboardOverview {
  total_leads: number;
  todays_leads: number;
  new_leads: number;
  converted_leads: number;
  total_conversations: number;
  successful_automations: number;
  pending_follow_up_tasks: number;
  overdue_follow_up_tasks: number;
  lead_trends: { date: string; count: number }[];
  status_distribution: { status: string; count: number }[];
  recent_leads: Lead[];
  recent_automations: AutomationLog[];
}

export interface AdminUser {
  id: number;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
}

export interface AdminConversationSummary {
  session_id: string;
  visitor_language: string;
  message_count: number;
  last_message_preview: string | null;
  started_at: string;
  last_activity_at: string;
  linked_lead_reference: string | null;
  linked_lead_name: string | null;
}

export interface AdminConversationDetail {
  session_id: string;
  visitor_language: string;
  started_at: string;
  last_activity_at: string;
  messages: {
    id: number;
    role: "user" | "assistant";
    content: string;
    intent: string | null;
    show_lead_form: boolean;
    suggested_service: string | null;
    created_at: string;
  }[];
  linked_leads: Lead[];
}
