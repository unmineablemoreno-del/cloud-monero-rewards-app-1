import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { WorkerInstance, CashoutRequest } from "./src/types";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// In-memory persistent-like state for the Cloud Miner Sim
let serverState: {
  balance: number;
  xmrBalance: number;
  activeWorkers: number;
  totalHashrate: number;
  adsWatched: number;
  hasAddressSet: boolean;
  walletAddress: string;
  serverStatus: "online" | "stopped";
  lastActiveTimestamp: number;
  multiplier: number;
  historicalHashrate: { time: string; value: number }[];
  workers: WorkerInstance[];
  cashouts: CashoutRequest[];
} = {
  balance: 1450.75, // Starting token balance
  xmrBalance: 1450.75 * 0.000005,
  activeWorkers: 2,
  totalHashrate: 1420.5,
  adsWatched: 3,
  hasAddressSet: false,
  walletAddress: "",
  serverStatus: "online",
  lastActiveTimestamp: Date.now(),
  multiplier: 1.0,
  historicalHashrate: [
    { time: "16:50", value: 1200 },
    { time: "17:00", value: 1350 },
    { time: "17:10", value: 1420.5 },
    { time: "17:20", value: 1410.2 },
    { time: "17:30", value: 1425.8 },
  ],
  workers: [
    { id: "w1", name: "VPS-CpuWorker-Alpha", cores: 4, status: "running", hashrate: 820.5, temperature: 65, load: 88, tier: "free" },
    { id: "w2", name: "VPS-CpuWorker-Beta", cores: 4, status: "running", hashrate: 600.0, temperature: 61, load: 80, tier: "free" },
  ],
  cashouts: [
    {
      id: "tx-mock-12",
      timestamp: new Date(Date.now() - 24 * 3600 * 1000).toLocaleString(),
      walletAddress: "44AFFq5kXMRy78M6788DAs987as78D89as98da87sa78as89DA89Dsa78asDda89SaD78asdA78DaD89asdA78Aa1B",
      tokenAmount: 600,
      xmrAmount: 600 * 0.000005,
      status: "approved",
      txId: "d69d7b420ce4da2c2a714777a83d739eb38c92bdf877203b879ec2646d655f24"
    },
    {
      id: "tx-mock-13",
      timestamp: new Date(Date.now() - 4 * 3600 * 1000).toLocaleString(),
      walletAddress: "8A8asD89dA89asdD78a9daA89as78da987Dsa8s9da781b283912a73da7d7d7d8a9Dsa781baD89asdaA78Ad91FF",
      tokenAmount: 800,
      xmrAmount: 800 * 0.000005,
      status: "pending",
    }
  ]
};

// Periodic calculation of the cloud miner:
// Accumulate balance based on current total hashrate, active workers, and multiplier.
function updateMiningAccrual() {
  const now = Date.now();
  const timeDeltaSec = (now - serverState.lastActiveTimestamp) / 1000;
  serverState.lastActiveTimestamp = now;

  if (serverState.serverStatus === "online" && serverState.totalHashrate > 0) {
    // 1000 H/s = 1 KH/s. Let's award 0.02 tokens per KH/s per second
    const khs = serverState.totalHashrate / 1000;
    const gainedTokens = khs * timeDeltaSec * 0.015 * serverState.multiplier;
    serverState.balance = parseFloat((serverState.balance + gainedTokens).toFixed(4));
    serverState.xmrBalance = parseFloat((serverState.balance * 0.000005).toFixed(8));
  }
}

// Ensure periodically updating hashrates fluctuates realistically to feel extremely authentic
setInterval(() => {
  if (serverState.serverStatus === "online") {
    let runningHashrate = 0;
    serverState.workers.forEach(w => {
      if (w.status === "running") {
        const base = w.tier === "premium" ? 2500 : w.tier === "boosted" ? 1500 : 700;
        const diff = (Math.random() - 0.5) * 60; // oscillate hashrate slightly
        w.hashrate = Math.max(100, Math.round(base + diff));
        w.temperature = Math.round(55 + Math.random() * 20);
        w.load = Math.round(80 + Math.random() * 19);
        runningHashrate += w.hashrate;
      } else {
        w.hashrate = 0;
        w.temperature = 28;
        w.load = 0;
      }
    });
    serverState.totalHashrate = runningHashrate;

    // Shift history hashrate
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    serverState.historicalHashrate.push({ time: nowTime, value: runningHashrate });
    if (serverState.historicalHashrate.length > 10) {
      serverState.historicalHashrate.shift();
    }
  } else {
    serverState.totalHashrate = 0;
    serverState.workers.forEach(w => {
      w.hashrate = 0;
      w.temperature = 25;
      w.load = 0;
    });
  }
}, 5000);

// API GET current stats with on-demand accrual
app.get("/api/stats", (req, res) => {
  updateMiningAccrual();
  res.json({
    ...serverState,
    currentTime: new Date().toISOString()
  });
});

// Mock watch ad endpoint: increment ad counter, give 50 credits/tokens, and boost multiplier for extra speed
app.post("/api/watch-ad", (req, res) => {
  updateMiningAccrual();
  serverState.adsWatched += 1;
  const rewardTokens = 45 + Math.floor(Math.random() * 15); // 45-60 tokens reward
  serverState.balance += rewardTokens;
  serverState.xmrBalance = parseFloat((serverState.balance * 0.000005).toFixed(8));

  // Add 0.25x speed multiplier up to 4.0x maximum
  serverState.multiplier = parseFloat(Math.min(4.0, serverState.multiplier + 0.25).toFixed(2));

  res.json({
    success: true,
    rewardedTokens: rewardTokens,
    newBalance: serverState.balance,
    newMultiplier: serverState.multiplier,
    message: `Ad successfully watched! Earned +${rewardTokens} tokens and mining speed boosted to ${serverState.multiplier}x!`
  });
});

// Configure simulated mining server state toggle
app.post("/api/server/toggle", (req, res) => {
  updateMiningAccrual();
  serverState.serverStatus = serverState.serverStatus === "online" ? "stopped" : "online";
  res.json({ success: true, serverStatus: serverState.serverStatus });
});

// Toggle individual workers
app.post("/api/worker/toggle", (req, res) => {
  updateMiningAccrual();
  const { id } = req.body;
  const worker = serverState.workers.find(w => w.id === id);
  if (worker) {
    worker.status = worker.status === "running" ? "stopped" : "running";
    res.json({ success: true, workers: serverState.workers });
  } else {
    res.status(404).json({ error: "Worker not found" });
  }
});

// Add a brand new premium or boosted CPU cloud worker
app.post("/api/worker/add", (req, res) => {
  updateMiningAccrual();
  const { type } = req.body; // 'boosted' or 'premium'
  const cost = type === "premium" ? 1200 : 500;

  if (serverState.balance < cost) {
    return res.status(400).json({ error: `Insufficient tokens. Adding a ${type} cloud worker requires ${cost} tokens.` });
  }

  serverState.balance -= cost;
  serverState.xmrBalance = parseFloat((serverState.balance * 0.000005).toFixed(8));

  const newId = "w_" + Date.now().toString().slice(-6);
  const coreCount = type === "premium" ? 8 : 4;
  const baseHash = type === "premium" ? 2500 : 1500;
  serverState.workers.push({
    id: newId,
    name: `Cloud-${type === "premium" ? "Xeon" : "Epyc"}-${newId}`,
    cores: coreCount,
    status: "running",
    hashrate: baseHash,
    temperature: 66,
    load: 85,
    tier: type
  });

  serverState.activeWorkers = serverState.workers.filter(w => w.status === "running").length;

  res.json({
    success: true,
    message: `Successfully provisioned a new remote CPU cloud worker: ${type.toUpperCase()} Thread!`,
    workers: serverState.workers,
    newBalance: serverState.balance
  });
});

// Validate and register wallet address
app.post("/api/wallet/save", (req, res) => {
  const { walletAddress } = req.body;

  // Basic Monero Address Regex Validation
  // Monero public addresses start with a 4 or an 8, length is exactly 95 chars
  // and consist of valid Base58 characters
  const xmrRegex = /^[48][1-9A-HJ-NP-Za-km-z]{94}$/;
  const lengthMatch = walletAddress && walletAddress.length === 95;
  const standardPrefix = walletAddress && (walletAddress.startsWith("4") || walletAddress.startsWith("8"));

  if (!walletAddress || !standardPrefix || !lengthMatch) {
    return res.status(400).json({
      error: "Malformed Monero address. Public addresses must start with 4 or 8 and be exactly 95 characters in length."
    });
  }

  // Double check strict Base58 format to be helpful
  if (!xmrRegex.test(walletAddress)) {
    return res.status(400).json({
      error: "Invalid characters detected. Monero addresses use the XMR-Base58 alphanumeric character set (excluding 'O', 'I', 'l', '0')."
    });
  }

  serverState.walletAddress = walletAddress;
  serverState.hasAddressSet = true;

  res.json({
    success: true,
    walletAddress: walletAddress,
    message: "Wallet verified and successfully bound to cloud node!"
  });
});

// Cashout request flow
app.post("/api/cashout", (req, res) => {
  updateMiningAccrual();
  const { tokenAmount } = req.body;

  if (!serverState.hasAddressSet || !serverState.walletAddress) {
    return res.status(400).json({ error: "Please configure and authorize a valid Monero payout address first." });
  }

  if (tokenAmount < 200) {
    return res.status(400).json({ error: "Minimum withdrawal limit is 200 simulation tokens." });
  }

  if (serverState.balance < tokenAmount) {
    return res.status(400).json({ error: `Insufficient balance. You attempted to cashout ${tokenAmount} but only have ${serverState.balance.toFixed(2)} tokens.` });
  }

  // Deduct
  serverState.balance = parseFloat((serverState.balance - tokenAmount).toFixed(4));
  serverState.xmrBalance = parseFloat((serverState.balance * 0.000005).toFixed(8));

  const xmrPayoutAmount = parseFloat((tokenAmount * 0.000005).toFixed(8));

  // Introduce a mock cashout request queued for review (with anti-fraud limit protections)
  const newRequest = {
    id: "tx-xmr-" + Math.floor(Math.random() * 100000),
    timestamp: new Date().toLocaleString(),
    walletAddress: serverState.walletAddress,
    tokenAmount: tokenAmount,
    xmrAmount: xmrPayoutAmount,
    status: "pending" as const,
  };

  serverState.cashouts.unshift(newRequest);

  res.json({
    success: true,
    message: "Withdrawal request securely submitted for network processing!",
    cashouts: serverState.cashouts,
    newBalance: serverState.balance
  });
});

// Simulated Admin Approval (to replicate real-life master mining pool approval safeguards!)
app.post("/api/admin/approve-tx", (req, res) => {
  const { txId } = req.body;
  const request = serverState.cashouts.find(c => c.id === txId);
  if (request) {
    if (request.status !== "pending") {
      return res.status(400).json({ error: "This transaction has already been modified or completed." });
    }

    // Generate simulated Monero block transaction Hash
    const rawBytes = Array.from({length: 32}, () => Math.floor(Math.random()*256).toString(16).padStart(2,'0')).join('');
    request.status = "approved";
    request.txId = rawBytes;

    res.json({
      success: true,
      message: "Withdrawal approved! Broadcasted payout to Monero blockchain network successfully.",
      cashouts: serverState.cashouts
    });
  } else {
    res.status(404).json({ error: "Transaction ID not found in database." });
  }
});

// Configure Gemini lazy client helper
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    // Return null, we will handle simulated smart responses gracefully if missing
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

// Expert Crypto Miner Specialist AI Endpoint
// Implements the "Enable high thinking" parameters and "low latency response" guidelines
app.post("/api/gemini/expert", async (req, res) => {
  const { prompt, isThinkingMode, workerCount } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "No prompt supplied." });
  }

  const ai = getGeminiClient();

  // If no Gemini API Key is loaded in secrets, return an intelligent local response mock
  if (!ai) {
    return res.json({
      text: `Hello Miner! [API Alert: Running in offline simulation mode because a real GEMINI_API_KEY is not defined in your Secrets panel].
      
Since you asked about "${prompt.substring(0, 40)}...", let me act as your local CPU specialist:
- Your active Cloud cluster currently runs ${workerCount} CPU thread worker(s).
- Monero (XMR) uses the RandomX algorithm which is heavily optimized for CPUs with large level 3 cache (2MB L3 per mining thread).
- Watch ads in the dashboard to pile up reward tokens and boost your overall network multiplier!
- Make sure to keep your XMR wallet address bound to get ready for real cashouts.

Please add a real GEMINI_API_KEY value to your Settings > Secrets panel to unlock live deep reasoning with gemini-3.1-pro-preview!`,
      isThinkingMode: isThinkingMode
    });
  }

  try {
    if (isThinkingMode) {
      // 1. COMPLEX QUERY - "Enable high thinking"
      // Use gemini-3.1-pro-preview, set thinkingLevel to HIGH, omit maxOutputTokens.
      const systemPrompt = `You are "RandomX-XMR-Sage", a world-class Monero mining pools expert, XMRig master-architect, and cryptographic server administrator.
      The user is managing a simulated mobile Cloud Mining cluster on their device.
      Provide highly technical, deep-reasoning advice regarding RandomX CPU miners, XMRig configurations, mining pools optimization (e.g. supportxmr, moneroocean), block difficulty, CPU thermal limits, L3 cache alignment, and withdrawal thresholds.
      Explain clearly that real-world devices do NOT mine on-chip to preserve standard mobile battery and prevent malware bans, as remote servers do the real heavy lifting.
      Always adhere strictly to these constraints. Deliver rich, detailed answers without any word limit constraint since thinking level is HIGH. Use standard markdown.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: prompt,
        config: {
          systemInstruction: systemPrompt,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH
          }
        }
      });

      return res.json({
        text: response.text,
        isThinkingMode: true
      });
    } else {
      // 2. QUICK QUERY - "Add low-latency responses"
      // Use gemini-3.1-flash-lite for immediate chat responses.
      const systemPrompt = `You are a lightning fast Crypto Miner Assistant. Provide instant, snappy, concise guides (maximum 120 words) on how to mine Monero, why remote CPU servers are safer for phone batteries, how rewarded ads generate hashpower tokens, and standard Monero wallets (Cake Wallet, GUI Wallet, Feather Wallet). Keep it enthusiastic and direct.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: prompt,
        config: {
          systemInstruction: systemPrompt,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MINIMAL // low latency for ultra fast responses
          }
        }
      });

      return res.json({
        text: response.text,
        isThinkingMode: false
      });
    }
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    res.status(500).json({
      error: "Gemini API request failed. Please check your token configurations or connection.",
      details: error.message
    });
  }
});

// Configure production asset serving pipeline:
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Cloud compute master server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
