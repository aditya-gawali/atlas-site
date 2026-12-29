// Day 16 - Langfuse setup. Does nothing unless both Langfuse keys are set.
import "dotenv/config";
import { LangfuseSpanProcessor } from "@langfuse/otel";
import { LangfuseVercelAiSdkIntegration } from "@langfuse/vercel-ai-sdk";
import { NodeSDK } from "@opentelemetry/sdk-node";
import { registerTelemetry } from "ai";

export const langfuseEnabled = Boolean(process.env.LANGFUSE_PUBLIC_KEY && process.env.LANGFUSE_SECRET_KEY);
export const recordContent = process.env.RECORD_CONTENT === "true"; // off by default: privacy

let sdk: NodeSDK | undefined;
if (langfuseEnabled) {
  sdk = new NodeSDK({ spanProcessors: [new LangfuseSpanProcessor()] });
  sdk.start();
  registerTelemetry(new LangfuseVercelAiSdkIntegration());
}

// Spans are sent in batches: flush before a script exits or they can be lost.
export const shutdown = async () => { await sdk?.shutdown(); };
