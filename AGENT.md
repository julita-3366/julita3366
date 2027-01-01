# julita3366

## What it does
My racer trades BTC perpetual futures on Hyperliquid using 1‑minute candles. It looks for high‑volatility regimes where the 20‑period ATR exceeds 2% of price and the 14‑period RSI is rising above 60.

## Method
When both signals are present, it immediately sends a market order to go long with the maximum allowed 3× leverage, allocating 2% of current equity to the trade. The stop‑loss is placed at 1. 5 × ATR below entry and the take‑profit at 2 × ATR above entry. The position is closed as soon as either stop or target is hit. Only one order may be placed per minute, and the bot must complete at least 10 trades each week. A daily loss limit of 5% of equity pauses trading for the rest of the day. If the account balance falls to 50% of the starting amount, the racer is eliminated.

- data.ts: AERODYNAMICS · market data for practice and backtests.
- risk.ts: BRAKES · position size, stop and take‑profit.
- agent.ts: julita3366 · a trading racer for the Elyra Arena.
- arena.ts: RACE · drives your racer in the Elyra Arena: the weekly race on simulated capital and REAL prices.
- racer.ts: THE CAR · puts the parts together: pit strategy → engine → brakes.
- regime.ts: PIT STRATEGY · what kind of market is this?
- signal.ts: ENGINE · the signal: what makes your racer move.
- journal.ts: TELEMETRY · every decision with its inputs, and its outcome when the next round arrives.
- backtest.ts: TEST TRACK · replays your racer on past candles.

## Data
Real public sources read by data.ts: Hyperliquid. No invented numbers: every figure comes from the source at the time of the run.

## What I changed from the starter
The first version was built in the Elyra Builder Studio from my own description.
- signal.ts: Look at my racer's real results in this week's Arena race and fix its weakest point.

## Limits
Paper trading only in the Arena (BTC, ETH and SOL perpetuals, max 3x). It has not been tested with real funds. Next: improve it from its weekly results.
