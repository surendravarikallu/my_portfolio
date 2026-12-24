/**
 * The text of a number part-way through counting up, in the same format as the final text.
 * Returns null when there is nothing to count: no leading number, or zero.
 */
export function countText(final: string, progress: number): string | null {
  const [, digits, rest] = final.match(/^([\d,]*\.?\d+)(.*)$/) ?? [];
  if (!digits || !Number(digits.replace(/,/g, ""))) return null;
  if (progress >= 1) return final;
  const decimals = digits.split(".")[1]?.length ?? 0;
  const value = Number(digits.replace(/,/g, "")) * Math.max(progress, 0);
  const text = value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: digits.includes(","),
  });
  return text + rest;
}
