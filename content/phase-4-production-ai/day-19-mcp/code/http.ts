// Remote-style (HTTP) server with bearer tokens. Bound to localhost only.
// Static tokens are for learning. Production: OAuth with an identity provider that issues short-lived tokens.
import "dotenv/config";
import { timingSafeEqual } from "node:crypto";
import { createServer as createHttpServer } from "node:http";
import { localhostHostValidation, localhostOriginValidation, toNodeHandler } from "@modelcontextprotocol/node";
import { createMcpHandler, OAuthError, OAuthErrorCode, requireBearerAuth, type AuthInfo } from "@modelcontextprotocol/server";
import { createServer } from "./createServer.js";
import { roleFromScopes } from "./permissions.js";

const port = Number(process.env.PORT ?? 3333);
const resource = new URL(`http://localhost:${port}/mcp`);

function secret(name: string) {
  const value = process.env[name];
  if (!value || value.length < 24 || value.startsWith("replace")) throw new Error(`Set a random ${name} in .env`);
  return value;
}
const accounts = [
  { token: secret("MCP_VIEWER_TOKEN"), clientId: "viewer-app", scopes: ["docs:read"] },
  { token: secret("MCP_EDITOR_TOKEN"), clientId: "editor-app", scopes: ["docs:read", "docs:write"] },
];
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

async function verifyAccessToken(token: string): Promise<AuthInfo> {
  const account = accounts.find((a) => same(a.token, token));
  if (!account) throw new OAuthError(OAuthErrorCode.InvalidToken, "Unknown token");
  // The SDK rejects tokens without an expiry.
  return { token, clientId: account.clientId, scopes: account.scopes, expiresAt: Math.floor(Date.now() / 1000) + 3600, resource };
}

const gate = requireBearerAuth({ verifier: { verifyAccessToken }, requiredScopes: ["docs:read"], expectedResource: resource });
const node = toNodeHandler(createMcpHandler(({ authInfo }) => createServer(roleFromScopes(authInfo?.scopes))));
const validHost = localhostHostValidation();
const validOrigin = localhostOriginValidation(); // blocks web pages calling your local server

createHttpServer(async (req, res) => {
  if (!validHost(req, res) || !validOrigin(req, res)) return;
  if (req.url !== "/mcp") return void res.writeHead(404).end();

  // The gate only reads headers, so a header-only Request is enough.
  const auth = await gate(new Request(resource, { headers: { authorization: req.headers.authorization ?? "" } }));
  if (auth instanceof Response) {
    res.writeHead(auth.status, Object.fromEntries(auth.headers));
    return void res.end(await auth.text());
  }
  Object.assign(req, { auth }); // the Node adapter forwards req.auth as authInfo
  await node(req, res);
}).listen(port, "127.0.0.1", () => console.error(`MCP over HTTP at ${resource}`));
