import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { Assistant, type Reply } from "./assistant.ts";
import { MODELS, isModelKey, formatCost, estimateCost } from "./models.ts";

const bot = new Assistant();
const rl = createInterface({ input, output });

const HELP = `
Commands:
  <text>                        ask a question
  /image <path> <question>      analyze an image
  /model fast|balanced|smart    switch model
  /models                       list models
  /summarize                    summarize the conversation
  /compact                      replace history with its summary
  /usage                        total tokens and cost
  /reset                        clear conversation
  /help, /quit
`;

function show(r: Reply) {
  console.log(`\n${r.text}\n`);
  const u = r.usage;
  console.log(`[${u.model} | in ${u.inputTokens} + out ${u.outputTokens} tokens | ${formatCost(u.cost)}]\n`);
}

console.log("Multimodal AI Assistant. Type /help for commands.");
console.log(`Model: ${MODELS[bot.model].label}`);

while (true) {
  const line = (await rl.question("> ")).trim();
  if (!line) continue;

  try {
    if (line === "/quit") break;
    else if (line === "/help") console.log(HELP);
    else if (line === "/models") {
      for (const [k, m] of Object.entries(MODELS)) console.log(`${k.padEnd(9)} ${m.id.padEnd(20)} ${m.label}`);
    } else if (line.startsWith("/model ")) {
      const k = line.slice(7).trim();
      if (!isModelKey(k)) console.log("Use: fast | balanced | smart");
      else { bot.setModel(k); console.log(`Switched to ${MODELS[k].label}`); }
    } else if (line.startsWith("/image ")) {
      const [path, ...q] = line.slice(7).trim().split(/\s+/);
      show(await bot.ask(q.join(" ") || "Describe this image.", path));
    } else if (line === "/summarize") show(await bot.summarize(false));
    else if (line === "/compact") { show(await bot.summarize(true)); console.log("(history replaced by summary)"); }
    else if (line === "/usage") {
      const t = bot.totals();
      console.log(`calls: ${t.calls} | in: ${t.inputTokens} | out: ${t.outputTokens} | cost: ${formatCost(t.cost)}`);
    } else if (line === "/reset") { bot.reset(); console.log("Conversation cleared."); }
    else if (line.startsWith("/")) console.log("Unknown command. Type /help");
    else show(await bot.ask(line));
  } catch (e) {
    console.error("Error:", e instanceof Error ? e.message : e);
  }
}
rl.close();
void estimateCost; // exported helper kept available for your own experiments
