/*
 * AERODYNAMICS · market data for practice and backtests.
 * Candles, funding rates and open interest come from Hyperliquid's public API (no key needed).
 */
import type { Candle, Snapshot } from "./racer.js";

/**
 * Fetch 1‑minute candles for an asset.
 * @param asset   Coin name, e.g. "BTC"
 * @param interval Candle interval (default "1m" for the strategy)
 * @param days    How many days back to request (default 1 day)
 * @returns Array of Candle objects sorted oldest‑first
 */
export async function candles(
  asset: string,
  interval = "1m",
  days = 1
): Promise<Candle[]> {
  const endTime = Date.now();
  const startTime = endTime - days * 864e5;
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "candleSnapshot",
      req: { coin: asset, interval, startTime, endTime },
    }),
  });
  if (!r.ok) throw new Error(`market data answered ${r.status}`);
  const rows = (await r.json()) as {
    t: number;
    o: string;
    h: string;
    l: string;
    c: string;
    v: string;
  }[];
  return rows.map((x) => ({
    t: x.t,
    o: +x.o,
    h: +x.h,
    l: +x.l,
    c: +x.c,
    v: +x.v,
  }));
}

/**
 * Fetch the latest funding rate and open interest for an asset.
 * The Hyperliquid endpoint returns an array where the second element
 * aligns with the order of assets in the first element's "universe" list.
 * @param asset Coin name, e.g. "BTC"
 * @returns Object with funding and openInterest numbers (or null if not found)
 */
export async function fundingAndOpenInterest(
  asset: string
): Promise<{ funding: number | null; openInterest: number | null }> {
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "metaAndAssetCtxs" }),
  });
  if (!r.ok) throw new Error(`meta data answered ${r.status}`);
  const data = (await r.json()) as [
    { universe: { name: string }[] },
    {
      funding: number;
      openInterest: number;
      // other fields are ignored
    }[]
  ];
  const universe = data[0].universe;
  const ctxs = data[1];
  const idx = universe.findIndex((u) => u.name === asset);
  if (idx === -1) return { funding: null, openInterest: null };
  const ctx = ctxs[idx];
  return { funding: ctx.funding ?? null, openInterest: ctx.openInterest ?? null };
}

/**
 * Build a full snapshot used by the racer: candles plus optional funding and open interest.
 * @param asset    Coin name
 * @param interval Candle interval (default "1m")
 * @returns Snapshot object ready for the decision engine
 */
export async function snapshot(
  asset: string,
  interval = "1m"
): Promise<Snapshot> {
  const candlesArr = await candles(asset, interval, 1);
  const { funding, openInterest } = await fundingAndOpenInterest(asset);
  return {
    asset,
    interval,
    candles: candlesArr.slice(-60), // keep recent 60 minutes for the strategy
    funding: funding ?? undefined,
    openInterest: openInterest ?? undefined,
  };
}
