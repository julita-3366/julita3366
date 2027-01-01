# Results — Julita3366

## 2027-01-01 — 4h timeframe alignment and deterministic verification

### Configuration
- BTC, ETH and SOL; closed 4h candles, 120-bar live snapshot, minimum 55 bars.
- Live market checks every 15 minutes (plus processing and order delays).
- EMA 9/21/50, RSI 14, three-bar momentum, funding crowding and extension filters retained.
- Trending regime only; ATR/price >= 0.009 blocks entries. Volatility scaling at 0.004 and 0.006 retained.
- Target cap 0.12x; no mandatory 0.10x floor. Base formula 0.04 + strength * 0.08 remains, scaled by volatility.
- Calculated stop and take levels are 1.5 ATR and 2 ATR; not verified as exchange-enforced orders.

### Deterministic tests (synthetic fixtures, not market performance)
| Check | Result |
|---|---|
| Default snapshot timeframe 4h | PASS |
| Reject 5m snapshot | PASS |
| Reject fewer than 55 candles | PASS |
| Reject nonfinite prices | PASS |
| Block volatile market | PASS |
| Long/short sizing cap and stop/take direction | PASS |
| Permit positive sizing below 0.10x | PASS |
| Block sizing in ranging regime | PASS |

Node 22.16.0: 8 passed, 0 failed. TypeScript check covers test and imported strategy modules only. No wallet or orders used.

### Historical replay protocol
The existing backtest requests 90 days of 4h public candles, uses the last 30% as the evaluation segment with 60-bar warm-up, and executes decisions at the next open. Default assumed one-way fee is 0.01% of target turnover. It reports target changes, active periods, profitable-period percentage, return and maximum sampled drawdown. This is not a trade win rate or a guarantee of future performance. Replay uses zero exposure for flat decisions; live execution may differ. Historical funding, slippage, intrabar stops, actual Arena fills and liquidation are not modeled.

| Market | Historical return | Max drawdown | Practice |
|---|---|---|---|
| BTC | Not run | Not run | Not run |
| ETH | Not run | Not run | Not run |
| SOL | Not run | Not run | Not run |

### Reproduction
```sh
npm install
npm test
npm run backtest -- BTC
npm run backtest -- ETH
npm run backtest -- SOL
npm run practice -- BTC
npm run practice -- ETH
npm run practice -- SOL
```
Record actual output, UTC date and commit SHA after running. Local practice is not a verified Garage lap. No new historical or live results are claimed. The inherited 5m-era ATR thresholds may suppress 4h entries; suitability remains unverified. Quality Check score and live activation remain unverified.
