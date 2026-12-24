/*
 * REPORT · what the client receives.
 * This module turns a Findings object into a clear Markdown message.
 * The message starts with a verdict, then shows the key numbers, and finally lists any evidence links.
 */

export type Findings = {
  title: string;
  points: string[];      // short statements, e.g. "Extreme funding rate detected"
  evidence: string[];   // URLs or markdown links
  data?: unknown;       // optional raw data for debugging
};

/**
 * Render a Findings object as a Markdown string.
 *
 * The format is:
 *   1. A level‑2 heading with the title.
 *   2. A bold verdict line – the first point if present, otherwise a generic message.
 *   3. A list of the remaining points.
 *   4. A section with any numeric data (if available).
 *   5. A section with evidence links.
 */
export function render(f: Findings): string {
  const lines: string[] = [];

  // 1. Title
  lines.push(`## ${f.title}`);
  lines.push('');

  // 2. Verdict – first point or default
  const verdict = f.points.length > 0 ? f.points[0] : 'No actionable information.';
  lines.push(`**Verdict:** ${verdict}`);
  lines.push('');

  // 3. Remaining points
  if (f.points.length > 1) {
    lines.push('### Details');
    lines.push('');
    f.points.slice(1).forEach(p => lines.push(`- ${p}`));
    lines.push('');
  }

  // 4. Numeric data (if any)
  if (f.data && typeof f.data === 'object') {
    const dataLines = Object.entries(f.data)
      .map(([k, v]) => `- **${k}**: ${JSON.stringify(v)}`);
    if (dataLines.length) {
      lines.push('### Numbers');
      lines.push('');
      lines.push(...dataLines);
      lines.push('');
    }
  }

  // 5. Evidence links
  if (f.evidence.length) {
    lines.push('### Evidence');
    lines.push('');
    f.evidence.forEach(link => lines.push(`- ${link}`));
    lines.push('');
  }

  return lines.join('\n');
}
