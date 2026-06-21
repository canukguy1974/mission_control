export type AIProvider = "ollama" | "openrouter";

export interface AIConfig {
  provider: AIProvider;
  ollamaUrl: string;
  ollamaModel: string;
  openrouterApiKey: string;
  openrouterModel: string;
}

const DEFAULT_CONFIG: AIConfig = {
  provider: "ollama",
  ollamaUrl: "http://localhost:11434",
  ollamaModel: "qwen2.5:3b",
  openrouterApiKey: "",
  openrouterModel: "mistralai/mistral-7b-instruct",
};

// In-memory config (persisted via API later if needed)
let config: AIConfig = { ...DEFAULT_CONFIG };

export function getAIConfig(): AIConfig {
  return { ...config };
}

export function setAIConfig(updates: Partial<AIConfig>) {
  config = { ...config, ...updates };
}

export async function generateCompletion(prompt: string): Promise<string> {
  if (config.provider === "ollama") {
    return generateOllama(prompt);
  }
  return generateOpenRouter(prompt);
}

async function generateOllama(prompt: string): Promise<string> {
  const res = await fetch(`${config.ollamaUrl}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: config.ollamaModel,
      prompt,
      stream: false,
      options: { temperature: 0.3, num_predict: 512 },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ollama error: ${res.status} ${text}`);
  }

  const data = await res.json();
  return data.response?.trim() || "";
}

async function generateOpenRouter(prompt: string): Promise<string> {
  if (!config.openrouterApiKey) {
    throw new Error("OpenRouter API key not configured");
  }

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.openrouterApiKey}`,
    },
    body: JSON.stringify({
      model: config.openrouterModel,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      max_tokens: 512,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenRouter error: ${res.status} ${text}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || "";
}
