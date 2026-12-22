// A price typed by a person, in either language's habit: "38,50", "38.50", "1.234,50" and "1,234.50" are all
// understood. The last separator is the decimal one; the others group thousands. NaN when it is not a number.
export function parsePrice(input: string): number {
  const text = input.trim().replace(/\s/g, "");
  if (!/^\d[\d.,]*$/.test(text)) return Number.NaN;
  const decimalAt = Math.max(text.lastIndexOf(","), text.lastIndexOf("."));
  if (decimalAt === -1) return Number(text);
  const whole = text.slice(0, decimalAt).replace(/[.,]/g, "");
  return Number(`${whole}.${text.slice(decimalAt + 1)}`);
}
