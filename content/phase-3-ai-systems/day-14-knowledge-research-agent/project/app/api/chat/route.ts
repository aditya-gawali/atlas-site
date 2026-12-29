// AI orchestrator: stream the agent's reply, require approval for deletion, save the conversation.
import { convertToModelMessages, createUIMessageStreamResponse, isStepCount, streamText, toUIMessageStream, type UIMessage } from "ai";
import { instructions, tools } from "@/lib/agent";
import { model } from "@/lib/ai";
import { loadChat, saveChat } from "@/lib/db";

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  return Response.json(loadChat(id));
}

export async function POST(req: Request) {
  const { messages, id }: { messages: UIMessage[]; id: string } = await req.json();

  const result = streamText({
    model,
    instructions: instructions(),
    messages: await convertToModelMessages(messages.slice(-20)), // short-term memory window
    tools,
    toolApproval: { deleteDocument: "user-approval" }, // human-in-the-loop
    stopWhen: isStepCount(8),
    onError: ({ error }) => console.error(error),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      originalMessages: messages,
      onEnd: ({ messages: all }) => { saveChat(id, all); },
    }),
  });
}
