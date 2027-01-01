import type { Snapshot } from "./racer.js";
import type { Signal } from "./signal.js";
import type { Regime } from "./regime.js";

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

// Position target cap only; this is not a guaranteed account-loss limit.
const MAX_TARGET_SIZE = 0.12;
const EXTREME_ATR_PCT = 0.009;

export function sizeAndStops(
  snap: Snapshot,
  sig: Signal,
  regime: Regime
): { size: number; stop: number; take: number } {
  const candles = snap.candles;
  if (candles.length < 21 || regime !== "trending") return { size: 0, stop: 0, take: 0 };
  const lastClose = candles[candles.length - 1].c;
  const atrValue = atr(candles);
  if (!Number.isFinite(lastClose) || lastClose <= 0 || !Number.isFinite(atrValue) || atrValue <= 0) {
    return { size: 0, stop: 0, take: 0 };
  }

  const atrPct = atrValue / lastClose;
  const direction = sig.bias === "long" ? 1 : -1;
  const stop = lastClose - direction * atrValue * 1.5;
  const take = lastClose + direction * atrValue * 2;
  if (atrPct >= EXTREME_ATR_PCT) return { size: 0, stop, take };

  const baseSize = 0.04 + sig.strength * 0.08;
  const volatilityFactor = atrPct >= 0.006 ? 0.50 : atrPct >= 0.004 ? 0.75 : 1;
  const size = Math.max(0, Math.min(MAX_TARGET_SIZE, baseSize * volatilityFactor));
  return { size, stop, take };
}
