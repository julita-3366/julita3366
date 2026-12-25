/*
 * PIT STRATEGY · what kind of market is this?
 * The regime is used by the engine to decide how to behave.
 * We classify the market into three categories:
 *   • "volatile" – the price swings a lot (ATR > 2% of the last close).
 *   • "trending" – the RSI is above 60 and has been rising for the last two periods.
 *   • "ranging" – everything else.
 * The classification is based only on the candles that the snapshot already contains.
 */
import type { Snapshot } from "./racer.js";

export type Regime = "trending" | "ranging" | "volatile" | "unknown";

/**
 * Simple ATR calculation over the last N candles.
 * Returns the average true‑range as a number.
 */
function atr(candles: Array<{ h: number; l: number; c: number }>, period: number): number {
  const len = candles.length;
  if (len < period) return 0;
  let sum = 0;
  for (let i = len - period; i < len; i++) {
    const c = candles[i];
    const prevClose = i > 0 ? candles[i - 1].c : c.c;
    const tr = Math.max(c.h - c.l, Math.abs(c.h - prevClose), Math.abs(c.l - prevClose));
    sum += tr;
  }
  return sum / period;
}

/**
 * Simple RSI calculation over the last N candles.
 * Returns the RSI value (0‑100).
 */
function rsi(candles: Array<{ c: number }>, period: number): number {
  const len = candles.length;
  if (len < period + 1) return 50; // neutral if not enough data
  let gains = 0;
  let losses = 0;
  for (let i = len - period; i < len; i++) {
    const change = candles[i].c - candles[i - 1].c;
    if (change > 0) gains += change;
    else losses -= change; // losses are positive
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export function regimeOf(snap: Snapshot): Regime {
  const candles = snap.candles;
  if (!candles || candles.length < 20) return "unknown";

  const lastClose = candles[candles.length - 1].c;
  const atr20 = atr(candles, 20);
  if (atr20 / lastClose > 0.02) return "volatile";

  const rsi14 = rsi(candles, 14);
  // check if RSI has been rising for the last two periods
  const rsiPrev = rsi(candles.slice(0, -1), 14);
  if (rsi14 > 60 && rsi14 > rsiPrev) return "trending";

  return "ranging";
}
