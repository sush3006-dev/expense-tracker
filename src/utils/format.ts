// Indian Rupee formatting matching formatRupees() in FlatPoolComponents.kt

export function formatRupees(amount: number): string {
  const isNegative = amount < 0;
  const digits = Math.abs(Math.round(amount)).toString();
  let formatted = digits;

  if (digits.length > 3) {
    const lastThree = digits.slice(-3);
    const remaining = digits.slice(0, -3);
    const grouped = remaining
      .split('')
      .reverse()
      .join('')
      .match(/.{1,2}/g)
      ?.join(',')
      .split('')
      .reverse()
      .join('') ?? remaining;
    formatted = `${grouped},${lastThree}`;
  }

  return isNegative ? `-₹${formatted}` : `₹${formatted}`;
}

export function toInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return 'FP';
}

export function getErrorMessage(
  err: unknown,
  fallback: string = 'Something went wrong.'
): string {
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim().length > 0) {
      return msg;
    }
  }
  if (typeof err === 'string' && err.trim().length > 0) {
    return err;
  }
  return fallback;
}


