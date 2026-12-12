// src/mentorship/chat/translate.js
// Free, on-device translation for the chat's Translate button. Nothing is sent to a paid service:
// - In the Android app: Google ML Kit (@capacitor-mlkit/translation). It downloads each language
//   model once (about 30 MB) and then translates offline.
// - On the website: the translator built into recent desktop Chrome (the Translator API).
// Anywhere else (Safari, Firefox, most phone browsers) there's no free translator, so the
// button isn't shown.
import { Capacitor } from "@capacitor/core";

const nativeReady = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("Translation");
const webReady = () => typeof self !== "undefined" && "Translator" in self;

/** Whether this device can translate at all. */
export const canTranslate = () => nativeReady() || webReady();

const webTranslators = new Map();

// Browsers' translators can stall (for example while a language downloads), so nothing waits forever.
const withTimeout = (promise, ms, message) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms))]);

/** Translates `text` from `from` to `to` (two-letter codes). Throws with a plain message if it can't. */
export async function translateText(text, from, to) {
  if (!from || !to || from === to) return text;
  if (nativeReady()) {
    const { Translation } = await import("@capacitor-mlkit/translation");
    // The first time, the app downloads the language model (about 30 MB).
    const { text: out } = await withTimeout(Translation.translate({ text, sourceLanguage: from, targetLanguage: to }), 120000, "Translation took too long. Check your connection and try again.");
    return out;
  }
  if (webReady()) {
    const key = `${from}>${to}`;
    if (!webTranslators.has(key)) {
      const options = { sourceLanguage: from, targetLanguage: to };
      const availability = await withTimeout(self.Translator.availability(options), 10000, "Your browser's translator isn't responding. Try again later.");
      if (availability === "unavailable") throw new Error("Your browser can't translate this language yet.");
      // The first time, the browser downloads the language; that can take a minute.
      webTranslators.set(key, withTimeout(self.Translator.create(options), 120000, "The language download is taking too long. Try again later."));
    }
    try {
      const translator = await webTranslators.get(key);
      return await withTimeout(translator.translate(text), 30000, "Translation took too long. Try again.");
    } catch (err) {
      webTranslators.delete(key);
      throw err;
    }
  }
  throw new Error("Translation isn't available on this device.");
}

/** The device's language as a two-letter code, if the chat supports it. */
export function deviceLanguage(supported) {
  const langs = typeof navigator !== "undefined" ? navigator.languages || [navigator.language] : [];
  for (const l of langs) {
    const code = String(l || "").slice(0, 2).toLowerCase();
    if (supported[code]) return code;
  }
  return "en";
}
