import { GoogleGenAI } from "@google/genai";
import { MarketType, MarketSignal, SignalDirection } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const generateSignal = async (symbol: string, market: MarketType, currentPrice?: number): Promise<MarketSignal> => {
  const model = "gemini-3-flash-preview";
  
  const priceContext = currentPrice ? `The CURRENT LIVE PRICE is ${currentPrice}. All technical levels (Entry, SL, TP) MUST be calculated relative to this exact price for accuracy.` : "";

  const prompt = `Analyze the current market condition for ${symbol} (${market}) on a 15-minute (M15) timeframe for Futures Trading (Perpetual Contracts). 
  You are an expert quantitative analyst. Use technical indicators like RSI, MACD, Bollinger Bands, and Fibonacci levels to determine the trend for intraday scalping.
  
  ${priceContext}
  
  Provide a professional Futures trading signal including: 
  1. Direction (BUY or SELL)
  2. Entry Point (Use the current price mentioned above if provided, otherwise estimate carefully)
  3. Stop Loss (SL) - Place at a logical technical level (e.g., recent swing low/high or support/resistance).
  4. Take Profit (TP) - MANDATORY: MUST BE CALCULATED FOR A STRICT 1:3 RISK/REWARD RATIO relative to the Entry and SL.
     Formula: |Entry - TP| = 3 * |Entry - SL|
  5. Confidence Level (0-100)
  6. Detailed Reasoning (including indicator values and sentiment)
  7. Timeframe analyzed (should be 15m)
  8. Recommended Leverage (e.g., 10x, 20x, 50x)
  
  Format the response as JSON with keys: direction, entry, sl, tp, confidence, reasoning, timeframe, leverage, riskReward (set this string to "1:3").
  Goal: 90% Win Rate target strategy for perpetual futures.`;

  try {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("AI API Key is missing. Please add GEMINI_API_KEY to your Secrets panel in Settings.");
    }
    
    console.log(`Generating 15m Futures signal for ${symbol}...`);
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    if (!response.text) {
      throw new Error("Empty response from AI model");
    }

    const data = JSON.parse(response.text.trim());
    console.log("AI Response Data:", data);
    
    return {
      id: Math.random().toString(36).substr(2, 9),
      symbol,
      market,
      direction: (data.direction || "BUY") as SignalDirection,
      entry: Number(data.entry || 0),
      sl: Number(data.sl || 0),
      tp: Number(data.tp || 0),
      confidence: Number(data.confidence || 0),
      reasoning: data.reasoning || "No reasoning provided.",
      leverage: data.leverage || "10x",
      riskReward: data.riskReward || "1:3",
      timeframe: data.timeframe || "15m",
      timestamp: new Date(),
    };
  } catch (error) {
    console.error("Signal generation failed detail:", error);
    throw error;
  }
};
