import { textToSignLocal, type Lang, type SignResult } from "./phrases";

const API_URL = process.env.NEXT_PUBLIC_AI_API_URL?.replace(/\/$/, "");

/**
 * Ask the Python FastAPI AI service to translate text to a sign gloss
 * sequence. Falls back to the built-in local dictionary when the API
 * URL is not configured or the service is unreachable.
 */
export async function textToSign(text: string, lang: Lang): Promise<SignResult> {
  if (API_URL) {
    try {
      const res = await fetch(`${API_URL}/translate/text-to-sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, lang }),
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const data = await res.json();
        return {
          phraseId: data.phrase_id ?? null,
          gloss: data.gloss ?? [],
          fingerspelled: Boolean(data.fingerspelled),
          source: "ai-api",
        };
      }
    } catch {
      // fall through to local dictionary
    }
  }
  return textToSignLocal(text, lang);
}
