/** Amount stored in minor units (e.g. cents). */
export type MinorAmount = number & { readonly __brand: "MinorAmount" };

export function minorAmount(value: number): MinorAmount {
  if (!Number.isInteger(value)) {
    throw new Error("Amount must be an integer in minor units");
  }
  return value as MinorAmount;
}

export function addMinor(a: MinorAmount, b: MinorAmount): MinorAmount {
  return minorAmount(a + b);
}

export function subtractMinor(a: MinorAmount, b: MinorAmount): MinorAmount {
  return minorAmount(a - b);
}

export function negateMinor(a: MinorAmount): MinorAmount {
  return minorAmount(-a);
}

export function formatMinor(
  amount: MinorAmount,
  currency: string,
  locale = "en-KE",
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount / 100);
}
