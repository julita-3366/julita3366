# Results — Julita3366

## 2027-01-02 — Volatility gate and order-response correction

- Baseline: commit `7cadf40231214f3bfff8d63d4e6668614542dac8`.
- Observed run 53150012112: user-provided logs show BTC, ETH and SOL repeatedly returning flat with "No entry in volatile regime"; Arena already held the target position.
- Retained closed 4h candles, 60 live candles, 55 minimum, EMA9/21/50, RSI14, momentum, funding and price-extension checks.
- Volatile and ranging labels no longer automatically block an otherwise confirmed signal. Reference ATR/price is 0.012 for continuous sizing reduction; ranging multiplier is 0.75.
- Base target 0.20x at strength 0.70 and ATR/price <= 0.012 in trending or volatile regime, cap 1.00x, no mandatory minimum. A cap is not a promised target.
- Calculated stop/take remain 1.5/2 ATR; they are not exchange-enforced.
- Exact already-held acknowledgement reconciles local target; genuine API errors remain errors.

### Local deterministic checks (2027-01-02, Vietnam time)
| Check | Result |
|---|---|
| Strategy fixtures (4h validation, volatile long/short, no-direction flat, funding, size, stops) | 13 passed, 0 failed |
| Mocked order responses (success, exact unchanged with/without period, 429, 401, 500) | 6 passed, 0 failed |
| TypeScript compilation of strategy tests and arena.ts | PASS |

Node v24.24.0. Strategy test command: compile with TypeScript (ES2022, NodeNext), then node --test dist/strategy.test.js. The sandbox could not run the tsx CLI because local IPC was blocked; compilation and direct Node tests succeeded. No wallet, real orders or market data used by these tests.

### Historical and practice results
Historical replay and practice laps not run for this revision. No performance, live fills, Quality Check score or Garage lap claims. The previous 2027-01-01 baseline reported 8 synthetic checks and no historical or practice results. The existing backtest does not model actual Arena fees/fills, historical funding, slippage, intrabar stops or liquidation.

Reproduce strategy tests with `npm test` outside the restricted sandbox. Run actual backtest and practice separately and record numbers, date, revision and assumptions.
