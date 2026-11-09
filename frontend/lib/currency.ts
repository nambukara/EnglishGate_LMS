/**
 * Sri Lankan Rupee (LKR) Currency Formatter
 * Formats numbers into standard Sri Lankan Rupee notations:
 * e.g. 15000 -> "Rs. 15,000.00" or "LKR 15,000.00"
 */

export interface FormatLKROptions {
  style?: 'symbol' | 'code'; // 'symbol' produces 'Rs. 1,500.00', 'code' produces 'LKR 1,500.00'
  decimals?: number;
}

export function formatLKR(amount: number, options: FormatLKROptions = {}): string {
  const { style = 'symbol', decimals = 2 } = options;

  if (isNaN(amount) || amount === null || amount === undefined) {
    return style === 'code' ? 'LKR 0.00' : 'Rs. 0.00';
  }

  const formattedNumber = new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);

  const prefix = style === 'code' ? 'LKR ' : 'Rs. ';
  return `${prefix}${formattedNumber}`;
}

