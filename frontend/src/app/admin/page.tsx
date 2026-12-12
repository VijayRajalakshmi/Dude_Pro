"use client";

import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { api, BookingItem, TicketItem, ExecutiveItem, ChatMsg, PaymentItem, AuthUser } from "@/lib/api";
import { WorkspaceShell, NavItem } from "@/components/WorkspaceShell";

type Tab = "overview" | "bookings" | "tickets" | "chat" | "executives" | "payments";

const NAV_ITEMS: NavItem[] = [
  { key: "overview", label: "Dashboard", icon: "⊞", group: "YOUR WORKSPACE" },
  { key: "bookings", label: "Bookings", icon: "📅", group: "YOUR WORKSPACE" },
  { key: "tickets", label: "Tickets", icon: "🎫", group: "YOUR WORKSPACE" },
  { key: "chat", label: "Live Chat", icon: "💬", group: "YOUR WORKSPACE" },
  { key: "executives", label: "Engineers", icon: "🧑‍🔧", group: "STUDIO" },
  { key: "payments", label: "Payments", icon: "💳", group: "STUDIO" },
];

const KANBAN_COLS: Array<{ key: TicketItem["column"]; label: string; badge: string }> = [
  { key: "open", label: "Open", badge: "bg-[var(--surface-soft)] theme-muted" },
  { key: "progress", label: "In Progress", badge: "bg-sky-500/20 text-sky-300" },
  { key: "waiting", label: "Waiting Parts", badge: "bg-amber-500/20 text-amber-300" },
  { key: "escalated", label: "Escalated", badge: "bg-red-500/20 text-red-300" },
  { key: "resolved", label: "Resolved", badge: "bg-emerald-500/20 text-emerald-300" },
];

export default function AdminPage() {
  const [adminUser, setAdminUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginEmail, setLoginEmail] = useState("admin@gmail.com");
  const [loginPass, setLoginPass] = useState("");
  const [loginErr, setLoginErr] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>("overview");
  const [dateFilter, setDateFilter] = useState("Today");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [executives, setExecutives] = useState<ExecutiveItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [zones, setZones] = useState<Array<{ zone: string; total: number; online: number }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [activeTicket, setActiveTicket] = useState("FX-20481");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [reply, setReply] = useState("");
  const [askAi, setAskAi] = useState(false);
  const [linkAmount, setLinkAmount] = useState(3850);

  const [newEngName, setNewEngName] = useState("");
  const [newEngEmail, setNewEngEmail] = useState("");
  const [newEngPass, setNewEngPass] = useState("Engineer123@");
  const [newEngZone, setNewEngZone] = useState("Anna Nagar");
  const [newEngSkill, setNewEngSkill] = useState("L2 Hardware");
  const [newEngType, setNewEngType] = useState("Part-time");

  const notify = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 2800); };

  const loadAll = useCallback(async () => {
    try {
      const [b, t, e, p, an] = await Promise.all([api.listBookings(), api.listTickets(), api.listExecutives(), api.listPayments(), api.getAnalytics()]);
      setBookings(b); setTickets(t); setExecutives(e); setPayments(p); setZones(an.zones); setError(null);
    } catch { setError("Python FastAPI backend is not running on http://127.0.0.1:8000"); }
  }, []);

  async function manualAssign(code: string, execId: number) {
    if (!execId) return;
    await api.assignExecutive(code, execId);
    await loadAll();
    notify(`✅ Assigned engineer to #${code}`);
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem("fixflow_user");
      if (saved) {
        const u = JSON.parse(saved) as AuthUser;
        if (u.role === "admin") setAdminUser(u);
      }
    } catch {}
    setAuthChecked(true);
  }, []);

  useEffect(() => { if (adminUser) loadAll(); }, [adminUser, loadAll]);
  useEffect(() => { if (adminUser) api.getChat(activeTicket).then(setMessages).catch(() => {}); }, [adminUser, activeTicket]);

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginErr(null);
    try {
      const u = await api.login(loginEmail, loginPass);
      if (u.role !== "admin") { setLoginErr("Use admin@gmail.com / Admin123@."); return; }
      localStorage.setItem("fixflow_user", JSON.stringify(u));
      setAdminUser(u);
    } catch { setLoginErr("Invalid admin credentials."); }
  }

  function adminLogout() { localStorage.removeItem("fixflow_user"); setAdminUser(null); }

  async function addEngineer(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.createExecutive({ name: newEngName, email: newEngEmail, password: newEngPass, zone: newEngZone, skill_level: newEngSkill, work_type: newEngType });
      setNewEngName(""); setNewEngEmail("");
      await loadAll();
      notify(`✅ Added ${newEngType} engineer ${newEngName}`);
    } catch { notify("Could not add engineer (email may already exist)"); }
  }

  async function moveTicket(code: string, column: TicketItem["column"]) {
    await api.updateTicket(code, { column });
    await loadAll();
    notify(`Ticket #${code} moved to ${column}`);
  }

  async function autoAssign() {
    const res = await api.autoAssignAll();
    await loadAll();
    notify(`⚡ AI assigned ${res.assigned_count} open bookings`);
  }

  async function sendChat(preset?: string) {
    const text = (preset ?? reply).trim();
    if (!text) return;
    setReply("");
    await api.postChat(activeTicket, { sender: "admin", sender_name: "Sys Admin", content: text, ask_ai: askAi });
    setMessages(await api.getChat(activeTicket));
  }

  async function genPayLink() {
    const p = await api.createPaymentLink({
      ticket_code: activeTicket,
      customer_name: tickets.find((t) => t.code === activeTicket)?.customer_name || "Customer",
      amount: linkAmount,
      method: "UPI",
    });
    await loadAll();
    notify(`Payment link created: ${p.payment_link}`);
  }

  if (!authChecked) return null;

  if (!adminUser) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 text-[var(--ink)]">
        <div className="bento-card w-full max-w-md rounded-3xl p-8">
          <div className="flex items-center gap-2 text-lg font-extrabold text-[var(--ink)]">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-500 text-sm text-white">⚡</span>
            Dude Station <span className="rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-bold text-cyan-400">ADMIN</span>
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[var(--ink)]">System Administrator</h1>
          <p className="mt-1 text-xs theme-muted">Sign in with admin@gmail.com to open the control center.</p>
          <form onSubmit={handleAdminLogin} className="mt-5 space-y-3">
            <input type="email" required value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} className="w-full rounded-xl theme-input px-4 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-cyan-500" />
            <input type="password" required value={loginPass} onChange={(e) => setLoginPass(e.target.value)} className="w-full rounded-xl theme-input px-4 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-cyan-500" placeholder="Password (Admin123@)" />
            {loginErr && <div className="rounded-xl bg-red-500/20 px-3 py-2 text-xs font-semibold text-red-300">{loginErr}</div>}
            <button type="submit" className="w-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 py-3 text-sm font-bold text-white">Sign In →</button>
          </form>
          <div className="mt-4 flex items-center justify-between text-xs theme-muted">
            <button type="button" onClick={() => { setLoginEmail("admin@gmail.com"); setLoginPass("Admin123@"); }} className="font-semibold text-cyan-400 underline">Fill Admin Credentials</button>
            <Link href="/" className="hover:underline">← Website</Link>
          </div>
        </div>
      </div>
    );
  }

  const q = search.trim().toLowerCase();
  const filteredBookings = bookings.filter((b) =>
    (statusFilter === "All" || b.status === statusFilter) &&
    (!q || `${b.code} ${b.customer_name} ${b.brand} ${b.issue}`.toLowerCase().includes(q))
  );
  const filteredExecs = executives.filter((ex) => !q || `${ex.name} ${ex.zone} ${ex.skill_level}`.toLowerCase().includes(q));

  const meta: Record<Tab, { eyebrow: string; title: string; desc: string; cta?: { label: string; fn: () => void } }> = {
    overview: { eyebrow: "SERVICE CONTROL CENTER", title: "Dashboard", desc: "Monitor bookings, SLA health, and live field engineer capacity.", cta: { label: "⚡ Auto-Assign", fn: autoAssign } },
    bookings: { eyebrow: "DISPATCH MANAGEMENT", title: "Bookings", desc: "Assign engineers and track doorstep or pickup appointments.", cta: { label: "⚡ Auto-Assign", fn: autoAssign } },
    tickets: { eyebrow: "SLA MANAGEMENT", title: "Tickets", desc: "Track long-running repairs, parts waiting, and SLA escalations." },
    chat: { eyebrow: "SUPPORT INBOX", title: "Live Chat", desc: "Respond to customers, engineers, and send online payment links." },
    executives: { eyebrow: "FIELD TEAM", title: "Engineers", desc: "Create part-time or full-time engineers and monitor availability.", cta: { label: "⚡ Auto-Assign", fn: autoAssign } },
    payments: { eyebrow: "BILLING & LEDGER", title: "Payments", desc: "Track UPI, Card, Net Banking, and generate payment links." },
  };

  return (
    <>
      <WorkspaceShell
        roleLabel="System Admin"
        userName={adminUser.name}
        userSub="Operations Lead"
        navItems={NAV_ITEMS}
        activeKey={tab}
        onSelect={(k) => setTab(k as Tab)}
        onLogout={adminLogout}
        search={search}
        onSearch={setSearch}
        dateFilter={dateFilter}
        onDateFilter={setDateFilter}
        sectionEyebrow={meta[tab].eyebrow}
        sectionTitle={meta[tab].title}
        sectionDesc={meta[tab].desc}
        onRefresh={loadAll}
        primaryAction={meta[tab].cta ? { label: meta[tab].cta!.label, onClick: meta[tab].cta!.fn } : undefined}
      >
        {error && <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/15 p-3 text-xs font-semibold text-red-300">{error}</div>}

        {(tab === "overview" || tab === "bookings" || tab === "tickets") && (
          <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Total Bookings", bookings.length, "All scheduled repairs", "bento-blue"],
              ["Completed", bookings.filter((b) => b.status === "Completed").length, "Approved & delivered", "bento-emerald"],
              ["Open Tickets", tickets.filter((t) => t.column !== "resolved").length, "Active SLA tracking", "bento-amber"],
              ["Engineers Online", `${executives.filter((e) => e.status !== "offline").length} / ${executives.length}`, "Available to pick jobs", "bento-card"],
            ].map(([lbl, val, sub, cls]) => (
              <div key={String(lbl)} className={`${cls} rounded-2xl p-4`}>
                <div className="text-xs font-medium theme-muted">{lbl}</div>
                <div className="mt-2 text-3xl font-extrabold text-[var(--ink)]">{val}</div>
                <div className="mt-0.5 text-[11px] theme-muted">{sub}</div>
              </div>
            ))}
          </div>
        )}

        {(tab === "overview" || tab === "bookings") && (
          <div className="bento-card mb-5 grid gap-3 rounded-2xl p-4 sm:grid-cols-4">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search booking, ticket ID or customer…" className="rounded-xl theme-input px-3.5 py-2 text-xs text-[var(--ink)] outline-none sm:col-span-2" />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl theme-input px-3 py-2 text-xs text-[var(--ink)] outline-none">
              <option value="All">All Statuses</option><option value="Unassigned">Unassigned</option><option value="Assigned">Assigned</option><option value="In Progress">In Progress</option><option value="Completed">Completed</option>
            </select>
            <div className="flex items-center justify-end text-xs theme-muted">Showing <b className="mx-1 text-[var(--ink)]">{filteredBookings.length}</b> of {bookings.length}</div>
          </div>
        )}

        {tab === "overview" && (
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="bento-card rounded-2xl p-5 lg:col-span-8">
              <h3 className="mb-3 text-sm font-bold text-[var(--ink)]">Recent Bookings</h3>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border)] text-[11px] uppercase theme-muted">
                  <tr><th className="py-2">ID</th><th>Customer</th><th>Device &amp; Issue</th><th>Engineer</th><th>Payment</th><th>Status</th></tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredBookings.map((b) => (
                    <tr key={b.code} className="hover:bg-[var(--surface-soft)]">
                      <td className="py-2.5 font-mono font-bold text-cyan-400">#{b.code}</td>
                      <td className="font-semibold text-[var(--ink)]">{b.customer_name}</td>
                      <td className="theme-muted">{b.brand} · {b.issue}</td>
                      <td>{b.executive_name || <span className="rounded-full bg-red-500/20 px-2 py-0.5 font-semibold text-red-300">Unassigned</span>}</td>
                      <td className="theme-muted">{b.payment_status} ({b.payment_method})</td>
                      <td><span className="rounded-full bg-[var(--surface-soft)] px-2.5 py-0.5 font-semibold text-[var(--ink)]">{b.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="bento-card rounded-2xl p-5 lg:col-span-4">
              <h3 className="mb-3 text-sm font-bold text-[var(--ink)]">Active Engineers</h3>
              <div className="space-y-2.5">
                {filteredExecs.map((ex) => (
                  <div key={ex.id} className="flex items-center justify-between rounded-xl theme-input p-3 text-xs">
                    <div>
                      <div className="font-bold text-[var(--ink)]">{ex.name}</div>
                      <div className="text-[11px] theme-muted">{ex.zone} · {ex.work_type || "Part-time"}</div>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${ex.status === "offline" ? "bg-[var(--surface-soft)] theme-muted" : "bg-emerald-500/20 text-emerald-500"}`}>{ex.status}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Infrastructure Telemetry Row */}
            <div className="bento-card rounded-2xl p-5 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--ink)]">7-Day Service Volume &amp; Throughput</h3>
                <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-bold text-cyan-500">94% SLA Met</span>
              </div>
              <div className="mt-4 flex h-32 items-end gap-2.5">
                {[["Mon", 58], ["Tue", 74], ["Wed", 96], ["Thu", 82], ["Fri", 68], ["Sat", 90], ["Sun", 52]].map(([d, h], i) => (
                  <div key={String(d)} className="flex flex-1 flex-col items-center gap-1.5">
                    <div className={`w-full rounded-xl ${i === 2 ? "bg-gradient-to-t from-cyan-500 to-indigo-500" : "bg-cyan-500/25"}`} style={{ height: `${h}%` }} />
                    <span className="theme-muted text-[10px] font-semibold">{d}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bento-card rounded-2xl p-5 lg:col-span-5">
              <h3 className="mb-3 text-sm font-bold text-[var(--ink)]">Live Zone Coverage &amp; Capacity</h3>
              <div className="space-y-2.5 text-xs">
                {zones.map((z) => (
                  <div key={z.zone} className="theme-input rounded-xl p-2.5">
                    <div className="flex justify-between font-semibold"><span>{z.zone}</span><span className="text-cyan-500">{z.online} / {z.total} online</span></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "bookings" && (
          <div className="bento-card rounded-2xl p-5">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] text-[11px] uppercase theme-muted">
                <tr><th className="py-2">Code</th><th>Customer</th><th>Device / Issue</th><th>Mode</th><th>Slot</th><th>Engineer</th><th>Payment</th><th>Status</th></tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredBookings.map((b) => (
                  <tr key={b.code} className="hover:bg-[var(--surface-soft)]">
                    <td className="py-3 font-mono font-bold text-cyan-400">#{b.code}</td>
                    <td className="font-semibold text-[var(--ink)]">{b.customer_name}</td>
                    <td>{b.brand} · {b.issue}</td><td>{b.mode}</td><td>{b.slot}</td>
                    <td>
                      <select
                        value=""
                        onChange={(e) => manualAssign(b.code, Number(e.target.value))}
                        className="theme-input rounded-lg px-2 py-1 text-[11px]"
                      >
                        <option value="">{b.executive_name ? `✓ ${b.executive_name}` : "Assign Engineer…"}</option>
                        {executives.filter((ex) => ex.status !== "offline").map((ex) => (
                          <option key={ex.id} value={ex.id}>{ex.name} ({ex.zone})</option>
                        ))}
                      </select>
                    </td>
                    <td>{b.payment_status} ({b.payment_method})</td>
                    <td><span className="rounded-full bg-[var(--surface-soft)] px-2.5 py-0.5 font-semibold">{b.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "tickets" && (
          <div className="grid gap-4 lg:grid-cols-5">
            {KANBAN_COLS.map((col) => (
              <div key={col.key} className="bento-card rounded-2xl p-3.5">
                <div className="mb-3 flex items-center justify-between">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${col.badge}`}>{col.label}</span>
                  <span className="text-xs font-bold theme-muted">{tickets.filter((t) => t.column === col.key).length}</span>
                </div>
                <div className="space-y-2.5">
                  {tickets.filter((t) => t.column === col.key).map((t) => (
                    <div key={t.code} className="rounded-xl theme-input p-3 text-xs">
                      <div className="flex justify-between font-mono font-bold text-cyan-400"><span>#{t.code}</span><span className="theme-muted">{t.sla_text}</span></div>
                      <div className="mt-1 font-bold text-[var(--ink)]">{t.title}</div>
                      <div className="mt-1 theme-muted">👤 {t.customer_name} · 🧑‍🔧 {t.executive_name || "Unassigned"}</div>
                      <div className="mt-2.5 flex gap-1.5">
                        {col.key !== "escalated" && col.key !== "resolved" && (
                          <button onClick={() => moveTicket(t.code, "escalated")} className="rounded-lg bg-red-500/20 px-2 py-0.5 text-[10px] font-bold text-red-300">Escalate</button>
                        )}
                        {col.key !== "resolved" && (
                          <button onClick={() => moveTicket(t.code, "resolved")} className="rounded-lg bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">Resolve</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "chat" && (
          <div className="grid h-[65vh] gap-4 lg:grid-cols-12">
            <div className="bento-card overflow-y-auto rounded-2xl p-3 lg:col-span-4">
              {tickets.map((t) => (
                <button key={t.code} onClick={() => setActiveTicket(t.code)} className={`mb-1.5 w-full rounded-xl p-3 text-left text-xs ${activeTicket === t.code ? "border border-cyan-500/40 bg-cyan-500/20 text-cyan-300" : "bg-[var(--surface-soft)] hover:bg-[var(--surface-soft)]"}`}>
                  <div className="font-mono font-bold">#{t.code} · {t.customer_name}</div>
                  <div className="truncate opacity-75">{t.title}</div>
                </button>
              ))}
            </div>
            <div className="bento-card flex flex-col rounded-2xl p-4 lg:col-span-8">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <div className="text-sm font-bold text-[var(--ink)]">Chat · #{activeTicket}</div>
                <button onClick={() => sendChat(`💳 Payment link: https://pay.dudestation.in/${activeTicket} · ₹${linkAmount}`)} className="rounded-xl bg-cyan-500 px-3.5 py-1.5 text-xs font-bold text-white">Send Payment Link</button>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto py-4 text-xs">
                {messages.map((m) => (
                  <div key={m.id} className={`max-w-[75%] rounded-2xl px-3.5 py-2 ${m.sender === "admin" ? "ml-auto bg-cyan-500 text-white" : "bg-[var(--surface-soft)] text-[var(--ink)]"}`}>
                    <div className="text-[10px] opacity-60">{m.sender_name || m.sender}</div>
                    <div>{m.content}</div>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 border-t border-[var(--border)] pt-3">
                <label className="flex items-center gap-1 text-xs theme-muted"><input type="checkbox" checked={askAi} onChange={(e) => setAskAi(e.target.checked)} /> AI reply</label>
                <input value={reply} onChange={(e) => setReply(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendChat()} placeholder="Type a reply…" className="flex-1 rounded-xl theme-input px-3.5 py-2 text-xs text-[var(--ink)] outline-none" />
                <button onClick={() => sendChat()} className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-white">Send</button>
              </div>
            </div>
          </div>
        )}

        {tab === "executives" && (
          <div className="space-y-5">
            <form onSubmit={addEngineer} className="bento-card grid gap-3 rounded-2xl p-5 md:grid-cols-6">
              <div className="md:col-span-6 text-sm font-bold text-[var(--ink)]">+ Create Field Engineer (Part-time / Full-time)</div>
              <input required value={newEngName} onChange={(e) => setNewEngName(e.target.value)} placeholder="Full Name" className="rounded-xl theme-input px-3 py-2 text-xs text-[var(--ink)] outline-none" />
              <input required type="email" value={newEngEmail} onChange={(e) => setNewEngEmail(e.target.value)} placeholder="Email ID" className="rounded-xl theme-input px-3 py-2 text-xs text-[var(--ink)] outline-none" />
              <input required value={newEngPass} onChange={(e) => setNewEngPass(e.target.value)} placeholder="Password" className="rounded-xl theme-input px-3 py-2 text-xs text-[var(--ink)] outline-none" />
              <select value={newEngZone} onChange={(e) => setNewEngZone(e.target.value)} className="rounded-xl theme-input px-3 py-2 text-xs text-[var(--ink)]">
                <option>Anna Nagar</option><option>T. Nagar</option><option>Velachery</option><option>OMR</option><option>Adyar</option>
              </select>
              <select value={newEngType} onChange={(e) => setNewEngType(e.target.value)} className="rounded-xl theme-input px-3 py-2 text-xs text-[var(--ink)]">
                <option>Part-time</option><option>Full-time</option>
              </select>
              <button type="submit" className="rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-xs font-bold text-white">Add Engineer</button>
            </form>

            <div className="grid gap-4 md:grid-cols-3">
              {filteredExecs.map((ex) => (
                <div key={ex.id} className="bento-card rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-[var(--ink)]">{ex.name}</div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${ex.status === "offline" ? "bg-[var(--surface-soft)] theme-muted" : "bg-emerald-500/20 text-emerald-300"}`}>{ex.status}</span>
                  </div>
                  <div className="mt-1 text-xs theme-muted">📍 {ex.zone} · {ex.skill_level} · {ex.work_type || "Part-time"}</div>
                  {ex.email && <div className="mt-0.5 font-mono text-[11px] text-cyan-300">{ex.email}</div>}
                  <div className="mt-2 text-xs font-semibold text-amber-400">★ {ex.rating} · {ex.jobs_today} jobs today</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "payments" && (
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="bento-card rounded-2xl p-5 lg:col-span-8">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border)] text-[11px] uppercase theme-muted">
                  <tr><th className="py-2">Txn</th><th>Ticket</th><th>Customer</th><th>Method</th><th>Amount</th><th>Status</th></tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {payments.map((p) => (
                    <tr key={p.txn_id}>
                      <td className="py-2.5 font-mono font-bold text-cyan-400">{p.txn_id}</td>
                      <td className="font-mono">#{p.ticket_code}</td>
                      <td className="text-[var(--ink)]">{p.customer_name}</td><td>{p.method}</td>
                      <td className="font-bold text-[var(--ink)]">₹{p.amount.toLocaleString("en-IN")}</td>
                      <td><span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-semibold text-emerald-300">{p.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="bento-card rounded-2xl p-5 lg:col-span-4">
              <h3 className="text-sm font-bold text-[var(--ink)]">Create Payment Link</h3>
              <div className="mt-3 space-y-3 text-xs">
                <select value={activeTicket} onChange={(e) => setActiveTicket(e.target.value)} className="w-full rounded-xl theme-input px-3 py-2 text-[var(--ink)]">
                  {tickets.map((t) => <option key={t.code} value={t.code}>#{t.code} · {t.customer_name}</option>)}
                </select>
                <input type="number" value={linkAmount} onChange={(e) => setLinkAmount(Number(e.target.value))} className="w-full rounded-xl theme-input px-3 py-2 text-[var(--ink)]" />
                <button onClick={genPayLink} className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 py-2.5 font-bold text-white">Generate Payment Link</button>
              </div>
            </div>
          </div>
        )}
      </WorkspaceShell>

      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full border border-cyan-500/40 bg-[#111c28] px-5 py-2.5 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </>
  );
}
