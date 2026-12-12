"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { DudeLogo } from "@/components/DudeLogo";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [zone, setZone] = useState("Anna Nagar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user =
        mode === "signup"
          ? await api.register({ name, email, phone, password, zone })
          : await api.login(email, password);
      localStorage.setItem("fixflow_user", JSON.stringify(user));
      if (user.role === "admin") router.push("/admin");
      else if (user.role === "engineer") router.push("/engineer");
      else router.push("/customer");
    } catch (err) {
      if (mode === "signup") {
        setError(err instanceof Error ? err.message : "Could not create account. Try another email.");
      } else {
        setError("Invalid email or password. Pick one of the demo accounts below.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-8 text-[var(--ink)]">
      <div className="bento-card w-full max-w-lg rounded-3xl p-8">
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="inline-block">
            <DudeLogo subtitle={mode === "signin" ? "SIGN IN" : "CREATE ACCOUNT"} />
          </Link>
          <div className="theme-input flex rounded-full p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => { setMode("signin"); setError(null); }}
              className={`rounded-full px-3 py-1 transition ${mode === "signin" ? "bg-cyan-500 text-white" : "theme-muted"}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode("signup"); setError(null); }}
              className={`rounded-full px-3 py-1 transition ${mode === "signup" ? "bg-cyan-500 text-white" : "theme-muted"}`}
            >
              Sign Up
            </button>
          </div>
        </div>

        <h1 className="mt-5 text-2xl font-extrabold text-[var(--ink)]">
          {mode === "signin" ? "Sign in to Dude Pro" : "Create your Customer Account"}
        </h1>
        <p className="mt-1 text-xs theme-muted">
          {mode === "signin"
            ? "Customer, Part-Time Engineer, or System Administrator"
            : "Saved directly to Supabase — book doorstep laptop service in 60 seconds"}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          {mode === "signup" && (
            <>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="w-full rounded-2xl theme-input px-4 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-cyan-500"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile (+91 98400...)"
                  className="w-full rounded-2xl theme-input px-4 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-cyan-500"
                />
                <select
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="w-full rounded-2xl theme-input px-4 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-cyan-500"
                >
                  <option>Anna Nagar</option>
                  <option>T. Nagar</option>
                  <option>Velachery</option>
                  <option>OMR</option>
                  <option>Adyar</option>
                </select>
              </div>
            </>
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email / Username"
            className="w-full rounded-2xl theme-input px-4 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-cyan-500"
          />
          <input
            type="password"
            required
            minLength={mode === "signup" ? 6 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === "signup" ? "Password (min 6 characters)" : "Password"}
            className="w-full rounded-2xl theme-input px-4 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-cyan-500"
          />
          {error && <div className="rounded-xl bg-red-500/20 px-3 py-2 text-xs font-semibold text-red-300">{error}</div>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 py-3 text-sm font-bold text-white shadow-lg shadow-cyan-500/25"
          >
            {loading ? "Please wait…" : mode === "signin" ? "Sign In →" : "Create Account →"}
          </button>
        </form>

        {mode === "signin" && (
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
        )}
      </div>
    </div>
  );
}
