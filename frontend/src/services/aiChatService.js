import { auth } from '../firebase/config';

const CHAT_ENDPOINT = '/api/vehicle-chat';

export async function askVehicleAssistant({
  question,
  vehicle,
  fuelLogs = [],
  maintenanceLogs = [],
  chatHistory = [],
}) {
  if (!vehicle) {
    return 'Please select or add a vehicle first so I can check its mileage, fuel, and maintenance records.';
  }

  const normalizedQuestion = typeof question === 'string' ? question.trim() : '';
  if (!normalizedQuestion) {
    return 'Please enter a question about your vehicle.';
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    return 'Please sign in to use the vehicle assistant.';
  }

  const normalizedFuelLogs = Array.isArray(fuelLogs) ? fuelLogs : [];
  const normalizedMaintenanceLogs = Array.isArray(maintenanceLogs) ? maintenanceLogs : [];
  const normalizedChatHistory = Array.isArray(chatHistory) ? chatHistory : [];
  const recentHistory = normalizedChatHistory
    .filter((message) => (
      message?.id !== 'welcome'
      && typeof message?.text === 'string'
      && message.text.trim()
    ))
    .slice(-6)
    .map((message) => ({
      role: message.sender === 'user' ? 'user' : 'model',
      text: message.text.trim(),
    }));
  const recentFuelLogs = normalizedFuelLogs.slice(0, 8).map(
    ({ date, odometerReading, liters, cost }) => ({
      date,
      odometerReading,
      liters,
      cost,
    })
  );
  const recentMaintenanceLogs = normalizedMaintenanceLogs.slice(0, 8).map(
    ({ date, serviceType, odometerReading, cost }) => ({
      date,
      serviceType,
      odometerReading,
      cost,
    })
  );
  const idToken = await currentUser.getIdToken();
  const response = await fetch(CHAT_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      question: normalizedQuestion,
      vehicle: {
        make: vehicle.make,
        model: vehicle.model,
        year: vehicle.year,
        currentMileage: vehicle.currentMileage,
        oilChangeInterval: vehicle.oilChangeInterval,
        tireRotationInterval: vehicle.tireRotationInterval,
      },
      fuelLogs: recentFuelLogs,
      maintenanceLogs: recentMaintenanceLogs,
      chatHistory: recentHistory,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || `Vehicle assistant request failed (${response.status}).`);
  }

  return data?.reply || 'I could not generate a response right now. Please try again.';
}
