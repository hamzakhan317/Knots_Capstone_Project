import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, BrainCircuit, Database, FileSearch, LockKeyhole, Sparkles, Zap } from "lucide-react";
import { getSession } from "@/lib/auth";
import { AnimatedBackground } from "@/components/AnimatedBackground";
import { Logo } from "@/components/Logo";

export default async function Home() {
  const session = await getSession();

  if (session) {
    return (
      <main className="min-h-screen px-6 py-8">
        <AnimatedBackground />
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Logo />
          <Link href="/dashboard" className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-slate-200">
            Open workspace
          </Link>
        </div>
        <section className="mx-auto flex min-h-[75vh] max-w-5xl flex-col items-center justify-center text-center">
          <div className="mb-6 rounded-full border border-emerald-400/10 bg-emerald-400/5 px-3 py-1.5 text-[10px] uppercase tracking-[.22em] text-emerald-300">
            Your workspace is ready
          </div>
          <h1 className="max-w-4xl text-5xl font-semibold tracking-tight text-white sm:text-7xl">
            Intelligence, grounded in your knowledge.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-slate-500">
            Upload your documents, retrieve the most relevant context, and get fast streamed answers powered by Groq.
          </p>
          <Link href="/dashboard" className="mt-9 flex items-center gap-2 rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-400">
            Enter Hamza's AI <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden px-6 py-8">
      <AnimatedBackground />
      <nav className="mx-auto flex max-w-6xl items-center justify-between">
        <Logo />
        <div className="flex items-center gap-2">
          <Link href="/login" className="rounded-xl px-4 py-2 text-xs font-medium text-slate-400 hover:text-white">
            Sign in
          </Link>
          <Link href="/register" className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-slate-200">
            Get started
          </Link>
        </div>
      </nav>

      <section className="mx-auto flex min-h-[76vh] max-w-6xl flex-col items-center justify-center text-center">
        <div className="mb-7 flex items-center gap-2 rounded-full border border-violet-400/10 bg-violet-400/5 px-3 py-1.5 text-[10px] uppercase tracking-[.22em] text-violet-200">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
          Production RAG workspace
        </div>
        <h1 className="max-w-5xl text-5xl font-semibold tracking-tight text-white sm:text-7xl lg:text-8xl">
          Your documents.
          <span className="block bg-gradient-to-r from-violet-300 via-white to-emerald-200 bg-clip-text text-transparent">
            Your intelligence.
          </span>
        </h1>
        <p className="mt-7 max-w-2xl text-base leading-7 text-slate-500 sm:text-lg">
          Hamza's AI turns PDFs and text files into a private semantic knowledge base with grounded answers, source citations, persistent conversations, and real-time Groq streaming.
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Link href="/register" className="group flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-black transition hover:bg-slate-200">
            Build your workspace
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>
          <Link href="/login" className="flex items-center justify-center rounded-xl border border-white/10 bg-white/[.03] px-6 py-3.5 text-sm font-medium text-slate-300 hover:bg-white/[.06]">
            Sign in
          </Link>
        </div>

        <div className="mt-16 grid w-full max-w-4xl gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Feature icon={<FileSearch />} title="Semantic search" text="Vectorize-powered retrieval" />
          <Feature icon={<Zap />} title="Fast inference" text="Streaming Groq responses" />
          <Feature icon={<LockKeyhole />} title="Private by user" text="Isolated knowledge bases" />
          <Feature icon={<Database />} title="Persistent" text="Astra DB conversations" />
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-3 pb-10 md:grid-cols-3">
        <div className="glass rounded-2xl p-5">
          <BrainCircuit className="mb-4 h-5 w-5 text-violet-300" />
          <h3 className="text-sm font-semibold text-white">RAG pipeline</h3>
          <p className="mt-2 text-xs leading-6 text-slate-600">Upload → extract → recursively chunk → vectorize → retrieve → ground → stream.</p>
        </div>
        <div className="glass rounded-2xl p-5">
          <Sparkles className="mb-4 h-5 w-5 text-emerald-300" />
          <h3 className="text-sm font-semibold text-white">Portfolio ready</h3>
          <p className="mt-2 text-xs leading-6 text-slate-600">Clean architecture, responsive UI, source visibility, authentication, and deployment-ready APIs.</p>
        </div>
        <div className="glass rounded-2xl p-5">
          <Database className="mb-4 h-5 w-5 text-sky-300" />
          <h3 className="text-sm font-semibold text-white">Small infrastructure</h3>
          <p className="mt-2 text-xs leading-6 text-slate-600">Groq handles generation while Astra DB handles persistence and automatic embeddings.</p>
        </div>
      </div>
    </main>
  );
}

function Feature({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="glass rounded-2xl p-4 text-left">
      <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-white/[.04] text-violet-300">
        {icon}
      </div>
      <div className="text-xs font-semibold text-white">{title}</div>
      <div className="mt-1 text-[10px] text-slate-700">{text}</div>
    </div>
  );
}
