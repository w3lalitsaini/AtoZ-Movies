import Groq from "groq-sdk";

export async function getGroqCompletion(
  prompt: string,
  systemPrompt: string = "You are a helpful assistant."
) {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured");
  }

  const groq = new Groq({ apiKey });
  const chatCompletion = await groq.chat.completions.create({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: prompt },
    ],
    model: "llama-3.3-70b-versatile",
    temperature: 0.7,
    max_tokens: 2048,
  });

  return chatCompletion.choices[0]?.message?.content || "";
}
