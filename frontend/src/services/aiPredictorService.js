import { predictNextService } from '../utils/predictor';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const PLACEHOLDER_API_KEY = 'your_gemini_api_key_here';

const createFormulaInsight = (prediction) => {
  if (!prediction) {
    return {
      source: 'formula',
      summary: 'Add a vehicle to generate a maintenance forecast.',
      predictedDate: null,
      daysRemaining: null,
      estimatedCost: null,
      recommendations: [
        'Keep fuel odometer entries consistent to improve daily distance accuracy.',
        'Log oil changes and filter replacements with exact costs.',
      ],
    };
  }

  const serviceEstimate = prediction.predictedDate
    ? `around ${prediction.predictedDate}`
    : `at ${prediction.targetMileage.toLocaleString()} km`;

  return {
    source: 'formula',
    summary: `Estimated ${prediction.name} ${serviceEstimate} (${prediction.remainingKm.toLocaleString()} km remaining).`,
    predictedDate: prediction.predictedDate,
    daysRemaining: prediction.daysRemaining,
    estimatedCost: prediction.estimatedCost,
    recommendations: [
      'Keep fuel odometer entries consistent to improve daily distance accuracy.',
      'Log oil change and filter replacements with exact costs.',
    ],
  };
};

const isValidDate = (value) => (
  typeof value === 'string'
  && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(`${value}T00:00:00`))
  && new Date(`${value}T00:00:00`).toISOString().slice(0, 10) === value
);

export async function generateAiVehicleInsights({
  vehicle,
  fuelLogs = [],
  maintenanceLogs = [],
}) {
  const safeFuelLogs = Array.isArray(fuelLogs) ? fuelLogs : [];
  const safeMaintenanceLogs = Array.isArray(maintenanceLogs) ? maintenanceLogs : [];
  const fallbackPrediction = vehicle
    ? predictNextService(vehicle, safeFuelLogs, safeMaintenanceLogs)[0]
    : null;
  const fallbackInsight = createFormulaInsight(fallbackPrediction);
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim();

  if (!apiKey || apiKey === PLACEHOLDER_API_KEY || !vehicle) {
    return fallbackInsight;
  }

  const recentFuelLogs = safeFuelLogs.slice(0, 10).map(
    ({ date, odometerReading, liters, cost }) => ({ date, odometerReading, liters, cost })
  );
  const recentMaintenanceLogs = safeMaintenanceLogs.slice(0, 10).map(
    ({ date, serviceType, odometerReading, cost }) => ({
      date,
      serviceType,
      odometerReading,
      cost,
    })
  );

  const prompt = `
You are an automotive maintenance and cost prediction AI assistant.
Analyze the following vehicle data and return ONLY valid JSON (no markdown, no backticks) matching this exact structure:
{
  "summary": "Short clear advice for the vehicle owner in 1-2 sentences",
  "predictedDate": "YYYY-MM-DD",
  "daysRemaining": number,
  "estimatedCost": number,
  "recommendations": ["tip 1", "tip 2", "tip 3"]
}

Vehicle:
${JSON.stringify({
  make: vehicle.make,
  model: vehicle.model,
  year: vehicle.year,
  currentMileage: vehicle.currentMileage,
  oilChangeInterval: vehicle.oilChangeInterval,
  tireRotationInterval: vehicle.tireRotationInterval,
})}

Recent Fuel Logs (latest 10):
${JSON.stringify(recentFuelLogs)}

Recent Maintenance Logs (latest 10):
${JSON.stringify(recentMaintenanceLogs)}

Fallback Baseline Reference:
${JSON.stringify(fallbackPrediction)}
`.trim();

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API request failed (${response.status})`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || '')
      .join('')
      .trim();

    if (!rawText) {
      throw new Error('Gemini API returned an empty prediction.');
    }

    const parsed = JSON.parse(rawText.replace(/```json|```/gi, '').trim());
    const recommendations = Array.isArray(parsed.recommendations)
      ? parsed.recommendations
        .filter((recommendation) => typeof recommendation === 'string' && recommendation.trim())
        .slice(0, 3)
      : [];
    const daysRemaining = parsed.daysRemaining;
    const estimatedCost = parsed.estimatedCost;

    return {
      source: 'ai',
      summary: typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim()
        : fallbackInsight.summary,
      predictedDate: isValidDate(parsed.predictedDate)
        ? parsed.predictedDate
        : fallbackPrediction.predictedDate,
      daysRemaining: typeof daysRemaining === 'number'
        && Number.isFinite(daysRemaining) && daysRemaining >= 0
        ? daysRemaining
        : fallbackPrediction.daysRemaining,
      estimatedCost: typeof estimatedCost === 'number'
        && Number.isFinite(estimatedCost) && estimatedCost >= 0
        ? estimatedCost
        : fallbackPrediction.estimatedCost,
      recommendations: recommendations.length
        ? recommendations
        : fallbackInsight.recommendations,
    };
  } catch (error) {
    console.warn('AI prediction fallback triggered:', error);
    return fallbackInsight;
  }
}
