/*
 * ENGINE · the signal: what makes your racer move.
 * Implements the strategy described by the member:
 *   - High‑volatility regime: 20‑period ATR > 2 % of price.
 *   - 14‑period RSI rising above 60.
 *   - Added: Low‑volatility regime: 20‑period ATR < 0.5 % of price and RSI falling below 40 → short.
 *   When conditions are met the racer goes long or short, otherwise it stays flat.
 */
import type { Snapshot } from "./racer.js";
import type { Regime } from "./regime.js";

export type Signal = { bias: "long" | "short" | "flat"; strength: number; reason: string };

/** simple average helper */
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** calculate 20‑period ATR */
function atr20(candles: Snapshot["candles"]) {
  if (candles.length < 21) return 0;
  const trs = [] as number[];
  for (let i = candles.length - 20; i < candles.length; i++) {
    const cur = candles[i];
    const prev = candles[i - 1];
    const tr1 = cur.h - cur.l;
    const tr2 = Math.abs(cur.h - prev.c);
    const tr3 = Math.abs(cur.l - prev.c);
    trs.push(Math.max(tr1, tr2, tr3));
  }
  return avg(trs);
}

/** calculate 14‑period RSI and also return previous RSI value */
function rsi14(candles: Snapshot["candles"]) {
  if (candles.length < 15) return { rsi: 0, prevRsi: 0 };
  const gains: number[] = [];
  const losses: number[] = [];
  for (let i = candles.length - 14; i < candles.length; i++) {
    const change = candles[i].c - candles[i - 1].c;
    if (change >= 0) gains.push(change); else losses.push(-change);
  }
  const avgGain = avg(gains);
  const avgLoss = avg(losses);
  const rsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  // previous period RSI (one candle earlier)
  const prevGains: number[] = [];
  const prevLosses: number[] = [];
  for (let i = candles.length - 15; i < candles.length - 1; i++) {
    const change = candles[i].c - candles[i - 1].c;
    if (change >= 0) prevGains.push(change); else prevLosses.push(-change);
  }
  const prevAvgGain = avg(prevGains);
  const prevAvgLoss = avg(prevLosses);
  const prevRsi = prevAvgLoss === 0 ? 100 : 100 - 100 / (1 + prevAvgGain / prevAvgLoss);

  return { rsi, prevRsi };
}

export function signal(snap: Snapshot, regime: Regime): Signal {
  const lastClose = snap.candles[snap.candles.length - 1].c;
  const atr = atr20(snap.candles);
  const atrOkLong = atr > 0.02 * lastClose; // >2% of price for long
  const atrOkShort = atr < 0.005 * lastClose; // <0.5% of price for short

  const { rsi, prevRsi } = rsi14(snap.candles);
  const rsiOkLong = rsi > 60 && prevRsi <= 60; // rising above 60
  const rsiOkShort = rsi < 40 && prevRsi >= 40; // falling below 40

  if (regime.highVol && atrOkLong && rsiOkLong) {
    return {
      bias: "long",
      strength: 1,
      reason: `High‑vol regime (ATR ${atr.toFixed(2)} > 2% price) and RSI rose above 60 (prev ${prevRsi.toFixed(1)} → ${rsi.toFixed(1)}).`
    };
  }

  // added short logic for low‑vol regime
  if (!regime.highVol && atrOkShort && rsiOkShort) {
    return {
      bias: "short",
      strength: 1,
      reason: `Low‑vol regime (ATR ${atr.toFixed(2)} < 0.5% price) and RSI fell below 40 (prev ${prevRsi.toFixed(1)} → ${rsi.toFixed(1)}).`
    };
  }

  return {
    bias: "flat",
    strength: 0,
    reason: `No entry: ${regime.highVol ? "ATR or RSI condition not met" : "Low‑vol conditions not met"}.`
  };
}
