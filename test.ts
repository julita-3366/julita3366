/*
 * TEST · runs your method on a real example, without Elyra.
 * Run it with: npm test
 * This script calls the agent’s core logic with a few realistic requests
 * and prints the returned Markdown to the console.
 */
import { run } from "./method.js";

async function main() {
  // Example 1: check BTC funding rate (default request)
  const result1 = await run("BTC");
  console.log("\n--- Result for 'BTC' ---\n");
  console.log(result1);

  // Example 2: a more explicit request – the agent ignores the text but keeps it
  const result2 = await run("BTC next 3 day");
  console.log("\n--- Result for 'BTC next 3 day' ---\n");
  console.log(result2);

  // Example 3: another coin (currently only BTC is supported, but we test the fallback)
  const result3 = await run("ETH");
  console.log("\n--- Result for 'ETH' (unsupported, should be quiet) ---\n");
  console.log(result3);
}

main().catch(err => {
  console.error("Error running tests:", err);
  process.exit(1);
});