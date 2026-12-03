"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, TriageResult, ChatMsg, TicketItem, AuthUser } from "@/lib/api";
import { Laptop3DViewer } from "@/components/Laptop3DViewer";
import { ThemeToggleButton } from "@/components/ThemeProvider";
import { DudeLogo } from "@/components/DudeLogo";

const BRANDS = ["Dell", "HP", "Lenovo", "Apple MacBook", "Asus", "Acer"];
const ISSUES = ["Screen", "Battery", "Keyboard", "No Power", "Slow / Virus", "Overheating"];

export default function HomePage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [mode, setMode] = useState("Doorstep");
  const [brand, setBrand] = useState("Apple MacBook");
  const [issue, setIssue] = useState("No Power");
  const [desc, setDesc] = useState("Spilled coffee near keyboard, laptop won't turn on");
  const [triage, setTriage] = useState<TriageResult | null>(null);
  const [triageLoading, setTriageLoading] = useState(false);

  const [trackCode, setTrackCode] = useState("FX-20481");
  const [trackedTicket, setTrackedTicket] = useState<TicketItem | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [slot, setSlot] = useState("Today 12-2 PM");
  const [name, setName] = useState("Pravin");
  const [phone, setPhone] = useState("+91 98400 12345");
  const [address, setAddress] = useState("12, 3rd Avenue, Anna Nagar, Chennai");
  const [payMethod, setPayMethod] = useState("UPI");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ code: string; assigned_executive: string | null; ticket_raised: string | null } | null>(null);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatCode, setChatCode] = useState("FX-20481");
  const [chatInput, setChatInput] = useState("");
  const [chatMsgs, setChatMsgs] = useState<ChatMsg[]>([
    { id: 1, ticket_code: "FX-20481", sender: "ai", sender_name: "DudeBot AI", content: "Hi 👋 I'm DudeBot AI. Ask for an instant repair quote, ticket #FX-20481, or payment link." },
  ]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("fixflow_user");
      if (saved) {
        const parsed = JSON.parse(saved) as AuthUser;
        setUser(parsed);
        setName(parsed.name);
      }
    } catch {}
  }, []);

  function logout() {
    localStorage.removeItem("fixflow_user");
    setUser(null);
  }

  async function runAiEstimate(b = brand, i = issue, d = desc) {
    setTriageLoading(true);
    try { setTriage(await api.aiTriage(b, i, d)); } catch { alert("Start Python FastAPI on :8000"); } finally { setTriageLoading(false); }
  }

  async function lookupTicket() {
    setTrackError(null);
    try {
      const all = await api.listTickets();
      const found = all.find((t) => t.code.toUpperCase() === trackCode.replace("#", "").trim().toUpperCase());
      if (found) setTrackedTicket(found);
      else { setTrackedTicket(null); setTrackError("Ticket not found. Try #FX-20481 or #FX-20477."); }
    } catch { setTrackError("Backend offline on :8000"); }
  }

  async function confirmBooking() {
    setSubmitting(true);
    try {
      const res = await api.createBooking({
        customer_name: name, customer_phone: phone, address, brand, issue, description: desc,
        mode, slot, payment_method: payMethod, pay_now: payMethod !== "Pay after service",
      });
      setResult(res); setChatCode(res.code); setTrackCode(res.code); setStep(4);
    } catch { alert("Backend offline on :8000"); } finally { setSubmitting(false); }
  }

  async function sendChat(preset?: string) {
    const text = (preset ?? chatInput).trim();
    if (!text) return;
    setChatInput("");
    setChatMsgs((m) => [...m, { id: Date.now(), ticket_code: chatCode, sender: "customer", sender_name: name, content: text }]);
    try {
      const res = await api.postChat(chatCode, { sender: "customer", sender_name: name, content: text, ask_ai: true });
      if (res.ai_reply) setChatMsgs((m) => [...m, res.ai_reply!]);
    } catch {
      setChatMsgs((m) => [...m, { id: Date.now() + 1, ticket_code: chatCode, sender: "ai", sender_name: "DudeBot AI", content: "Backend offline — start FastAPI on :8000." }]);
    }
  }

  const visitFee = mode === "Doorstep" ? 199 : mode === "Pickup" ? 149 : 0;

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      {/* Header */}
      <header className="theme-rail sticky top-0 z-40 border-b backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
          <div className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-500 text-sm text-white shadow-md shadow-cyan-500/20">⚡</span>
            Dude Pro
          </div>
          <nav className="theme-muted hidden gap-7 text-sm font-medium md:flex">
            <a href="#services" className="hover:text-[var(--ink)]">Services</a>
            <a href="#bento" className="hover:text-[var(--ink)]">Platform</a>
            <a href="#tracker" className="hover:text-[var(--ink)]">Track Ticket</a>
            <Link href="/engineer" className="hover:text-cyan-500">Engineer Portal</Link>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggleButton />
            {user ? (
              <div className="flex items-center gap-2">
                <Link href={user.role === "admin" ? "/admin" : user.role === "engineer" ? "/engineer" : "/customer"} className="rounded-full border border-cyan-500/40 bg-cyan-500/20 px-3.5 py-1 text-xs font-bold text-cyan-300">
                  👤 {user.name} · Dashboard
                </Link>
                <button onClick={logout} className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold theme-muted hover:text-[var(--ink)]">Logout</button>
              </div>
            ) : (
              <Link href="/login" className="rounded-full theme-input px-4 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400">Sign In</Link>
            )}
            <Link href="/admin" className="rounded-full theme-input px-4 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400">Admin</Link>
            <button onClick={() => { setStep(1); setResult(null); setModalOpen(true); }} className="rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-1.5 text-xs font-bold text-white shadow-md shadow-cyan-500/25">
              Book Service
            </button>
          </div>
        </div>
      </header>

      {/* Hero Bento */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pt-12 pb-14 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3.5 py-1 text-xs font-bold text-emerald-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            42 Engineers Online · Python AI + 3D Diagnostics
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Laptop Care, <span className="bg-gradient-to-r from-cyan-500 to-indigo-500 bg-clip-text text-transparent">Simplified.</span>
          </h1>
          <p className="mt-4 max-w-xl text-base theme-muted sm:text-lg">
            Inspect hardware faults in 3D, get instant AI cost &amp; SLA estimates, dispatch nearby part-time engineers, and pay seamlessly online.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button onClick={() => { setStep(1); setResult(null); setModalOpen(true); }} className="rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-cyan-500/25">
              Book a Repair →
            </button>
            <button onClick={() => setChatOpen(true)} className="rounded-full theme-input px-6 py-3 text-sm font-bold text-[var(--ink)] hover:border-cyan-400">
              ✨ Ask DudeBot AI
            </button>
          </div>
          <div className="mt-8 grid grid-cols-4 gap-4 border-t border-[var(--border)] pt-6">
            <div><strong className="block text-xl font-extrabold text-[var(--ink)]">25K+</strong><span className="text-xs theme-muted">Repaired</span></div>
            <div><strong className="block text-xl font-extrabold text-emerald-400">94%</strong><span className="text-xs theme-muted">SLA Met</span></div>
            <div><strong className="block text-xl font-extrabold text-cyan-400">90m</strong><span className="text-xs theme-muted">Arrival</span></div>
            <div><strong className="block text-xl font-extrabold text-sky-400">4.9★</strong><span className="text-xs theme-muted">Rating</span></div>
          </div>
        </div>

        {/* 3D + AI Diagnostic Studio */}
        <div className="bento-card rounded-3xl p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <div className="text-sm font-bold text-[var(--ink)]">✨ 3D Hardware &amp; AI Triage</div>
            <div className="flex gap-1 rounded-full bg-[var(--surface-soft)] p-1">
              {["Doorstep", "Pickup", "Walk-in"].map((m) => (
                <button key={m} onClick={() => setMode(m)} className={`rounded-full px-3 py-1 text-xs font-bold ${mode === m ? "bg-cyan-500 text-white" : "theme-muted"}`}>{m}</button>
              ))}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <select value={brand} onChange={(e) => setBrand(e.target.value)} className="rounded-xl theme-input px-3 py-2 text-sm text-[var(--ink)] outline-none">{BRANDS.map((b) => <option key={b}>{b}</option>)}</select>
            <select value={issue} onChange={(e) => setIssue(e.target.value)} className="rounded-xl theme-input px-3 py-2 text-sm text-[var(--ink)] outline-none">{ISSUES.map((i) => <option key={i}>{i}</option>)}</select>
          </div>

          <div className="mt-3">
            <Laptop3DViewer activeIssue={issue} height={195} />
          </div>

          <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} className="mt-3 w-full rounded-xl theme-input px-3.5 py-2 text-sm text-[var(--ink)] outline-none focus:border-cyan-500" placeholder="Describe symptoms…" />

          {triage && (
            <div className="bento-amber mt-3 rounded-2xl p-3.5 text-xs">
              <div className="flex justify-between font-bold text-cyan-300">
                <span>AI: {triage.required_skill} ({triage.severity})</span>
                <span>Est. ₹{triage.total_with_gst.toLocaleString("en-IN")}</span>
              </div>
              <p className="mt-1 theme-muted">{triage.recommended_parts} — {triage.ai_notes}</p>
            </div>
          )}

          <div className="mt-4 flex gap-2">
            <button onClick={() => runAiEstimate()} disabled={triageLoading} className="flex-1 rounded-full theme-input py-2.5 text-xs font-bold text-[var(--ink)] hover:border-cyan-400">
              {triageLoading ? "Analyzing…" : "✨ Run AI Estimate"}
            </button>
            <button onClick={() => { setStep(2); setResult(null); setModalOpen(true); }} className="flex-1 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 py-2.5 text-xs font-bold text-white">
              Book Slot (₹{visitFee}) →
            </button>
          </div>
        </div>
      </section>

      {/* Bento Control Cards */}
      <section id="bento" className="mx-auto grid max-w-7xl gap-4 px-5 py-8 md:grid-cols-3">
        <div className="bento-emerald rounded-3xl p-6">
          <span className="rounded-full bg-emerald-500/20 px-3 py-0.5 text-[11px] font-bold text-emerald-300">Live SLA Health</span>
          <h3 className="mt-3 text-2xl font-extrabold text-[var(--ink)]">94% On-Time</h3>
          <p className="mt-1 text-xs theme-muted">Repairs taking &gt;4h automatically open a tracked ticket with SLA countdown.</p>
        </div>
        <div className="bento-amber rounded-3xl p-6">
          <span className="rounded-full bg-cyan-500/20 px-3 py-0.5 text-[11px] font-bold text-cyan-300">Part-Time Engineers</span>
          <h3 className="mt-3 text-2xl font-extrabold text-[var(--ink)]">Instant Pick &amp; Dispatch</h3>
          <p className="mt-1 text-xs theme-muted">Engineers toggle Online in `/engineer` to pick open jobs nearby.</p>
        </div>
        <div id="tracker" className="bento-blue rounded-3xl p-6">
          <span className="rounded-full bg-sky-500/20 px-3 py-0.5 text-[11px] font-bold text-sky-300">Live Ticket Lookup</span>
          <div className="mt-3 flex gap-2">
            <input value={trackCode} onChange={(e) => setTrackCode(e.target.value)} className="flex-1 rounded-full border border-[var(--border)] theme-input px-3.5 py-2 font-mono text-xs text-[var(--ink)] outline-none" />
            <button onClick={lookupTicket} className="rounded-full bg-cyan-500 px-4 py-2 text-xs font-bold text-white">Track</button>
          </div>
          {trackError && <p className="mt-2 text-xs text-red-300">{trackError}</p>}
          {trackedTicket && (
            <div className="mt-3 rounded-xl theme-input p-2.5 text-xs">
              <b className="text-cyan-300">#{trackedTicket.code}</b> · {trackedTicket.title} ({trackedTicket.column})
            </div>
          )}
        </div>
      </section>

      {/* Services */}
      <section id="services" className="mx-auto max-w-7xl px-5 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-cyan-500">Hardware &amp; Software</div>
            <h2 className="mt-1 text-3xl font-extrabold text-[var(--ink)]">Services &amp; Transparent Pricing</h2>
          </div>
          <Link href="/engineer" className="text-xs font-bold text-cyan-500 hover:underline">Join as a Part-Time Engineer →</Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["🖥️", "Screen Replacement", "Dead pixels, cracks & flickering eDP panels.", "from ₹2,499", "2–3 hrs", "Screen"],
            ["🔋", "Battery & Charging", "OEM Li-ion swap, USB-C & DC jack repair.", "from ₹1,299", "90 min", "Battery"],
            ["🧠", "Motherboard & IC", "Chip-level no-power & liquid spill recovery.", "from ₹3,499", "24–48 hrs", "No Power"],
            ["⌨️", "Keyboard & Trackpad", "Sticky keys, backlight & spill replacement.", "from ₹899", "2 hrs", "Keyboard"],
            ["🔥", "Thermal & Fan Service", "Deep dust cleanup & thermal paste repasting.", "from ₹799", "90 min", "Overheating"],
            ["🛡️", "OS & Malware Cleanup", "Windows/macOS tune-up, NVMe SSD & RAM.", "from ₹599", "60 min", "Slow / Virus"],
          ].map(([ico, t, descTxt, p, eta, iss]) => (
            <div key={t} className="bento-card flex flex-col justify-between rounded-2xl p-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{ico}</span>
                  <span className="theme-input rounded-full px-2.5 py-0.5 text-[10px] font-bold">⏱ {eta}</span>
                </div>
                <div className="mt-3 font-bold text-[var(--ink)]">{t}</div>
                <p className="theme-muted mt-1 text-xs">{descTxt}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
                <span className="text-sm font-extrabold text-cyan-500">{p}</span>
                <button onClick={() => { setIssue(iss); runAiEstimate(brand, iss, desc); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="theme-input rounded-full px-3.5 py-1 text-xs font-semibold hover:border-cyan-400">Select →</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works (5 Steps) */}
      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="text-center">
          <div className="text-xs font-bold uppercase tracking-widest text-cyan-500">How Dude Pro Works</div>
          <h2 className="mt-1 text-3xl font-extrabold text-[var(--ink)]">From 3D diagnosis to fixed in 5 steps</h2>
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["01", "AI & 3D Triage", "Select fault on 3D laptop & get instant GST quote."],
            ["02", "Book Your Slot", "Choose Doorstep (₹199), Pickup (₹149) or Walk-in."],
            ["03", "Engineer Picks", "Nearest online L1–L3 engineer accepts your job."],
            ["04", "Auto SLA Ticket", "Repairs >4h auto-raise a tracked ticket + standby option."],
            ["05", "Pay & Warranty", "Pay via UPI, Card, NetBanking or EMI with 6-mo warranty."],
          ].map(([n, t, d]) => (
            <div key={n} className="bento-card rounded-2xl p-5">
              <div className="mb-3 inline-block rounded-lg bg-cyan-500/15 px-2.5 py-1 font-mono text-xs font-extrabold text-cyan-500">{n}</div>
              <div className="text-sm font-bold text-[var(--ink)]">{t}</div>
              <p className="theme-muted mt-1 text-xs">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Plans */}
      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="text-center">
          <div className="text-xs font-bold uppercase tracking-widest text-cyan-500">Plans &amp; Protection</div>
          <h2 className="mt-1 text-3xl font-extrabold text-[var(--ink)]">Pay per repair or cover your fleet</h2>
        </div>
        <div className="mt-7 grid gap-5 md:grid-cols-3">
          {[
            { name: "Pay-per-Visit", price: "₹199", unit: "/ visit", features: ["Doorstep AI diagnosis", "Upfront GST quote", "90-day repair warranty", "UPI / Card / NetBanking"], pop: false },
            { name: "Dude Care+", price: "₹1,499", unit: "/ year", features: ["Unlimited free visits", "2 deep thermal cleanings/yr", "20% off genuine parts", "Priority 60-min arrival"], pop: true },
            { name: "Business AMC", price: "₹399", unit: "/ device / mo", features: ["Dedicated L3 engineer", "4-hour SLA guarantee", "Standby laptop coverage", "Monthly GST invoices"], pop: false },
          ].map((pl) => (
            <div key={pl.name} className={`rounded-3xl p-6 ${pl.pop ? "bento-amber" : "bento-card"}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-[var(--ink)]">{pl.name}</h3>
                {pl.pop && <span className="rounded-full bg-cyan-500 px-3 py-0.5 text-[10px] font-bold text-white">Most Popular</span>}
              </div>
              <div className="mt-3 text-3xl font-extrabold text-[var(--ink)]">{pl.price} <span className="theme-muted text-xs font-medium">{pl.unit}</span></div>
              <ul className="theme-muted mt-4 space-y-2 text-xs">
                {pl.features.map((f) => <li key={f}>✓ {f}</li>)}
              </ul>
              <button onClick={() => { setStep(1); setResult(null); setModalOpen(true); }} className={`mt-5 w-full rounded-full py-2.5 text-xs font-bold ${pl.pop ? "bg-gradient-to-r from-cyan-500 to-indigo-500 text-white" : "theme-input hover:border-cyan-400"}`}>
                Choose {pl.name} →
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews & FAQ */}
      <section className="mx-auto grid max-w-7xl gap-6 px-5 py-10 lg:grid-cols-2">
        <div className="bento-card rounded-3xl p-6">
          <div className="text-xs font-bold uppercase tracking-widest text-cyan-500">Verified Reviews</div>
          <h3 className="mt-1 text-xl font-extrabold text-[var(--ink)]">Trusted by 25,000+ laptop owners</h3>
          <div className="mt-4 space-y-3 text-xs">
            {[
              ["Priya R. · Chennai", "★★★★★", "Arun arrived in 70 minutes and fixed my MacBook keyboard at my desk. Paid via UPI."],
              ["Sanjay V. · Bengaluru", "★★★★★", "Motherboard repair took 2 days, but the SLA ticket & DudeBot chat kept me updated."],
              ["Meera N. · IT Manager", "★★★★★", "Our 120-laptop Business AMC runs through the Admin console with zero follow-up calls."],
            ].map(([who, st, quote]) => (
              <div key={who} className="theme-input rounded-2xl p-3.5">
                <div className="flex justify-between font-bold"><span>{who}</span><span className="text-cyan-500">{st}</span></div>
                <p className="theme-muted mt-1">{quote}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bento-card rounded-3xl p-6">
          <div className="text-xs font-bold uppercase tracking-widest text-cyan-500">FAQ</div>
          <h3 className="mt-1 text-xl font-extrabold text-[var(--ink)]">Common questions</h3>
          <div className="mt-4 space-y-3 text-xs">
            {[
              ["Do I pay the full repair cost upfront?", "No. You only pay the ₹199 doorstep visit fee (or ₹0 walk-in) to book. Repair charges are billed only after you approve the engineer's quote."],
              ["What happens if my repair takes more than 4 hours?", "Dude Pro automatically raises a tracked SLA ticket (#FX-...) and lets you request a standby laptop or escalate to a supervisor."],
              ["Is my laptop data safe?", "Yes. Engineers follow guest-login protocols for doorstep visits and signed photo logs for every lab pickup."],
            ].map(([qTxt, aTxt]) => (
              <div key={qTxt} className="theme-input rounded-2xl p-3.5">
                <div className="font-bold text-[var(--ink)]">{qTxt}</div>
                <p className="theme-muted mt-1">{aTxt}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="mt-10 border-t border-[var(--border)] py-10 text-xs theme-muted">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 sm:grid-cols-4">
          <div><div className="text-sm font-extrabold text-[var(--ink)]">⚡ Dude Pro</div><p className="mt-2">AI-powered laptop repair, SLA ticketing &amp; part-time field engineer dispatch.</p></div>
          <div><div className="mb-2 font-bold text-[var(--ink)]">Portals</div><div className="space-y-1"><Link href="/login" className="block hover:text-cyan-500">Sign In</Link><Link href="/customer" className="block hover:text-cyan-500">Customer Workspace</Link><Link href="/engineer" className="block hover:text-cyan-500">Engineer Portal</Link><Link href="/admin" className="block hover:text-cyan-500">System Admin</Link></div></div>
          <div><div className="mb-2 font-bold text-[var(--ink)]">Payments</div><div className="space-y-1"><div>UPI · GPay · PhonePe</div><div>Visa / Mastercard / RuPay</div><div>Net Banking &amp; No-Cost EMI</div></div></div>
          <div><div className="mb-2 font-bold text-[var(--ink)]">Coverage</div><div className="space-y-1"><div>Chennai · Anna Nagar, T. Nagar</div><div>Velachery · OMR · Adyar</div><div>© 2026 Dude Pro</div></div></div>
        </div>
      </footer>

      {/* Floating DudeBot AI */}
      <button onClick={() => setChatOpen(!chatOpen)} className="ai-float fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 px-5 py-3.5 text-sm font-bold text-white shadow-2xl">
        <span>✨</span> Ask DudeBot AI
      </button>

      {chatOpen && (
        <div className="bento-card fixed right-6 bottom-24 z-50 flex w-84 flex-col overflow-hidden rounded-3xl shadow-2xl">
          <div className="flex items-center justify-between bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-3 text-white">
            <div><div className="text-sm font-bold">✨ DudeBot AI</div><div className="text-[11px] opacity-85">Ticket #{chatCode}</div></div>
            <button onClick={() => setChatOpen(false)}>✕</button>
          </div>
          <div className="flex h-64 flex-col gap-2 overflow-y-auto p-3 text-xs">
            {chatMsgs.map((m) => (
              <div key={m.id} className={`max-w-[85%] rounded-2xl px-3.5 py-2 ${m.sender === "customer" ? "self-end bg-cyan-500 text-white" : "self-start bg-[var(--surface-soft)] text-[var(--ink)]"}`}>
                {m.content}
              </div>
            ))}
          </div>
          <div className="flex gap-2 border-t border-[var(--border)] p-2">
            <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendChat()} placeholder="Ask DudeBot AI…" className="flex-1 rounded-full bg-[var(--surface-soft)] px-3 py-1.5 text-xs text-[var(--ink)] outline-none" />
            <button onClick={() => sendChat()} className="rounded-full bg-cyan-500 px-3.5 py-1.5 text-xs font-bold text-white">Send</button>
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="bento-card w-full max-w-lg rounded-3xl p-6">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="text-lg font-extrabold text-[var(--ink)]">Book Laptop Service (Step {step}/4)</h3>
              <button onClick={() => setModalOpen(false)}>✕</button>
            </div>
            {step === 1 && (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <select value={brand} onChange={(e) => setBrand(e.target.value)} className="rounded-xl theme-input px-3 py-2 text-sm text-[var(--ink)]">{BRANDS.map((b) => <option key={b}>{b}</option>)}</select>
                  <select value={issue} onChange={(e) => setIssue(e.target.value)} className="rounded-xl theme-input px-3 py-2 text-sm text-[var(--ink)]">{ISSUES.map((i) => <option key={i}>{i}</option>)}</select>
                </div>
                <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} className="w-full rounded-xl theme-input px-3 py-2 text-sm text-[var(--ink)]" />
                <div className="flex justify-end"><button onClick={() => setStep(2)} className="rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 px-5 py-2 text-sm font-bold text-white">Continue →</button></div>
              </div>
            )}
            {step === 2 && (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl theme-input px-3 py-2 text-sm text-[var(--ink)]" />
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-xl theme-input px-3 py-2 text-sm text-[var(--ink)]" />
                </div>
                <select value={slot} onChange={(e) => setSlot(e.target.value)} className="w-full rounded-xl theme-input px-3 py-2 text-sm text-[var(--ink)]">
                  <option>Today 12-2 PM</option><option>Today 2-4 PM</option><option>Today 4-6 PM</option>
                </select>
                <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={2} className="w-full rounded-xl theme-input px-3 py-2 text-sm text-[var(--ink)]" />
                <div className="flex justify-between">
                  <button onClick={() => setStep(1)} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm">← Back</button>
                  <button onClick={() => setStep(3)} className="rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 px-5 py-2 text-sm font-bold text-white">Payment →</button>
                </div>
              </div>
            )}
            {step === 3 && (
              <div className="mt-4 space-y-3">
                <div className="rounded-xl theme-input p-3 text-sm">
                  <div className="flex justify-between"><span>{brand} · {issue} ({mode})</span><span className="font-extrabold text-cyan-400">₹{visitFee}</span></div>
                </div>
                <div className="grid gap-2">
                  {["UPI", "Card", "NetBanking", "EMI", "Pay after service"].map((pm) => (
                    <button key={pm} onClick={() => setPayMethod(pm)} className={`rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold ${payMethod === pm ? "border-cyan-500 bg-cyan-500/20 text-cyan-300" : "border-[var(--border)] bg-[var(--surface-soft)]"}`}>{pm}</button>
                  ))}
                </div>
                <div className="flex justify-between">
                  <button onClick={() => setStep(2)} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm">← Back</button>
                  <button onClick={confirmBooking} disabled={submitting} className="rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 px-5 py-2 text-sm font-bold text-white">{submitting ? "Confirming…" : `Pay ₹${visitFee} & Confirm`}</button>
                </div>
              </div>
            )}
            {step === 4 && result && (
              <div className="mt-4 text-center">
                <div className="text-4xl">🎉</div>
                <h4 className="mt-2 text-xl font-extrabold text-[var(--ink)]">Booking Confirmed!</h4>
                <div className="my-3 inline-block rounded-full bg-cyan-500/20 px-4 py-1.5 font-mono font-bold text-cyan-300">#{result.code}</div>
                <p className="text-sm theme-muted">Assigned to <b className="text-[var(--ink)]">{result.assigned_executive || "Nearest Engineer"}</b>.</p>
                <div className="mt-5 flex justify-center gap-3">
                  <Link href="/customer" className="rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold">Dashboard</Link>
                  <button onClick={() => { setModalOpen(false); setChatOpen(true); }} className="rounded-full bg-cyan-500 px-5 py-2 text-sm font-bold text-white">Open Chat</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
