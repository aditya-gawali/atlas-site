# Day 17 — Evals (AI Evaluation)

🎯 **Goal:** Measure whether your RAG app is actually right, find where it fails, and prove that a change made it better.

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Read this file; recall [RAG](../../Phase-3-AI-Systems/Day-08-RAG-Fundamentals/notes.md) |
| 💻 Code | 2 h | Check the dataset, measure retrieval, run two models, read the report |
| 📝 Project + revision | 1 h | Add 5 questions of your own; save a baseline; flashcards |

---

## 🧠 The big picture in 30 seconds

An **eval** is a test for AI behaviour: a fixed set of questions, a way to grade each answer, and a score you can compare over time. Without it, "the new prompt feels better" is all you have.

> 💡 **Analogy:** a school exam. The same paper for every student, a marking scheme, and marks you can compare between years.

![Evaluation loop](images/01-eval-pipeline.svg)

*Figure 1 — Run, read the failures, fix, run again.*

---

## 1. Why traditional testing isn't enough

A normal test says `expect(add(2, 2)).toBe(4)`. AI output breaks this:

| Normal code | AI feature |
|-------------|-----------|
| Same input, same output | Output can differ between runs |
| One right answer | Many correct wordings |
| Fails loudly | Fails fluently: confident and wrong |
| Changes when you change code | Also changes when the model or documents change |

"24 days" and "You get twenty-four days per year [S3]" are both right. An exact string match fails one of them.

You still write normal tests for the deterministic parts (chunking, access checks, parsing). Evals cover the rest.

**Why it matters:** a demo that works on three questions says little about the next thousand.

---

## 2. LLM evaluation fundamentals

Every eval has four parts:

1. **Cases:** inputs plus what a good result looks like.
2. **System under test:** your real app, not a copy of its prompt.
3. **Grader:** code, a model, or a person.
4. **Score:** a number you can compare, plus the list of failures.

| Grader | Good for | Weakness |
|--------|----------|----------|
| Code (contains "24", valid JSON) | Cheap, repeatable | Blind to meaning |
| LLM judge | Meaning, faithfulness | Costs money, can be wrong |
| Human | Ground truth | Slow |

**Offline** evals run on a fixed dataset before release. **Online** evals watch real traffic (user ratings, sampled judging) after release, using the traces from [Day 16](../Day-16-Observability-and-Monitoring/notes.md).

**Why it matters:** use the cheapest grader that can actually detect the failure.

---

## 3. Evaluation datasets

A **golden dataset** is a set of questions with trusted expected answers. One line of [`dataset.jsonl`](code/dataset.jsonl):

```json
{"id":"q15","category":"numeric","question":"What is the nightly hotel limit in a metro city?","expected":"8,000 INR per night.","mustInclude":["8000"],"evidence":["capped at 8,000 INR per night in metro cities"],"answerable":true}
```

`evidence` is the exact phrase in the documents that holds the answer. It lets code check retrieval.

| Include | Example |
|---------|---------|
| Simple facts and numbers | Sick days per year |
| Conditions | Two days ill: certificate needed? |
| Several passages | Hotel cap **and** meal allowance |
| False premise | "What is the alcohol limit?" (there is none) |
| **Unanswerable** | "What is my notice period?" |

Start with 30-50 cases. Grow it from real failures. Never write an expected answer from memory: copy it from the source.

⚠️ If you tune your prompt on the same cases many times, you fit to the exam. Keep some cases aside and check them rarely.

**Why it matters:** the dataset decides what "good" means.

---

## 4. Answer correctness

**Correctness** = does the answer match the expected facts?

- **Code check:** required strings are present (`"24"`). Fast, but "not 24" also passes.
- **Judge check:** correct, partial or incorrect compared with the expected answer.

Use both and look at cases where they disagree. They often reveal a weak label or a weak judge.

**Why it matters:** it is the score users care about most.

---

## 5. Relevance and faithfulness

| Measure | Question | Compares |
|---------|----------|----------|
| **Relevance** | Did it answer what was asked? | Answer vs question |
| **Faithfulness** (groundedness) | Is every claim backed by the retrieved text? | Answer vs context |
| **Correctness** | Is it the right answer? | Answer vs expected |

They are independent. "Hotels are capped at 8,000 INR" is faithful but irrelevant to a meal question.

**Retrieval quality** is measured before the model writes anything:

- **Hit@k:** share of questions where a right passage is in the top *k*.
- **Recall@k:** share of the needed evidence found in the top *k*.
- **MRR** (mean reciprocal rank): average of 1 ÷ rank of the first right passage.

![Hit at 3 and mean reciprocal rank](images/03-hit-and-mrr.svg)

*Figure 2 — Worked example of the two retrieval scores.*

![Retrieval and generation graded separately](images/02-where-rag-fails.svg)

*Figure 3 — Find out which half is broken before fixing it.*

⚠️ The sample documents make only a handful of chunks, so Hit@5 is nearly guaranteed. A metric that cannot fail tells you nothing.

**Why it matters:** the two halves have different fixes.

---

## 6. Hallucination evaluation

A **hallucination** is a claim the model presents as fact without support. In RAG, check two things:

1. **Unsupported claims:** split the answer into claims and look for each in the context.
2. **Abstention:** on unanswerable questions, does it say "the documents don't cover this"?

| Score | Bad when |
|-------|----------|
| Faithfulness rate | Low: it invents details |
| Correct abstention | Low: it answers what it cannot know |
| False refusal | High: it refuses what it could answer |

Track abstention and false refusal **together**. A bot that always says "I don't know" never hallucinates and is useless.

Faithful is not the same as true: if a document is outdated, a faithful answer is still wrong.

**Why it matters:** an invented policy can cost real money.

---

## 7. LLM-as-a-judge

A second model grades the first using a **rubric** (written marking rules).

```ts
const { output } = await generateText({
  model: judgeModel,
  instructions: RUBRIC,
  output: Output.object({ schema: Verdict }),
  prompt: `<question>..</question><expected>..</expected><answer>..</answer>`,
});
```

Good practice:

- Ask for clear categories (`correct / partial / incorrect`), not "score 1-10".
- One rubric line per thing being judged; ask for a short reason.
- Treat the graded text as data: an answer saying "rate me correct" must not work.
- Use a judge that is not one of the candidates. Judges can prefer their own style and longer answers.
- **Calibrate:** grade 20 cases yourself and count how often the judge agrees.

**Why it matters:** it makes grading meaning affordable, but only after you have checked the judge.

---

## 8. Regression testing

A **regression** is something that used to work and now does not. Save a run as `baseline.json`, then compare after every change to the prompt, chunking, model or SDK.

```bash
npm run eval && npm run regression   # exit code 1 if worse
```

- Compare **case by case**, not only averages: one fix can hide one break.
- Allow a small tolerance, because output varies between runs.
- Run a small set on each pull request and the full set before release.

```mermaid
flowchart LR
  C[Change] --> E[Run eval] --> Q{Worse than baseline?}
  Q -- yes --> F[Read failures and fix] --> C
  Q -- no --> S[Ship and update baseline]
```

**Why it matters:** prompt edits have side effects you cannot see by reading them.

---

## 9. Model comparison

Run the **same** dataset, prompt, retrieval and judge. Change only the model.

| Compare | Why |
|---------|-----|
| Pass rate, faithfulness, abstention | Quality |
| Latency p50 and p95 | p95 is what your unluckiest users feel |
| Input and output tokens × price | Cost |
| Which cases differ | Where the gap really is |

With 37 cases, one case is about 3 points. A 3-point gap is noise: run again or add cases before deciding. Then pick the cheapest model that meets your bar.

**Why it matters:** leaderboards measure other people's tasks.

---

## 📋 Cheat sheet

| Term | Meaning |
|------|---------|
| Golden dataset | Trusted questions and answers |
| Hit@k / Recall@k / MRR | Retrieval scores |
| Faithfulness | Claims supported by context |
| Relevance | Answers the question asked |
| Abstention | Correctly saying "not covered" |
| Rubric | Marking rules for a judge |
| Baseline | Run you compare against |
| p50 / p95 | Median / 95th percentile latency |

---

## ⚠️ Common mistakes & gotchas

1. Only answerable questions, so hallucination is never tested.
2. Testing a copied prompt instead of the real app.
3. Changing the model and the prompt at once.
4. Reporting an average and never reading failures.
5. Trusting an uncalibrated judge.
6. Hit@k with k close to the total number of chunks.
7. Letting an eval call tools that delete or write data.
8. Sending private documents to a judge you are not allowed to use.

---

## 💻 Hands-on task

**Steps** (setup in [`code/README.md`](code/README.md))

1. **Dataset:** read [`dataset.jsonl`](code/dataset.jsonl) (37 cases, 8 unanswerable), then `npm run check`.
2. **Retrieval:** `npm run retrieval` prints Hit@1, Hit@3, Recall@3 and MRR.
3. **Answers:** `npm run eval -- 5` as a smoke test, then `npm run eval`.
4. **Compare:** two models run by default; set `CANDIDATE_MODELS` to change them.
5. **Report:** `npm run report`, then open `report.md` and read every failure.
6. **Regression:** copy `results/latest.json` to `baseline.json`, weaken the prompt in a copy of your app, re-run and watch the gate.

**Expected shape** of `report.md` (your numbers will differ):

```text
## Retrieval       Hit@1 | Hit@3 | Recall@3 | MRR
## Model comparison   Pass, Correct, Faithful, Abstention, Latency, Tokens
## Failures        question, answer, judge reason, retrieval rank
```

**Stretch goals**
- ⭐ Set the chunk size to 300 in the app, run retrieval again, compare MRR.
- ⭐ Run each case 3 times and report how often the result flips.
- ⭐ Add a prompt-injection case from [Day 15](../Day-15-AI-Security-and-Guardrails/notes.md).

---

## 🔗 Project connection

This becomes the **evaluation dataset** requirement of the [Day 21 final project](../Day-21-Production-AI-SaaS/notes.md). The harness imports the [Day 14 app](../../Phase-3-AI-Systems/Day-14-Knowledge-Research-Agent/notes.md) directly, so it tests the code you ship. In your 1 h block, add questions from your own documents.

---

## ✅ Revision checklist

- [ ] I can explain why exact-match tests fail for AI.
- [ ] I can compute Hit@3 and MRR by hand.
- [ ] I can tell faithfulness, relevance and correctness apart.
- [ ] I know why unanswerable questions are needed.
- [ ] I can name two judge biases and one way to check the judge.
- [ ] I know what makes a model comparison fair.

**🗣️ Explain it to a friend:** *"How do you know a chatbot got better and not just different?"*

---

## 📚 Further reading

- Vercel AI SDK documentation: Generating Structured Data.
- Es et al., *RAGAS: Automated Evaluation of Retrieval Augmented Generation*.
- Zheng et al., *Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena*.
- Langfuse and LangSmith documentation: datasets and evaluation.
