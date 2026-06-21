import { MiningStats, WorkerInstance, CashoutRequest, ChatMessage } from "./types";

export async function fetchStats(): Promise<MiningStats> {
  const res = await fetch("/api/stats");
  if (!res.ok) throw new Error("Failed to load mining cluster statistics.");
  return res.json();
}

export async function watchAd(): Promise<{
  success: boolean;
  rewardedTokens: number;
  newBalance: number;
  newMultiplier: number;
  message: string;
}> {
  const res = await fetch("/api/watch-ad", { method: "POST" });
  if (!res.ok) throw new Error("Could not retrieve rewarded tokens.");
  return res.json();
}

export async function toggleServer(): Promise<{ success: boolean; serverStatus: 'online' | 'stopped' }> {
  const res = await fetch("/api/server/toggle", { method: "POST" });
  if (!res.ok) throw new Error("Failed to toggle mining server.");
  return res.json();
}

export async function toggleWorker(id: string): Promise<{ success: boolean; workers: WorkerInstance[] }> {
  const res = await fetch("/api/worker/toggle", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id })
  });
  if (!res.ok) throw new Error("Could not toggle background thread worker.");
  return res.json();
}

export async function addWorker(type: 'boosted' | 'premium'): Promise<{
  success: boolean;
  message: string;
  workers: WorkerInstance[];
  newBalance: number;
}> {
  const res = await fetch("/api/worker/add", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to provision cloud worker.");
  }
  return res.json();
}

export async function saveWallet(walletAddress: string): Promise<{
  success: boolean;
  walletAddress: string;
  message: string;
}> {
  const res = await fetch("/api/wallet/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ walletAddress })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to bound Monero address.");
  }
  return res.json();
}

export async function requestCashout(tokenAmount: number): Promise<{
  success: boolean;
  message: string;
  cashouts: CashoutRequest[];
  newBalance: number;
}> {
  const res = await fetch("/api/cashout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tokenAmount })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Cashout request denied.");
  }
  return res.json();
}

export async function approveTx(txId: string): Promise<{
  success: boolean;
  message: string;
  cashouts: CashoutRequest[];
}> {
  const res = await fetch("/api/admin/approve-tx", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ txId })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Could not approve transaction.");
  }
  return res.json();
}

export async function askExpert(prompt: string, isThinkingMode: boolean, workerCount: number): Promise<{
  text: string;
  isThinkingMode: boolean;
}> {
  const res = await fetch("/api/gemini/expert", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, isThinkingMode, workerCount })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Expert AI advice failed.");
  }
  return res.json();
}
