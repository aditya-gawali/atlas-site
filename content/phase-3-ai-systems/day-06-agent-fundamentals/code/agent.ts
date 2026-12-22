// Day 6 - A basic agent loop from scratch: perceive -> reason -> act -> repeat, with guards.
import type { Content, GenerateContentResponse, Part } from "@google/genai";
import { createGoogleClient, MODEL } from "./gemini.ts";
import { executeTool, toolDefs } from "./tools.ts";

export type StopReason = "final_answer" | "max_iterations" | "repeated_call" | "token_budget" | "api_error";
export interface AgentResult { answer: string; stopReason: StopReason; iterations: number; tokensUsed: number }
export interface AgentOptions { maxIterations?: number; maxTotalTokens?: number; model?: string; verbose?: boolean }

const ai = createGoogleClient();

const SYSTEM = `You are a careful agent. Work step by step toward the user's goal using the tools.
Use list_files and read_file to find facts. Use calculator for ALL arithmetic.
Never repeat a tool call with identical arguments. When you have enough information, reply with the final answer and no tool call.`;

export async function runAgent(goal: string, opts: AgentOptions = {}): Promise<AgentResult> {
  const { maxIterations = 6, maxTotalTokens = 30_000, model = MODEL, verbose = true } = opts;
  const log = (...a: unknown[]) => verbose && console.log(...a);

  const contents: Content[] = [{ role: "user", parts: [{ text: goal }] }]; // the agent's memory
  const callCounts = new Map<string, number>(); // for stuck-loop detection
  let tokensUsed = 0;

  for (let iteration = 1; iteration <= maxIterations; iteration++) {
    // ---- PERCEIVE + REASON: the model sees the goal, history and all tool results so far ----
    let res: GenerateContentResponse;
    try {
      res = await ai.models.generateContent({
        model,
        contents,
        config: { systemInstruction: SYSTEM, tools: [{ functionDeclarations: toolDefs }], maxOutputTokens: 2048 },
      });
    } catch (e) {
      return { answer: `API error: ${(e as Error).message}`, stopReason: "api_error", iterations: iteration, tokensUsed };
    }
    tokensUsed += res.usageMetadata?.totalTokenCount ?? 0;
    const content = res.candidates?.[0]?.content;
    if (!content?.parts?.length) {
      return { answer: `Empty response (${res.candidates?.[0]?.finishReason})`, stopReason: "api_error", iterations: iteration, tokensUsed };
    }
    contents.push(content); // unchanged, so thought signatures are preserved

    const calls = res.functionCalls ?? [];
    const text = content.parts.flatMap((p) => (p.text && !p.thought ? [p.text] : [])).join("\n");
    log(`\n[iteration ${iteration}/${maxIterations}] tool calls=${calls.length} tokens so far=${tokensUsed}`);
    if (text && calls.length) log(`  thought: ${text}`);

    // ---- STOP CONDITION 1: the model did not ask for a tool -> it believes it is done ----
    if (calls.length === 0) return { answer: text, stopReason: "final_answer", iterations: iteration, tokensUsed };

    // ---- ACT: run every requested tool, then feed the observations back ----
    const results: Part[] = [];
    for (const call of calls) {
      const key = `${call.name}:${JSON.stringify(call.args)}`;
      const count = (callCounts.get(key) ?? 0) + 1;
      callCounts.set(key, count);

      // STOP CONDITION 2: stuck in a loop (same call 3 times). Nudge on the 2nd.
      if (count >= 3) return { answer: `Stopped: repeated ${call.name} call`, stopReason: "repeated_call", iterations: iteration, tokensUsed };
      const out = count === 2
        ? { content: "You already made this exact call. Use a different approach or give your final answer.", is_error: true }
        : await executeTool(call.name ?? "", call.args);

      log(`  act: ${call.name}(${JSON.stringify(call.args)}) -> ${out.is_error ? "ERROR " : ""}${out.content.slice(0, 120)}`);
      results.push({ functionResponse: { id: call.id, name: call.name, response: out.is_error ? { error: out.content } : { output: out.content } } });
    }
    contents.push({ role: "user", parts: results });

    // STOP CONDITION 3: token budget
    if (tokensUsed > maxTotalTokens) return { answer: "Stopped: token budget exceeded", stopReason: "token_budget", iterations: iteration, tokensUsed };
  }

  // STOP CONDITION 4: the loop ran out of iterations (the model never gave a final answer)
  return { answer: "Stopped: reached the maximum number of iterations", stopReason: "max_iterations", iterations: maxIterations, tokensUsed };
}
