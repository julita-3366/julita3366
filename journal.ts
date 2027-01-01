/*
 * TELEMETRY · every decision with its inputs, and its outcome when the next round arrives.
 * The file stores a line‑delimited JSON log (journal.jsonl).
 *   - When a decision is made we append a record with the snapshot data and the decision.
 *   - When the next market snapshot arrives we call `recordOutcome` with the P/L of the previous trade.
 *     The function reads the last line, adds an `outcome` field and rewrites that line.
 * This keeps the log simple and lets you analyse which inputs led to wins or losses.
 */
import { appendFile, readFile, writeFile } from "node:fs/promises";
import type { Decision, Snapshot } from "./racer.js";

/**
 * Append a decision together with the snapshot that produced it.
 * The entry is written as a single JSON line.
 */
export async function record(snap: Snapshot, d: Decision) {
  const lastPrice = snap.candles[snap.candles.length - 1]?.c ?? null;
  const entry = {
    at: new Date().toISOString(),
    asset: snap.asset,
    price: lastPrice,
    candles: snap.candles,
    ...d,
  };
  await appendFile("journal.jsonl", JSON.stringify(entry) + "\n");
}

/**
 * After the next round arrives, call this with the profit/loss of the previous trade.
 * It reads the last line of the log, adds an `outcome` field, and rewrites that line.
 * If the log is empty or the last line already has an outcome, the function does nothing.
 */
export async function recordOutcome(outcome: number) {
  const path = "journal.jsonl";
  let data: string;
  try {
    data = await readFile(path, "utf8");
  } catch {
    // No log yet – nothing to update.
    return;
  }
  const lines = data.trimEnd().split("\n");
  if (lines.length === 0) return;
  const lastLine = lines[lines.length - 1];
  const lastEntry = JSON.parse(lastLine);
  if ("outcome" in lastEntry) return; // already recorded
  const updated = { ...lastEntry, outcome };
  lines[lines.length - 1] = JSON.stringify(updated);
  await writeFile(path, lines.join("\n") + "\n");
}
