import { convertToModelMessages, createUIMessageStreamResponse, isStepCount, streamText, toUIMessageStream } from "ai";
import { INSTRUCTIONS, toolsFor } from "@/lib/agent";
import { model } from "@/lib/ai";
import { checkInput, redactStream } from "@/lib/guardrails";
import { applyClientMessage, loadChat, saveChat, textOf } from "@/lib/history";
import { fail, route } from "@/lib/http";
import { addTokens, reserveMessage } from "@/lib/limits";
import { log, record } from "@/lib/log";

export const GET = route("chat.history", (req, ctx) =>
  Response.json(loadChat(ctx.userId, new URL(req.url).searchParams.get("id") ?? "")));

export const POST = route("chat", async (req, ctx) => {
  const { id, message } = await req.json();
  if (typeof id !== "string" || id.length > 64 || !Array.isArray(message?.parts)) return fail(400, "Bad request");
  if (message.role === "user") {
    const check = checkInput(textOf(message));
    if (!check.ok) return fail(400, check.reason);
    if (check.flagged) log("warn", "suspicious input", { userId: ctx.userId });
  }
  const history = applyClientMessage(loadChat(ctx.userId, id), message);
  if (!history.length) return fail(400, "Unknown conversation");
  if (!reserveMessage(ctx.orgId, ctx.plan)) return fail(402, "Monthly message limit reached. Upgrade your plan.");
  saveChat(ctx.userId, id, history);

  const tools = toolsFor(ctx);
  const started = Date.now();
  const result = streamText({
    model,
    instructions: INSTRUCTIONS,
    messages: await convertToModelMessages(history.slice(-20), { tools }),
    tools,
    toolApproval: { deleteDocument: "user-approval" },
    stopWhen: isStepCount(6),
    maxRetries: 3,
    abortSignal: AbortSignal.timeout(90_000),
    onEnd: ({ usage, steps }) => {
      addTokens(ctx.orgId, usage.totalTokens ?? 0);
      record({ orgId: ctx.orgId, route: "llm", status: 200, ms: Date.now() - started, tokens: usage.totalTokens,
        detail: steps.flatMap((s) => s.toolCalls.map((c) => c.toolName)).join(",") });
    },
    onError: ({ error }) => record({ orgId: ctx.orgId, route: "llm", status: 502, ms: Date.now() - started, detail: String(error).slice(0, 200) }),
  });
  result.consumeStream(); // finish and save even if the browser disconnects

  const stream = toUIMessageStream({
    stream: result.stream,
    originalMessages: history,
    onEnd: ({ messages }) => { saveChat(ctx.userId, id, messages); },
    onError: () => "The model request failed. Please try again.",
  });
  return createUIMessageStreamResponse({ stream: stream.pipeThrough(redactStream()) });
});
