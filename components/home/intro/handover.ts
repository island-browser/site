// Where the report and the page stand as one hands over to the other: both travel up on one curve,
// the page from under the report, so that no line of one ever lies on a line of the other.

/** Between the report's last line and the headline, at the least. */
export const HANDOVER_GAP = 32;

/**
 * In screen pixels: how far under its place the page starts, and how far up the report goes to be
 * gone through the card's top. The report never goes less far than the page, so the gap only grows.
 */
export function handover({ reportBottom, cardTop, headTop }: { reportBottom: number; cardTop: number; headTop: number }) {
  const page = Math.max(0, reportBottom + HANDOVER_GAP - headTop);
  const report = Math.max(page, reportBottom - cardTop + 8);
  return { page, report };
}
