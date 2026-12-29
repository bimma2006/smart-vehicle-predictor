const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function buildMonthlyCostChartData(fuelLogs = [], maintenanceLogs = [], monthsCount = 6) {
  const now = new Date();
  const buckets = [];

  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    buckets.push({
      key,
      month: MONTH_NAMES[d.getMonth()],
      fuel: 0,
      maintenance: 0,
    });
  }

  const bucketMap = new Map(buckets.map((bucket) => [bucket.key, bucket]));

  for (const log of fuelLogs) {
    if (!log?.date) continue;
    const date = new Date(log.date);
    if (Number.isNaN(date.getTime())) continue;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const target = bucketMap.get(key);
    if (target) {
      target.fuel += Number(log.cost || 0);
    }
  }

  for (const log of maintenanceLogs) {
    if (!log?.date) continue;
    const date = new Date(log.date);
    if (Number.isNaN(date.getTime())) continue;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const target = bucketMap.get(key);
    if (target) {
      target.maintenance += Number(log.cost || 0);
    }
  }

  return buckets;
}
