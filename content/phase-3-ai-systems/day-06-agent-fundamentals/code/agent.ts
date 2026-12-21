// Day 6 - A basic agent loop from scratch: perceive -> reason -> act -> repeat, with guards.
import Anthropic from "@anthropic-ai/sdk";
import { executeTool, toolDefs } from "./tools.ts";

export type StopReason = "final_answer" | "max_iterations" | "repeated_call" | "token_budget" | "api_error";
export interface AgentResult { answer: string; stopReason: StopReason; iterations: number; tokensUsed: number }
export interface AgentOptions { maxIterations?: number; maxTotalTokens?: number; model?: string; verbose?: boolean }

const client = new Anthropic(); // reads ANTHROPIC_API_KEY (the SDK also retries transient API errors)

const SYSTEM = `You are a careful agent. Work step by step toward the user's goal using the tools.
Use list_files and read_file to find facts. Use calculator for ALL arithmetic.
Never repeat a tool call with identical arguments. When you have enough information, reply with the final answer and no tool call.`;

export async function runAgent(goal: string, opts: AgentOptions = {}): Promise<AgentResult> {
  const { maxIterations = 6, maxTotalTokens = 30_000, model = "claude-sonnet-5-5", verbose = true } = opts;
  const log = (...a: unknown[]) => verbose && console.log(...a);

  const messages: Anthropic.MessageParam[] = [{ role: "user", content: goal }]; // the agent's memory
  const callCounts = new Map<string, number>(); // for stuck-loop detection
  let tokensUsed = 0;

  for (let iteration = 1; iteration <= maxIterations; iteration++) {
    // ---- PERCEIVE + REASON: the model sees the goal, history and all tool results so far ----
    let res: Anthropic.Message;
    try {
      res = await client.messages.create({ model, max_tokens: 1024, system: SYSTEM, tools: toolDefs, messages });
    } catch (e) {
      return { answer: `API error: ${(e as Error).message}`, stopReason: "api_error", iterations: iteration, tokensUsed };
    }
    tokensUsed += res.usage.input_tokens + res.usage.output_tokens;
    messages.push({ role: "assistant", content: res.content });

    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n");
    log(`\n[iteration ${iteration}/${maxIterations}] stop_reason=${res.stop_reason} tokens so far=${tokensUsed}`);
    if (text && res.stop_reason === "tool_use") log(`  thought: ${text}`);

    // ---- STOP CONDITION 1: the model did not ask for a tool -> it believes it is done ----
    if (res.stop_reason !== "tool_use") return { answer: text, stopReason: "final_answer", iterations: iteration, tokensUsed };

    // ---- ACT: run every requested tool, then feed the observations back ----
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const block of res.content) {
      if (block.type !== "tool_use") continue;
      const key = `${block.name}:${JSON.stringify(block.input)}`;
      const count = (callCounts.get(key) ?? 0) + 1;
      callCounts.set(key, count);

      // STOP CONDITION 2: stuck in a loop (same call 3 times). Nudge on the 2nd.
      if (count >= 3) return { answer: `Stopped: repeated ${block.name} call`, stopReason: "repeated_call", iterations: iteration, tokensUsed };
      const out = count === 2
        ? { content: "You already made this exact call. Use a different approach or give your final answer.", is_error: true }
        : await executeTool(block.name, block.input);

      log(`  act: ${block.name}(${JSON.stringify(block.input)}) -> ${out.is_error ? "ERROR " : ""}${out.content.slice(0, 120)}`);
      results.push({ type: "tool_result", tool_use_id: block.id, content: out.content, is_error: out.is_error });
    }
    messages.push({ role: "user", content: results });

    // STOP CONDITION 3: token budget
    if (tokensUsed > maxTotalTokens) return { answer: "Stopped: token budget exceeded", stopReason: "token_budget", iterations: iteration, tokensUsed };
  }

  // STOP CONDITION 4: the loop ran out of iterations (the model never gave a final answer)
  return { answer: "Stopped: reached the maximum number of iterations", stopReason: "max_iterations", iterations: maxIterations, tokensUsed };
}
