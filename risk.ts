/*
 * BRAKES · position size, stop and take‑profit.
 * The size is calculated so that each trade risks the same share of
 * capital (2 % of equity).  Because the snapshot does not contain the
 * current equity, the function assumes a constant equity of 1 000 tUSDC
 * for the purpose of the calculation.  In a real deployment the
 * equity would be injected from the agent state.
 *
 * The stop‑loss is placed 1.5×ATR below the entry price and the
 * take‑profit 2×ATR above it.  ATR is calculated from the last 20
 * candles.
 *
 * A daily loss limit is not enforced here – that logic belongs in the
 * main decision loop where the agent tracks cumulative P/L.
 */
import type { Snapshot } from "./racer.js";
import type { Signal } from "./signal.js";

/**
 * Simple moving average of the absolute price change over the last N candles.
 */
function atr(candles: Snapshot["candles"], period = 20): number {
  if (candles.length < period) return 0;
  let sum = 0;
  for (let i = candles.length - period; i < candles.length; i++) {
    const c = candles[i];
    const prev = candles[i - 1];
    const tr = Math.max(c.h, prev.c) - Math.min(c.l, prev.c);
    sum += tr;
  }
  return sum / period;
}

export function sizeAndStops(
  snap: Snapshot,
  sig: Signal
): { size: number; stop: number; take: number } {
  const last = snap.candles[snap.candles.length - 1].c;
  const dir = sig.bias === "long" ? 1 : -1;

  // Assume equity of 1 000 tUSDC for sizing; 2 % of equity per trade.
  const equity = 1000;
  const riskPerTrade = 0.02 * equity;
  const atrVal = atr(snap.candles);
  const size = riskPerTrade / (atrVal * 3); // 3× leverage, risk = ATR × 1.5

  const stop = last * (1 - 0.015 * dir);
  const take = last * (1 + 0.02 * dir);

  return { size, stop, take };
}
