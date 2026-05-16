// Global constants for the Loyal bot
export const APP_NAME = "Loyal bot";
export const DEFAULT_RISK_PERCENT = 1.0;
export const TARGET_ACCURACY = "90%+";

export enum MarketType {
  CRYPTO = "crypto",
  FOREX = "forex",
  STOCKS = "stocks",
}

export enum SignalDirection {
  BUY = "BUY",
  SELL = "SELL",
}

export interface MarketSignal {
  id: string;
  symbol: string;
  market: MarketType;
  direction: SignalDirection;
  entry: number;
  tp: number;
  sl: number;
  confidence: number;
  reasoning: string;
  duration?: string;
  timeframe?: string;
  leverage?: string;
  riskReward?: string;
  timestamp: Date;
}

export interface Trade {
  id: string;
  symbol: string;
  type: SignalDirection;
  entryPrice: number;
  exitPrice?: number;
  size: number;
  leverage?: string;
  status: 'OPEN' | 'CLOSED';
  pnl: number;
  timestamp: Date;
}
