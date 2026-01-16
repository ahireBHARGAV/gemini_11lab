
// Gemini API Call
function parseRetryDelaySeconds(errJson) {
  try {
    const details = errJson?.error?.details || [];
    const retry = details.find(d => d["@type"]?.includes("RetryInfo"));
    if (!retry?.retryDelay) return null;
    // "19s" -> 19
    return parseInt(retry.retryDelay.replace("s", ""), 10);
  } catch {
    return null;
  }
}

export async function callGeminiWithRotation(prompt, keys, startIndex = 0) {
  const cleanKeys = keys.map(k => k.trim()).filter(Boolean);
  if (!cleanKeys.length) throw new Error("No Gemini keys provided");

  let lastError = null;
  let bestRetrySeconds = null;

  for (let attempt = 0; attempt < cleanKeys.length; attempt++) {
    const idx = (startIndex + attempt) % cleanKeys.length;
    const key = cleanKeys[idx];

    console.log(`Attempting Gemini API with key index ${idx}...`);

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
          })
        }
      );

      const json = await res.json();

      if (!res.ok) {
        lastError = json;

        // Rotate key on these errors
        const status = json?.error?.status;
        const code = json?.error?.code;

        if (code === 429 || status === "RESOURCE_EXHAUSTED") {
          const retrySeconds = parseRetryDelaySeconds(json);
          if (retrySeconds != null) {
            bestRetrySeconds = bestRetrySeconds == null
              ? retrySeconds
              : Math.min(bestRetrySeconds, retrySeconds);
          }
          console.warn(`Key ${idx} rate-limited. Switching key...`);
          continue;
        }

        // 401/403 invalid key -> switch key
        if (code === 401 || code === 403) {
          console.warn(`Key ${idx} unauthorized. Switching key...`);
          continue;
        }

        // Other errors -> stop
        throw new Error(json?.error?.message || "Gemini error");
      }

      // ✅ Success
      const reply =
        json?.candidates?.[0]?.content?.parts?.[0]?.text ||
        "No response text";

      return { text: reply, usedIndex: idx };
    } catch (err) {
      console.error(`Gemini error with key ${idx}`, err);
      lastError = err;
    }
  }

  // ✅ If all keys failed due to rate limit, wait time hint
  if (bestRetrySeconds != null) {
    throw new Error(`All Gemini keys are rate-limited. Retry after ${bestRetrySeconds}s`);
  }

  throw new Error(
    lastError?.error?.message ||
    lastError?.message ||
    "All Gemini keys failed"
  );
}

// ElevenLabs TTS Call
export async function speakText(text, apiKey, voiceId) {
  if (!apiKey || !voiceId) {
    console.warn("ElevenLabs API Key or Voice ID missing.");
    return;
  }
  
  // Debug: Log key length (don't log full key for security)
  console.log(`ElevenLabs TTS called using Key: ${apiKey.substring(0, 4)}... (Length: ${apiKey.length})`);

  // Truncate text to avoid excessive usage/lengths
  const MAX_TTS_CHARS = 200;
  const safeText = text.length > MAX_TTS_CHARS
    ? text.slice(0, MAX_TTS_CHARS) + "..."
    : text;

  try {
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": apiKey.trim(),
        "Accept": "audio/mpeg"
      },
      body: JSON.stringify({
        text: safeText,
        model_id: "eleven_flash_v2_5",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      }),
    });

    if (!response.ok) {
        const errTitle = `ElevenLabs Error: ${response.status}`; 
        console.error(errTitle);
        throw new Error(errTitle); // Don't crash app, just log? Caller handles.
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.play();

  } catch (err) {
    console.error("TTS Failed:", err);
    // Silent fail or notify user? User said "do NOT block UI".
  }
}
