import type { Snapshot } from "./racer.js";
import type { Regime } from "./regime.js";

export type Signal = {
  bias: "long" | "short" | "flat";
  strength: number;
  reason: string;
};

function ema(values: number[], period: number): number {
  if (values.length < period) return 0;
  const k = 2 / (period + 1);
  let result = values[0];

  for (let i = 1; i < values.length; i++) {
    result = values[i] * k + result * (1 - k);
  }

  return result;
}

function calculateRsi(values: number[], period = 14): number {
  if (values.length <= period) return 50;

  let gains = 0;
  let losses = 0;

  for (let i = values.length - period; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    if (change > 0) gains += change;
    else losses -= change;
  }

  if (losses === 0) return gains > 0 ? 100 : 50;

  const rs = gains / Math.max(losses, Number.EPSILON);
  return 100 - 100 / (1 + rs);
}

export function signal(snap: Snapshot, regime: Regime): Signal {
  const candles = snap.candles;

  const flat = (reason: string): Signal => ({
    bias: "flat",
    strength: 0,
    reason
  });

  if (candles.length < 55) {
    return flat("Need at least 55 closed 4-hour candles.");
  }

  if (regime === "unknown") {
    return flat("Unknown market regime.");
  }

  const closes = candles.map(c => c.c);
  const price = closes[closes.length - 1];
  const previousPrice = closes[closes.length - 4];

  if (
    !Number.isFinite(price) ||
    price <= 0 ||
    !Number.isFinite(previousPrice) ||
    previousPrice <= 0
  ) {
    return flat("Invalid price data.");
  }

  const recent = closes.slice(-55);

  const ema9 = ema(recent, 9);
  const ema21 = ema(recent, 21);
  const ema50 = ema(recent, 50);

  const rsi = calculateRsi(closes, 14);
  const momentum = (price - previousPrice) / previousPrice;

  const trendGap = Math.abs(ema9 - ema21) / price;

  const ranges = candles.slice(-20).map(c => c.h - c.l);

  const averageRange =
    ranges.reduce((sum, value) => sum + value, 0) / ranges.length;

  const distanceFromMean = Math.abs(price - ema21);

  if (
    ![ema9, ema21, ema50, rsi, momentum, averageRange]
      .every(Number.isFinite) ||
    averageRange <= 0
  ) {
    return flat("Invalid indicator data.");
  }

  if (distanceFromMean > averageRange * 3) {
    return flat("Price is extended; wait for a pullback.");
  }

  const funding = snap.funding;

  const crowdedLong =
    Number.isFinite(funding) && (funding as number) > 0.0005;

  const crowdedShort =
    Number.isFinite(funding) && (funding as number) < -0.0005;

  const longTrend =
    ema9 > ema21 &&
    ema21 > ema50 &&
    price > ema9 &&
    momentum > 0 &&
    rsi >= 52 &&
    rsi <= 68 &&
    !crowdedLong;

  const shortTrend =
    ema9 < ema21 &&
    ema21 < ema50 &&
    price < ema9 &&
    momentum < 0 &&
    rsi >= 32 &&
    rsi <= 48 &&
    !crowdedShort;

  const strength = Math.min(
    0.90,
    Math.max(
      0.50,
      0.50 + trendGap * 30 + Math.abs(momentum) * 5
    )
  );

  if (longTrend) {
    return {
      bias: "long",
      strength,
      reason:
        "LONG confirmed: EMA9>21>50, RSI " +
        rsi.toFixed(1) +
        ", momentum " +
        (momentum * 100).toFixed(2) +
        "%, funding " +
        Number(funding ?? 0).toFixed(6) +
        "."
    };
  }

  if (shortTrend) {
    return {
      bias: "short",
      strength,
      reason:
        "SHORT confirmed: EMA9<21<50, RSI " +
        rsi.toFixed(1) +
        ", momentum " +
        (momentum * 100).toFixed(2) +
        "%, funding " +
        Number(funding ?? 0).toFixed(6) +
        "."
    };
  }

  return flat(
    "Trend not confirmed or funding crowded. RSI " +
    rsi.toFixed(1) +
    "."
  );
}
