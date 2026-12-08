# Phase 2 — AI Primitives (Days 1–4)

**Objective:** understand how LLMs work, how to communicate with them, and how to manage their context.

**Daily commitment:** 2 h concepts · 2 h hands-on coding · 1 h project work, revision and notes.

| Day | Topic | Notes | Flashcards | Code |
|-----|-------|-------|------------|------|
| 1 | LLM Fundamentals | [notes](Day-01-LLM-Fundamentals/notes.md) | [cards](Day-01-LLM-Fundamentals/flashcards.md) | [code](Day-01-LLM-Fundamentals/code/README.md) |
| 2 | Prompt Engineering | [notes](Day-02-Prompt-Engineering/notes.md) | [cards](Day-02-Prompt-Engineering/flashcards.md) | [code](Day-02-Prompt-Engineering/code/README.md) |
| 3 | Context Engineering | [notes](Day-03-Context-Engineering/notes.md) | [cards](Day-03-Context-Engineering/flashcards.md) | [code](Day-03-Context-Engineering/code/README.md) |
| 4 | Model Capabilities + Project 1 | [notes](Day-04-Model-Capabilities-and-Project/notes.md) | [cards](Day-04-Model-Capabilities-and-Project/flashcards.md) | [project](Day-04-Model-Capabilities-and-Project/project/README.md) |

## Project 1 — Multimodal AI Assistant

Text Q&A · image analysis · conversation summaries · history · model switching · token usage + cost.
Starter: [`Day-04-Model-Capabilities-and-Project/project`](Day-04-Model-Capabilities-and-Project/project/README.md)

## How each day folder is organised

```
Day-XX-Title/
  notes.md        main notes (with diagrams)
  flashcards.md   click-to-reveal flashcards + mini quiz
  images/         SVG diagrams
  code/           hands-on starter code
```

## Spaced-repetition schedule

Review each day's flashcards on **day +1, +3, +7**.

## Generating the next days

The project skill `day-notes` (in `.claude/skills/day-notes/`) already knows the plan context. Just paste the new day's topic, for example:

```
Day 5 — Embeddings and Vector Search
* ...bullets...
```
