import Anthropic from "@anthropic-ai/sdk";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { MODELS, estimateCost, type ModelKey } from "./models.ts";

type MediaType = "image/jpeg" | "image/png" | "image/gif" | "image/webp";
const MEDIA: Record<string, MediaType> = {
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".gif": "image/gif", ".webp": "image/webp",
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
  private client = new Anthropic();
  private history: Anthropic.MessageParam[] = [];
  private log: UsageRecord[] = [];
  private summaryText = "";
  model: ModelKey = "fast";

  setModel(key: ModelKey) { this.model = key; }

  /** Load an image file as a base64 content block. */
  private imageBlock(path: string): Anthropic.ImageBlockParam {
    const media = MEDIA[extname(path).toLowerCase()];
    if (!media) throw new Error(`Unsupported image type: ${extname(path)} (use png, jpg, gif, webp)`);
    const data = readFileSync(path).toString("base64");
    return { type: "image", source: { type: "base64", media_type: media, data } };
  }

  private record(r: Anthropic.Message): UsageRecord {
    const u: UsageRecord = {
      model: this.model,
      inputTokens: r.usage.input_tokens,
      outputTokens: r.usage.output_tokens,
      cost: estimateCost(this.model, r.usage.input_tokens, r.usage.output_tokens),
    };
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
    const content: Anthropic.ContentBlockParam[] = [];
    if (imagePath) content.push(this.imageBlock(imagePath)); // image first, then the question
    content.push({ type: "text", text });
    this.history.push({ role: "user", content });

    try {
      const r = await this.client.messages.create({
        model: MODELS[this.model].id,
        max_tokens: 1024,
        system: this.systemPrompt(),
        messages: this.history,
      });
      const b = r.content[0];
      const reply = b.type === "text" ? b.text : "";
      this.history.push({ role: "assistant", content: reply });
      return { text: reply, usage: this.record(r) };
    } catch (err) {
      this.history.pop(); // keep history valid if the call failed
      throw err;
    }
  }

  /** Plain-text transcript (images shown as [image]). */
  private transcript(): string {
    return this.history
      .map((m) => {
        const body = typeof m.content === "string"
          ? m.content
          : m.content.map((b) => (b.type === "text" ? b.text : `[${b.type}]`)).join(" ");
        return `${m.role.toUpperCase()}: ${body}`;
      })
      .join("\n");
  }

  /** Summarize the whole conversation. With compact=true, replace history by the summary. */
  async summarize(compact = false): Promise<Reply> {
    if (this.history.length === 0) throw new Error("Nothing to summarize yet.");
    const prev = this.model;
    this.model = "fast"; // cheap model is enough for summaries
    try {
      const r = await this.client.messages.create({
        model: MODELS.fast.id,
        max_tokens: 400,
        temperature: 0,
        system: "You summarize conversations. Keep names, numbers, decisions and open questions.",
        messages: [{ role: "user", content: `Summarize in at most 150 words:\n\n${this.transcript()}` }],
      });
      const b = r.content[0];
      const text = b.type === "text" ? b.text.trim() : "";
      if (compact) { this.summaryText = text; this.history = []; }
      return { text, usage: this.record(r) };
    } finally {
      this.model = prev;
    }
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
