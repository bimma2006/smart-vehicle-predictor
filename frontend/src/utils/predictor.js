const lastServiceMileage = (logs, servicePattern, fallbackMileage) => {
  const readings = logs
    .filter((log) => servicePattern.test(log.serviceType || ''))
    .map((log) => Number(log.odometerReading))
    .filter(Number.isFinite);

  return readings.length ? Math.max(...readings) : fallbackMileage;
};

const averageDailyMileage = (fuelLogs) => {
  const points = fuelLogs
    .map((log) => ({
      date: new Date(log.date),
      mileage: Number(log.odometerReading),
    }))
    .filter((point) => Number.isFinite(point.date.getTime()) && Number.isFinite(point.mileage))
    .sort((a, b) => a.date - b.date);

  if (points.length < 2) return null;

  const first = points[0];
  const last = points[points.length - 1];
  const elapsedDays = (last.date - first.date) / (1000 * 60 * 60 * 24);
  const distance = last.mileage - first.mileage;

  return elapsedDays > 0 && distance > 0 ? distance / elapsedDays : null;
};

const estimateCost = (logs, servicePattern) => {
  const costs = logs
    .filter((log) => servicePattern.test(log.serviceType || ''))
    .map((log) => Number(log.cost))
    .filter((cost) => Number.isFinite(cost) && cost > 0);

  return costs.length
    ? Math.round(costs.reduce((sum, cost) => sum + cost, 0) / costs.length)
    : null;
};

export function predictNextService(vehicle, fuelLogs = [], maintenanceLogs = []) {
  if (!vehicle) return [];

  const currentMileage = Number(vehicle.currentMileage) || 0;
  const dailyMileage = averageDailyMileage(fuelLogs);
  const serviceIntervals = [
    {
      name: 'Oil Change',
      interval: Number(vehicle.oilChangeInterval) || 5000,
      pattern: /oil/i,
    },
    {
      name: 'Tire Rotation',
      interval: Number(vehicle.tireRotationInterval) || 10000,
      pattern: /tire|tyre/i,
    },
  ];

  return serviceIntervals.map(({ name, interval, pattern }) => {
    const lastMileage = lastServiceMileage(maintenanceLogs, pattern, currentMileage);
    const targetMileage = lastMileage + interval;
    const remainingKm = Math.max(targetMileage - currentMileage, 0);
    const daysRemaining = dailyMileage
      ? Math.ceil(remainingKm / dailyMileage)
      : null;
    const predictedDate = daysRemaining === null
      ? null
      : new Date(Date.now() + daysRemaining * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    return {
      name,
      targetMileage,
      remainingKm,
      isDue: remainingKm === 0,
      daysRemaining,
      predictedDate,
      estimatedCost: estimateCost(maintenanceLogs, pattern),
    };
  }).sort((a, b) => a.remainingKm - b.remainingKm);
}
