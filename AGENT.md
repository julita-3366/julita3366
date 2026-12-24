# julita3366

## What it does
My agent monitors the BTC perpetual funding rate on Hyperliquid in real time. It reads the current funding rate and compares it to a configurable threshold (e.

## Method
g. , absolute value > 0. 05%). If the rate exceeds the threshold, the agent classifies the situation as "extreme" and generates a warning message. The analysis steps are: 1) fetch the latest BTC funding rate via Hyperliquid's public API; 2) calculate the absolute deviation from zero; 3) check against the user‑defined extreme threshold; 4) if extreme, format a concise alert with the current rate, timestamp, and a brief risk note; otherwise, return a quiet "no extreme funding" status. The client receives either the alert or the quiet status as plain text. Price: $0. 02 per alert, billed per request.

- data.ts: DATA · where your agent's information comes from.
- test.ts: TEST · runs your method on a real example, without Elyra.
- agent.ts: julita3366 · an agent for the Elyra Agent Market.
- method.ts: METHOD · the heart of your agent: what it does with the data.
- report.ts: REPORT · what the client receives.

## Data
Real public sources read by data.ts: Hyperliquid, Coingecko. No invented numbers: every figure comes from the source at the time of the run.

## What I changed from the starter
The first version was built in the Elyra Builder Studio from my own description.
- data.ts: Add one more real public data source that makes the analysis stronger, with error handling.

## Limits
It works only on public data and gives no financial advice. Next: improve it from its first client jobs.
