import { config } from '../config.js';

/**
 * Segunda-feira da semana de `date`, no fuso configurado, como 'YYYY-MM-DD'.
 * É a "chave" da semana nas recomendações.
 */
export function weekStart(date: Date = new Date(), timeZone: string = config.timezone): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date); // 'YYYY-MM-DD'

  const [y, m, d] = parts.split('-').map(Number) as [number, number, number];
  const local = new Date(Date.UTC(y, m - 1, d));
  const daysSinceMonday = (local.getUTCDay() + 6) % 7;
  local.setUTCDate(local.getUTCDate() - daysSinceMonday);

  return local.toISOString().slice(0, 10);
}

/** Aceita qualquer data 'YYYY-MM-DD' e devolve a segunda-feira daquela semana. */
export function normalizeWeek(value: string): string {
  return weekStart(new Date(`${value}T12:00:00Z`), 'UTC');
}
