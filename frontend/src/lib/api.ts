export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export interface TriageResult {
  brand: string;
  issue: string;
  severity: string;
  required_skill: string;
  estimated_hours: number;
  auto_raise_ticket: boolean;
  recommended_parts: string;
  estimated_repair_cost: number;
  gst: number;
  total_with_gst: number;
  confidence: number;
  ai_notes: string;
}

export interface BookingItem {
  id: number;
  code: string;
  customer_name: string;
  customer_phone: string;
  brand: string;
  issue: string;
  mode: string;
  slot: string;
  visit_fee: number;
  estimated_cost: number;
  payment_status: string;
  payment_method: string;
  status: string;
  executive_name: string | null;
}

export interface TicketItem {
  id: number;
  code: string;
  title: string;
  customer_name: string;
  executive_name: string | null;
  column: "open" | "progress" | "waiting" | "escalated" | "resolved";
  priority: string;
  sla_text: string;
  sla_pct: number;
  ai_diagnosis: string;
}

export interface ExecutiveItem {
  id: number;
  name: string;
  email?: string;
  zone: string;
  skill_level: string;
  work_type?: string;
  status: string;
  rating: number;
  jobs_today: number;
  lat: number;
  lng: number;
}

export interface ChatMsg {
  id: number;
  ticket_code: string;
  sender: string;
  sender_name: string;
  content: string;
}

export interface PaymentItem {
  id: number;
  txn_id: string;
  ticket_code: string;
  customer_name: string;
  method: string;
  amount: number;
  status: string;
  payment_link: string;
}

export interface AuthUser {
  token: string;
  role: "customer" | "admin" | "engineer";
  name: string;
  email: string;
  executive_id?: number | null;
}

export const api = {
  login: (email: string, password: string) =>
    req<AuthUser>("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),

  createExecutive: (data: { name: string; email: string; password: string; zone: string; skill_level: string; work_type: string }) =>
    req<ExecutiveItem>("/api/executives", { method: "POST", body: JSON.stringify(data) }),

  setAvailability: (execId: number, status: string) =>
    req<{ id: number; name: string; status: string }>(`/api/executives/${execId}/availability`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  pickJob: (execId: number, code: string) =>
    req<{ code: string; executive: string; status: string }>(`/api/executives/${execId}/pick/${code}`, { method: "POST" }),

  aiTriage: (brand: string, issue: string, description = "") =>
    req<TriageResult>("/api/ai/triage", { method: "POST", body: JSON.stringify({ brand, issue, description }) }),

  listBookings: () => req<BookingItem[]>("/api/bookings"),
  createBooking: (data: Record<string, unknown>) =>
    req<{ code: string; status: string; assigned_executive: string | null; ticket_raised: string | null; triage: TriageResult }>("/api/bookings", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  assignExecutive: (code: string, execId: number) =>
    req(`/api/bookings/${code}/assign/${execId}`, { method: "POST" }),
  autoAssignAll: () => req<{ assigned_count: number }>("/api/bookings/auto-assign", { method: "POST" }),

  updateBookingStatus: (code: string, status: string, diagnosis?: string, quote_amount?: number) =>
    req<{ code: string; status: string; estimated_cost: number }>(`/api/bookings/${code}/status`, {
      method: "POST",
      body: JSON.stringify({ status, diagnosis, quote_amount }),
    }),

  listTickets: () => req<TicketItem[]>("/api/tickets"),
  createTicket: (data: { title: string; customer_name: string; priority: string; description: string }) =>
    req<TicketItem>("/api/tickets", { method: "POST", body: JSON.stringify(data) }),
  updateTicket: (code: string, patch: { column?: string; priority?: string }) =>
    req<TicketItem>(`/api/tickets/${code}`, { method: "PATCH", body: JSON.stringify(patch) }),

  listExecutives: () => req<ExecutiveItem[]>("/api/executives"),
  recommendExecutives: (skill = "L2 Hardware") =>
    req<Array<ExecutiveItem & { distance_km: number; eta_min: number; ai_score: number }>>(
      `/api/executives/recommend?skill=${encodeURIComponent(skill)}`
    ),

  getChat: (ticketCode: string) => req<ChatMsg[]>(`/api/chat/${ticketCode}`),
  postChat: (ticketCode: string, data: { sender: string; sender_name: string; content: string; ask_ai: boolean }) =>
    req<{ message: ChatMsg; ai_reply: ChatMsg | null }>(`/api/chat/${ticketCode}`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  listPayments: () => req<PaymentItem[]>("/api/payments"),
  createPaymentLink: (data: { ticket_code: string; customer_name: string; amount: number; method: string }) =>
    req<PaymentItem>("/api/payments/link", { method: "POST", body: JSON.stringify(data) }),
};
