/*
 * METHOD · the heart of your agent: what it does with the data.
 * Implements the funding‑rate extreme detection described by the member.
 */
import { fetchData, type FundingInfo } from "./data.js";
import { render, type Findings } from "./report.js";

/**
 * Default threshold for an "extreme" funding rate.
 * The member can change this by setting an environment variable EXTREME_THRESHOLD
 * (value expressed as a decimal, e.g. 0.0005 for 0.05%).
 */
const DEFAULT_THRESHOLD = 0.0005; // 0.05 %

/**
 * Convert a funding rate (decimal) to a human‑readable percentage string with two decimals.
 */
function fmtPercent(rate: number): string {
  return (rate * 100).toFixed(2) + "%";
}

/**
 * Core analysis: fetch the latest funding info, compare its absolute value to the
 * threshold, and build a Findings object that the report module will render.
 */
export async function run(request: string): Promise<string> {
  // 1. Load data – request is ignored for now because we only support BTC.
  const data = await fetchData(request);

  // 2. Prepare a base Findings structure.
  const findings: Findings = {
    title: "BTC Funding Rate Check",
    points: [],
    evidence: [],
    data,
  };

  // 3. If no funding data was returned, report a quiet status.
  if (!data.funding) {
    findings.points.push("No funding data available – quiet status.");
    return render(findings);
  }

  const { fundingRate, timestamp } = data.funding as FundingInfo;
  const absRate = Math.abs(fundingRate);
  const threshold = process.env.EXTREME_THRESHOLD
    ? parseFloat(process.env.EXTREME_THRESHOLD)
    : DEFAULT_THRESHOLD;

  // 4. Evidence: raw numbers.
  findings.evidence.push(
    `Funding rate: ${fmtPercent(fundingRate)} (absolute ${fmtPercent(absRate)})`,
    `Timestamp: ${timestamp}`,
    `Threshold: ${fmtPercent(threshold)}`
  );

  // 5. Decision logic.
  if (absRate > threshold) {
    // Extreme situation – generate alert.
    findings.points.push(
      ` Extreme funding rate detected: ${fmtPercent(fundingRate)}.`,
      "Risk note: such a deviation often signals strong short‑or‑long pressure and may lead to rapid price moves."
    );
  } else {
    // Not extreme – quiet status.
    findings.points.push(" Funding rate is within normal bounds – no extreme alert.");
  }

  return render(findings);
}
