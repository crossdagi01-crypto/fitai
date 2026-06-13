import {
  subSeconds,
  subMinutes,
  subHours,
  subDays,
  subMonths,
  startOfDay,
  startOfMonth,
  format
} from 'date-fns';

export interface TimeframeBin {
  month: string; // Map to recharts X-Axis key
  premium: number;
  free: number;
}

/**
 * Aggregate signup data for ALL users (any role).
 * Classifies as "premium" if plan is PRO/ELITE/ESSENTIAL, "free" if FREE.
 */
export function aggregateSignupData(
  timeframe: string,
  users: { plan: string; role?: string; createdAt: Date }[]
): { chartData: TimeframeBin[]; subTitle: string; timeframeLabel: string } {
  return aggregateTimeframeData(timeframe, users);
}

export function aggregateTimeframeData(
  timeframe: string,
  users: { plan: string; createdAt: Date }[]
): { chartData: TimeframeBin[]; subTitle: string; timeframeLabel: string } {
  const now = new Date();
  const bins: { start: Date; end: Date; label: string; premium: number; free: number }[] = [];
  let subTitle = '';
  let timeframeLabel = '';
  let startDate = new Date();

  if (timeframe === '1min') {
    startDate = subSeconds(now, 60);
    subTitle = 'Last 1 minute activity (10s segments)';
    timeframeLabel = '1 Min';
    for (let i = 5; i >= 0; i--) {
      const start = subSeconds(now, (i + 1) * 10);
      const end = subSeconds(now, i * 10);
      bins.push({
        start,
        end,
        label: `:${start.getSeconds().toString().padStart(2, '0')}s`,
        premium: 0,
        free: 0
      });
    }
  } else if (timeframe === '15min') {
    startDate = subMinutes(now, 15);
    subTitle = 'Last 15 minutes activity (3m segments)';
    timeframeLabel = '15 Min';
    for (let i = 4; i >= 0; i--) {
      const start = subMinutes(now, (i + 1) * 3);
      const end = subMinutes(now, i * 3);
      bins.push({
        start,
        end,
        label: `-${i * 3}m`,
        premium: 0,
        free: 0
      });
    }
  } else if (timeframe === '30min') {
    startDate = subMinutes(now, 30);
    subTitle = 'Last 30 minutes activity (5m segments)';
    timeframeLabel = '30 Min';
    for (let i = 5; i >= 0; i--) {
      const start = subMinutes(now, (i + 1) * 5);
      const end = subMinutes(now, i * 5);
      bins.push({
        start,
        end,
        label: `-${i * 5}m`,
        premium: 0,
        free: 0
      });
    }
  } else if (timeframe === '45min') {
    startDate = subMinutes(now, 45);
    subTitle = 'Last 45 minutes activity (5m segments)';
    timeframeLabel = '45 Min';
    for (let i = 8; i >= 0; i--) {
      const start = subMinutes(now, (i + 1) * 5);
      const end = subMinutes(now, i * 5);
      bins.push({
        start,
        end,
        label: `-${i * 5}m`,
        premium: 0,
        free: 0
      });
    }
  } else if (timeframe === '1hr') {
    startDate = subHours(now, 1);
    subTitle = 'Last 1 hour activity (10m segments)';
    timeframeLabel = '1 Hour';
    for (let i = 5; i >= 0; i--) {
      const start = subMinutes(now, (i + 1) * 10);
      const end = subMinutes(now, i * 10);
      bins.push({
        start,
        end,
        label: `-${i * 10}m`,
        premium: 0,
        free: 0
      });
    }
  } else if (timeframe === '24hr') {
    startDate = subHours(now, 24);
    subTitle = 'Last 24 hours activity (4h segments)';
    timeframeLabel = '24 Hours';
    for (let i = 5; i >= 0; i--) {
      const start = subHours(now, (i + 1) * 4);
      const end = subHours(now, i * 4);
      bins.push({
        start,
        end,
        label: `${start.getHours()}:00`,
        premium: 0,
        free: 0
      });
    }
  } else if (timeframe === '7d') {
    startDate = subDays(now, 7);
    subTitle = 'Last 7 days activity';
    timeframeLabel = '7 Days';
    for (let i = 6; i >= 0; i--) {
      const d = subDays(now, i);
      const start = startOfDay(d);
      const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
      bins.push({
        start,
        end,
        label: format(d, 'EEE'),
        premium: 0,
        free: 0
      });
    }
  } else if (timeframe === '30d') {
    startDate = subDays(now, 30);
    subTitle = 'Last 30 days activity (5d segments)';
    timeframeLabel = '30 Days';
    for (let i = 5; i >= 0; i--) {
      const start = subDays(now, (i + 1) * 5);
      const end = subDays(now, i * 5);
      bins.push({
        start,
        end,
        label: `${format(start, 'MMM d')}`,
        premium: 0,
        free: 0
      });
    }
  } else if (timeframe === '6m') {
    startDate = subMonths(now, 5);
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);
    subTitle = 'Last 6 months signups';
    timeframeLabel = '6 Months';
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(now, i);
      const start = startOfMonth(d);
      const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999);
      bins.push({
        start,
        end,
        label: format(d, 'MMM'),
        premium: 0,
        free: 0
      });
    }
  } else if (timeframe === '1y') {
    startDate = subMonths(now, 11);
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);
    subTitle = 'Last 1 year activity';
    timeframeLabel = '1 Year';
    for (let i = 11; i >= 0; i--) {
      const d = subMonths(now, i);
      const start = startOfMonth(d);
      const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59, 999);
      bins.push({
        start,
        end,
        label: format(d, 'MMM'),
        premium: 0,
        free: 0
      });
    }
  } else {
    // all
    startDate = subMonths(now, 11);
    subTitle = 'All-time signup activity (Yearly segments)';
    timeframeLabel = 'All Time';
    const currentYear = now.getFullYear();
    for (let i = 2; i >= 0; i--) {
      const y = currentYear - i;
      const start = new Date(y, 0, 1);
      const end = new Date(y, 11, 31, 23, 59, 59, 999);
      bins.push({
        start,
        end,
        label: String(y),
        premium: 0,
        free: 0
      });
    }
  }

  // Aggregate user records into bins
  // "premium" = any paid plan (PRO, ELITE, ESSENTIAL), "free" = FREE plan
  users.forEach((u) => {
    const date = new Date(u.createdAt);
    const bin = bins.find((b) => date >= b.start && date <= b.end);
    if (bin) {
      if (u.plan === 'FREE') {
        bin.free += 1;
      } else {
        bin.premium += 1;
      }
    }
  });

  const chartData: TimeframeBin[] = bins.map((b) => ({
    month: b.label,
    premium: b.premium,
    free: b.free
  }));

  return { chartData, subTitle, timeframeLabel };
}
export function getStartDateForTimeframe(timeframe: string): Date {
  const now = new Date();
  switch (timeframe) {
    case '1min':
      return subSeconds(now, 60);
    case '15min':
      return subMinutes(now, 15);
    case '30min':
      return subMinutes(now, 30);
    case '45min':
      return subMinutes(now, 45);
    case '1hr':
      return subHours(now, 1);
    case '24hr':
      return subHours(now, 24);
    case '7d':
      return subDays(now, 7);
    case '30d':
      return subDays(now, 30);
    case '6m':
      return subMonths(now, 6);
    case '1y':
      return subMonths(now, 12);
    default:
      return subMonths(now, 12); // default to 1 year
  }
}
