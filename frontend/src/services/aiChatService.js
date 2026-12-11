import { predictNextService } from '../utils/predictor.js';

function formatCurrency(amount) {
  if (amount === null || amount === undefined || !Number.isFinite(Number(amount))) {
    return 'Not available';
  }

  return `Rs. ${Number(amount).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function getTotals(fuelLogs = [], maintenanceLogs = []) {
  const fuelTotal = fuelLogs.reduce((sum, item) => sum + (Number(item?.cost) || 0), 0);
  const maintenanceTotal = maintenanceLogs.reduce(
    (sum, item) => sum + (Number(item?.cost) || 0),
    0
  );

  return {
    fuelTotal,
    maintenanceTotal,
    combinedTotal: fuelTotal + maintenanceTotal,
  };
}

function formatServiceTiming(service) {
  if (service?.predictedDate) {
    return `${service.predictedDate} (~${service.daysRemaining} day(s))`;
  }

  return 'not available yet; add dated fuel odometer logs to estimate timing';
}

export async function askVehicleAssistant({
  question,
  vehicle,
  fuelLogs = [],
  maintenanceLogs = [],
}) {
  const normalizedQuestion = typeof question === 'string' ? question.trim() : '';
  const q = normalizedQuestion.toLowerCase();

  if (!vehicle) {
    return 'No vehicle is selected yet. Please add or select a vehicle first so I can analyze its mileage, fuel logs, and maintenance records.';
  }

  if (!normalizedQuestion) {
    return 'Please enter a question about your vehicle.';
  }

  const safeFuelLogs = Array.isArray(fuelLogs) ? fuelLogs : [];
  const safeMaintenanceLogs = Array.isArray(maintenanceLogs) ? maintenanceLogs : [];
  const currentMileage = Number(vehicle.currentMileage) || 0;
  const vehicleName = `${vehicle.make || ''} ${vehicle.model || ''}`.trim() || 'your vehicle';
  const predictions = predictNextService(vehicle, safeFuelLogs, safeMaintenanceLogs);
  const oilPrediction = predictions.find((service) => service.name === 'Oil Change');
  const tirePrediction = predictions.find((service) => service.name === 'Tire Rotation');
  const { fuelTotal, maintenanceTotal, combinedTotal } = getTotals(
    safeFuelLogs,
    safeMaintenanceLogs
  );

  await new Promise((resolve) => setTimeout(resolve, 250));

  if (
    q.includes('fuel')
    || q.includes('cost')
    || q.includes('spend')
    || q.includes('budget')
    || q.includes('expense')
  ) {
    return [
      `Expense & Fuel Summary for ${vehicleName} (${currentMileage.toLocaleString()} km):`,
      `- Total Fuel Cost: ${formatCurrency(fuelTotal)} across ${safeFuelLogs.length} fuel log(s).`,
      `- Total Maintenance Cost: ${formatCurrency(maintenanceTotal)} across ${safeMaintenanceLogs.length} service log(s).`,
      `- Combined Spend: ${formatCurrency(combinedTotal)}.`,
      `- Estimated Next Service Cost: ${formatCurrency(oilPrediction?.estimatedCost)}.`,
    ].join('\n');
  }

  if (
    q.includes('tire')
    || q.includes('tyre')
    || q.includes('wheel')
    || q.includes('brake')
  ) {
    return [
      `Inspection & Tire Check for ${vehicleName}:`,
      `- Current Odometer: ${currentMileage.toLocaleString()} km.`,
      `- Next Tire Rotation: ${tirePrediction
        ? `due in ${tirePrediction.remainingKm.toLocaleString()} km (around ${tirePrediction.targetMileage.toLocaleString()} km)`
        : 'not available yet'}.`,
      `- Recommended Check: inspect tire tread depth, tire pressure, brake pads, and fluid levels before long trips.`,
    ].join('\n');
  }

  if (
    q.includes('check')
    || q.includes('next')
    || q.includes('oil')
    || q.includes('service')
    || q.includes('maintenance')
  ) {
    return [
      `Next Maintenance Priority for ${vehicleName}:`,
      `- Primary Service: ${oilPrediction
        ? `Oil Change target at ${oilPrediction.targetMileage.toLocaleString()} km (${oilPrediction.remainingKm.toLocaleString()} km remaining)`
        : 'Oil Change prediction is not available yet'}.`,
      `- Estimated Service Timing: ${formatServiceTiming(oilPrediction)}.`,
      `- Estimated Cost: ${formatCurrency(oilPrediction?.estimatedCost)}.`,
      `- Next Tire Rotation: ${tirePrediction
        ? `${tirePrediction.remainingKm.toLocaleString()} km remaining (at ${tirePrediction.targetMileage.toLocaleString()} km)`
        : 'not available yet'}.`,
    ].join('\n');
  }

  return [
    `Smart Vehicle Overview for ${vehicleName} (${vehicle.year || 'N/A'}):`,
    `- Current Odometer: ${currentMileage.toLocaleString()} km.`,
    `- Next Oil Change: ${oilPrediction
      ? `${oilPrediction.targetMileage.toLocaleString()} km (${oilPrediction.remainingKm.toLocaleString()} km left, estimated ${formatServiceTiming(oilPrediction)})`
      : 'not available yet'}.`,
    `- Total Logged Spend: ${formatCurrency(combinedTotal)} (Fuel: ${formatCurrency(fuelTotal)} | Maintenance: ${formatCurrency(maintenanceTotal)}).`,
    '- Tip: Ask me about "next service", "fuel spending", or "tire rotation" for focused details.',
  ].join('\n');
}
