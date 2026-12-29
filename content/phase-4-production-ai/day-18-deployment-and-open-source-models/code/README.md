# Day 18 code — local models and Docker

## A. Run an open model locally

1. Install Ollama from ollama.com.
2. Download a model (several GB):

```bash
ollama pull qwen3.5:4b      # short on RAM? use qwen3.5:2b and set OLLAMA_MODEL
```

3. Run the scripts:

```bash
npm install
cp .env.example .env        # GEMINI_API_KEY is needed only for compare
npm run ask -- "What is quantization?"
ollama ps                   # GPU or CPU? what context size?
npm run compare             # writes comparison.md
npm run memory -- 8 4 8192  # memory estimate, no packages needed
```

## B. Connect it to the Day 14 app

Work in [`Day-14-Knowledge-Research-Agent/project`](../../../Phase-3-AI-Systems/Day-14-Knowledge-Research-Agent/project). Commit or copy it first so you can go back.

1. `npm install @ai-sdk/openai-compatible`
2. Replace `lib/ai.ts` with [`day14-changes/ai.ts`](day14-changes/ai.ts).
3. Add to the project's `.env`:

```bash
LLM_PROVIDER=ollama
OLLAMA_MODEL=qwen3.5:4b
```

4. `npm run dev` and ask about your documents. Remove `LLM_PROVIDER` to go back to Gemini.

⚠️ Embeddings still go to Google by default, so your document text still leaves your machine. To keep it local, run `ollama pull embeddinggemma`, set `EMBEDDING_PROVIDER=ollama` and `DB_PATH=knowledge-local.db`, then upload the documents again.

💡 Tool calling is harder for small models. If answers come without citations, the model probably did not call the search tool.

## C. Containerize the app

1. Copy these from `day14-changes/` into the project root: `Dockerfile`, `compose.yaml`, `.dockerignore`, `next.config.ts`. Do part B step 1 and 2 first.
2. Run `npm install` once so `package-lock.json` exists, and commit it.
3. Start with the hosted model:

```bash
docker compose up --build            # open http://localhost:3000
```

4. Or with Ollama in a second container (`LLM_PROVIDER=ollama` in `.env`):

```bash
docker compose --profile local up -d --build
docker compose --profile local exec ollama ollama pull qwen3.5:4b
```

To use the Ollama already on your computer (Docker Desktop), skip the profile and add to `.env`:
`DOCKER_OLLAMA_BASE_URL=http://host.docker.internal:11434/v1`

For local embeddings in Docker, also set `APP_DB_PATH=/data/knowledge-local.db`.

### Check your work

```bash
docker compose ps                       # status should become healthy
docker compose logs app
docker compose exec app ls -a /app      # there must be NO .env file
docker history --no-trunc <image-name>  # no key anywhere
```

`docker compose down` keeps your data. Adding `-v` deletes the volumes (documents, chats, models).

⚠️ Environment variables are visible to anyone who can run `docker inspect`. On a real server use the platform's secret manager.
