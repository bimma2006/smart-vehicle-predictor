import { sendToVoiceAgent, speakSinhala } from "./aiChatService";

const VOICE_AGENT_URL = "http://localhost:3000";

function isFaultQuery(text) {
  const lower = text.toLowerCase();
  return (
    lower.includes("fault") ||
    lower.includes("error") ||
    lower.includes("dtc") ||
    text.includes("දෝෂ") ||
    text.includes("වැරදි") ||
    text.includes("අවුල්")
  );
}

function isStatusQuery(text) {
  const lower = text.toLowerCase();
  return (
    text.includes("වාහනේ") ||
    text.includes("සර්විස්") ||
    text.includes("වියදම්") ||
    lower.includes("vehicle") ||
    lower.includes("maintenance") ||
    lower.includes("status")
  );
}

export async function runVehicleVoiceAgent({ prompt, vehicleContext, lang = "si-LK", autoSpeak = true }) {
  const cleanPrompt = String(prompt || "").trim();
  if (!cleanPrompt) return { reply: "", source: "empty" };

  let reply = "";
  let source = "vehicle-local";

  if (!vehicleContext?.hasVehicle && (isFaultQuery(cleanPrompt) || isStatusQuery(cleanPrompt))) {
    reply = "දැනට project එකේ කිසිම වාහනයක් select කරලා නැහැ. කරුණාකර වාහනයක් තෝරා නැවත අසන්න.";
  } else if (isFaultQuery(cleanPrompt)) {
    const count = vehicleContext.faultCount;
    if (count === 0) {
      reply = `${vehicleContext.vehicleName} සඳහා දැනට කිසිදු fault එකක් හෝ overdue දෝෂයක් වාර්තා වී නැහැ.`;
    } else {
      const list = vehicleContext.faults.slice(0, 5).join(", ");
      reply = `${vehicleContext.vehicleName} හි faults ${count} ක් තිබෙනවා: ${list}.`;
    }
  } else if (isStatusQuery(cleanPrompt)) {
    const kmText = vehicleContext.mileage != null ? `ධාවන දුර කි.මී. ${vehicleContext.mileage}. ` : "";
    reply = `${vehicleContext.vehicleName} — ${kmText}faults ${vehicleContext.faultCount} ක්, maintenance logs ${vehicleContext.maintenanceCount} ක්, සහ මුළු වියදම රු. ${vehicleContext.totalSpend}.`;
  } else {
    // Delegate general Q&A, Google Search, Maps, or YouTube commands with vehicle context
    source = "voice-agent";
    const enrichedMessage = vehicleContext?.hasVehicle
      ? `[Vehicle Context: ${JSON.stringify(vehicleContext)}] User: ${cleanPrompt}`
      : cleanPrompt;

    const data = await sendToVoiceAgent(enrichedMessage, lang);
    reply = data?.reply || "පිළිතුරක් ලබාගත නොහැකි වුණා.";
  }

  if (autoSpeak && reply) {
    try {
      await speakSinhala(reply);
    } catch {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const utter = new SpeechSynthesisUtterance(reply);
        utter.lang = lang;
        window.speechSynthesis.speak(utter);
      }
    }
  }

  return { reply, source };
}

export async function checkVoiceAgentHealth() {
  try {
    const res = await fetch(`${VOICE_AGENT_URL}/api/health`, {
      signal: AbortSignal.timeout ? AbortSignal.timeout(2000) : undefined,
    });
    return res.ok;
  } catch {
    return false;
  }
}
