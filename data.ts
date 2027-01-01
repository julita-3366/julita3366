/*
 * Hyperliquid public market data. The live strategy uses closed 4-hour
 * candles only, so it does not react to a still-forming candle.
 */
import type { Candle, Snapshot } from "./racer.js";

const INTERVAL_MS: Record<string, number> = {
  "1m": 60_000, "3m": 180_000, "5m": 300_000, "4h": 14_400_000,
  "15m": 900_000, "1h": 3_600_000
};

export async function candles(asset: string, interval = "4h", days = 45): Promise<Candle[]> {
  const endTime = Date.now();
  const startTime = endTime - days * 864e5;
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "candleSnapshot",
      req: { coin: asset, interval, startTime, endTime }
    })
  });
  if (!r.ok) throw new Error("market data answered " + r.status);
  const rows = await r.json() as { t: number; o: string; h: string; l: string; c: string; v: string }[];
  const duration = INTERVAL_MS[interval];
  if (!duration) throw new Error("Unsupported candle interval: " + interval);
  return rows
    .filter(x => Number.isFinite(x.t) && x.t + duration <= Date.now())
    .map(x => ({ t: x.t, o: +x.o, h: +x.h, l: +x.l, c: +x.c, v: +x.v }));
}

async function meta(asset: string): Promise<{ funding: number; openInterest: number }> {
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "metaAndAssetCtxs" })
  });
  if (!r.ok) throw new Error("meta data answered " + r.status);
  const data = await r.json() as [
    { universe: { name: string }[] },
    { funding: string; openInterest: string }[]
  ];
  const idx = data[0].universe.findIndex(u => u.name === asset);
  if (idx === -1 || !data[1][idx]) throw new Error("asset " + asset + " not found in meta response");
  return { funding: Number(data[1][idx].funding), openInterest: Number(data[1][idx].openInterest) };
}

export async function snapshot(asset: string, interval = "4h"): Promise<Snapshot> {
  const candlesArr = (await candles(asset, interval, 45)).slice(-60);
  const { funding, openInterest } = await meta(asset);
  return { asset, interval, candles: candlesArr, funding, openInterest };
}
