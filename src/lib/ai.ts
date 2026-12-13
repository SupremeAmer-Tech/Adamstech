import "server-only";
import type { ModelMessage } from "@/domain/chat";
import { serverEnv } from "@/lib/server-env";

function readReply(json: unknown): string | null {
  if (typeof json !== "object" || json === null) return null;
  const choices = (json as Record<string, unknown>).choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;
  const first: unknown = choices[0];
  if (typeof first !== "object" || first === null) return null;
  const message = (first as Record<string, unknown>).message;
  if (typeof message !== "object" || message === null) return null;
  const content = (message as Record<string, unknown>).content;
  if (typeof content !== "string") return null;
  const text = content.trim();
  return text === "" ? null : text;
}

/**
 * Asks an OpenAI-compatible chat endpoint for one reply.
 * Returns null when the key is missing, the call fails or times out, or the reply is empty.
 */
export async function askAssistant(input: {
  systemPrompt: string;
  messages: readonly ModelMessage[];
}): Promise<string | null> {
  if (!serverEnv.aiApiKey) return null;
  try {
    const response = await fetch(serverEnv.aiApiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${serverEnv.aiApiKey}`,
      },
      body: JSON.stringify({
        model: serverEnv.aiModel,
        temperature: 0.3,
        max_tokens: 300,
        messages: [{ role: "system", content: input.systemPrompt }, ...input.messages],
      }),
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
    if (!response.ok) {
      console.error("AI request failed with status", response.status);
      return null;
    }
    return readReply(await response.json());
  } catch (error) {
    console.error("AI request failed", error);
    return null;
  }
}
