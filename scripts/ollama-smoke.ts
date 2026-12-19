import { executeLLM } from "../lib/ai/llm";

async function main() {
  if (!process.env.OLLAMA_API_KEY?.trim()) {
    throw new Error("OLLAMA_API_KEY is missing from .env.local or the server environment.");
  }

  const result = await executeLLM(
    [
      {
        role: "system",
        content: "Answer the user's question directly and concisely.",
      },
      {
        role: "user",
        content: "What is 2 + 2? Reply with the number.",
      },
    ],
    {
      temperature: 0,
      maxTokens: 80,
      timeoutMs: 90_000,
      allowExternal: true,
    }
  );

  if (!result.available || result.provider !== "ollama-cloud") {
    throw new Error(
      `Ollama Cloud request failed (provider=${result.provider ?? "none"}, model=${result.model ?? "none"}).`
    );
  }

  console.log(`provider: ${result.provider}`);
  console.log(`model: ${result.model}`);
  console.log(result.content);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
