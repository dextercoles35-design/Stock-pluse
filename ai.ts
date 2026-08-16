import OpenAI from "openai";
import type { AISummary } from "@/types";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `You are a concise financial analyst. Given recent news headlines for a stock ticker, provide exactly 3 bullet points summarizing why the stock moved today and market context. Maintain a neutral tone. Do not provide direct financial advice. Respond ONLY with a JSON array of exactly 3 strings, no markdown, no preamble.`;

const DISCLAIMER =
  "AI-generated summary for informational purposes only. Not financial advice. Verify with primary sources before making investment decisions.";

export async function generateSummary(
  symbol: string,
  headlines: string[]
): Promise<AISummary> {
  if (headlines.length === 0) {
    return {
      symbol,
      bullets: [
        "No significant news coverage was found for this ticker today.",
        "Price movement may reflect broader market or sector trends rather than company-specific events.",
        "Check back later as new coverage develops.",
      ],
      generatedAt: new Date().toISOString(),
      disclaimer: DISCLAIMER,
    };
  }

  const userPrompt = `Ticker: ${symbol}\n\nRecent headlines:\n${headlines
    .map((h, i) => `${i + 1}. ${h}`)
    .join("\n")}`;

  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.3,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
  });

  const raw = completion.choices[0]?.message?.content ?? "[]";
  const cleaned = raw.replace(/```json|```/g, "").trim();

  let bullets: string[];
  try {
    bullets = JSON.parse(cleaned);
  } catch {
    // Fallback: split on newlines if the model didn't return clean JSON.
    bullets = cleaned
      .split("\n")
      .map((l) => l.replace(/^[-•\d.]\s*/, "").trim())
      .filter(Boolean)
      .slice(0, 3);
  }

  while (bullets.length < 3) bullets.push("No further context available.");

  return {
    symbol,
    bullets: [bullets[0], bullets[1], bullets[2]],
    generatedAt: new Date().toISOString(),
    disclaimer: DISCLAIMER,
  };
}
