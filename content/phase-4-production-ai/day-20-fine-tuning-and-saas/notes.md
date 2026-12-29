# Day 20 — Fine-Tuning and SaaS Integration

🎯 **Goal:** Know when to fine-tune, prepare and evaluate a small dataset, and turn your AI app into a multi-user paid service (in test mode).

## ⏱️ Today's time plan (5 h)

| Block | Time | What to do |
|-------|------|-----------|
| 📖 Learn | 2 h | Part A (50 min), Part B (70 min) |
| 💻 Code | 2 h | Validate and baseline the data; run `saas:test`; try Stripe test checkout |
| 📝 Project + revision | 1 h | Add `org_id` to the Project 2 data model; flashcards |

💡 LoRA training downloads several GB. Treat it as a walkthrough today and run it when you have time or a GPU.

---

## 🧠 The big picture in 30 seconds

**Fine-tuning** continues training a model on your examples so it behaves a certain way by default. **SaaS** (software as a service) means many customers share your app, each with their own login, data, plan and limits.

> 💡 **Analogy:** prompting is giving a new employee instructions, RAG is handing them the right file, fine-tuning is months of on-the-job training. SaaS is the office building: many companies, separate locked rooms, rent by plan.

---

# Part A — Fine-tuning

## A1. Fine-tuning versus prompting

A **prompt** changes what you *send*. **Fine-tuning** changes the model's **weights** (the numbers it learned).

| | Prompting | Fine-tuning |
|---|-----------|-------------|
| Change takes | Seconds | Data, training, evaluation |
| Cost | Longer prompts cost tokens on every call | Up-front effort, then hosting |
| Easy to debug | Yes | Harder |

Example: "Reply with JSON only" in a system prompt, versus 500 training examples that all reply with JSON.

**Why it matters:** most problems are solved by a better prompt, examples in the prompt or structured output.

![Prompting, RAG and fine-tuning compared](images/01-prompt-rag-finetune.svg)

*Figure 1 — Three levers.*

---

## A2. Fine-tuning versus RAG

**RAG** (retrieval-augmented generation) looks up documents and puts them in the prompt.

| Need | Use |
|------|-----|
| "What is *our* refund policy today?" | RAG |
| Show sources, respect who may see what | RAG |
| "Always answer in our support tone and format" | Fine-tuning |
| Both | Fine-tuned model **plus** RAG |

Fine-tuning is a poor way to store facts: the model can misremember, you cannot delete one fact easily, and every user of the model could get it.

**Why it matters:** never train one shared model on one customer's private data.

---

## A3. Supervised fine-tuning (SFT)

**SFT** shows the model pairs of input and the *exact* output you want. Training nudges the weights so that output becomes more likely.

- **Base model:** only continues text. **Instruct model:** already follows instructions. Start from an instruct model.
- **Epoch:** one pass over the data. **Learning rate:** how big each nudge is.
- **Overfitting:** memorising the training set and doing worse on new input. Watch the validation loss.

**Why it matters:** the model copies your examples, including their mistakes.

---

## A4. Training datasets

The common format is **JSONL**: one JSON object per line.

```json
{"messages":[{"role":"system","content":"Triage the message. Reply with JSON."},
             {"role":"user","content":"I was charged twice."},
             {"role":"assistant","content":"{\"category\":\"billing\",\"priority\":\"high\"}"}]}
```

(Shown wrapped here; in the file it is one line.)

Good data is:
- **Consistent:** the same kind of input gets the same kind of output.
- **Representative:** looks like real traffic, including messy and tricky cases.
- **Balanced:** not 90% one label.
- **Clean:** no secrets or personal data; you have the right to use it.
- **Split:** keep **held-out** examples (never trained on) for testing.

**Why it matters:** data quality decides the result far more than settings. See [`code/finetune/validate.ts`](code/finetune/validate.ts).

---

## A5. LoRA and QLoRA

Training every weight needs a lot of GPU memory. **LoRA** (Low-Rank Adaptation) freezes the model and trains two small matrices next to chosen layers.

![LoRA adds small trainable matrices](images/02-lora.svg)

*Figure 2 — Only A and B learn.*

- **r (rank):** how thin the small matrices are. Higher means more capacity and more memory.
- **lora_alpha:** scales how strongly the adapter applies.
- **Adapter:** the saved A and B. Small, and useless without the same base model.

**QLoRA** = LoRA on a base model loaded in **4-bit** (a compressed number format, see [Day 18](../Day-18-Deployment-and-Open-Source-Models/notes.md)), so bigger models fit on one GPU.

```python
trainer = SFTTrainer(model="Qwen/Qwen3-0.6B", train_dataset=data,
                     peft_config=LoraConfig(r=8, lora_alpha=16, target_modules="all-linear"))
```

**Why it matters:** it brings fine-tuning within reach of a single modest GPU.

---

## A6. When fine-tuning is useful

✅ Good fit: fixed output format, a house style, classification or extraction at high volume, making a small cheap model match a big one on a narrow task, shortening a very long prompt.

❌ Poor fit: fresh or private facts, few examples, a task that changes weekly, no way to measure success.

```mermaid
flowchart TD
  A[Quality not good enough] --> B{Missing facts?}
  B -- yes --> R[RAG]
  B -- no --> C{Tried a clear prompt with examples?}
  C -- no --> P[Improve the prompt]
  C -- yes --> D{Enough good examples and an eval set?}
  D -- no --> E[Collect data first]
  D -- yes --> F[Fine-tune and compare]
```

Hosted providers differ on which models can be fine-tuned and this changes often. Check their docs.

**Why it matters:** a fine-tuned model is something you must maintain and retrain.

---

## A7. Evaluation before and after

Without a **baseline** (the score before you changed anything) you cannot claim improvement.

1. Fix an evaluation set the model never trains on.
2. Score the base model, and a well-prompted hosted model.
3. Train.
4. Score again on the same set with the same code.
5. Also check what got **worse**: other tasks, safety, speed, cost.

| Metric here | Question |
|-------------|----------|
| Valid JSON | Can code read it? |
| Category accuracy | Right queue? |
| Priority accuracy | Right urgency? |

Use the methods from [Day 17](../Day-17-Evals/notes.md) for open-ended answers.

**Why it matters:** training loss going down does not mean your product got better.

---

# Part B — SaaS integration

## B1. Multi-tenant architecture

A **tenant** is one customer organisation. **Multi-tenant** means one running app serves many tenants.

| Model | Isolation | Cost and effort |
|-------|-----------|-----------------|
| Shared tables with `org_id` | By your query filters | Lowest, start here |
| Schema per tenant | Stronger | More migrations |
| Database per tenant | Strongest | Highest |

```text
orgs ─< memberships >─ users
orgs ─< documents, usage
```

**Why it matters:** this decision is expensive to change later.

---

## B2. User authentication

**Authentication** proves who someone is.

- Store a slow, salted **hash** of the password (here `scrypt`), never the password.
- After login create a random **session** token. Put it in a cookie with `HttpOnly` (scripts cannot read it), `SameSite=Lax` and `Secure` in production. Store only its hash.
- Give the same error for "wrong password" and "no such user".
- Rate limit login.

```ts
const token = randomBytes(32).toString("base64url");
```

For a real product prefer a maintained library or identity provider, which adds email verification, password reset and multi-factor login.

**Why it matters:** home-grown auth mistakes are a common way apps get broken into. Today's code is for understanding.

---

## B3. Authorization and role-based access

**Authorization** decides what a logged-in user may do. **RBAC** (role-based access control) gives permissions to roles, and roles to members.

| Action | owner | admin | member |
|--------|:-----:|:-----:|:------:|
| Ask questions, list documents | ✅ | ✅ | ✅ |
| Upload and delete documents | ✅ | ✅ | ❌ |
| Add members, manage billing | ✅ | ❌ | ❌ |

```ts
requireRole(session, "owner", "admin");
```

Check on the **server**. Hiding a button is not security. Agent tools need the same checks ([Day 19](../Day-19-MCP/notes.md)).

**Why it matters:** "logged in" must never mean "can do anything".

---

## B4. Subscription management

A **subscription** is a recurring payment for a **plan** (tier).

| Plan | Questions / month | Documents |
|------|------------------|-----------|
| free | 20 | 3 |
| pro | 500 | 100 |
| business | 5000 | 1000 |

(Example numbers. Set yours from your real model costs.)

A subscription has a **status** such as `trialing`, `active`, `past_due` or `canceled`. This app grants paid limits only for `active` and `trialing`. Let customers change and cancel in Stripe's hosted **customer portal**.

**Why it matters:** your database must follow the payment provider, or people get the wrong access.

---

## B5. Payment provider in test mode

**Stripe test mode** (sandbox) behaves like the real service without real money. Test keys start with `sk_test_`.

![Checkout and webhook flow](images/04-stripe-flow.svg)

*Figure 3 — Redirect out, webhook back.*

A **webhook** is Stripe calling your server when something happens. Anyone can send a POST to that URL, so:

```ts
event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
```

- Verify the **signature** using the **raw** body (parsing and re-serialising breaks it).
- Events may arrive **twice** or **out of order**: remember event ids, and fetch the current subscription.
- Never grant access because the browser reached the success page.
- Card numbers are typed on Stripe's page. Your app never sees or stores them.

**Why it matters:** this is where real money and access meet.

---

## B6. Usage limits

A **usage limit** (quota) caps what a plan includes over a period, to control your model bill.

```sql
UPDATE usage SET questions = questions + 1 WHERE org_id = ? AND questions < ?
```

Check and count in **one** statement, or two parallel requests both pass. Count **before** calling the model and refund if it fails. Return `402` when the limit is reached. Real products often meter **tokens** too, because questions differ in cost.

**Why it matters:** one heavy user can cost more than they pay.

---

## B7. Rate limiting

A **rate limit** caps how fast someone can call you. Quota is *per month*; rate limit is *per second or minute*.

**Token bucket:** a bucket holds up to 10 tokens and refills 10 per minute. Each request takes one. Empty bucket → `429 Too Many Requests`.

- Limit per user, and per IP for login.
- In-memory counters work for one server only. Several servers need a shared store such as Redis.

**Why it matters:** it stops loops, scraping and password guessing.

---

## B8. User-specific data isolation

![Request checks in a multi-tenant app](images/03-request-pipeline.svg)

*Figure 4 — Every request passes these gates.*

```ts
db.prepare("SELECT * FROM documents WHERE id = ? AND org_id = ?").get(id, session.orgId);
```

Filter **everywhere** tenant data appears: SQL, vector search (filter before ranking), chat history, agent memory, caches, file storage, logs and tool calls. The model must never choose the `org_id`. Return `404` for another tenant's record.

Project 2 keeps documents, chats and memories **globally**. That must change before a second user exists.

**Why it matters:** a cross-tenant leak is about the worst bug a SaaS can have.

---

## 📋 Cheat sheet

| Term | Meaning |
|------|---------|
| SFT | Train on input → desired output pairs |
| LoRA / QLoRA | Small trainable adapter / same with 4-bit base |
| Baseline / held-out set | Score before / data never trained on |
| Tenant / `org_id` | Customer organisation / its key |
| AuthN / AuthZ | Who you are / what you may do |
| Webhook | Provider calls your server |
| `401` / `403` / `402` / `429` | Not logged in / not allowed / over quota / too fast |

---

## ⚠️ Common mistakes & gotchas

1. Fine-tuning to teach facts.
2. Evaluating on training examples.
3. Personal data or secrets in training files.
4. Taking `org_id` or `price_id` from the browser.
5. Parsing the webhook body before verifying it.
6. Trusting the success redirect.
7. Forgetting the tenant filter in vector search or agent tools.
8. Live keys in development.

---

## 💻 Hands-on task

Prepare a fine-tuning dataset, explore LoRA, add authentication, and add plans with limits.

**Steps**
1. Set up from [`code/README.md`](code/README.md).
2. `npm run validate`. Break a line on purpose and run it again.
3. Add 10 examples of your own to `train.jsonl`.
4. `npm run baseline` then `npm run score`: this is the bar to beat.
5. Read [`code/lora/train_lora.py`](code/lora/train_lora.py) (Python); run it if your machine allows.
6. `npm run saas:test`, then read [`code/saas/server.ts`](code/saas/server.ts) against Figure 4.
7. Set up Stripe test mode and upgrade one organisation.

**Expected shape**

```text
✓ isolation and login
✓ roles
✓ usage limit { plan: 'free', used: 3, limit: 3 }
✓ rate limit
All checks passed.
```

**Stretch goals**
- ⭐ Add token-based usage metering.
- ⭐ Add a "remove member" route and prove their session stops working.
- ⭐ Move the auth code into your Next.js app with a maintained auth library.

---

## 🔗 Project connection

This is the business layer of the [final project](../Day-21-Production-AI-SaaS/notes.md). Start from [Project 2](../../Phase-3-AI-Systems/Day-14-Knowledge-Research-Agent/notes.md): add `org_id` to its tables, require a session in every API route, then add limits around the chat route. Skip fine-tuning there unless your evals show a gap that prompting and RAG cannot close.

---

## ✅ Revision checklist

- [ ] I can choose between prompting, RAG and fine-tuning for a problem.
- [ ] I can explain LoRA with a small sketch.
- [ ] I know why the baseline comes first.
- [ ] I can list every place a tenant filter is needed.
- [ ] I know why webhooks are verified and de-duplicated.
- [ ] I know the difference between a quota and a rate limit.

**🗣️ Explain it to a friend:** *"A customer paid. How does my app safely find out?"*

---

## 📚 Further reading

- Hu et al., *LoRA: Low-Rank Adaptation of Large Language Models*.
- Dettmers et al., *QLoRA: Efficient Finetuning of Quantized LLMs*.
- Hugging Face TRL (SFT Trainer) and PEFT documentation.
- Stripe documentation: Subscriptions, Webhooks, Testing.
- OWASP Cheat Sheets: Authentication, Authorization, Password Storage.
