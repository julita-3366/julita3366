/*
 * TEST TRACK · replays your racer on past candles.
 * Run it with: npm run backtest
 * This version adds realistic trading fees, calculates the worst drawdown
 * and uses a simple walk‑forward split: the first 70 % of the data is
 * used for tuning (ignored here) and the last 30 % is the test set.
 */
import { candles } from "./data.js";
import { decide } from "./racer.js";

const asset = process.argv[2] ?? "BTC";
const all = await candles(asset, "1m", 30); // 30 days of 1‑minute candles

// Walk‑forward split: 70 % train, 30 % test
const split = Math.floor(all.length * 0.7);
const testCandles = all.slice(split);

let equity = 1; // start with 1 tUSDC
let maxEquity = equity;
let worstDrawdown = 0;
let wins = 0;
let trades = 0;
const feeRate = 0.0005; // 0.05 % per trade (typical for perpetuals)

for (let i = 60; i < testCandles.length - 1; i++) {
  const snap = {
    asset,
    interval: "1m",
    candles: testCandles.slice(i - 60, i + 1),
  };
  const d = await decide(snap);
  if (d.action === "flat") continue;

  const entry = testCandles[i].c;
  const exit = testCandles[i + 1].c;
  const direction = d.action === "long" ? 1 : -1;
  const grossMove = (exit - entry) / entry * direction;
  const netMove = grossMove * (1 - feeRate * 2); // entry + exit fee

  equity *= 1 + netMove;
  if (equity > maxEquity) maxEquity = equity;
  const drawdown = (maxEquity - equity) / maxEquity;
  if (drawdown > worstDrawdown) worstDrawdown = drawdown;

  trades++;
  if (netMove > 0) wins++;
}

const winRate = trades ? Math.round((wins / trades) * 100) : 0;
const totalReturn = ((equity - 1) * 100).toFixed(1);
const drawdownPct = (worstDrawdown * 100).toFixed(1);

console.log(`${asset} · ${trades} trades · win rate ${winRate}% · return ${totalReturn}% · worst drawdown ${drawdownPct}%`);
