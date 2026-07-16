# LaughLoop

LaughLoop is a Gemma-powered joke-writing copilot that writes for a specific room. The Day 1 vertical slice accepts a premise, generates exactly three structurally different jokes, and uses a separate blinded Gemma call to estimate how each candidate may fit an NYC tech meetup.

Audience-fit results are heuristics, not objective funniness scores or guarantees of laughter.

## Day 1 workflow

1. The browser sends a premise and the fixed `nyc-tech-meetup` preset ID to `POST /api/generate`.
2. The server supplies the full audience profile and asks `gemma-4-26b-a4b-it` for exactly three concise candidates using unique comedic mechanisms.
3. Zod validates the JSON, mechanism uniqueness, and near-duplicate content. Invalid model output receives one repair attempt and no more.
4. The browser displays the candidates immediately.
5. The browser sends those candidates to `POST /api/evaluate`.
6. The server assigns fresh opaque IDs, removes writer metadata, randomizes order, and makes a separate evaluator call.
7. Three audience perspectives vote on every anonymous candidate.
8. Application code calculates estimated audience fit, rank, panel disagreement, confidence, and aggregated risk. Gemma does not set the final score or rank.
9. If ranking fails, the candidate cards remain on screen and the user can retry only the blinded ranking.

The writer uses temperature `0.9` with a 2,400-token output cap. The evaluator uses temperature `0.2` with a 5,400-token cap. Both use minimal Gemma 4 thinking and a 45-second server request timeout.

## Architecture

```text
Browser premise form
  → POST /api/generate
  → server-only writer prompt + Gemma
  → Zod validation (one repair maximum)
  → three visible candidates
  → POST /api/evaluate
  → server-only opaque IDs + cryptographic shuffle
  → separate panel prompt + Gemma
  → Zod coverage validation (one repair maximum)
  → deterministic scoring and ranking
  → ranked results, risks, reasons, and uncertainty
```

Prompts are visible in `lib/server/prompts.ts`. Shared data contracts are in `lib/schemas.ts`. The blinding and aggregation logic is in `lib/server/blinding.ts` and `lib/server/scoring.ts`.

## Scoring heuristic

The server takes the median panel score for each observable property and applies this documented initial weighting:

- Audience fit: 30%
- Surprise: 20%
- Clarity: 15%
- Originality: 15%
- Voice alignment: 10%
- Timing: 10%

The 1–5 weighted value is normalized internally to 0–100. A six-point penalty is applied only for each risk level above the room's edge tolerance. Average panel score range determines disagreement; disagreement and aggregate risk determine confidence. This formula is a product heuristic to prioritize human testing, not a calibrated probability.

## Local setup

Requirements: Node.js 20 or newer and a Gemini API key with access to the hosted Gemma model.

```bash
cd laughloop
npm install
cp .env.example .env.local
```

Then add the real key to `.env.local`:

```text
GEMINI_API_KEY=your_key_here
GEMMA_MODEL=gemma-4-26b-a4b-it
```

Start the application:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification commands

```bash
npm run lint
npm test
npm run build
```

The test suite covers schemas, malformed-output repair, opaque-ID mapping, randomized evaluator presentation, complete panel coverage, and deterministic aggregation.

## API-key security

- `GEMINI_API_KEY` is read only by `lib/server/gemma.ts`.
- Model clients, prompts, model calls, blinding, shuffling, validation, and ranking live in server-only modules or route handlers.
- There is no `NEXT_PUBLIC_` secret variable.
- `.env.local` and all `.env*` files are ignored; only the empty `.env.example` is allowed into source control.
- API responses return safe error codes and messages, never provider errors or credentials.

## Development observability

In development, each completed writer or evaluator request emits one sanitized server log with only the request ID, stage, duration, success status, and safe error code. Premises, model output, provider traces, and credentials are never accepted by the logging helper or written to these logs. Request logs are disabled outside development.

## Day 1 scope

The rewrite request and human feedback schemas exist for compatibility with the full plan, but their interfaces are intentionally not included in Day 1. Authentication, storage, editable audiences, deployment, analytics, saved projects, mocks, and demo-mode responses are also out of scope for this vertical slice.
