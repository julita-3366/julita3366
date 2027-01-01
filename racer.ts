import { regimeOf } from "./regime.js";
import { signal } from "./signal.js";
import { sizeAndStops } from "./risk.js";

export type Candle = { t: number; o: number; h: number; l: number; c: number; v: number };
export type Snapshot = {
  asset: string;
  interval: string;
  candles: Candle[];
  funding?: number;
  openInterest?: number;
};
export type Decision = {
  action: "long" | "short" | "flat";
  size: number;
  stop: number | null;
  take: number | null;
  reason: string;
};

export function parseSnapshot(text: string): Snapshot {
  const start = text.indexOf("{");
  const s = JSON.parse(start >= 0 ? text.slice(start) : text) as Partial<Snapshot> & { closes?: number[] };
  const candles = s.candles ?? (s.closes ?? []).map((c, i) => ({
    t: i, o: c, h: c, l: c, c, v: 0
  }));
  return {
    asset: String(s.asset ?? "BTC"),
    interval: String(s.interval ?? "5m"),
    candles,
    funding: s.funding,
    openInterest: s.openInterest
  };
}

export async function decide(snap: Snapshot): Promise<Decision> {
  const flat = (reason: string): Decision => ({
    action: "flat", size: 0, stop: null, take: null, reason
  });
  if (snap.interval !== "5m") return flat("Strategy requires 5-minute candles.");
  if (snap.candles.length < 55) return flat("Not enough closed 5-minute candles.");

  const valid = snap.candles.every(c =>
    [c.t, c.o, c.h, c.l, c.c, c.v].every(Number.isFinite) &&
    c.o > 0 && c.h > 0 && c.l > 0 && c.c > 0 && c.h >= c.l && c.v >= 0
  );
  if (!valid) return flat("Invalid candle data; staying flat.");

  const regime = regimeOf(snap);
  const sig = signal(snap, regime);
  if (sig.bias === "flat") return flat(sig.reason);
  const risk = sizeAndStops(snap, sig, regime);
  if (risk.size <= 0) return flat("Risk filter blocked this entry.");

  return {
    action: sig.bias,
    ...risk,
    reason: sig.reason + " | regime=" + regime + " | strength=" + sig.strength.toFixed(2)
  };
}
