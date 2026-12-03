"use client";

import Link from "next/link";

export default function MobileShowcasePage() {
  return (
    <div className="min-h-screen px-4 py-8 text-[#132625]">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 text-white">
          <div>
            <h1 className="text-2xl font-extrabold">Dude Station Mobile UI — Misty Sage Glassmorphism</h1>
            <p className="text-xs text-white/80">Snapshot, Analytics &amp; Field Executive / Profile screens</p>
          </div>
          <div className="flex gap-2">
            <Link href="/" className="rounded-full bg-white/20 px-4 py-1.5 text-xs font-semibold backdrop-blur">Website</Link>
            <Link href="/admin" className="rounded-full bg-[#103b3a] px-4 py-1.5 text-xs font-semibold text-white">Admin Console</Link>
          </div>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {/* Phone 1: Snapshot Home */}
          <div className="mx-auto flex h-[600px] w-full max-w-[300px] flex-col rounded-[42px] border-[5px] border-white/80 bg-[linear-gradient(155deg,#5a7a76,#849f9b,#2f4f4d)] p-4 text-white shadow-2xl">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold">9:30</span>
              <div className="flex gap-1.5"><span>🔔</span><span className="grid h-6 w-6 place-items-center rounded-full bg-white/25 text-[10px]">PR</span></div>
            </div>
            <div className="mt-3 text-lg font-extrabold leading-snug">Welcome, Priya! <span className="font-normal text-white/85">here&apos;s your repair snapshot for today!</span></div>
            <div className="mt-1 text-[10px] text-white/70">Today is 03 December 2026</div>
            <div className="mt-3 rounded-full bg-white/85 px-3.5 py-2 text-xs text-[#526765]">🔎 Search ticket or issue…</div>

            <div className="mt-4 text-xs font-semibold">Today&apos;s stats</div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[#132625]">
              <div className="rounded-2xl bg-white/75 p-3 backdrop-blur">
                <div className="text-[10px] text-[#526765]">Ticket #FX-20481</div>
                <div className="text-sm font-extrabold">2d 4h SLA</div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="rounded-full bg-[#103b3a] px-2 py-0.5 text-[9px] font-bold text-white">On Track</span>
                  <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-orange-500 text-[10px]">⏳</span>
                </div>
              </div>
              <div className="rounded-2xl bg-white/75 p-3 backdrop-blur">
                <div className="text-[10px] text-[#526765]">Est. Quote</div>
                <div className="text-sm font-extrabold">₹3,850</div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="rounded-full bg-[#103b3a] px-2 py-0.5 text-[9px] font-bold text-white">UPI</span>
                  <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-amber-500 text-[10px]">💳</span>
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-2xl bg-white/80 p-3 text-[#132625] backdrop-blur">
              <div className="text-xs font-extrabold">Dell Inspiron · Display IC</div>
              <div className="text-[10px] text-[#526765]">Assigned: Arun Kumar (12 min away)</div>
              <div className="mt-2 flex gap-1.5">
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[9px] font-bold">💬 Chat</span>
                <span className="rounded-full bg-[#103b3a] px-2.5 py-0.5 text-[9px] font-bold text-white">Pay Now</span>
              </div>
            </div>

            <div className="mt-auto flex items-center justify-around rounded-full bg-[#103b3a] p-1.5 text-[10px] font-semibold">
              <span className="rounded-full bg-white px-3 py-1.5 text-[#103b3a]">🏠 Home</span>
              <span>🎫</span><span>📊</span><span>👤</span>
            </div>
          </div>

          {/* Phone 2: Statistics / SLA */}
          <div className="mx-auto flex h-[600px] w-full max-w-[300px] flex-col rounded-[42px] border-[5px] border-white/80 bg-[linear-gradient(155deg,#5a7a76,#849f9b,#2f4f4d)] p-4 text-white shadow-2xl">
            <div className="flex items-center justify-between text-xs font-bold"><span>←</span><span>Statistics</span><span>⋯</span></div>
            <div className="mt-3 flex gap-1.5 text-[10px] font-semibold">
              <span className="rounded-full bg-white px-3 py-1 text-[#103b3a]">Tickets</span>
              <span className="rounded-full bg-white/20 px-3 py-1">SLA</span>
              <span className="rounded-full bg-white/20 px-3 py-1">Payouts</span>
            </div>

            <div className="mt-3 rounded-3xl bg-white/75 p-4 text-[#132625] backdrop-blur">
              <div className="flex items-center justify-between">
                <div className="text-lg font-extrabold">128 <span className="text-[10px] font-normal text-[#526765]">repairs</span></div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold">This Week ▾</span>
              </div>
              <div className="mt-4 flex h-24 items-end gap-2">
                {[50, 40, 65, 55, 95, 70, 60].map((h, i) => (
                  <div key={i} className={`flex-1 rounded-full ${i === 4 ? "bg-[#103b3a]" : "bg-white/80"}`} style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-[#132625]">
              <div className="rounded-2xl bg-white/75 p-3 backdrop-blur">
                <div className="text-[10px] text-[#526765]">Avg Arrival</div>
                <div className="mt-1 text-lg font-extrabold">74 min</div>
              </div>
              <div className="rounded-2xl bg-white/75 p-3 backdrop-blur">
                <div className="text-[10px] text-[#526765]">Revenue</div>
                <div className="mt-1 text-lg font-extrabold">₹1.42L</div>
              </div>
            </div>

            <div className="mt-auto flex items-center justify-around rounded-full bg-[#103b3a] p-1.5 text-[10px] font-semibold">
              <span>🏠</span><span>🎫</span>
              <span className="rounded-full bg-white px-3 py-1.5 text-[#103b3a]">📊 Stats</span>
              <span>👤</span>
            </div>
          </div>

          {/* Phone 3: Executive Profile */}
          <div className="mx-auto flex h-[600px] w-full max-w-[300px] flex-col rounded-[42px] border-[5px] border-white/80 bg-[linear-gradient(155deg,#5a7a76,#849f9b,#2f4f4d)] p-4 text-white shadow-2xl">
            <div className="flex items-center justify-between text-xs font-bold"><span>←</span><span>Executive Profile</span><span>✎</span></div>
            <div className="mt-4 flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-full bg-white text-sm font-extrabold text-[#103b3a]">AK</div>
              <div><div className="font-bold">Arun Kumar</div><div className="text-[11px] text-white/75">Anna Nagar, Chennai</div></div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[#132625]">
              <div className="rounded-2xl bg-white/75 p-2.5"><div className="text-[10px] text-[#526765]">Tier</div><div className="font-extrabold">L3</div></div>
              <div className="rounded-2xl bg-white/75 p-2.5"><div className="text-[10px] text-[#526765]">Rating</div><div className="font-extrabold">4.9★</div></div>
              <div className="rounded-2xl bg-white/75 p-2.5"><div className="text-[10px] text-[#526765]">Jobs</div><div className="font-extrabold">5</div></div>
            </div>

            <div className="mt-4 space-y-2 text-xs text-[#132625]">
              {["👤 Active Job Queue", "💳 UPI QR Collection", "🔔 SLA Alerts (On)"].map((row) => (
                <div key={row} className="flex items-center justify-between rounded-2xl bg-white/75 px-3.5 py-3 font-semibold backdrop-blur">
                  <span>{row}</span><span>›</span>
                </div>
              ))}
            </div>

            <div className="mt-auto flex items-center justify-around rounded-full bg-[#103b3a] p-1.5 text-[10px] font-semibold">
              <span>🏠</span><span>🎫</span><span>📊</span>
              <span className="rounded-full bg-white px-3 py-1.5 text-[#103b3a]">👤 Profile</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
