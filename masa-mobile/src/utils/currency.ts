import type { AppCurrency, AppLanguage } from '../stores/settingsStore';

const QAR_RATE = 3.64;

export function parseUsdPrice(value: string): number {
  const normalized = value.replace(/[^0-9.]/g, '');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Reads a number typed with Arabic digits or a decimal comma. A comma followed by
 * three digits could mean thousands or decimals, so it is rejected as NaN.
 */
export function parseDecimal(value: string): number {
  const latin = value
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/٫/g, '.');
  if (!/^\d*([.,]\d*)?$/.test(latin) || /,\d{3}$/.test(latin) || !/\d/.test(latin)) return NaN;
  return Number(latin.replace(',', '.'));
}

export function convertPrice(priceUSD: number, currency: AppCurrency): number {
  if (currency === 'USD') {
    return priceUSD;
  }
  return Math.round(priceUSD * QAR_RATE * 100) / 100;
}

/** Turns an amount typed in the selected currency back into USD. */
export function convertToUsd(amount: number, currency: AppCurrency): number {
  return currency === 'USD' ? amount : amount / QAR_RATE;
}

/** Unicode left-to-right isolate / pop directional isolate — keeps the symbol-then-number order fixed in RTL contexts. */
const LRI = '⁦';
const PDI = '⁩';

/** Matches web `formatPrice` (USD "$ 120"; QAR / ر.ق). Rounded to whole units — no cents/fils. */
export function formatPrice(
  priceUSD: number,
  currency: AppCurrency,
  language: AppLanguage = 'en',
): string {
  const amount = convertPrice(priceUSD, currency);
  const formatted = Math.round(amount).toLocaleString('en-US');
  if (currency === 'USD') {
    return `${LRI}$ ${formatted}${PDI}`;
  }
  const qarPrefix = language === 'ar' ? 'ر.ق' : 'QAR';
  return `${LRI}${qarPrefix} ${formatted}${PDI}`;
}

export function formatCurrencyFromUsd(
  usdAmount: number,
  currency: AppCurrency,
  language: AppLanguage = 'en',
): string {
  return formatPrice(usdAmount, currency, language);
}
