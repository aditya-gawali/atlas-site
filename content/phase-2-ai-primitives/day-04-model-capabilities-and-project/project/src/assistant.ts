import "dotenv/config";
import { GoogleGenAI, type Content, type GenerateContentResponse, type Part } from "@google/genai";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { MODELS, estimateCost, type ModelKey } from "./models.ts";

const MEDIA: Record<string, string> = {
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
};

export interface UsageRecord {
  model: ModelKey;
  inputTokens: number;
  outputTokens: number;
  cost: number | null;
}

export interface Reply {
  text: string;
  usage: UsageRecord;
}

const SYSTEM = `You are a helpful multimodal assistant.
Answer clearly and concisely. If you are unsure, say so instead of guessing.
When describing images, mention only what you can actually see.`;

export class Assistant {
  private client = new GoogleGenAI({}); // reads GEMINI_API_KEY
  private history: Content[] = [];
  private log: UsageRecord[] = [];
  private summaryText = "";
  model: ModelKey = "fast";

  setModel(key: ModelKey) { this.model = key; }

  /** Load an image file as an inline base64 part. */
  private imagePart(path: string): Part {
    const mimeType = MEDIA[extname(path).toLowerCase()];
    if (!mimeType) throw new Error(`Unsupported image type: ${extname(path)} (use png, jpg, webp)`);
    return { inlineData: { mimeType, data: readFileSync(path).toString("base64") } };
  }

  private record(r: GenerateContentResponse, model: ModelKey): UsageRecord {
    const inputTokens = r.usageMetadata?.promptTokenCount ?? 0;
    // Thinking tokens are billed as output, so count them too.
    const outputTokens = (r.usageMetadata?.candidatesTokenCount ?? 0) + (r.usageMetadata?.thoughtsTokenCount ?? 0);
    const u: UsageRecord = { model, inputTokens, outputTokens, cost: estimateCost(model, inputTokens, outputTokens) };
    this.log.push(u);
    return u;
  }

  private systemPrompt() {
    return this.summaryText
      ? `${SYSTEM}\n\nSummary of the earlier conversation:\n${this.summaryText}`
      : SYSTEM;
  }

  /** Ask a text question, optionally with an image. History is kept automatically. */
  async ask(text: string, imagePath?: string): Promise<Reply> {
    const parts: Part[] = [];
    if (imagePath) parts.push(this.imagePart(imagePath)); // image first, then the question
    parts.push({ text });
    this.history.push({ role: "user", parts });

    try {
      const r = await this.client.models.generateContent({
        model: MODELS[this.model].id,
        contents: this.history,
        config: { systemInstruction: this.systemPrompt(), maxOutputTokens: 2048 },
      });
      const reply = r.text;
      if (!reply) throw new Error(`No text returned (${r.candidates?.[0]?.finishReason})`);
      this.history.push({ role: "model", parts: [{ text: reply }] });
      return { text: reply, usage: this.record(r, this.model) };
    } catch (err) {
      this.history.pop(); // keep history valid if the call failed
      throw err;
    }
  }

  /** Plain-text transcript (images shown as [image]). */
  private transcript(): string {
    return this.history
      .map((m) => `${(m.role ?? "user").toUpperCase()}: ${(m.parts ?? []).map((p) => p.text ?? "[image]").join(" ")}`)
      .join("\n");
  }

  /** Summarize the whole conversation. With compact=true, replace history by the summary. */
  async summarize(compact = false): Promise<Reply> {
    if (this.history.length === 0) throw new Error("Nothing to summarize yet.");
    const r = await this.client.models.generateContent({
      model: MODELS.fast.id, // cheap model is enough for summaries
      contents: `Summarize in at most 150 words:\n\n${this.transcript()}`,
      config: {
        systemInstruction: "You summarize conversations. Keep names, numbers, decisions and open questions.",
        temperature: 0,
        maxOutputTokens: 1024,
      },
    });
    const text = r.text?.trim();
    if (!text) throw new Error("The model returned an empty summary; history was kept.");
    if (compact) { this.summaryText = text; this.history = []; }
    return { text, usage: this.record(r, "fast") };
  }

  reset() { this.history = []; this.summaryText = ""; }
  messageCount() { return this.history.length; }

  totals() {
    const sum = (f: (u: UsageRecord) => number) => this.log.reduce((s, u) => s + f(u), 0);
    const known = this.log.filter((u) => u.cost !== null);
    return {
      calls: this.log.length,
      inputTokens: sum((u) => u.inputTokens),
      outputTokens: sum((u) => u.outputTokens),
      cost: known.length ? known.reduce((s, u) => s + (u.cost ?? 0), 0) : null,
    };
  }
}
