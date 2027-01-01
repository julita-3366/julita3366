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
const BASE_TARGET_SIZE = 0.20;
const MAX_TARGET_SIZE = 1.00;
const REFERENCE_ATR_PCT = 0.012;

export function sizeAndStops(
  snap: Snapshot,
  sig: Signal,
  regime: Regime
): { size: number; stop: number; take: number } {
  const candles = snap.candles;
  if (candles.length < 21 || regime === "unknown" || sig.bias === "flat" || !Number.isFinite(sig.strength)) return { size: 0, stop: 0, take: 0 };
  const lastClose = candles[candles.length - 1].c;
  const atrValue = atr(candles);
  if (!Number.isFinite(lastClose) || lastClose <= 0 || !Number.isFinite(atrValue) || atrValue <= 0) {
    return { size: 0, stop: 0, take: 0 };
  }

  const atrPct = atrValue / lastClose;
  const direction = sig.bias === "long" ? 1 : -1;
  const stop = lastClose - direction * atrValue * 1.5;
  const take = lastClose + direction * atrValue * 2;
  // Reduce exposure continuously as volatility rises; no mandatory floor.
  const strengthFactor = Math.max(0, Math.min(1, sig.strength)) / 0.70;
  const volatilityFactor = Math.min(1, REFERENCE_ATR_PCT / atrPct);
  const regimeFactor = regime === "ranging" ? 0.75 : 1;
  const size = Math.max(0, Math.min(MAX_TARGET_SIZE,
    BASE_TARGET_SIZE * strengthFactor * volatilityFactor * regimeFactor));
  return { size, stop, take };
}
