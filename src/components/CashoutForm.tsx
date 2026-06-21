import React, { useState } from "react";
import { CreditCard, ShieldCheck, HelpCircle, ArrowRight, Wallet } from "lucide-react";
import { CashoutRequest } from "../types";

interface CashoutFormProps {
  balance: number;
  walletAddress: string;
  hasAddressSet: boolean;
  cashouts: CashoutRequest[];
  onSaveWallet: (address: string) => Promise<void>;
  onWithdraw: (tokens: number) => Promise<void>;
  onApproveTx: (txId: string) => Promise<void>;
  isSubmitting: boolean;
}

export default function CashoutForm({
  balance,
  walletAddress,
  hasAddressSet,
  cashouts,
  onSaveWallet,
  onWithdraw,
  onApproveTx,
  isSubmitting,
}: CashoutFormProps) {
  const [addressInput, setAddressInput] = useState(walletAddress || "");
  const [withdrawAmount, setWithdrawAmount] = useState<number>(250);
  const [walletError, setWalletError] = useState("");
  const [walletSuccess, setWalletSuccess] = useState("");
  const [cashoutError, setCashoutError] = useState("");
  const [cashoutSuccess, setCashoutSuccess] = useState("");

  const handleSaveWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    setWalletError("");
    setWalletSuccess("");

    if (!addressInput.trim()) {
      setWalletError("Wallet address cannot be empty.");
      return;
    }

    try {
      await onSaveWallet(addressInput.trim());
      setWalletSuccess("Monero address linked successfully!");
    } catch (err: any) {
      setWalletError(err.message || "Invalid Monero public address.");
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setCashoutError("");
    setCashoutSuccess("");

    const tokens = Number(withdrawAmount);
    if (isNaN(tokens) || tokens < 200) {
      setCashoutError("Minimum cashout is 200 tokens.");
      return;
    }

    if (tokens > balance) {
      setCashoutError("Requested amount exceeds current session balance.");
      return;
    }

    try {
      await onWithdraw(tokens);
      setCashoutSuccess(`Successfully requested cashout for ${tokens} tokens!`);
    } catch (err: any) {
      setCashoutError(err.message || "Failed to process withdrawal request.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Address binding and withdrawal card */}
      <div className="lg:col-span-7 space-y-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 h-32 w-32 bg-rose-500/5 rounded-full blur-3xl"></div>
          
          <div className="flex items-center gap-2 mb-4">
            <Wallet className="h-5 w-5 text-rose-500" />
            <h3 className="text-base font-semibold text-zinc-100 font-sans">Payout Gateway & Address Linker</h3>
          </div>

          <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
            Specify your standard <strong>Monero public address</strong> (95-chars, starting with 4 or 8) to bind with your cloud VPS. This bypasses client-side CPU constraints, ensuring 100% cloud mining safety.
          </p>

          {/* Form 1: Link wallet */}
          <form onSubmit={handleSaveWallet} className="space-y-4 pb-6 border-b border-zinc-800/80">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-500 mb-1.5">
                Your Public XMR Address
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g., 44AFFq5kXMRy78M6788DAs987as78D89as98da87sa78as..."
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  className="bg-zinc-950 text-zinc-100 border border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono w-full focus:outline-none focus:border-rose-500/60 placeholder:text-zinc-700"
                />
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-zinc-800 text-zinc-200 border border-zinc-700 hover:bg-zinc-700 text-xs px-4 py-2 rounded-lg font-semibold font-mono transition-colors shrink-0"
                >
                  Link Linker
                </button>
              </div>
            </div>

            {walletError && (
              <p className="text-[10px] text-rose-400 font-mono bg-rose-950/20 px-3 py-2 rounded-lg border border-rose-500/10">
                ⚠️ {walletError}
              </p>
            )}
            {walletSuccess && (
              <p className="text-[10px] text-emerald-400 font-mono bg-emerald-950/20 px-3 py-2 rounded-lg border border-emerald-500/10">
                ✓ {walletSuccess}
              </p>
            )}
          </form>

          {/* Form 2: Payout request */}
          <form onSubmit={handleWithdraw} className="space-y-4 pt-6">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                Initialize Token Cashout
              </label>
              <span className="text-[10px] text-zinc-400 font-mono">
                Min: <span className="text-zinc-300 font-bold">200 tokens</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-[9px] text-zinc-500 uppercase font-mono block mb-1">Sim Tokens</span>
                <input
                  type="number"
                  min="200"
                  step="1"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(Math.max(0, parseInt(e.target.value) || 0))}
                  placeholder="e.g. 500"
                  disabled={!hasAddressSet || isSubmitting}
                  className="bg-zinc-950 text-zinc-100 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm font-mono w-full focus:outline-none focus:border-rose-500/60 disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <span className="text-[9px] text-zinc-500 uppercase font-mono block mb-1">Equals (Est. Monero)</span>
                <div className="bg-zinc-950 text-zinc-400 border border-zinc-800/80 rounded-lg px-3 py-2.5 text-sm font-mono flex items-center justify-between h-[42px]">
                  <span className="text-rose-400 font-bold">
                    {(withdrawAmount * 0.000005).toFixed(6)}
                  </span>
                  <span className="text-[10px] text-zinc-600">XMR</span>
                </div>
              </div>
            </div>

            {!hasAddressSet ? (
              <div className="p-3 bg-amber-950/10 border border-amber-500/10 rounded-lg text-[10px] text-amber-500 font-mono leading-normal">
                ⚠️ Address binding is required before requesting XMR payouts. Specify your Monero address in the linked input field above.
              </div>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting || balance < withdrawAmount || withdrawAmount < 200}
                className="w-full bg-gradient-to-r from-rose-600 to-amber-600 text-white hover:opacity-90 text-xs py-3 rounded-lg font-bold font-mono transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Transmit Payout Request
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {cashoutError && (
              <p className="text-[10px] text-rose-400 font-mono bg-rose-950/20 px-3 py-2 rounded-lg border border-rose-500/10">
                ⚠️ {cashoutError}
              </p>
            )}
            {cashoutSuccess && (
              <p className="text-[10px] text-emerald-400 font-mono bg-emerald-950/20 px-3 py-2 rounded-lg border border-emerald-500/10">
                ✓ {cashoutSuccess}
              </p>
            )}
          </form>

          {/* Secure details info */}
          <div className="mt-6 flex items-start gap-2.5 bg-zinc-950/40 p-3.5 border border-zinc-800/50 rounded-xl font-mono text-[10px] text-zinc-500 leading-normal">
            <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <span className="text-zinc-300 font-semibold block mb-0.5">Antifraud Verification System</span>
              To comply with third-party gateway limitations (e.g., NOWPayments/Coinremitter protocols), all transactions are logged onto the public queue. Payouts require master admin authorization before ledger broadcast occurs.
            </div>
          </div>
        </div>
      </div>

      {/* Cashouts List (The Queue) */}
      <div className="lg:col-span-5 space-y-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 h-full flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-rose-500" />
              <h3 className="text-sm font-semibold text-zinc-200">Withdrawal Ledger Queue</h3>
            </div>
            <span className="text-[9px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 font-mono font-semibold">
              {cashouts.length} Requests
            </span>
          </div>

          <div className="flex-1 space-y-3.5 max-h-[460px] overflow-y-auto pr-1 customize-scrollbar">
            {cashouts.map((request) => (
              <div
                key={request.id}
                className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 relative overflow-hidden"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <span className="text-[10px] text-zinc-500 font-mono">{request.timestamp}</span>
                    <p className="text-[11px] font-mono text-zinc-300 mt-0.5 truncate max-w-[180px]" title={request.walletAddress}>
                      Addr: {request.walletAddress.substring(0, 10)}...{request.walletAddress.substring(request.walletAddress.length - 8)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold font-mono text-rose-400">
                      -{request.tokenAmount} tokens
                    </span>
                    <span className="block text-[9px] font-mono text-zinc-500 mt-0.5">
                      ≈ {request.xmrAmount.toFixed(6)} XMR
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-zinc-900 mt-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        request.status === "approved"
                          ? "bg-emerald-500"
                          : request.status === "failed"
                          ? "bg-rose-500"
                          : "bg-amber-400 animate-pulse"
                      }`}
                    ></span>
                    <span
                      className={`text-[9px] font-mono font-bold uppercase ${
                        request.status === "approved"
                          ? "text-emerald-400"
                          : request.status === "failed"
                          ? "text-rose-500"
                          : "text-amber-400"
                      }`}
                    >
                      {request.status}
                    </span>
                  </div>

                  {request.status === "pending" && (
                    <button
                      onClick={() => onApproveTx(request.id)}
                      disabled={isSubmitting}
                      className="text-[9px] font-bold font-mono uppercase bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 px-2 py-1 rounded transition-colors"
                      title="Trigger Third-Party API Mock Payout Broadcast"
                    >
                      Approve & Pay (API Mock)
                    </button>
                  )}
                </div>

                {request.txId && (
                  <div className="mt-2 pt-2 border-t border-zinc-900 bg-zinc-90 w-full overflow-hidden">
                    <span className="text-[8px] text-zinc-600 block uppercase font-mono tracking-widest leading-none mb-1">
                      Tx ID (Broadcasted Monero Blockchain Ledger)
                    </span>
                    <code className="text-[9px] text-emerald-400/90 font-mono block break-all leading-normal">
                      {request.txId}
                    </code>
                  </div>
                )}
              </div>
            ))}

            {cashouts.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 border border-dashed border-zinc-800 rounded-xl bg-zinc-950/20 text-zinc-600">
                <HelpCircle className="h-8 w-8 mb-2 stroke-[1.5]" />
                <p className="text-xs font-mono">No prior payout requests available in cloud logger queue.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
