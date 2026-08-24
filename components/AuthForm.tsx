"use client";

import { FormEvent, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Loader2, LockKeyhole, Mail, UserRound } from "lucide-react";
import { Logo } from "@/components/Logo";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong.");

      window.location.href = "/dashboard";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="absolute inset-0 grid-bg opacity-20" />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass relative w-full max-w-md rounded-3xl p-7 shadow-2xl shadow-black/30"
      >
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        <div className="mb-7 text-center">
          <h1 className="text-2xl font-semibold text-white">
            {isRegister ? "Create your workspace" : "Welcome back"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {isRegister
              ? "Build a private AI knowledge base in minutes."
              : "Continue your conversations with your knowledge base."}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {isRegister && (
            <label className="block">
              <span className="mb-2 block text-xs font-medium text-slate-400">Full name</span>
              <div className="relative">
                <UserRound className="absolute left-3 top-3.5 h-4 w-4 text-slate-600" />
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  maxLength={60}
                  className="w-full rounded-xl border border-white/10 bg-black/20 py-3 pl-10 pr-3 text-sm text-white outline-none transition focus:border-violet-400/50"
                  placeholder="Hamza Khan"
                />
              </div>
            </label>
          )}

          <label className="block">
            <span className="mb-2 block text-xs font-medium text-slate-400">Email</span>
            <div className="relative">
              <Mail className="absolute left-3 top-3.5 h-4 w-4 text-slate-600" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-xl border border-white/10 bg-black/20 py-3 pl-10 pr-3 text-sm text-white outline-none transition focus:border-violet-400/50"
                placeholder="you@example.com"
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-medium text-slate-400">Password</span>
            <div className="relative">
              <LockKeyhole className="absolute left-3 top-3.5 h-4 w-4 text-slate-600" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                maxLength={72}
                className="w-full rounded-xl border border-white/10 bg-black/20 py-3 pl-10 pr-3 text-sm text-white outline-none transition focus:border-violet-400/50"
                placeholder="Minimum 8 characters"
              />
            </div>
          </label>

          {error && (
            <div className="rounded-xl border border-red-400/20 bg-red-400/5 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <button
            disabled={loading}
            className="group flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-slate-200 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />}
            {isRegister ? "Create account" : "Sign in"}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-slate-600">
          {isRegister ? "Already have an account? " : "New to Knots AI? "}
          <a href={isRegister ? "/login" : "/register"} className="text-violet-300 hover:text-violet-200">
            {isRegister ? "Sign in" : "Create an account"}
          </a>
        </div>
      </motion.div>
    </main>
  );
}
