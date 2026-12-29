// Build a normalized vehicle snapshot and fault list from app state and predictor output
export function buildVehicleContext({ vehicle, vehicles = [], maintenanceLogs = [], fuelLogs = [], prediction = null }) {
  const activeVehicle = vehicle || vehicles[0] || null;
  const faults = [];

  if (!activeVehicle) {
    return {
      hasVehicle: false,
      vehicleName: null,
      faultCount: 0,
      faults: [],
      summaryText: "No vehicle is currently selected in the project.",
    };
  }

  // Collect explicit faults/codes if present on vehicle or prediction objects
  const rawFaults = [
    ...(Array.isArray(activeVehicle.faults) ? activeVehicle.faults : []),
    ...(Array.isArray(activeVehicle.dtcCodes) ? activeVehicle.dtcCodes : []),
    ...(Array.isArray(prediction?.faults) ? prediction.faults : []),
    ...(Array.isArray(prediction?.warnings) ? prediction.warnings : []),
  ];

  for (const item of rawFaults) {
    const label = typeof item === "string" ? item : item?.code || item?.message || item?.title;
    if (label) faults.push(String(label).trim());
  }

  // Derive maintenance/overdue faults from logs or prediction flags
  const safeMaintenanceLogs = Array.isArray(maintenanceLogs) ? maintenanceLogs : [];
  const safeFuelLogs = Array.isArray(fuelLogs) ? fuelLogs : [];
  const now = Date.now();
  for (const log of safeMaintenanceLogs) {
    const status = String(log?.status || "").toLowerCase();
    const dueTime = log?.nextDueDate ? new Date(log.nextDueDate).getTime() : null;
    if (status === "overdue" || status === "fault" || (dueTime && dueTime < now)) {
      faults.push(log.title || log.serviceType || "Overdue maintenance item");
    }
  }

  if (prediction?.riskLevel === "high" && faults.length === 0) {
    faults.push(prediction?.summary || "High maintenance risk detected by predictor");
  }

  const uniqueFaults = [...new Set(faults)];
  const vehicleName =
    [activeVehicle.make, activeVehicle.model, activeVehicle.year].filter(Boolean).join(" ") ||
    activeVehicle.name ||
    activeVehicle.plateNumber ||
    "Selected vehicle";

  const totalFuelCost = safeFuelLogs.reduce(
    (sum, entry) => sum + (Number(entry?.cost ?? entry?.amount) || 0),
    0
  );
  const totalMaintCost = safeMaintenanceLogs.reduce(
    (sum, entry) => sum + (Number(entry?.cost ?? entry?.amount) || 0),
    0
  );

  return {
    hasVehicle: true,
    vehicleId: activeVehicle.id || null,
    vehicleName,
    mileage: activeVehicle.mileage ?? activeVehicle.odometer ?? activeVehicle.currentMileage ?? null,
    faultCount: uniqueFaults.length,
    faults: uniqueFaults,
    maintenanceCount: safeMaintenanceLogs.length,
    fuelCount: safeFuelLogs.length,
    totalSpend: totalFuelCost + totalMaintCost,
    predictionSummary: prediction?.summary || prediction?.status || null,
  };
}
