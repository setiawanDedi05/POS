import type { Sale } from '../../../shared/domain/types';

export type HistoryPeriod = 'day' | 'week' | 'month';
const dateLabel = (
  day: string,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' },
) => new Date(`${day}T00:00:00Z`).toLocaleDateString('id-ID', { ...options, timeZone: 'UTC' });

export function groupSales(sales: Sale[], period: HistoryPeriod) {
  const groups = new Map<string, { key: string; title: string; data: Sale[] }>();
  for (const sale of sales) {
    let key = sale.local_day;
    if (period === 'month') {
      key = key.slice(0, 7);
    }
    if (period === 'week') {
      const date = new Date(`${key}T00:00:00Z`);
      date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
      key = date.toISOString().slice(0, 10);
    }
    let group = groups.get(key);
    if (!group) {
      let title = dateLabel(
        period === 'month' ? `${key}-01` : key,
        period === 'month' ? { month: 'long', year: 'numeric' } : undefined,
      );
      if (period === 'week') {
        const end = new Date(`${key}T00:00:00Z`);
        end.setUTCDate(end.getUTCDate() + 6);
        title = `${title} – ${dateLabel(end.toISOString().slice(0, 10))}`;
      }
      group = { key, title, data: [] };
      groups.set(key, group);
    }
    group.data.push(sale);
  }
  return [...groups.values()].sort((a, b) => b.key.localeCompare(a.key));
}

export type HistoryStatus = 'all' | 'paid' | 'debt' | 'cancelled';
export type HistoryRange = 'day' | 'week' | 'month' | 'range';
export function historyStatus(sale: Sale): HistoryStatus {
  return sale.cancelled_at ? 'cancelled' : sale.balance > 0 ? 'debt' : 'paid';
}
export function historyRange(
  period: HistoryRange,
  today: string,
  selectedStart = today,
  selectedEnd = selectedStart,
) {
  if (period === 'range') {
    return { start: selectedStart, end: selectedEnd };
  }
  if (period === 'day') {
    return { start: today, end: today };
  }
  const start = new Date(`${today}T00:00:00Z`);
  const end = new Date(start);
  if (period === 'week') {
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    end.setTime(start.getTime());
    end.setUTCDate(end.getUTCDate() + 6);
  } else {
    start.setUTCDate(1);
    end.setUTCMonth(end.getUTCMonth() + 1, 0);
  }
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}
