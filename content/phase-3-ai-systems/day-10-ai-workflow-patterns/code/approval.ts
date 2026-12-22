// Day 10 - Human-in-the-loop: nothing sensitive runs without an explicit "approve".
import { appendFileSync } from "node:fs";
import readline from "node:readline/promises";

export async function requestApproval(action: string, details: Record<string, unknown>): Promise<boolean> {
  console.log(`\n=== APPROVAL NEEDED: ${action} ===`);
  console.table(details); // show the FACTS from your system, not only the model's summary

  let approved = false;
  if (process.stdin.isTTY) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question('Type "approve" to proceed (anything else rejects): ');
    rl.close();
    approved = answer.trim().toLowerCase() === "approve";
  } else {
    console.log("No interactive terminal: rejected by default."); // fail closed
  }

  appendFileSync("approvals.log", JSON.stringify({ at: new Date().toISOString(), action, details, approved }) + "\n");
  return approved;
}

// In a real product the process does not sit waiting: save the pending action to a database,
// notify the approver, and resume the workflow when they answer (with an expiry).
