"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, AuthUser, BookingItem, ExecutiveItem, ChatMsg } from "@/lib/api";
import { WorkspaceShell, NavItem } from "@/components/WorkspaceShell";

type Tab = "desk" | "open" | "assigned" | "chat" | "profile";

const NAV_ITEMS: NavItem[] = [
  { key: "desk", label: "Daily Desk", icon: "📋", group: "YOUR WORKSPACE" },
  { key: "open", label: "Open Jobs Queue", icon: "⚡", group: "YOUR WORKSPACE" },
  { key: "assigned", label: "My Assigned Jobs", icon: "✓", group: "YOUR WORKSPACE" },
  { key: "chat", label: "Customer Chat", icon: "💬", group: "YOUR WORKSPACE" },
  { key: "profile", label: "My Profile", icon: "👤", group: "ACCOUNT" },
];

export default function EngineerPortalPage() {
  const [engUser, setEngUser] = useState<AuthUser | null>(null);
  const [checked, setChecked] = useState(false);
  const [email, setEmail] = useState("arun@gmail.com");
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>("desk");
  const [dateFilter, setDateFilter] = useState("Today");
  const [search, setSearch] = useState("");
  const [me, setMe] = useState<ExecutiveItem | null>(null);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Diagnosis / Quote modal & UPI QR modal & Chat
  const [diagJob, setDiagJob] = useState<BookingItem | null>(null);
  const [diagNotes, setDiagNotes] = useState("");
  const [diagQuote, setDiagQuote] = useState(3850);
  const [qrJob, setQrJob] = useState<BookingItem | null>(null);
  const [chatCode, setChatCode] = useState("FX-20512");
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState("");

  const notify = (m: string) => { setToast(m); setTimeout(() => setToast(null), 2800); };

  const loadData = useCallback(async (execId: number) => {
    try {
      const [execs, bks] = await Promise.all([api.listExecutives(), api.listBookings()]);
      setMe(execs.find((e) => e.id === execId) || null);
      setBookings(bks);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("fixflow_user");
      if (saved) {
        const u = JSON.parse(saved) as AuthUser;
        if (u.role === "engineer" && u.executive_id) { setEngUser(u); loadData(u.executive_id); }
      }
    } catch {}
    setChecked(true);
  }, [loadData]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginErr(null);
    try {
      const u = await api.login(email, password);
      if (u.role !== "engineer" || !u.executive_id) { setLoginErr("Use an Engineer ID (arun@gmail.com, divya@gmail.com, or karthik@gmail.com)."); return; }
      localStorage.setItem("fixflow_user", JSON.stringify(u));
      setEngUser(u);
      loadData(u.executive_id);
    } catch { setLoginErr("Invalid engineer email or password."); }
  }

  async function toggleOnline() {
    if (!me) return;
    const next = me.status === "offline" ? "available" : "offline";
    await api.setAvailability(me.id, next);
    await loadData(me.id);
    notify(next === "available" ? "🟢 You are now Online — pick any open job!" : "⚫ You are now Offline");
  }

  async function pick(code: string) {
    if (!me) return;
    try {
      await api.pickJob(me.id, code);
      await loadData(me.id);
      notify(`✅ Picked job #${code}!`);
    } catch (err) { notify(err instanceof Error ? err.message : "Go Online first to pick jobs"); }
  }

  useEffect(() => {
    if (engUser) api.getChat(chatCode).then(setMsgs).catch(() => {});
  }, [engUser, chatCode]);

  async function submitDiagnosis(e: React.FormEvent) {
    e.preventDefault();
    if (!me || !diagJob) return;
    await api.updateBookingStatus(diagJob.code, "In Progress", diagNotes, diagQuote);
    setDiagJob(null);
    await loadData(me.id);
    notify(`✅ Diagnosis & quote ₹${diagQuote} sent to customer for #${diagJob.code}`);
  }

  async function sendEngChat() {
    if (!chatInput.trim() || !engUser) return;
    const text = chatInput.trim();
    setChatInput("");
    await api.postChat(chatCode, { sender: "executive", sender_name: engUser.name, content: text, ask_ai: false });
    setMsgs(await api.getChat(chatCode));
  }

  async function setJobStatus(code: string, status: string) {
    if (!me) return;
    await api.updateBookingStatus(code, status);
    await loadData(me.id);
    notify(`✅ Job #${code} marked ${status}`);
  }

  function logout() { localStorage.removeItem("fixflow_user"); setEngUser(null); setMe(null); }

  if (!checked) return null;

  if (!engUser) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 text-[var(--ink)]">
        <div className="bento-card w-full max-w-md rounded-3xl p-8">
          <div className="flex items-center gap-2 text-lg font-extrabold text-[var(--ink)]">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-500 text-sm text-white">⚡</span>
            Dude Station <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">ENGINEER</span>
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-[var(--ink)]">Field Engineer Workspace</h1>
          <p className="mt-1 text-xs theme-muted">Toggle part-time availability and pick open laptop repair jobs.</p>
          <form onSubmit={handleLogin} className="mt-5 space-y-3">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl theme-input px-4 py-2.5 text-sm text-[var(--ink)] outline-none" />
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl theme-input px-4 py-2.5 text-sm text-[var(--ink)] outline-none" placeholder="Password" />
            {loginErr && <div className="rounded-xl bg-red-500/20 px-3 py-2 text-xs font-semibold text-red-300">{loginErr}</div>}
            <button type="submit" className="w-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 py-3 text-sm font-bold text-white">Sign In as Engineer →</button>
          </form>
          <div className="mt-5 space-y-1.5 rounded-2xl theme-input p-3 text-xs">
            <div className="font-bold text-emerald-300">3 Demo Engineer IDs</div>
            {[
              ["Arun Kumar (Part-time)", "arun@gmail.com", "Arun123@"],
              ["Divya S (Part-time)", "divya@gmail.com", "Divya123@"],
              ["Karthik R (Full-time)", "karthik@gmail.com", "Karthik123@"],
            ].map(([lbl, em, pw]) => (
              <button key={em} type="button" onClick={() => { setEmail(em); setPassword(pw); }} className="flex w-full justify-between rounded-lg bg-[var(--surface-soft)] px-3 py-1.5 text-left hover:bg-cyan-500/20">
                <span className="font-semibold text-[var(--ink)]">{lbl}</span><span className="font-mono text-[10px] text-cyan-300">{em}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 text-center text-xs"><Link href="/" className="font-semibold text-cyan-400 hover:underline">← Website</Link></div>
        </div>
      </div>
    );
  }

  const isOnline = me ? me.status !== "offline" : false;
  const q = search.trim().toLowerCase();
  const openJobs = bookings.filter((b) => b.status === "Unassigned" && (!q || `${b.code} ${b.brand} ${b.issue}`.toLowerCase().includes(q)));
  const myJobs = bookings.filter((b) => b.executive_name === engUser.name && (!q || `${b.code} ${b.brand} ${b.issue}`.toLowerCase().includes(q)));

  return (
    <>
      <WorkspaceShell
        roleLabel={`${me?.work_type || "Part-time"} Engineer`}
        userName={engUser.name}
        userSub={`${me?.zone || "Chennai"} · ${me?.skill_level || "L3"}`}
        navItems={NAV_ITEMS}
        activeKey={tab}
        onSelect={(k) => setTab(k as Tab)}
        onLogout={logout}
        search={search}
        onSearch={setSearch}
        dateFilter={dateFilter}
        onDateFilter={setDateFilter}
        sectionEyebrow="FIELD OPERATIONS"
        sectionTitle={tab === "desk" ? "Daily Desk" : tab === "open" ? "Open Jobs Queue" : tab === "assigned" ? "My Assigned Jobs" : tab === "chat" ? "Customer Chat" : "My Profile"}
        sectionDesc="Toggle your availability online to pick open customer repair jobs."
        onRefresh={() => me && loadData(me.id)}
        primaryAction={{ label: isOnline ? "Go Offline" : "⚡ Go Online", onClick: toggleOnline }}
      >
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className={`${isOnline ? "bento-emerald" : "bento-card"} rounded-2xl p-4`}>
            <div className="theme-muted flex items-center justify-between text-[11px] font-semibold">
              <span>Availability</span>
              <span className={`h-2.5 w-2.5 rounded-full ${isOnline ? "bg-emerald-400 animate-ping" : "bg-slate-500"}`} />
            </div>
            <div className="mt-1.5 text-xl font-extrabold sm:text-2xl">{isOnline ? "Online" : "Offline"}</div>
          </div>
          <div className="bento-amber rounded-2xl p-4"><div className="theme-muted text-[11px] font-semibold">Open Queue</div><div className="mt-1.5 text-xl font-extrabold tabular-nums sm:text-2xl">{openJobs.length}</div></div>
          <div className="bento-blue rounded-2xl p-4"><div className="theme-muted text-[11px] font-semibold">My Assigned Jobs</div><div className="mt-1.5 text-xl font-extrabold tabular-nums sm:text-2xl">{myJobs.length}</div></div>
          <div className="bento-emerald rounded-2xl p-4"><div className="theme-muted text-[11px] font-semibold">Est. Payout (70%)</div><div className="mt-1.5 text-xl font-extrabold tabular-nums sm:text-2xl">₹{Math.round(myJobs.reduce((s, j) => s + j.estimated_cost * 0.7, 0)).toLocaleString("en-IN")}</div></div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {(tab === "desk" || tab === "open") && (
            <div className="bento-card rounded-2xl p-5">
              <h3 className="mb-3 text-sm font-bold text-[var(--ink)]">Open Jobs Queue ({openJobs.length})</h3>
              {openJobs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-xs theme-muted">No unassigned jobs right now</div>
              ) : (
                <div className="space-y-2.5">
                  {openJobs.map((b) => (
                    <div key={b.code} className="rounded-xl theme-input p-3.5 text-xs">
                      <div className="flex justify-between font-mono font-bold text-cyan-400"><span>#{b.code}</span><span>{b.mode} · {b.slot}</span></div>
                      <div className="mt-1 text-sm font-bold text-[var(--ink)]">{b.brand} · {b.issue}</div>
                      <div className="mt-0.5 theme-muted">👤 {b.customer_name} · Est. ₹{b.estimated_cost.toLocaleString("en-IN")}</div>
                      <button onClick={() => pick(b.code)} disabled={!isOnline} className={`mt-3 w-full rounded-xl py-2 font-bold ${isOnline ? "bg-gradient-to-r from-cyan-500 to-indigo-500 text-white" : "bg-[var(--surface-soft)] text-slate-500"}`}>
                        {isOnline ? "Pick Job →" : "Go Online to Pick"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {(tab === "desk" || tab === "assigned") && (
            <div className="bento-card rounded-2xl p-5">
              <h3 className="mb-3 text-sm font-bold text-[var(--ink)]">My Assigned Jobs ({myJobs.length})</h3>
              {myJobs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-xs theme-muted">No jobs assigned yet</div>
              ) : (
                <div className="space-y-2.5">
                  {myJobs.map((b) => (
                    <div key={b.code} className="rounded-xl theme-input p-4 text-xs">
                      <div className="flex items-center justify-between font-mono font-bold text-cyan-400">
                        <span>#{b.code}</span>
                        <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] text-emerald-300">{b.status}</span>
                      </div>
                      <div className="mt-1.5 text-sm font-bold text-[var(--ink)]">{b.brand} · {b.issue}</div>
                      <div className="mt-1 theme-muted">👤 {b.customer_name} · {b.customer_phone}</div>
                      {b.address && <div className="mt-0.5 theme-muted text-[11px] leading-relaxed">📍 {b.address}</div>}
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--border)] pt-3">
                        {b.address && (
                          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address)}`} target="_blank" rel="noreferrer" className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 font-semibold hover:border-cyan-400">🗺️ Navigate</a>
                        )}
                        <button onClick={() => { setChatCode(b.code); setTab("chat"); }} className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 font-semibold hover:border-cyan-400">💬 Chat</button>
                        {b.status !== "Completed" && (
                          <button onClick={() => { setDiagJob(b); setDiagNotes(b.diagnosis_notes || ""); setDiagQuote(b.estimated_cost); }} className="rounded-lg bg-cyan-500 px-2.5 py-1.5 font-bold text-white">🔧 Diagnose</button>
                        )}
                        {b.status !== "Completed" && (
                          <button onClick={() => setQrJob(b)} className="rounded-lg bg-indigo-500 px-2.5 py-1.5 font-bold text-white">📱 UPI QR</button>
                        )}
                        {b.status === "Assigned" && <button onClick={() => setJobStatus(b.code, "In Progress")} className="rounded-lg bg-cyan-500/20 px-2.5 py-1.5 font-bold text-cyan-400">Start</button>}
                        {b.status !== "Completed" && <button onClick={() => setJobStatus(b.code, "Completed")} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 font-bold text-white">Complete ✓</button>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "desk" && (
            <div className="bento-card rounded-2xl p-5 md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--ink)]">Field Operations Checklist &amp; Payout Rules</h3>
                <span className="rounded-full bg-emerald-500/15 px-3 py-0.5 text-[10px] font-bold text-emerald-500">70% Commission per Job</span>
              </div>
              <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
                <div className="theme-input rounded-xl p-3"><div className="font-bold">1. Verify Device Serial</div><div className="theme-muted mt-0.5">Match laptop S/N before opening chassis.</div></div>
                <div className="theme-input rounded-xl p-3"><div className="font-bold">2. Log Diagnosis &amp; Quote</div><div className="theme-muted mt-0.5">Repairs &gt;4h auto-raise an SLA ticket.</div></div>
                <div className="theme-input rounded-xl p-3"><div className="font-bold">3. Collect UPI / Close Job</div><div className="theme-muted mt-0.5">Instant payout credit to your wallet.</div></div>
              </div>
            </div>
          )}

          {tab === "chat" && (
            <div className="bento-card flex h-[55vh] flex-col rounded-2xl p-4 md:col-span-2">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-2 text-sm font-bold">
                <span>Customer Chat · #{chatCode}</span>
                <select value={chatCode} onChange={(e) => setChatCode(e.target.value)} className="theme-input rounded-lg px-2.5 py-1 text-xs">
                  {myJobs.map((j) => <option key={j.code} value={j.code}>#{j.code} · {j.customer_name}</option>)}
                </select>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto py-3 text-xs">
                {msgs.map((m) => (
                  <div key={m.id} className={`max-w-[75%] rounded-2xl px-3.5 py-2 ${m.sender === "executive" ? "ml-auto bg-cyan-500 text-white" : "bg-[var(--surface-soft)] text-[var(--ink)]"}`}>
                    <div className="text-[10px] opacity-60">{m.sender_name || m.sender}</div>
                    <div>{m.content}</div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 border-t border-[var(--border)] pt-3">
                <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendEngChat()} placeholder="Message customer…" className="theme-input flex-1 rounded-xl px-3.5 py-2 text-xs outline-none" />
                <button onClick={sendEngChat} className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-white">Send</button>
              </div>
            </div>
          )}

          {tab === "profile" && (
            <div className="bento-card rounded-2xl p-5 md:col-span-2">
              <h3 className="text-sm font-bold text-[var(--ink)]">Engineer Profile &amp; Availability</h3>
              <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
                <div className="rounded-xl bg-[var(--surface-soft)] p-3"><div className="theme-muted">Name</div><div className="mt-1 font-bold text-[var(--ink)]">{engUser.name}</div></div>
                <div className="rounded-xl bg-[var(--surface-soft)] p-3"><div className="theme-muted">Email</div><div className="mt-1 font-mono font-bold text-cyan-300">{engUser.email}</div></div>
                <div className="rounded-xl bg-[var(--surface-soft)] p-3"><div className="theme-muted">Zone &amp; Work Type</div><div className="mt-1 font-bold text-[var(--ink)]">{me?.zone} · {me?.work_type || "Part-time"}</div></div>
                <div className="rounded-xl bg-[var(--surface-soft)] p-3"><div className="theme-muted">Skill &amp; Rating</div><div className="mt-1 font-bold text-amber-400">{me?.skill_level} · ★ {me?.rating}</div></div>
              </div>
            </div>
          )}
        </div>
      </WorkspaceShell>

      {diagJob && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm">
          <form onSubmit={submitDiagnosis} className="bento-card w-full max-w-md rounded-3xl p-6">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="text-base font-extrabold">Diagnosis &amp; Quote · #{diagJob.code}</h3>
              <button type="button" onClick={() => setDiagJob(null)}>✕</button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div><label className="theme-muted">Fault / Diagnosis Notes</label><textarea required value={diagNotes} onChange={(e) => setDiagNotes(e.target.value)} rows={3} placeholder="e.g. Display IC shorted, needs replacement…" className="theme-input mt-1 w-full rounded-xl px-3 py-2 outline-none" /></div>
              <div><label className="theme-muted">Final Quote Amount (₹)</label><input required type="number" value={diagQuote} onChange={(e) => setDiagQuote(Number(e.target.value))} className="theme-input mt-1 w-full rounded-xl px-3 py-2 outline-none" /></div>
              <button type="submit" className="w-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 py-2.5 font-bold text-white">Send Quote to Customer →</button>
            </div>
          </form>
        </div>
      )}

      {qrJob && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="bento-card w-full max-w-sm rounded-3xl p-6 text-center">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="text-base font-extrabold">Collect Payment · #{qrJob.code}</h3>
              <button onClick={() => setQrJob(null)}>✕</button>
            </div>
            <div className="mt-4 text-3xl font-extrabold text-cyan-400">₹{qrJob.estimated_cost.toLocaleString("en-IN")}</div>
            <div className="mx-auto my-4 grid h-36 w-36 place-items-center rounded-2xl border-4 border-white bg-white font-mono text-xs font-bold text-slate-900">
              [ UPI QR · DUDE PRO ]
            </div>
            <p className="theme-muted text-xs">Ask {qrJob.customer_name} to scan via GPay / PhonePe / Paytm</p>
            <button onClick={() => { setJobStatus(qrJob.code, "Completed"); setQrJob(null); }} className="mt-4 w-full rounded-full bg-emerald-600 py-2.5 text-xs font-bold text-white">✓ Confirm Paid &amp; Close Job</button>
          </div>
        </div>
      )}

      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-full border border-cyan-500/40 bg-[#111c28] px-5 py-2.5 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </>
  );
}
