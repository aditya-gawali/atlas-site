# Day 17 code — evaluate your RAG app

These scripts import the real `lib/` code of the [Day 14 project](../../../Phase-3-AI-Systems/Day-14-Knowledge-Research-Agent/project), load the Day 8 documents into a throwaway `eval.db`, and grade the answers. Your app and its `knowledge.db` are not changed.

## Setup

```bash
# 1. The app's own packages (needed because its code is imported)
cd ../../../Phase-3-AI-Systems/Day-14-Knowledge-Research-Agent/project && npm install

# 2. This folder
cd ../../../Phase-4-Production-AI/Day-17-Evals/code
npm install
cp .env.example .env     # add your GEMINI_API_KEY
```

## Run

| Command | What it does | API calls |
|---------|--------------|-----------|
| `npm run check` | Verifies every evidence phrase exists in the documents | None |
| `npm run retrieval` | Hit@1, Hit@3, Recall@3, MRR | Embeddings only |
| `npm run eval -- 5` | Smoke test on 5 cases | Few |
| `npm run eval` | All cases, every candidate model, plus judge | Roughly 250 or more |
| `npm run report` | Writes `report.md` | None |
| `npm run regression` | Compares with `baseline.json`, exit code 1 if worse | None |

⚠️ A full run can hit free-tier rate limits. Raise `EVAL_DELAY_MS` or run fewer cases. Check your limits in Google AI Studio.

## Notes

- Only `searchDocuments` is given to the model. The `research`, `rememberFact` and `deleteDocument` tools are left out so runs are comparable and harmless.
- The three sample files make only a handful of chunks, so Hit@5 would be close to 100% by chance. Watch Hit@1 and MRR.
- The judge can be wrong. Read at least 10 verdicts yourself before trusting the scores.
- `results/` and `report.md` are ignored by git. Commit `baseline.json` when you are happy with a run.
