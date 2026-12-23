export interface MetricPart {
  text: string;
  metric: boolean;
}

/**
 * Split `text` into plain and metric segments. Each metric is matched at its
 * first occurrence; overlapping or missing metrics are skipped. Concatenating
 * the returned `text` values always gives back the original string.
 */
export function splitMetrics(text: string, metrics: string[]): MetricPart[] {
  const ranges: { start: number; end: number }[] = [];
  for (const metric of metrics) {
    if (!metric) continue;
    const start = text.indexOf(metric);
    if (start === -1) continue;
    const end = start + metric.length;
    if (ranges.some((r) => start < r.end && end > r.start)) continue;
    ranges.push({ start, end });
  }
  ranges.sort((a, b) => a.start - b.start);

  const parts: MetricPart[] = [];
  let cursor = 0;
  for (const { start, end } of ranges) {
    if (start > cursor) {
      parts.push({ text: text.slice(cursor, start), metric: false });
    }
    parts.push({ text: text.slice(start, end), metric: true });
    cursor = end;
  }
  if (cursor < text.length) {
    parts.push({ text: text.slice(cursor), metric: false });
  }
  return parts;
}
