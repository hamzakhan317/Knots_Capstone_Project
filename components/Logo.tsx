import { BrainCircuit } from "lucide-react";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10 shadow-[0_0_35px_rgba(124,92,255,.15)]">
        <BrainCircuit className="h-5 w-5 text-violet-300" />
        <span className="glow-dot absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-300" />
      </div>
      {!compact && (
        <div>
          <div className="text-sm font-semibold tracking-wide text-white">Hamza's AI</div>
          <div className="text-[10px] uppercase tracking-[0.24em] text-slate-500">Knowledge Engine</div>
        </div>
      )}
    </div>
  );
}
