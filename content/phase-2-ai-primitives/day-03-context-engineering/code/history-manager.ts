// Day 3 - Conversation-history manager: history + summarization + token limits.
import Anthropic from "@anthropic-ai/sdk";

export type Msg = { role: "user" | "assistant"; content: string };

export interface Options {
  system: string;
  model: string;
  summaryModel?: string;   // a cheap model is fine for summarizing
  maxInputTokens: number;  // budget for system + summary + history (NOT output)
  maxOutputTokens: number; // max_tokens for each reply
  keepRecent: number;      // how many latest messages to keep verbatim
}

/** Rough estimate: ~4 characters per token (+ small per-message overhead). */
export const estimateTokens = (text: string) => Math.ceil(text.length / 4);

export class HistoryManager {
  private messages: Msg[] = [];
  private summary = "";
  private client = new Anthropic();

  constructor(private o: Options) {}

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

    const r = await this.client.messages.create({
      model: this.o.summaryModel ?? this.o.model,
      max_tokens: 300,
      temperature: 0,
      system: "You compress conversations. Keep names, numbers, decisions, user preferences and open questions. Drop small talk.",
      messages: [{
        role: "user",
        content: `Previous summary:\n${this.summary || "(none)"}\n\nNew messages:\n${transcript}\n\nWrite an updated summary in at most 120 words.`,
      }],
    });
    const b = r.content[0];
    this.summary = b.type === "text" ? b.text.trim() : this.summary;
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

    const r = await this.client.messages.create({
      model: this.o.model,
      max_tokens: this.o.maxOutputTokens,
      system,
      messages: this.messages,
    });
    const b = r.content[0];
    const text = b.type === "text" ? b.text : "";
    this.messages.push({ role: "assistant", content: text });
    return { text, usage: r.usage, estimatedPromptTokens: this.usedTokens() };
  }

  getSummary() { return this.summary; }
  getMessages() { return [...this.messages]; }
}
