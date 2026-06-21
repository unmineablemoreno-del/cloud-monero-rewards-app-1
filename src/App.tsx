import React, { useEffect, useState, useRef } from "react";
import {
  fetchStats,
  watchAd,
  toggleServer,
  toggleWorker,
  addWorker,
  saveWallet,
  requestCashout,
  approveTx,
  askExpert,
} from "./clientApi";
import { MiningStats, ChatMessage } from "./types";
import WorkerCard from "./components/WorkerCard";
import NetworkStatsChart from "./components/NetworkStatsChart";
import CashoutForm from "./components/CashoutForm";
import {
  Cpu,
  Tv,
  HelpCircle,
  MessageSquare,
  Sparkles,
  Zap,
  Power,
  RotateCw,
  TrendingUp,
  AlertTriangle,
  Info,
  Clock,
  Heart,
  Smartphone,
  Server,
  Code2
} from "lucide-react";

export default function App() {
  // State from Backend simulation server
  const [stats, setStats] = useState<MiningStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorNotice, setErrorNotice] = useState("");

  // Gemini expert interaction state
  const [chatPrompt, setChatPrompt] = useState("");
  const [isThinkingMode, setIsThinkingMode] = useState(true); // HIGH thinking enabled by default
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      id: "init-1",
      sender: "gemini",
      text: "XMRig Miner Node online. Direct your questions here! Ask me about block difficulty, L3 cache alignment strategies, RandomX hash optimizing instructions, or mobile battery performance safety rules.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Active view tab state (mining metrics vs cashout ledger)
  const [activeTab, setActiveTab] = useState<"dashboard" | "cashout">("dashboard");

  // Timer reference for periodic refreshing
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-scroll chat window ref
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const loadData = async () => {
    try {
      const data = await fetchStats();
      setStats(data);
      setErrorNotice("");
    } catch (err: any) {
      console.error(err);
      setErrorNotice("Connection to backend miner daemon lost of stalled.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // Fetch stats updates every 4 seconds for fluid real-time simulations
    refreshIntervalRef.current = setInterval(() => {
      loadData();
    }, 4000);

    return () => {
      if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current);
    };
  }, []);

  // Scroll current AI dialog automatically
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isAiLoading]);

  // Handle triggered rewarded ad
  const handleWatchAd = async () => {
    setIsSubmitting(true);
    try {
      const res = await watchAd();
      // Instantly refresh model values
      await loadData();
      alert(`🎉 ${res.message}`);
    } catch (err: any) {
      alert("Ad network could not serve video. Please try again later.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle miner server state
  const handleToggleServer = async () => {
    setIsSubmitting(true);
    try {
      await toggleServer();
      await loadData();
    } catch (err) {
      alert("Failed to suspend mining cluster instance.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle individual thread state
  const handleToggleWorker = async (id: string) => {
    setIsSubmitting(true);
    try {
      await toggleWorker(id);
      await loadData();
    } catch (err) {
      alert("Error toggling worker thread state.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Add a newly provisioned boosted CPU worker thread
  const handleAddWorker = async (type: "boosted" | "premium") => {
    setIsSubmitting(true);
    try {
      const res = await addWorker(type);
      await loadData();
      alert(`🚀 ${res.message}`);
    } catch (err: any) {
      alert(err.message || "Failed to upgrade virtual cloud mining resources.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Save/Verify custom XMR public address
  const handleSaveWallet = async (address: string) => {
    setIsSubmitting(true);
    try {
      await saveWallet(address);
      await loadData();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit cashout request
  const handleWithdraw = async (tokens: number) => {
    setIsSubmitting(true);
    try {
      await requestCashout(tokens);
      await loadData();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Process master mining pool payout simulation
  const handleApproveTx = async (txId: string) => {
    setIsSubmitting(true);
    try {
      await approveTx(txId);
      await loadData();
    } finally {
      setIsSubmitting(false);
    }
  };

  // Expert AI advisor chatbot submission
  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatPrompt.trim()) return;

    const userMsgText = chatPrompt.trim();
    const timestampStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const userMsg: ChatMessage = {
      id: "u-" + Date.now(),
      sender: "user",
      text: userMsgText,
      timestamp: timestampStr,
    };

    setChatHistory((prev) => [...prev, userMsg]);
    setChatPrompt("");
    setIsAiLoading(true);

    try {
      const workerCount = stats ? stats.workers.filter(w => w.status === "running").length : 0;
      const response = await askExpert(userMsgText, isThinkingMode, workerCount);
      
      const geminiMsg: ChatMessage = {
        id: "g-" + Date.now(),
        sender: "gemini",
        text: response.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isThinkingMode: response.isThinkingMode
      };
      
      setChatHistory((prev) => [...prev, geminiMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: "err-" + Date.now(),
        sender: "gemini",
        text: "Apologies. Live reasoning connection timed out. Please check that you've set GEMINI_API_KEY in the Secrets panel, or retry.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatHistory((prev) => [...prev, errorMsg]);
    } finally {
      setIsAiLoading(false);
    }
  };

  if (isLoading || !stats) {
    return (
      <div className="min-h-screen bg-zinc-950 text-rose-500 flex flex-col items-center justify-center p-6 space-y-4">
        <Server className="h-10 w-10 animate-spin text-rose-500" />
        <p className="font-mono text-xs tracking-widest text-zinc-400">CONNECTING TO CLOUD MINER VPS NODE SERVICE...</p>
        <span className="text-[10px] text-zinc-600 font-mono">Real-time parameters initializing...</span>
      </div>
    );
  }

  const isServerRunning = stats.serverStatus === "online";
  const runningCpuWorkers = stats.workers.filter(w => w.status === "running").length;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col selection:bg-rose-500/30 selection:text-white">
      
      {/* Top Warning Banner highlighting App Store compliance & Technical Truths */}
      <div className="bg-gradient-to-r from-amber-950/40 via-zinc-900 to-amber-950/40 border-b border-amber-500/10 py-2.5 px-4 text-center">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 flex-wrap">
          <Info className="h-4 w-4 text-amber-500 shrink-0" />
          <span className="text-[11px] font-mono text-zinc-300">
            <strong>Store Approvals Policy Adherence:</strong> Local device CPUs are never used to prevent battery decay and heat throttling. Actual <strong>RandomX calculations</strong> occur entirely on cloud VPS nodes funded by rewarded ad views.
          </span>
        </div>
      </div>

      {/* Main navigation & Header */}
      <header className="bg-zinc-900/40 border-b border-zinc-800/80 sticky top-0 z-30 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-rose-600 to-amber-500 flex items-center justify-center shadow-lg relative overflow-hidden group">
              <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <Cpu className="h-5 w-5 text-white animate-bounce-slow" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 id="app-title" className="text-sm font-bold tracking-wider font-mono uppercase text-zinc-100">
                  Monero Cloud Miner Node
                </h1>
                <span className="bg-rose-500/10 text-rose-400 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded tracking-widest uppercase">
                  XMR-XMRig
                </span>
              </div>
              <p className="text-[10px] text-zinc-500 font-mono">
                Decentralized AWS/DigitalOcean Remote CPU Node Dashboard
              </p>
            </div>
          </div>

          {/* Action cluster */}
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            
            {/* View navigation toggle */}
            <div className="flex bg-zinc-950 rounded-lg p-1 border border-zinc-800">
              <button
                onClick={() => setActiveTab("dashboard")}
                className={`text-[10px] font-semibold font-mono tracking-wider px-3.5 py-1.5 rounded-md uppercase transition-all ${
                  activeTab === "dashboard"
                    ? "bg-rose-600 text-white shadow-md font-bold"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => setActiveTab("cashout")}
                className={`text-[10px] font-semibold font-mono tracking-wider px-3.5 py-1.5 rounded-md uppercase transition-all ${
                  activeTab === "cashout"
                    ? "bg-rose-600 text-white shadow-md font-bold"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                Cashout Gateway
              </button>
            </div>

            {/* Cloud Worker Master Power Control */}
            <button
              onClick={handleToggleServer}
              disabled={isSubmitting}
              className={`font-mono text-[10px] font-semibold tracking-wider uppercase px-4 py-2 rounded-lg border flex items-center gap-2 transition-all shadow-md ${
                isServerRunning
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20"
                  : "bg-rose-500/10 border-rose-500/20 text-rose-400 hover:bg-rose-500/20"
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              <span>{isServerRunning ? "Server Active" : "Server Halted"}</span>
            </button>

            {/* Refresh info trigger */}
            <button
              onClick={loadData}
              disabled={isSubmitting}
              className="p-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-400 hover:text-zinc-200"
              title="Manual Telemetry Pull"
            >
              <RotateCw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main panel container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">

        {/* Global error notifications if any */}
        {errorNotice && (
          <div className="bg-rose-950/20 border border-rose-500/20 rounded-xl p-4 flex items-center gap-3 text-xs text-rose-400 font-mono">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{errorNotice}</span>
          </div>
        )}

        {/* Dynamic Metric cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          
          <div className="bg-zinc-900 border border-zinc-800/80 rounded-2xl p-4 relative overflow-hidden">
            <span className="text-[10px] text-zinc-500 font-mono block uppercase">Accrued Tokens</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-extrabold text-zinc-100 font-mono">{stats.balance.toFixed(2)}</span>
              <span className="text-[10px] text-zinc-500 font-mono">TKNS</span>
            </div>
            <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-zinc-800/60 text-[9px] text-zinc-400 font-mono">
              <span>Estimated XMR</span>
              <span className="text-rose-400 font-bold">{stats.xmrBalance.toFixed(6)} XMR</span>
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800/80 rounded-2xl p-4 relative overflow-hidden">
            <span className="text-[10px] text-zinc-500 font-mono block uppercase">Total Hashrate</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-extrabold text-rose-400 font-mono">{stats.totalHashrate}</span>
              <span className="text-[10px] text-rose-500 font-mono">H/s</span>
            </div>
            <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-zinc-800/60 text-[9px] text-zinc-400 font-mono">
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>{runningCpuWorkers} threads active
              </span>
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800/80 rounded-2xl p-4 relative overflow-hidden">
            <span className="text-[10px] text-zinc-500 font-mono block uppercase">Hash Speed Accel</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-extrabold text-amber-500 font-mono">{stats.multiplier.toFixed(2)}x</span>
              <span className="text-[10px] text-amber-600 font-mono">BOOST</span>
            </div>
            <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-zinc-800/60 text-[9px] text-zinc-400 font-mono">
              <span>Scale from ad rewards</span>
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800/80 rounded-2xl p-4 relative overflow-hidden">
            <span className="text-[10px] text-zinc-500 font-mono block uppercase">Rewarded Videoclips</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl font-extrabold text-zinc-100 font-mono">{stats.adsWatched}</span>
              <span className="text-[10px] text-zinc-500 font-mono">AD CLIPS</span>
            </div>
            <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-zinc-800/60 text-[9px] text-zinc-400 font-mono">
              <span>Earn tokens continuously</span>
            </div>
          </div>

        </div>

        {/* Active view layout tabs */}
        {activeTab === "dashboard" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left section: Workers list and telemetry feeds */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* Telemetry Realtime chart */}
              <NetworkStatsChart history={stats.historicalHashrate} />

              {/* Rewarded video ads segment */}
              <div className="bg-gradient-to-r from-rose-950/20 to-amber-950/25 border border-rose-500/10 rounded-2xl p-5 relative overflow-hidden">
                <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 h-32 w-32 bg-amber-500/10 rounded-full blur-2xl"></div>
                
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-1 max-w-lg">
                    <div className="flex items-center gap-1.5">
                      <Tv className="h-4.5 w-4.5 text-rose-500" />
                      <h3 className="text-sm font-semibold text-zinc-100 font-mono uppercase tracking-wider">
                        Fund Your Hash Rate via Rewarded Stream
                      </h3>
                    </div>
                    <p className="text-xs text-zinc-400 leading-relaxed font-sans">
                      Watch a premium promotional video block. High CPM ad revenue is processed by our master pool to directly sponsor cloud VPS CPU hardware nodes and award you <strong>+50 tokens</strong> with a <strong>+0.25x mining multiplier</strong> reward!
                    </p>
                  </div>

                  <button
                    onClick={handleWatchAd}
                    disabled={isSubmitting}
                    className="w-full md:w-auto shrink-0 bg-gradient-to-r from-rose-500 to-amber-500 hover:opacity-90 text-white font-mono text-xs font-extrabold px-6 py-3.5 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                  >
                    <Zap className="h-4 w-4" />
                    <span>Watch Rewarded Ad</span>
                  </button>
                </div>
              </div>

              {/* Live Virtual Threads */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                  <div>
                    <h3 className="text-md font-bold tracking-wider font-mono text-zinc-200">
                      VIRTUAL CPU THREAD CONTROLLERS
                    </h3>
                    <p className="text-[11px] text-zinc-500 font-mono">
                      Interact with specialized Thread workers to throttle/boost remote XMRig calculation instances.
                    </p>
                  </div>

                  {/* Quick cloud node hardware upgrading system */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAddWorker("boosted")}
                      disabled={isSubmitting || stats.balance < 500}
                      className="bg-zinc-900 border border-zinc-800 hover:border-cyan-500/30 text-[10px] font-mono font-bold px-3 py-1.5 rounded-lg text-cyan-400 transition-colors disabled:opacity-40"
                    >
                      + Boosted (500 tkns)
                    </button>
                    <button
                      onClick={() => handleAddWorker("premium")}
                      disabled={isSubmitting || stats.balance < 1200}
                      className="bg-zinc-900 border border-zinc-800 hover:border-amber-500/30 text-[10px] font-mono font-bold px-3 py-1.5 rounded-lg text-amber-400 transition-colors disabled:opacity-40"
                    >
                      + Premium (1200 tkns)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {stats.workers.map((worker) => (
                    <WorkerCard
                      key={worker.id}
                      worker={worker}
                      onToggle={handleToggleWorker}
                      isToggling={isSubmitting}
                    />
                  ))}
                </div>
              </div>

            </div>

            {/* Right Column: Expert Guidance Gemini chatbot */}
            <div className="lg:col-span-4">
              <div className="bg-zinc-900 border border-zinc-800/80 rounded-2xl p-5 flex flex-col h-[580px] sticky top-24">
                
                {/* Chat Panel Header */}
                <div className="pb-3 border-b border-zinc-800/80">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4.5 w-4.5 text-rose-500" />
                    <h3 className="text-xs font-extrabold tracking-wider uppercase font-mono text-zinc-100">
                      RandomX Cryptography Advisor
                    </h3>
                  </div>
                  <p className="text-[10px] text-zinc-500 font-mono mt-0.5">
                    Live CPU caching advisor for XMR pools
                  </p>
                </div>

                {/* Cognitive Mode Switch (Thinking HIGH vs standard prompt) */}
                <div className="mt-3 bg-zinc-950 p-2.5 rounded-xl border border-zinc-800/80 flex items-center justify-between">
                  <div>
                    <span className="text-[9px] font-mono uppercase tracking-widest text-zinc-400 font-bold block">
                      Sage Reasoning Mode
                    </span>
                    <span className="text-[8px] text-zinc-600 block mt-0.5">
                      {isThinkingMode ? "gemini-3.1-pro-preview (HIGH)" : "gemini-3.1-flash-lite"}
                    </span>
                  </div>

                  <div className="flex bg-zinc-900 rounded-lg p-0.5 border border-zinc-800">
                    <button
                      onClick={() => setIsThinkingMode(true)}
                      className={`text-[8px] px-2.5 py-1 rounded-md font-mono uppercase font-bold transition-all ${
                        isThinkingMode
                          ? "bg-rose-600 text-white shadow-xs"
                          : "text-zinc-500 hover:text-zinc-300"
                      }`}
                      title="Activate High Thinking Model reasoning"
                    >
                      Sage
                    </button>
                    <button
                      onClick={() => setIsThinkingMode(false)}
                      className={`text-[8px] px-2.5 py-1 rounded-md font-mono uppercase font-bold transition-all ${
                        !isThinkingMode
                          ? "bg-rose-600 text-white shadow-xs"
                          : "text-zinc-400 hover:text-zinc-300"
                      }`}
                      title="Fast low-latency responsive feedback"
                    >
                      Fast
                    </button>
                  </div>
                </div>

                {/* Dialog Messages content stream */}
                <div className="flex-1 overflow-y-auto space-y-3.5 my-4 pr-1 customize-scrollbar font-sans text-xs">
                  {chatHistory.map((item) => (
                    <div
                      key={item.id}
                      className={`flex flex-col ${
                        item.sender === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-[8px] text-zinc-500 font-mono">{item.timestamp}</span>
                        <span className="text-[9px] uppercase font-mono font-bold text-zinc-400">
                          {item.sender === "user" ? "You" : "Advisor AI"}
                        </span>
                      </div>
                      
                      <div
                        className={`p-3 rounded-2xl max-w-[90%] leading-relaxed transition-all ${
                          item.sender === "user"
                            ? "bg-rose-600/10 text-rose-200 border border-rose-500/20 rounded-tr-sm"
                            : "bg-zinc-950 text-zinc-300 border border-zinc-800 rounded-tl-sm"
                        }`}
                      >
                        {item.isThinkingMode && (
                          <div className="text-[7.5px] uppercase font-semibold text-rose-400 font-mono tracking-widest flex items-center gap-1.5 mb-1 px-1.5 py-0.5 bg-rose-950/20 border border-rose-800/30 rounded w-fit">
                            <span>Deep Reasoning Activated</span>
                          </div>
                        )}
                        <p className="whitespace-pre-line tracking-wide leading-relaxed font-mono text-[11px]">
                          {item.text}
                        </p>
                      </div>
                    </div>
                  ))}

                  {isAiLoading && (
                    <div className="flex flex-col items-start">
                      <span className="text-[9px] text-zinc-500 font-mono mb-1">Advisor is thinking...</span>
                      <div className="bg-zinc-950 border border-zinc-800/80 rounded-2xl p-3 flex items-center gap-2 text-zinc-400 max-w-[80%]">
                        <div className="flex space-x-1.5">
                          <div className="h-2 w-2 bg-rose-500 rounded-full animate-bounce"></div>
                          <div className="h-2 w-2 bg-rose-500 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                          <div className="h-2 w-2 bg-rose-500 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>

                {/* Interactive AI chatbot controls */}
                <form onSubmit={handleChatSubmit} className="flex gap-2.5">
                  <input
                    type="text"
                    value={chatPrompt}
                    onChange={(e) => setChatPrompt(e.target.value)}
                    disabled={isAiLoading}
                    placeholder="Ask about RandomX, cooling systems, or cashout security..."
                    className="flex-1 bg-zinc-950 text-zinc-100 placeholder:text-zinc-600 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-rose-500/60 font-mono disabled:opacity-40"
                  />
                  <button
                    type="submit"
                    disabled={isAiLoading || !chatPrompt.trim()}
                    className="bg-rose-600 hover:bg-rose-500 text-white px-4 py-2.5 rounded-xl font-bold font-mono text-xs shadow-md transition-all shrink-0 flex items-center justify-center disabled:opacity-45"
                  >
                    Ask
                  </button>
                </form>

              </div>
            </div>

          </div>
        ) : (
          /* Cashout View Tab */
          <CashoutForm
            balance={stats.balance}
            walletAddress={stats.walletAddress}
            hasAddressSet={stats.hasAddressSet}
            cashouts={stats.cashouts}
            onSaveWallet={handleSaveWallet}
            onWithdraw={handleWithdraw}
            onApproveTx={handleApproveTx}
            isSubmitting={isSubmitting}
          />
        )}

      </main>

      {/* Footer detailing technical constraints */}
      <footer className="mt-12 bg-zinc-900/20 border-t border-zinc-800/60 py-8 text-zinc-500 font-mono text-[10px]">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <h5 className="font-semibold text-zinc-400 uppercase tracking-widest text-[9px]">RandomX Cloud Node</h5>
            <p className="leading-relaxed">
              Fully compliant simulated platform managing cloud hash allocations. Eliminates native thermals, battery draining, and system lag entirely on real-world Android and iOS systems.
            </p>
          </div>
          <div className="space-y-2">
            <h5 className="font-semibold text-zinc-400 uppercase tracking-widest text-[9px]">API & Gateway Integration</h5>
            <p className="leading-relaxed">
              Incorporates automated security checks to limit mass payouts, providing a mock testing gateway designed for NOWPayments / Coinremitter RPC blockchain environments.
            </p>
          </div>
          <div className="space-y-2">
            <h5 className="font-semibold text-zinc-400 uppercase tracking-widest text-[9px]">Sponsorship Model</h5>
            <p className="leading-relaxed">
              We leverage premium rewarded video banners to subsidize remote compute costs. This ensures developers and miners share proportional rewards without hardware damage.
            </p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 mt-8 pt-6 border-t border-zinc-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-[9px] text-zinc-600">
          <span>&copy; {new Date().getFullYear()} Monero XMRig Cloud Node. Adherence to Apple and Google Mobile guidelines.</span>
          <div className="flex gap-4">
            <span>Server Time: {new Date().toLocaleTimeString()}</span>
            <span>Unmineable Pool: Ocean3XMR</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
