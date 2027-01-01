import type { Snapshot } from "./racer.js";

export type Regime = "trending" | "ranging" | "volatile" | "unknown";

function ema(values: number[], period: number): number {
  if (values.length < period) return 0;
  const k = 2 / (period + 1);
  let result = values[0];
  for (let i = 1; i < values.length; i++) result = values[i] * k + result * (1 - k);
  return result;
}

function atr(candles: Snapshot["candles"], period = 20): number {
  if (candles.length < period + 1) return 0;
  let sum = 0;
  for (let i = candles.length - period; i < candles.length; i++) {
    const current = candles[i];
    const previous = candles[i - 1];
    sum += Math.max(current.h - current.l, Math.abs(current.h - previous.c), Math.abs(current.l - previous.c));
  }
  return sum / period;
}

export function regimeOf(snap: Snapshot): Regime {
  const candles = snap.candles;
  if (candles.length < 55) return "unknown";
  const closes = candles.map(c => c.c);
  const price = closes[closes.length - 1];
  if (!Number.isFinite(price) || price <= 0) return "unknown";
  const atrValue = atr(candles);
  if (!Number.isFinite(atrValue) || atrValue <= 0) return "unknown";

  const atrPct = atrValue / price;
  const recent = closes.slice(-55);
  const ema9 = ema(recent, 9);
  const ema21 = ema(recent, 21);
  const ema50 = ema(recent, 50);
  const trendGap = Math.abs(ema9 - ema21) / price;

  if (atrPct >= 0.009) return "volatile";
  if (trendGap < 0.00065 || atrPct < 0.00025) return "ranging";

  const alignedUp = ema9 > ema21 && ema21 > ema50;
  const alignedDown = ema9 < ema21 && ema21 < ema50;
  return alignedUp || alignedDown ? "trending" : "ranging";
}
