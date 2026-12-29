import { predictNextService } from '../utils/predictor.js';

const CUSTOM_AI_API_URL = 'http://127.0.0.1:8001/predict';
const VOICE_AGENT_URL = 'http://localhost:3000';

export async function sendToVoiceAgent(message, lang = 'si-LK') {
  const normalizedMessage = typeof message === 'string' ? message.trim() : '';
  if (!normalizedMessage) {
    throw new Error('Please say or enter a voice agent question.');
  }

  const response = await fetch(`${VOICE_AGENT_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: normalizedMessage, lang }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || `Voice agent error: HTTP ${response.status}`);
  }

  return response.json();
}

export async function speakSinhala(text) {
  if (typeof text !== 'string' || !text.trim()) return;

  const response = await fetch(`${VOICE_AGENT_URL}/api/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || `Sinhala TTS error: HTTP ${response.status}`);
  }

  const blob = await response.blob();
  const audioUrl = URL.createObjectURL(blob);
  const audio = new Audio(audioUrl);
  audio.onended = () => URL.revokeObjectURL(audioUrl);
  audio.onerror = () => URL.revokeObjectURL(audioUrl);
  await audio.play();
}

async function classifyQuestion(question) {
  const response = await fetch(CUSTOM_AI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text: question }),
  });

  if (!response.ok) {
    throw new Error(`Custom AI API request failed (${response.status}).`);
  }

  const data = await response.json();
  if (typeof data.prediction !== 'string') {
    throw new Error('Custom AI API returned an invalid prediction.');
  }

  return data.prediction;
}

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

  if (!vehicle) {
    return 'No vehicle is selected yet. Please add or select a vehicle first so I can analyze its mileage, fuel logs, and maintenance records.';
  }

  if (!normalizedQuestion) {
    return 'Please enter a question about your vehicle.';
  }

  const intent = await classifyQuestion(normalizedQuestion);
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

  if (intent === 'fuel_cost') {
    return [
      `Expense & Fuel Summary for ${vehicleName} (${currentMileage.toLocaleString()} km):`,
      `- Total Fuel Cost: ${formatCurrency(fuelTotal)} across ${safeFuelLogs.length} fuel log(s).`,
      `- Total Maintenance Cost: ${formatCurrency(maintenanceTotal)} across ${safeMaintenanceLogs.length} service log(s).`,
      `- Combined Spend: ${formatCurrency(combinedTotal)}.`,
      `- Estimated Next Service Cost: ${formatCurrency(oilPrediction?.estimatedCost)}.`,
    ].join('\n');
  }

  if (intent === 'tire_check') {
    return [
      `Inspection & Tire Check for ${vehicleName}:`,
      `- Current Odometer: ${currentMileage.toLocaleString()} km.`,
      `- Next Tire Rotation: ${tirePrediction
        ? `due in ${tirePrediction.remainingKm.toLocaleString()} km (around ${tirePrediction.targetMileage.toLocaleString()} km)`
        : 'not available yet'}.`,
      `- Recommended Check: inspect tire tread depth, tire pressure, brake pads, and fluid levels before long trips.`,
    ].join('\n');
  }

  if (intent === 'service_info') {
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

  if (intent === 'add_vehicle') {
    return 'To add another vehicle, open the Vehicles section and choose Add Vehicle.';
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
