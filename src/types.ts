export interface CashoutRequest {
  id: string;
  timestamp: string;
  walletAddress: string;
  tokenAmount: number;
  xmrAmount: number;
  status: 'pending' | 'approved' | 'failed';
  txId?: string;
  error?: string;
}

export interface WorkerInstance {
  id: string;
  name: string;
  cores: number;
  status: 'running' | 'paused' | 'stopped';
  hashrate: number; // in H/s
  temperature: number; // in °C
  load: number; // in %
  tier: 'free' | 'boosted' | 'premium';
}

export interface MiningStats {
  balance: number; // in tokens
  xmrBalance: number; // estimated XMR: balance * 0.000005
  activeWorkers: number;
  totalHashrate: number; // H/s
  adsWatched: number;
  hasAddressSet: boolean;
  walletAddress: string;
  serverStatus: 'online' | 'stopped';
  historicalHashrate: { time: string; value: number }[];
  workers: WorkerInstance[];
  cashouts: CashoutRequest[];
  multiplier: number; // mining speed multiplier, boosted by watching ads
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'gemini';
  text: string;
  timestamp: string;
  isThinkingMode?: boolean;
}
