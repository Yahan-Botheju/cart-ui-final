import type { MoneyDTO } from '../types/api';

export function formatMoney(money?: MoneyDTO | null): string {
  if (!money) return '—';
  const currency = money.currency || 'USD';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(money.amount);
  } catch {
    return `${currency} ${money.amount.toFixed(2)}`;
  }
}

export function shortId(uuid: string): string {
  return uuid.slice(0, 8);
}
