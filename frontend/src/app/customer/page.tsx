"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, AuthUser, BookingItem, TicketItem, PaymentItem, ChatMsg } from "@/lib/api";
import { WorkspaceShell, NavItem } from "@/components/WorkspaceShell";
import { Laptop3DViewer } from "@/components/Laptop3DViewer";

type Tab = "repairs" | "vault" | "tickets" | "chat" | "payments" | "profile";

const NAV_ITEMS: NavItem[] = [
  { key: "repairs", label: "My Repairs", icon: "💻", group: "YOUR WORKSPACE" },
  { key: "vault", label: "Device Vault", icon: "🛡️", group: "YOUR WORKSPACE" },
  { key: "tickets", label: "Tickets & Standby", icon: "🎫", group: "YOUR WORKSPACE" },
  { key: "chat", label: "Support Chat", icon: "💬", group: "YOUR WORKSPACE" },
  { key: "payments", label: "Invoices & Pay", icon: "💳", group: "BILLING" },
  { key: "profile", label: "Profile & Queries", icon: "👤", group: "ACCOUNT" },
];

const SAVED_LAPTOPS = [
  { name: "Dell Inspiron 15", serial: "DL-9942-IND", warranty: "Dude Care+ Active (240d left)", health: "92%" },
  { name: "MacBook Air M2", serial: "FVFX-8812-APP", warranty: "Pay-per-Visit", health: "86%" },
];

export default function CustomerDashboardPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checked, setChecked] = useState(false);
  const [tab, setTab] = useState<Tab>("repairs");
  const [dateFilter, setDateFilter] = useState("Today");
  const [search, setSearch] = useState("");
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [activeTicket, setActiveTicket] = useState("FX-20481");
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [inspectIssue, setInspectIssue] = useState("Screen");
  const [toast, setToast] = useState<string | null>(null);

  const [profPhone, setProfPhone] = useState("+91 98400 12345");
  const [profAddress, setProfAddress] = useState("12, 3rd Avenue, Anna Nagar, Chennai");
  const [qTitle, setQTitle] = useState("");
  const [qPriority, setQPriority] = useState("High");
  const [qDesc, setQDesc] = useState("");

  const notify = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2800); };

  const load = useCallback(async () => {
    try {
      const [b, t, p] = await Promise.all([api.listBookings(), api.listTickets(), api.listPayments()]);
      setBookings(b); setTickets(t); setPayments(p);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("fixflow_user");
      if (saved) setUser(JSON.parse(saved) as AuthUser);
    } catch {}
    setChecked(true);
    load();
  }, [load]);

  useEffect(() => { api.getChat(activeTicket).then(setMsgs).catch(() => {}); }, [activeTicket]);

  function logout() { localStorage.removeItem("fixflow_user"); setUser(null); }

  async function sendChat(preset?: string) {
    const text = (preset ?? chatInput).trim();
    if (!text) return;
    setChatInput("");
    await api.postChat(activeTicket, { sender: "customer", sender_name: user?.name || "Customer", content: text, ask_ai: true });
    setMsgs(await api.getChat(activeTicket));
  }

  async function raiseQuery(e: React.FormEvent) {
    e.preventDefault();
    if (!qTitle.trim()) return;
    const tk = await api.createTicket({ title: qTitle.trim(), customer_name: user?.name || "Customer", priority: qPriority, description: qDesc.trim() });
    setQTitle(""); setQDesc("");
    setActiveTicket(tk.code);
    await load();
    setTab("tickets");
    notify(`✅ Support Ticket #${tk.code} raised!`);
  }

  async function escalateTicket(code: string) {
    await api.updateTicket(code, { column: "escalated", priority: "Critical" });
    await load();
    notify(`⚠️ Ticket #${code} escalated to Service Supervisor`);
  }

  if (!checked) return null;

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 text-[var(--ink)]">
        <div className="bento-card w-full max-w-md rounded-3xl p-8 text-center">
          <div className="text-3xl">💻</div>
          <h1 className="mt-3 text-xl font-extrabold text-[var(--ink)]">Customer Workspace</h1>
          <p className="mt-1 text-xs theme-muted">Sign in with Pravin@gmail.com or Priya@gmail.com to view repairs, tickets &amp; 3D diagnostics.</p>
          <Link href="/login" className="mt-5 inline-block w-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 py-3 text-sm font-bold text-white">Sign In →</Link>
        </div>
      </div>
    );
  }

  const q = search.trim().toLowerCase();
  const filtered = bookings.filter((b) => !q || `${b.code} ${b.brand} ${b.issue}`.toLowerCase().includes(q));

  return (
    <>
      <WorkspaceShell
        roleLabel="Customer"
        userName={user.name}
        userSub={user.email}
        navItems={NAV_ITEMS}
        activeKey={tab}
        onSelect={(k) => setTab(k as Tab)}
        onLogout={logout}
        search={search}
        onSearch={setSearch}
        dateFilter={dateFilter}
        onDateFilter={setDateFilter}
        sectionEyebrow="CUSTOMER PORTAL"
        sectionTitle={
          tab === "repairs" ? "My Repairs & 3D Inspector" :
          tab === "tickets" ? "Tickets & Support Queries" :
          tab === "chat" ? "Customer Support Chat" :
          tab === "payments" ? "Invoices & Online Pay" : "Profile & Raise Query"
        }
        sectionDesc="Inspect your laptop issue in 3D, manage tickets, chat with support, or raise a new query."
        onRefresh={load}
        primaryAction={{ label: "+ Raise Query", onClick: () => setTab("profile") }}
      >
        <div className="mb-5 grid gap-4 sm:grid-cols-3">
          <div className="bento-blue rounded-2xl p-4"><div className="text-xs theme-muted">Active Bookings</div><div className="mt-2 text-2xl font-extrabold text-[var(--ink)]">{bookings.length}</div></div>
          <div className="bento-amber rounded-2xl p-4"><div className="text-xs theme-muted">Open Tickets</div><div className="mt-2 text-2xl font-extrabold text-[var(--ink)]">{tickets.filter((t) => t.column !== "resolved").length}</div></div>
          <div className="bento-emerald rounded-2xl p-4"><div className="text-xs theme-muted">Total Paid</div><div className="mt-2 text-2xl font-extrabold text-[var(--ink)]">₹{payments.filter((p) => p.status === "Paid").reduce((s, p) => s + p.amount, 0).toLocaleString("en-IN")}</div></div>
        </div>

        {tab === "repairs" && (
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="bento-card rounded-2xl p-5 lg:col-span-7">
              <h3 className="mb-3 text-sm font-bold text-[var(--ink)]">My Bookings</h3>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border)] text-[11px] uppercase theme-muted">
                  <tr><th className="py-2">Code</th><th>Device &amp; Issue</th><th>Engineer</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filtered.map((b) => (
                    <tr key={b.code} className="hover:bg-[var(--surface-soft)]">
                      <td className="py-3 font-mono font-bold text-cyan-400">#{b.code}</td>
                      <td className="font-semibold text-[var(--ink)]">{b.brand} · {b.issue}</td>
                      <td className="theme-muted">{b.executive_name || "Assigning…"}</td>
                      <td><span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-bold text-emerald-300">{b.status}</span></td>
                      <td className="flex gap-1 py-2.5">
                        <button onClick={() => setInspectIssue(b.issue)} className="rounded-lg border border-[var(--border)] px-2 py-1 text-[10px] font-bold hover:border-cyan-400">3D View</button>
                        <button onClick={() => { setActiveTicket(b.code); setTab("chat"); }} className="rounded-lg bg-cyan-500 px-2 py-1 text-[10px] font-bold text-white">Chat</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bento-card rounded-2xl p-5 lg:col-span-5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--ink)]">3D Hardware Fault Inspector</h3>
                <select value={inspectIssue} onChange={(e) => setInspectIssue(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[#0d1620] px-2 py-1 text-xs font-semibold text-[var(--ink)]">
                  <option>Screen</option><option>Keyboard</option><option>Battery</option><option>No Power</option><option>Overheating</option>
                </select>
              </div>
              <Laptop3DViewer activeIssue={inspectIssue} height={240} />
            </div>

            <div className="bento-card rounded-2xl p-5 lg:col-span-12">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--ink)]">Live Repair Infrastructure · Ticket #FX-20481</h3>
                <span className="rounded-full bg-cyan-500/15 px-3 py-0.5 text-[10px] font-bold text-cyan-500">SLA: 2d 4h remaining</span>
              </div>
              <div className="mt-4 grid gap-3 text-xs sm:grid-cols-4">
                {[
                  ["1. Booked", "Visit fee ₹199 paid via UPI", true],
                  ["2. AI + Engineer Check", "Arun K. verified Display IC fault", true],
                  ["3. Lab & Parts", "OEM IC ordered · Standby eligible", true],
                  ["4. QC & Delivery", "Pending final inspection", false],
                ].map(([st, d, done]) => (
                  <div key={String(st)} className={`rounded-xl p-3 ${done ? "bento-emerald" : "theme-input"}`}>
                    <div className="font-bold">{st}</div>
                    <div className="theme-muted mt-0.5 text-[11px]">{d}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "vault" && (
          <div className="grid gap-4 md:grid-cols-2">
            {SAVED_LAPTOPS.map((lap) => (
              <div key={lap.serial} className="bento-card rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <div className="text-base font-extrabold">{lap.name}</div>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">Health {lap.health}</span>
                </div>
                <div className="theme-muted mt-1 font-mono text-xs">S/N: {lap.serial}</div>
                <div className="mt-2 text-xs font-semibold text-cyan-500">{lap.warranty}</div>
                <div className="mt-4 flex gap-2">
                  <Link href="/" className="rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-3.5 py-1.5 text-xs font-bold text-white">Book Service</Link>
                  <button onClick={() => { setInspectIssue("Battery"); setTab("repairs"); }} className="theme-input rounded-xl px-3.5 py-1.5 text-xs font-bold">3D Inspect</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "tickets" && (
          <div className="grid gap-4 md:grid-cols-2">
            {tickets.map((t) => (
              <div key={t.code} className="bento-card rounded-2xl p-4 text-xs">
                <div className="flex justify-between font-mono font-bold text-cyan-500"><span>#{t.code}</span><span className="rounded-full bg-amber-500/20 px-2 py-0.5">{t.sla_text}</span></div>
                <div className="mt-1 text-sm font-bold">{t.title}</div>
                <div className="theme-muted mt-1">Stage: <b className="capitalize">{t.column}</b> · Priority: <b>{t.priority}</b> · Engineer: {t.executive_name || "Assigning"}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => { setActiveTicket(t.code); setTab("chat"); }} className="rounded-lg bg-cyan-500 px-3 py-1 font-bold text-white">💬 Open Chat</button>
                  <button onClick={() => notify(`💻 Standby laptop requested for #${t.code} — dispatch will call in 15m`)} className="theme-input rounded-lg px-3 py-1 font-bold">💻 Request Standby Laptop</button>
                  {t.column !== "escalated" && t.column !== "resolved" && (
                    <button onClick={() => escalateTicket(t.code)} className="rounded-lg bg-red-500/20 px-3 py-1 font-bold text-red-500">⚠️ Escalate SLA</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "chat" && (
          <div className="grid h-[60vh] gap-4 lg:grid-cols-12">
            <div className="bento-card overflow-y-auto rounded-2xl p-3 lg:col-span-4">
              <div className="mb-2 text-xs font-bold uppercase theme-muted">Select Ticket Thread</div>
              {tickets.map((t) => (
                <button key={t.code} onClick={() => setActiveTicket(t.code)} className={`mb-1.5 w-full rounded-xl p-3 text-left text-xs ${activeTicket === t.code ? "border border-cyan-500/40 bg-cyan-500/20 text-cyan-300" : "bg-[var(--surface-soft)] hover:bg-[var(--surface-soft)]"}`}>
                  <div className="font-mono font-bold">#{t.code}</div>
                  <div className="truncate opacity-80">{t.title}</div>
                </button>
              ))}
            </div>
            <div className="bento-card flex flex-col rounded-2xl p-4 lg:col-span-8">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-2 text-sm font-bold text-[var(--ink)]">
                <span>Support Chat · #{activeTicket}</span>
                <button onClick={() => escalateTicket(activeTicket)} className="rounded-lg bg-red-500/20 px-2.5 py-1 text-[11px] font-bold text-red-300">Escalate</button>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto py-3 text-xs">
                {msgs.map((m) => (
                  <div key={m.id} className={`max-w-[75%] rounded-2xl px-3.5 py-2 ${m.sender === "customer" ? "ml-auto bg-cyan-500 text-white" : "bg-[var(--surface-soft)] text-[var(--ink)]"}`}>
                    <div className="text-[10px] opacity-60">{m.sender_name || m.sender}</div>
                    <div>{m.content}</div>
                  </div>
                ))}
              </div>
              <div className="mb-2 flex flex-wrap gap-1.5 text-[11px]">
                <button onClick={() => sendChat("Track my ticket status")} className="rounded-full theme-input px-3 py-1 font-semibold hover:border-cyan-400">Track status</button>
                <button onClick={() => sendChat("Send my UPI payment link")} className="rounded-full theme-input px-3 py-1 font-semibold hover:border-cyan-400">Payment link</button>
                <button onClick={() => sendChat("Please connect me to a human manager")} className="rounded-full theme-input px-3 py-1 font-semibold hover:border-cyan-400">Talk to manager</button>
              </div>
              <div className="flex gap-2 border-t border-[var(--border)] pt-3">
                <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendChat()} placeholder="Message technician or DudeBot AI…" className="flex-1 rounded-xl theme-input px-3.5 py-2 text-xs text-[var(--ink)] outline-none" />
                <button onClick={() => sendChat()} className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-white">Send</button>
              </div>
            </div>
          </div>
        )}

        {tab === "payments" && (
          <div className="bento-card rounded-2xl p-5">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] text-[11px] uppercase theme-muted">
                <tr><th className="py-2">Txn</th><th>Ticket</th><th>Method</th><th>Amount</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {payments.map((p) => (
                  <tr key={p.txn_id}>
                    <td className="py-2.5 font-mono font-bold text-cyan-400">{p.txn_id}</td>
                    <td className="font-mono">#{p.ticket_code}</td><td>{p.method}</td>
                    <td className="font-bold text-[var(--ink)]">₹{p.amount.toLocaleString("en-IN")}</td>
                    <td><span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-semibold text-emerald-300">{p.status}</span></td>
                    <td><button onClick={() => notify(`Receipt downloaded for ${p.txn_id}`)} className="rounded-lg border border-[var(--border)] px-2.5 py-1 text-[10px] font-bold">Invoice</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "profile" && (
          <div className="grid gap-5 md:grid-cols-2">
            <div className="bento-card rounded-2xl p-5">
              <h3 className="text-sm font-bold text-[var(--ink)]">My Profile</h3>
              <div className="mt-3 space-y-3 text-xs">
                <div><label className="theme-muted">Full Name</label><input value={user.name} disabled className="mt-1 w-full rounded-xl theme-input px-3 py-2 font-semibold theme-muted" /></div>
                <div><label className="theme-muted">Email</label><input value={user.email} disabled className="mt-1 w-full rounded-xl theme-input px-3 py-2 font-mono theme-muted" /></div>
                <div><label className="theme-muted">Mobile</label><input value={profPhone} onChange={(e) => setProfPhone(e.target.value)} className="mt-1 w-full rounded-xl theme-input px-3 py-2 text-[var(--ink)]" /></div>
                <div><label className="theme-muted">Service Address</label><textarea value={profAddress} onChange={(e) => setProfAddress(e.target.value)} rows={2} className="mt-1 w-full rounded-xl theme-input px-3 py-2 text-[var(--ink)]" /></div>
                <button onClick={() => notify("✅ Profile preferences saved")} className="rounded-xl bg-cyan-500 px-4 py-2 font-bold text-white">Save Profile</button>
              </div>
            </div>

            <form onSubmit={raiseQuery} className="bento-card rounded-2xl p-5">
              <h3 className="text-sm font-bold text-[var(--ink)]">Raise a Support Query / Ticket</h3>
              <p className="mt-0.5 text-xs theme-muted">Need help with a repair, billing, or warranty? Open a tracked ticket.</p>
              <div className="mt-3 space-y-3 text-xs">
                <input required value={qTitle} onChange={(e) => setQTitle(e.target.value)} placeholder="Query subject (e.g. Screen flickering after repair)" className="w-full rounded-xl theme-input px-3 py-2 text-[var(--ink)]" />
                <select value={qPriority} onChange={(e) => setQPriority(e.target.value)} className="w-full rounded-xl theme-input px-3 py-2 text-[var(--ink)]">
                  <option>Normal</option><option>High</option><option>Critical</option>
                </select>
                <textarea value={qDesc} onChange={(e) => setQDesc(e.target.value)} rows={3} placeholder="Describe your query…" className="w-full rounded-xl theme-input px-3 py-2 text-[var(--ink)]" />
                <button type="submit" className="w-full rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 py-2.5 font-bold text-white">Submit Support Ticket →</button>
              </div>
            </form>
          </div>
        )}
      </WorkspaceShell>
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full border border-cyan-500/40 bg-[#111c28] px-5 py-2.5 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </>
  );
}
