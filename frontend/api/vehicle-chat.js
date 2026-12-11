import { createPublicKey, verify } from 'node:crypto';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const FIREBASE_PROJECT_ID = 'smart-vehicle-predictor';
const FIREBASE_SIGNING_KEYS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const PLACEHOLDER_API_KEY = 'your_new_rotated_gemini_api_key_here';

let signingKeys;
let signingKeysExpiresAt = 0;

function sendJson(response, status, data) {
  if (typeof response.status === 'function') {
    return response.status(status).json(data);
  }

  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json');
  response.end(JSON.stringify(data));
  return undefined;
}

async function getFirebaseSigningKeys() {
  if (signingKeys && Date.now() < signingKeysExpiresAt) {
    return signingKeys;
  }

  const response = await fetch(FIREBASE_SIGNING_KEYS_URL);
  if (!response.ok) {
    throw new Error(`Firebase signing key request failed (${response.status})`);
  }

  const data = await response.json();
  if (!Array.isArray(data.keys)) {
    throw new Error('Firebase signing keys were not returned.');
  }

  signingKeys = Object.fromEntries(data.keys.map((key) => [key.kid, key]));
  const cacheControl = response.headers.get('cache-control') || '';
  const maxAge = Number(cacheControl.match(/max-age=(\d+)/)?.[1]) || 3600;
  signingKeysExpiresAt = Date.now() + maxAge * 1000;
  return signingKeys;
}

async function isValidFirebaseIdToken(token) {
  const parts = token.split('.');
  if (parts.length !== 3) return false;

  let header;
  let claims;
  try {
    header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch {
    return false;
  }

  const now = Math.floor(Date.now() / 1000);
  if (
    header.alg !== 'RS256'
    || !header.kid
    || claims.aud !== FIREBASE_PROJECT_ID
    || claims.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`
    || typeof claims.sub !== 'string'
    || !claims.sub
    || typeof claims.exp !== 'number'
    || claims.exp <= now
    || typeof claims.iat !== 'number'
    || claims.iat > now + 60
  ) {
    return false;
  }

  const key = (await getFirebaseSigningKeys())[header.kid];
  if (!key) return false;

  return verify(
    'RSA-SHA256',
    Buffer.from(`${parts[0]}.${parts[1]}`),
    createPublicKey({ key, format: 'jwk' }),
    Buffer.from(parts[2], 'base64url')
  );
}

function normalizeLogs(logs, fields, limit) {
  if (!Array.isArray(logs)) return [];

  return logs
    .filter((log) => log && typeof log === 'object' && !Array.isArray(log))
    .slice(0, limit)
    .map((log) => Object.fromEntries(fields.map((field) => [field, log[field]])));
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    return sendJson(response, 405, { error: 'Method not allowed.' });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === PLACEHOLDER_API_KEY) {
    return sendJson(response, 503, {
      error: 'AI chat is not configured. Set the server-side GEMINI_API_KEY environment variable.',
    });
  }

  const authorization = request.headers.authorization || '';
  const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
  if (!tokenMatch || tokenMatch[1].length > 8192) {
    return sendJson(response, 401, { error: 'Please sign in to use the vehicle assistant.' });
  }

  let isAuthenticated;
  try {
    isAuthenticated = await isValidFirebaseIdToken(tokenMatch[1]);
  } catch (error) {
    console.error('Firebase token verification failed:', error);
    return sendJson(response, 503, { error: 'Authentication verification is temporarily unavailable.' });
  }
  if (!isAuthenticated) {
    return sendJson(response, 401, { error: 'Your session is invalid or expired. Please sign in again.' });
  }

  let body = request.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return sendJson(response, 400, { error: 'Request body must be valid JSON.' });
    }
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return sendJson(response, 400, { error: 'Request body must be a JSON object.' });
  }
  if (JSON.stringify(body).length > 64000) {
    return sendJson(response, 413, { error: 'Chat request is too large.' });
  }

  const question = typeof body.question === 'string' ? body.question.trim() : '';
  const vehicle = body.vehicle;
  if (!question || question.length > 2000) {
    return sendJson(response, 400, { error: 'Enter a question of 1–2000 characters.' });
  }
  if (!vehicle || typeof vehicle !== 'object' || Array.isArray(vehicle)) {
    return sendJson(response, 400, { error: 'Select a vehicle before asking a question.' });
  }

  const vehicleDetails = {
    make: vehicle.make,
    model: vehicle.model,
    year: vehicle.year,
    currentMileage: vehicle.currentMileage,
    oilChangeInterval: vehicle.oilChangeInterval,
    tireRotationInterval: vehicle.tireRotationInterval,
  };
  const fuelLogs = normalizeLogs(
    body.fuelLogs,
    ['date', 'odometerReading', 'liters', 'cost'],
    8
  );
  const maintenanceLogs = normalizeLogs(
    body.maintenanceLogs,
    ['date', 'serviceType', 'odometerReading', 'cost'],
    8
  );
  const chatHistory = Array.isArray(body.chatHistory)
    ? body.chatHistory
      .filter((message) => (
        message
        && (message.role === 'user' || message.role === 'model')
        && typeof message.text === 'string'
      ))
      .slice(-6)
      .map((message) => ({
        role: message.role,
        parts: [{ text: message.text.slice(0, 4000) }],
      }))
    : [];

  const contextInstruction = `
You are a helpful Smart Vehicle Maintenance & Cost Assistant inside a web application.
Always respond strictly in clear, natural English.
Answer the user's question concisely and practically using their vehicle and log data below.

Selected Vehicle:
${JSON.stringify(vehicleDetails)}

Recent Fuel Logs (latest 8):
${JSON.stringify(fuelLogs)}

Recent Maintenance Logs (latest 8):
${JSON.stringify(maintenanceLogs)}
`.trim();

  const contents = [
    { role: 'user', parts: [{ text: contextInstruction }] },
    ...chatHistory,
    { role: 'user', parts: [{ text: question }] },
  ];

  try {
    const geminiResponse = await fetch(
      `${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents,
          generationConfig: { temperature: 0.4 },
        }),
      }
    );

    if (!geminiResponse.ok) {
      console.error(`Gemini chat request failed (${geminiResponse.status}).`);
      return sendJson(response, 502, { error: 'The AI assistant could not answer right now. Please try again.' });
    }

    const data = await geminiResponse.json();
    const reply = data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || '')
      .join('')
      .trim();

    return sendJson(
      response,
      200,
      { reply: reply || 'I could not generate a response right now. Please try again.' }
    );
  } catch (error) {
    console.error('Gemini chat service failed:', error);
    return sendJson(response, 502, { error: 'The AI assistant could not connect right now. Please try again.' });
  }
}
