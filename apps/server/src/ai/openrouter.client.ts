// ============================================================
// OpenRouter API Client
// ============================================================
// Wrapper around the OpenRouter API (compatible with OpenAI format).
// Handles: API calls, retries, fallback models, token tracking,
// cost estimation, and interaction logging.
// ============================================================

import type {
  AIMessage,
  AIPromptType,
  AIResponse,
  AISettings,
  OpenRouterConfig,
  DEFAULT_AI_SETTINGS,
} from "@dnd/shared-types";

/**
 * OpenRouter API endpoint
 */
const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

/**
 * Approximate costs per 1M tokens for common models (USD).
 * Used for cost estimation — actual costs may vary.
 */
const MODEL_COSTS: Record<string, { input: number; output: number }> = {
  "anthropic/claude-sonnet-4": { input: 3.0, output: 15.0 },
  "anthropic/claude-haiku-4-5": { input: 0.8, output: 4.0 },
  "openai/gpt-4o": { input: 2.5, output: 10.0 },
  "openai/gpt-4o-mini": { input: 0.15, output: 0.6 },
  "meta-llama/llama-3.1-8b-instruct": { input: 0.055, output: 0.055 },
  "meta-llama/llama-3.1-70b-instruct": { input: 0.52, output: 0.75 },
  "google/gemini-2.0-flash-001": { input: 0.1, output: 0.4 },
};

/**
 * OpenRouter API response shape
 */
interface OpenRouterAPIResponse {
  id: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  model: string;
}

/**
 * OpenRouterClient — handles all AI API calls.
 *
 * Usage:
 * ```ts
 * const client = new OpenRouterClient({
 *   apiKey: user.openrouterKey,
 *   defaultModel: "anthropic/claude-sonnet-4",
 *   fallbackModel: "meta-llama/llama-3.1-8b-instruct",
 *   maxTokens: 512,
 *   temperature: 0.8,
 *   maxContextTokens: 8192,
 * });
 *
 * const response = await client.chat({
 *   messages: [...],
 *   promptType: "npc_dialogue",
 *   sessionId: "abc123",
 * });
 * ```
 */
export class OpenRouterClient {
  private config: OpenRouterConfig;
  private totalTokensUsed: number = 0;

  constructor(config: OpenRouterConfig) {
    this.config = config;
  }

  /**
   * Send a chat completion request to OpenRouter.
   * Falls back to fallbackModel if primary model fails.
   */
  async chat(params: {
    messages: AIMessage[];
    model?: string;
    temperature?: number;
    maxTokens?: number;
    sessionId?: string;
    campaignId?: string;
    promptType: AIPromptType;
  }): Promise<AIResponse> {
    const model = params.model || this.config.defaultModel;
    const temperature = params.temperature ?? this.config.temperature;
    const maxTokens = params.maxTokens ?? this.config.maxTokens;

    const startTime = Date.now();

    try {
      const response = await this.makeRequest(
        params.messages,
        model,
        temperature,
        maxTokens
      );

      const latencyMs = Date.now() - startTime;
      const cost = this.estimateCost(
        model,
        response.usage.prompt_tokens,
        response.usage.completion_tokens
      );

      this.totalTokensUsed +=
        response.usage.prompt_tokens + response.usage.completion_tokens;

      return {
        content: response.choices[0]?.message?.content || "",
        model: response.model || model,
        promptTokens: response.usage.prompt_tokens,
        completionTokens: response.usage.completion_tokens,
        totalTokens: response.usage.total_tokens,
        latencyMs,
        cost,
      };
    } catch (error) {
      // Try fallback model
      if (model !== this.config.fallbackModel) {
        console.warn(
          `Primary model ${model} failed, falling back to ${this.config.fallbackModel}:`,
          error
        );

        const fallbackResponse = await this.makeRequest(
          params.messages,
          this.config.fallbackModel,
          temperature,
          maxTokens
        );

        const latencyMs = Date.now() - startTime;
        const cost = this.estimateCost(
          this.config.fallbackModel,
          fallbackResponse.usage.prompt_tokens,
          fallbackResponse.usage.completion_tokens
        );

        this.totalTokensUsed +=
          fallbackResponse.usage.prompt_tokens +
          fallbackResponse.usage.completion_tokens;

        return {
          content: fallbackResponse.choices[0]?.message?.content || "",
          model: fallbackResponse.model || this.config.fallbackModel,
          promptTokens: fallbackResponse.usage.prompt_tokens,
          completionTokens: fallbackResponse.usage.completion_tokens,
          totalTokens: fallbackResponse.usage.total_tokens,
          latencyMs,
          cost,
        };
      }

      throw error;
    }
  }

  /**
   * Make the actual HTTP request to OpenRouter.
   */
  private async makeRequest(
    messages: AIMessage[],
    model: string,
    temperature: number,
    maxTokens: number
  ): Promise<OpenRouterAPIResponse> {
    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://dnd-multiplayer.app",
        "X-Title": "DnD Mobile Multiplayer",
      },
      body: JSON.stringify({
        model,
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        temperature,
        max_tokens: maxTokens,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `OpenRouter API error ${response.status}: ${errorBody}`
      );
    }

    return response.json() as Promise<OpenRouterAPIResponse>;
  }

  /**
   * Estimate cost based on model pricing.
   */
  private estimateCost(
    model: string,
    promptTokens: number,
    completionTokens: number
  ): number | null {
    const pricing = MODEL_COSTS[model];
    if (!pricing) return null;

    const inputCost = (promptTokens / 1_000_000) * pricing.input;
    const outputCost = (completionTokens / 1_000_000) * pricing.output;
    return Math.round((inputCost + outputCost) * 1_000_000) / 1_000_000; // 6 decimal places
  }

  /**
   * Get total tokens used by this client instance.
   */
  getTotalTokensUsed(): number {
    return this.totalTokensUsed;
  }

  /**
   * Reset token counter (e.g., at start of new session).
   */
  resetTokenCounter(): void {
    this.totalTokensUsed = 0;
  }

  /**
   * Update the API key (e.g., when user changes their key).
   */
  updateApiKey(newKey: string): void {
    this.config.apiKey = newKey;
  }

  /**
   * Update the default model.
   */
  updateModel(model: string): void {
    this.config.defaultModel = model;
  }
}

/**
 * Parse JSON from AI response content.
 * AI sometimes wraps JSON in markdown code blocks — this handles that.
 */
export function parseAIJsonResponse<T>(content: string): T {
  // Strip markdown code block wrappers if present
  let cleaned = content.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.slice(0, -3);
  }
  cleaned = cleaned.trim();

  return JSON.parse(cleaned) as T;
}

/**
 * Determine which model to use based on prompt type and settings.
 * Routine tasks use cheap models, important tasks use the primary model.
 */
export function selectModelForPromptType(
  promptType: AIPromptType,
  settings: AISettings
): string {
  if (!settings.useCheapModelForRoutine) {
    return settings.model;
  }

  // Use cheap model for routine, less creative tasks
  const routineTypes: AIPromptType[] = [
    "item_description",
    "npc_memory_summary",
  ];

  if (routineTypes.includes(promptType)) {
    return settings.cheapModel;
  }

  return settings.model;
}

/**
 * Determine appropriate temperature based on prompt type.
 */
export function selectTemperatureForPromptType(
  promptType: AIPromptType
): number {
  switch (promptType) {
    case "npc_dialogue":
      return 0.85; // creative, personality-driven
    case "narration":
      return 0.8; // creative but consistent
    case "encounter_gen":
      return 0.75; // varied but balanced
    case "item_description":
      return 0.7; // descriptive but grounded
    case "npc_combat":
      return 0.3; // tactical, logical
    case "player_autopilot":
      return 0.3; // conservative, predictable
    case "session_summary":
      return 0.5; // balanced
    case "npc_memory_summary":
      return 0.3; // factual
    default:
      return 0.7;
  }
}
