import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { env } from "@/lib/env";

/**
 * Configurable LLM provider. "anthropic" uses the Claude API with structured JSON output;
 * "none" (or a missing key) disables LLM calls and callers fall back to rule-based text
 * that is labelled as such in the UI.
 */
export interface LlmProvider {
  id: string;
  model: string;
  generateJson<T>(args: { system: string; prompt: string; schema: z.ZodType<T>; maxTokens?: number }): Promise<T>;
}

export class LlmUnavailable extends Error {}

/** Structured outputs require `additionalProperties: false` on every object and no `$schema`. */
function toStrictJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const js = z.toJSONSchema(schema, { target: "draft-2020-12" }) as Record<string, unknown>;
  const walk = (n: unknown): unknown => {
    if (Array.isArray(n)) return n.map(walk);
    if (n && typeof n === "object") {
      const o: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(n)) if (k !== "$schema") o[k] = walk(v);
      if (o.type === "object") o.additionalProperties = false;
      return o;
    }
    return n;
  };
  return walk(js) as Record<string, unknown>;
}

let client: Anthropic | null = null;

function anthropicProvider(): LlmProvider {
  const e = env();
  client ??= new Anthropic({ apiKey: e.ANTHROPIC_API_KEY, maxRetries: 2, timeout: 120_000 });
  const model = e.LLM_MODEL;
  return {
    id: "anthropic",
    model,
    async generateJson<T>({ system, prompt, schema, maxTokens = 16000 }: { system: string; prompt: string; schema: z.ZodType<T>; maxTokens?: number }) {
      const res = await client!.beta.messages.create({
        model,
        max_tokens: maxTokens,
        // Server-side fallback: if the model declines for policy reasons, the API retries
        // on its default fallback model within the same call.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: e.LLM_EFFORT, format: { type: "json_schema", schema: toStrictJsonSchema(schema) } },
        system,
        messages: [{ role: "user", content: prompt }],
      });
      if (res.stop_reason === "refusal") throw new Error(`Model declined (${res.stop_details?.category ?? "unspecified"})`);
      if (res.stop_reason === "max_tokens") throw new Error("Model output truncated (max_tokens)");
      const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error("Model returned invalid JSON");
      }
      const v = schema.safeParse(parsed);
      if (!v.success) throw new Error("Model output failed schema validation: " + v.error.issues[0]?.message);
      return v.data;
    },
  };
}

export function llm(): LlmProvider | null {
  const e = env();
  if (e.LLM_PROVIDER === "none" || !e.ANTHROPIC_API_KEY) return null;
  return anthropicProvider();
}

export function llmStatus(): { enabled: boolean; provider: string; model: string | null; reason?: string } {
  const e = env();
  if (e.LLM_PROVIDER === "none") return { enabled: false, provider: "none", model: null, reason: "LLM_PROVIDER=none" };
  if (!e.ANTHROPIC_API_KEY) return { enabled: false, provider: "anthropic", model: e.LLM_MODEL, reason: "ANTHROPIC_API_KEY not set" };
  return { enabled: true, provider: "anthropic", model: e.LLM_MODEL };
}

export function describeLlmError(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) return "Invalid Anthropic API key";
  if (err instanceof Anthropic.RateLimitError) return "Anthropic rate limit reached";
  if (err instanceof Anthropic.BadRequestError) return `Bad request: ${err.message}`;
  if (err instanceof Anthropic.APIError) return `Anthropic API error ${err.status}: ${err.message}`;
  return (err as Error)?.message ?? String(err);
}
