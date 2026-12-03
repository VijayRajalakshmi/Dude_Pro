"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { DudeLogo } from "@/components/DudeLogo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await api.login(email, password);
      localStorage.setItem("fixflow_user", JSON.stringify(user));
      if (user.role === "admin") router.push("/admin");
      else if (user.role === "engineer") router.push("/engineer");
      else router.push("/customer");
    } catch {
      setError("Invalid email or password. Pick one of the demo accounts below.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8 text-[var(--ink)]">
      <div className="bento-card w-full max-w-lg rounded-3xl p-8">
        <Link href="/" className="inline-block">
          <DudeLogo subtitle="SIGN IN" />
        </Link>

        <h1 className="mt-5 text-2xl font-extrabold text-[var(--ink)]">Sign in to Dude Pro</h1>
        <p className="mt-1 text-xs theme-muted">Customer, Part-Time Engineer, or System Administrator</p>

        <form onSubmit={handleLogin} className="mt-5 space-y-3">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email / Username" className="w-full rounded-2xl theme-input px-4 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-cyan-500" />
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full rounded-2xl theme-input px-4 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-cyan-500" />
          {error && <div className="rounded-xl bg-red-500/20 px-3 py-2 text-xs font-semibold text-red-300">{error}</div>}
          <button type="submit" disabled={loading} className="w-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 py-3 text-sm font-bold text-white shadow-lg shadow-cyan-500/25">
            {loading ? "Signing in…" : "Sign In →"}
          </button>
        </form>

        <div className="mt-6 space-y-3 rounded-2xl theme-input p-4 text-xs">
          <div>
            <div className="mb-1.5 font-bold text-cyan-400">2 Demo Customers</div>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {[["Pravin", "Pravin@gmail.com", "Pravin123@"], ["Priya Raman", "Priya@gmail.com", "Priya123@"]].map(([n, em, pw]) => (
                <button key={em} type="button" onClick={() => { setEmail(em); setPassword(pw); }} className="rounded-xl theme-input px-3 py-2 text-left hover:border-cyan-500/50">
                  <div className="font-bold text-[var(--ink)]">{n}</div>
                  <div className="font-mono text-[10px] text-cyan-300">{em}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 font-bold text-emerald-400">3 Demo Engineers</div>
            <div className="grid gap-1.5">
              {[
                ["Arun Kumar (L3 · Part-time)", "arun@gmail.com", "Arun123@"],
                ["Divya S (L2 · Part-time)", "divya@gmail.com", "Divya123@"],
                ["Karthik R (L2 · Full-time)", "karthik@gmail.com", "Karthik123@"],
              ].map(([n, em, pw]) => (
                <button key={em} type="button" onClick={() => { setEmail(em); setPassword(pw); }} className="flex items-center justify-between rounded-xl theme-input px-3 py-2 text-left hover:border-emerald-400/50">
                  <span className="font-semibold text-[var(--ink)]">{n}</span>
                  <span className="font-mono text-[10px] text-emerald-300">{em}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 font-bold text-sky-400">System Administrator</div>
            <button type="button" onClick={() => { setEmail("admin@gmail.com"); setPassword("Admin123@"); }} className="flex w-full items-center justify-between rounded-xl theme-input px-3 py-2 text-left hover:border-sky-400/50">
              <span className="font-semibold text-[var(--ink)]">Admin Console</span>
              <span className="font-mono text-[10px] text-sky-300">admin@gmail.com / Admin123@</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
