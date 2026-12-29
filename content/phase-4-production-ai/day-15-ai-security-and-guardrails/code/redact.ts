// Day 15 - A logger that removes secrets and personal data BEFORE anything is written.

const PATTERNS: [RegExp, string][] = [
  [/AIza[0-9A-Za-z_-]{30,}/g, "[GOOGLE_KEY]"],
  [/\b(sk|pk)-(lf-|proj-|ant-)?[A-Za-z0-9_-]{16,}/g, "[API_KEY]"],
  [/\bBearer\s+[A-Za-z0-9._~+\/-]{12,}=*/gi, "Bearer [TOKEN]"],
  [/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[EMAIL]"],
  [/\b\d(?:[ -]?\d){12,18}\b/g, "[CARD_OR_ACCOUNT]"],
];

const SECRET_FIELD = /pass(word)?|secret|api[_-]?key|authorization|cookie|^token$/i;

export function redactText(text: string): string {
  let out = text;
  // Exact values from the environment: works even for key formats no regex knows.
  for (const [name, value] of Object.entries(process.env)) {
    if (value && value.length >= 8 && /KEY|SECRET|TOKEN|PASSWORD/i.test(name)) out = out.replaceAll(value, `[${name}]`);
  }
  for (const [pattern, label] of PATTERNS) out = out.replace(pattern, label);
  return out;
}

export function redact(value: unknown): unknown {
  if (typeof value === "string") return redactText(value);
  if (value instanceof Error) return { name: value.name, message: redactText(value.message) }; // no stack or request body
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, SECRET_FIELD.test(k) ? "[HIDDEN]" : redact(v)]));
  }
  return value;
}

export function log(event: string, data: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ time: new Date().toISOString(), event, ...(redact(data) as object) }));
}
