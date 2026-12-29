# Day 20 code — fine-tuning data, LoRA walkthrough and a SaaS starter

Node 22+. Python 3.11+ only for the LoRA part.

```bash
npm install
cp .env.example .env
```

## Part A — fine-tuning

| File | Job |
|------|-----|
| `finetune/data/train.jsonl`, `eval.jsonl` | Support-ticket triage: 22 training and 8 held-out examples |
| `finetune/validate.ts` | Format, label, duplicate and private-data checks |
| `finetune/baseline-gemini.ts` | Prompting-only baseline (needs `GEMINI_API_KEY`) |
| `finetune/score.ts` | Scores every predictions file on the same examples |
| `lora/train_lora.py` | **Python** LoRA/QLoRA walkthrough |

```bash
npm run validate
npm run baseline
npm run score
```

LoRA (downloads the model and packages; several GB; slow without a GPU):

```bash
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r lora/requirements.txt
python lora/train_lora.py       # add --qlora on a supported GPU
npm run score
```

This dataset is far too small for a real model. It shows the workflow. No GPU? Run the script in a hosted notebook.

## Part B — SaaS

```bash
npm run saas:test     # auth, roles, isolation, limits (no keys needed)
npm run saas          # API on http://localhost:3000
```

Routes: `POST /register`, `/login`, `/logout`, `/members`, `/documents`, `/ask`, `/billing/checkout`, `/billing/portal`, `/webhooks/stripe`; `GET /documents`, `/usage`; `DELETE /documents/:id`.

### Stripe test mode

1. Create a Stripe account and stay in **test mode / sandbox**.
2. Create two products with monthly prices. Copy the `price_...` ids into `.env`.
3. Copy your **test** secret key into `.env`.
4. Configure the customer portal in the Dashboard.
5. With the Stripe CLI: `stripe login`, then
   `stripe listen --all-snapshot --forward-to localhost:3000/webhooks/stripe`
   Copy the printed `whsec_...` value into `.env` and restart. The flag needs a recent CLI (1.51+); otherwise check `stripe listen --help`.
6. Register, log in, call `POST /billing/checkout` with `{"plan":"pro"}` and open the URL.
7. Pay with Stripe's test card `4242 4242 4242 4242`, any future date and any CVC. Never use a real card.
8. `GET /usage` should now show `"plan":"pro"`.

## Move it into Project 2

- Call `register`, `login`, `getSession` from Next.js route handlers (`app/api/.../route.ts`) and set the cookie there.
- Add `org_id` to `documents`, `chats` and `memories` in `lib/db.ts`, and filter **every** query by it, including vector search and agent tools.
- For the webhook route read the raw body with `await req.arrayBuffer()`.

## Not included (before real users)

Password reset, email verification, multi-factor login, organisation switching UI, removing members, persistent rate limiting, HTTPS, backups.
