import Groq from "groq-sdk";
import type { ChatMessage } from "./types";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = "llama-3.3-70b-versatile";

async function withRetry<T>(fn: () => Promise<T>, retries = 3): Promise<T> {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err: any) {
      if (err?.status === 429 && i < retries - 1) {
        const delay = Math.pow(2, i + 1) * 1000;
        console.log(`Rate limited, retrying in ${delay}ms...`);
        await Bun.sleep(delay);
        continue;
      }
      throw err;
    }
  }
  throw new Error("Max retries exceeded");
}

export async function chatCompletion(messages: ChatMessage[]): Promise<string> {
  return withRetry(async () => {
    const res = await groq.chat.completions.create({
      model: MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 2048,
    });
    return res.choices[0]?.message?.content ?? "";
  });
}

export async function* streamChatCompletion(
  messages: ChatMessage[]
): AsyncGenerator<string> {
  const stream = await withRetry(async () => {
    return groq.chat.completions.create({
      model: MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 2048,
      stream: true,
    });
  });

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content;
    if (delta) yield delta;
  }
}
