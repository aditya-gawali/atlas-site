// Check the dataset before spending time (or money) on training.
import { CATEGORIES, dataPath, parseLabel, readJsonl, type Example } from "./data.js";

const problems: string[] = [];
const seen = new Map<string, string>(); // user text -> where it appeared

for (const file of ["train.jsonl", "eval.jsonl"]) {
  let rows: Example[] = [];
  try {
    rows = readJsonl<Example>(dataPath(file));
  } catch (e) {
    problems.push(`${file}: a line is not valid JSON (${(e as Error).message})`);
    continue;
  }
  const counts = new Map<string, number>();

  rows.forEach((row, i) => {
    const at = `${file}:${i + 1}`;
    const roles = row.messages?.map((m) => m.role).join(",");
    if (roles !== "system,user,assistant") return void problems.push(`${at}: expected system,user,assistant`);
    const [, user, assistant] = row.messages;
    if (row.messages.some((m) => !m.content?.trim())) problems.push(`${at}: empty content`);

    const label = parseLabel(assistant.content);
    if (!label) problems.push(`${at}: assistant reply is not the required JSON`);
    else counts.set(label.category, (counts.get(label.category) ?? 0) + 1);

    // Duplicates, especially train/eval overlap, make the evaluation score meaningless.
    const key = user.content.toLowerCase().replace(/\W+/g, " ").trim();
    if (seen.has(key)) problems.push(`${at}: duplicate of ${seen.get(key)}`);
    seen.set(key, at);

    // Simple private-data check. Real projects need a proper review.
    if (/[\w.+-]+@[\w-]+\.\w+|\b(?:\d[ -]?){13,16}\b|sk_(live|test)_/.test(user.content)) problems.push(`${at}: looks like private data or a secret`);
  });

  console.log(`${file}: ${rows.length} examples`, Object.fromEntries(CATEGORIES.map((c) => [c, counts.get(c) ?? 0])));
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("Dataset looks OK.");
