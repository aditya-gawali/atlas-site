// Day 11 - Prompt templates and chains: prompt -> model -> parser.
import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { chatModel } from "./models.ts";

// A template is a prompt with named holes. Missing variables fail loudly.
const prompt = ChatPromptTemplate.fromMessages([
  ["system", "You are a teacher. Explain for a {level} in at most 60 words."],
  ["human", "{topic}"],
]);

// .pipe() joins steps; each step's output is the next step's input.
const chain = prompt.pipe(chatModel).pipe(new StringOutputParser());

console.log("--- what the model receives ---");
console.log((await prompt.invoke({ level: "beginner", topic: "embeddings" })).toChatMessages().map((m) => m.text));

console.log("\n--- invoke ---");
console.log(await chain.invoke({ level: "beginner", topic: "embeddings" }));

console.log("\n--- batch (two inputs at once) ---");
console.log(await chain.batch([{ level: "child", topic: "tokens" }, { level: "developer", topic: "tokens" }]));

console.log("\n--- stream ---");
for await (const piece of await chain.stream({ level: "beginner", topic: "RAG" })) process.stdout.write(piece);
console.log();
