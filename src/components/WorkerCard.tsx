import React from "react";
import { WorkerInstance } from "../types";
import { Cpu, Power, Zap, RefreshCw } from "lucide-react";

interface WorkerCardProps {
  key?: React.Key;
  worker: WorkerInstance;
  onToggle: (id: string) => void;
  isToggling: boolean;
}

export default function WorkerCard({ worker, onToggle, isToggling }: WorkerCardProps) {
  const isRunning = worker.status === "running";

  return (
    <div
      className={`border rounded-xl p-4 transition-all ${
        isRunning
          ? "border-rose-500/20 bg-rose-950/5 hover:border-rose-500/40"
          : "border-zinc-800 bg-zinc-950 text-zinc-500"
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`p-2 rounded-lg ${
              isRunning ? "bg-rose-500/10 text-rose-400 animate-pulse" : "bg-zinc-900 text-zinc-600"
            }`}
          >
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h4 className={`text-xs font-semibold font-mono ${isRunning ? "text-zinc-200" : "text-zinc-500"}`}>
                {worker.name}
              </h4>
              <span
                className={`text-[8px] px-1.5 py-0.5 rounded font-bold tracking-wider uppercase font-mono ${
                  worker.tier === "premium"
                    ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                    : worker.tier === "boosted"
                    ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                {worker.tier}
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 font-mono mt-0.5">{worker.cores} Cores/Threads vAlloc</p>
          </div>
        </div>

        <button
          onClick={() => onToggle(worker.id)}
          disabled={isToggling}
          className={`p-1.5 rounded-lg transition-all border ${
            isRunning
              ? "bg-rose-500/10 border-rose-500/20 text-rose-400 hover:bg-rose-500/20"
              : "bg-zinc-900 border-zinc-800 text-zinc-500 hover:bg-zinc-800"
          }`}
          title={isRunning ? "Stop Worker Thread" : "Start Worker Thread"}
        >
          <Power className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-zinc-800/60 font-mono">
        <div>
          <span className="text-[9px] text-zinc-500 block">Hashrate</span>
          <span className={`text-xs font-bold leading-none ${isRunning ? "text-rose-400" : "text-zinc-600"}`}>
            {isRunning ? `${worker.hashrate} H/s` : "0 H/s"}
          </span>
        </div>
        <div>
          <span className="text-[9px] text-zinc-500 block">Temp</span>
          <span className={`text-xs font-bold leading-none ${isRunning ? "text-zinc-300" : "text-zinc-600"}`}>
            {isRunning ? `${worker.temperature}°C` : "25°C"}
          </span>
        </div>
        <div>
          <span className="text-[9px] text-zinc-500 block">CPU Load</span>
          <span className={`text-xs font-bold leading-none ${isRunning ? "text-zinc-300" : "text-zinc-600"}`}>
            {isRunning ? `${worker.load}%` : "0%"}
          </span>
        </div>
      </div>

      {isRunning && (
        <div className="mt-3 bg-zinc-900 h-1.5 rounded-full overflow-hidden relative">
          <div
            className="bg-gradient-to-r from-rose-600 to-amber-500 h-full rounded-full transition-all duration-1000"
            style={{ width: `${worker.load}%` }}
          ></div>
        </div>
      )}
    </div>
  );
}
