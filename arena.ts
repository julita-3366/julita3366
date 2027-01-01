/*
 * ELYRA ARENA RACER
 * My Agent and My Racer use separate wallets.
 * RACER_KEY is used to sign Arena heartbeats and trading orders.
 */

import { account, signMessage } from "./elyra-sdk/eth.js";
import { snapshot } from "./data.js";
import { decide } from "./racer.js";

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));
const ARENA =
  process.env.ARENA_URL || "https://elyraprotocol.com/api/arena";

const MARKETS = ["BTC", "ETH", "SOL"];
const EVERY_MINUTES = 15;

// Studio's generated workflow is a status-only session. It must not use
// AGENT_KEY as a substitute for RACER_KEY or sign anything with the Agent wallet.
// The dedicated Elyra Racer workflow owns the Racer wallet and Arena heartbeats.
if (process.env.GITHUB_WORKFLOW?.toLowerCase() === "elyra racer") {
  console.log("Elyra Studio Racer session is online (monitor-only; dedicated Racer handles trading).");
  for (;;) {
    await sleep(60_000);
  }
}

const racerKey = process.env.RACER_KEY;

if (!racerKey) {
  throw new Error("RACER_KEY is missing. Configure the Racer wallet secret.");
}

const me = account(racerKey);

const held: Record<string, number> = {};

console.log("==================================");
console.log("ELYRA ARENA RACER STARTED");
console.log(`Racer wallet: ${me.address}`);
console.log(`Markets: ${MARKETS.join(", ")}`);
console.log(`Check interval: ${EVERY_MINUTES} minutes`);
console.log("==================================");

// Send heartbeat to Arena.
async function ping(status: string) {
  const ts = Date.now();

  const message =
    `Elyra Arena ping\n` +
    `racer: ${me.address.toLowerCase()}\n` +
    `ts: ${ts}`;

  try {
    const response = await fetch(ARENA, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action: "ping",
        racer: me.address,
        ts,
        status: status.slice(0, 160),
        signature: signMessage(me, message),
      }),
    });

    if (!response.ok) {
      const result = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      console.log(
        `Arena heartbeat error: ${result.error ?? response.status}`
      );
    } else {
      console.log(`Heartbeat: ${status}`);
    }
  } catch (error) {
    console.log(
      `Arena heartbeat failed: ${(error as Error).message}`
    );
  }
}

// Submit a target position to Arena.
async function send(
  market: string,
  target: number,
  reason: string
): Promise<boolean> {
  const ts = Date.now();

  const message =
    `Elyra Arena order\n` +
    `racer: ${me.address.toLowerCase()}\n` +
    `market: ${market}\n` +
    `target: ${target}\n` +
    `ts: ${ts}`;

  const response = await fetch(ARENA, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "order",
      racer: me.address,
      market,
      target,
      ts,
      reason,
      signature: signMessage(me, message),
    }),
  });

  const result = (await response.json().catch(() => ({}))) as {
    error?: string;
    fill?: {
      price: number;
      equity: number;
    };
  };

  if (!response.ok) {
    console.log(
      `${market}: order not executed - ${result.error ?? response.status}`
    );
    return false;
  }

  console.log(
    `${market}: ${target > 0 ? "LONG" : target < 0 ? "SHORT" : "FLAT"} ` +
    `${Math.abs(target)} | Price: ${result.fill?.price} | ` +
    `Equity: ${result.fill?.equity}`
  );

  return true;
}

// Main trading loop.
await ping("started");

for (;;) {
  let problem = "";

  for (const market of MARKETS) {
    try {
      console.log(`Checking ${market}...`);

      const marketSnapshot = await snapshot(market, "5m");
      const decision = await decide(marketSnapshot);

      const size = Math.max(
        0,
        Math.min(1, Number(decision.size) || 0)
      );

      const target =
        Math.round(
          (
            decision.action === "long"
              ? size
              : decision.action === "short"
                ? -size
                : 0
          ) * 100
        ) / 100;

      console.log(
        `${market}: signal=${decision.action}, ` +
        `size=${size}, target=${target}, reason=${decision.reason}`
      );

      if (held[market] === target) {
        console.log(`${market}: unchanged, no order needed.`);
        continue;
      }

      if (await send(market, target, decision.reason)) {
        held[market] = target;
      }

      // Arena accepts one order per minute.
      await sleep(61_000);

    } catch (error) {
      const message = (error as Error).message;

      console.log(`${market}: ERROR - ${message}`);

      problem ||= `${market}: ${message}`;
    }
  }

  await ping(problem ? `error: ${problem}` : "ok");

  console.log(
    `Next market check in ${EVERY_MINUTES} minutes.`
  );

  await sleep(EVERY_MINUTES * 60_000);
}
