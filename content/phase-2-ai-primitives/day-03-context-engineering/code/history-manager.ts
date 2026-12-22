// Day 3 - Conversation-history manager: history + summarization + token limits.
import { GoogleGenAI } from "@google/genai";

export type Msg = { role: "user" | "assistant"; content: string };

export interface Options {
  system: string;
  model: string;
  summaryModel?: string;   // a cheap model is fine for summarizing
  maxInputTokens: number;  // budget for system + summary + history (NOT output)
  maxOutputTokens: number; // maximum output tokens for each reply
  keepRecent: number;      // how many latest messages to keep verbatim
}

/** Rough estimate: ~4 characters per token (+ small per-message overhead). */
export const estimateTokens = (text: string) => Math.ceil(text.length / 4);

export class HistoryManager {
  private messages: Msg[] = [];
  private summary = "";
  private client = new GoogleGenAI({});
  private o: Options;

  constructor(o: Options) {
    this.o = o;
  }

  /** Tokens we would send right now (system + summary + messages). */
  usedTokens(): number {
    return (
      estimateTokens(this.o.system) +
      estimateTokens(this.summary) +
      this.messages.reduce((sum, m) => sum + estimateTokens(m.content) + 4, 0)
    );
  }

  /** Turn the oldest messages into a rolling summary. Returns false if nothing to compress. */
  private async compress(): Promise<boolean> {
    // Cut so that kept messages start with a "user" turn (API expects alternating roles).
    let cut = this.messages.length - this.o.keepRecent;
    while (cut < this.messages.length && this.messages[cut]?.role !== "user") cut++;
    if (cut <= 0) return false;

    const old = this.messages.slice(0, cut);
    const transcript = old.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n");

    const r = await this.client.models.generateContent({
      model: this.o.summaryModel ?? this.o.model,
      config: {
        maxOutputTokens: 300,
        temperature: 0,
        systemInstruction: "You compress conversations. Keep names, numbers, decisions, user preferences and open questions. Drop small talk.",
      },
      contents: `Previous summary:\n${this.summary || "(none)"}\n\nNew messages:\n${transcript}\n\nWrite an updated summary in at most 120 words.`,
    });
    const summary = r.text?.trim();
    if (!summary) throw new Error("Gemini returned an empty summary.");
    this.summary = summary;
    this.messages = this.messages.slice(cut);
    console.log(`  [summarized ${old.length} old messages -> ${estimateTokens(this.summary)} token summary]`);
    return true;
  }

  /** Send a user message and return the reply, staying within the token budget. */
  async chat(userText: string) {
    this.messages.push({ role: "user", content: userText });

    // Token-limit handling: summarize first, then hard-trim as a last resort.
    while (this.usedTokens() > this.o.maxInputTokens) {
      if (await this.compress()) continue;
      if (this.messages.length <= 1) break;      // never drop the newest user message
      this.messages.shift();                      // last resort: drop oldest
      while (this.messages[0]?.role === "assistant") this.messages.shift();
      console.log("  [hard-trimmed oldest message]");
    }

    const system = this.summary
      ? `${this.o.system}\n\nSummary of earlier conversation:\n${this.summary}`
      : this.o.system;

    const estimatedPromptTokens = this.usedTokens();
    const r = await this.client.models.generateContent({
      model: this.o.model,
      config: {
        maxOutputTokens: this.o.maxOutputTokens,
        systemInstruction: system,
      },
      contents: this.messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
    });
    const text = r.text;
    if (!text?.trim()) throw new Error("Gemini returned an empty response.");
    this.messages.push({ role: "assistant", content: text });
    return { text, usage: r.usageMetadata, estimatedPromptTokens };
  }

  getSummary() { return this.summary; }
  getMessages() { return [...this.messages]; }
}
