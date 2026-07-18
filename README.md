# LaughLoop

> A Gemma-powered joke-writing copilot that writes for the room, not for a mythical universal audience.

LaughLoop helps a human turn a premise into material for a specific audience. It generates three genuinely different comedic directions, uses a separate blinded panel call to estimate audience fit and uncertainty, applies one human-selected punch-up, and records real reactions for later evaluation.

![LaughLoop architecture: separate Gemma writer, audience-panel evaluator, and rewriter calls with human feedback](laughloop/public/architecture.svg)

## Why LaughLoop

Humor is contextual: a line that works at an NYC tech meetup may fail at a family dinner. Rather than presenting an objective "funniness" score, LaughLoop treats its output as an **estimated audience fit**—an explainable hypothesis a writer can test, edit, or reject.

The project is built for the **Humor Understanding** track of the Build with Gemma: Humor Genome NYC hackathon. Its contribution is not merely joke generation; it makes audience context, uncertainty, human choice, and real feedback part of the writing loop.

## What it does

1. The writer describes a premise and chooses a contextual audience profile.
2. Gemma produces exactly three candidates with distinct comedic mechanisms.
3. A separate Gemma audience-panel call receives only opaque IDs in shuffled order, then explains likely fit, disagreement, and risks.
4. Deterministic application code ranks candidates by estimated fit.
5. The human chooses a punch-up operation, receives one constrained rewrite, and can edit it directly.
6. Anonymous browser-local feedback captures what happened and can be exported for evaluation.

The app also supports comparing the same premise across two rooms, so the audience-conditioned thesis is visible in one interaction.

## Gemma integration

The hosted model is [`gemma-4-26b-a4b-it`](https://ai.google.dev/gemma/docs/core/gemma_on_gemini_api), accessed only from server-side Next.js routes through `@google/genai`.

| Call | Purpose |
|---|---|
| Writer | Creates three structurally distinct, validated joke candidates. |
| Evaluator | Analyzes anonymized, randomized candidates through contextual audience viewpoints. |
| Rewriter | Applies one user-selected punch-up while preserving stated constraints. |

Zod validates every model response. A malformed structured response gets at most one repair attempt; the UI preserves the user's existing work when a request cannot complete.

## Quick start

Requirements: Node.js 20+ and, for live generation, a Gemini API key with hosted Gemma access.

```bash
git clone https://github.com/therealMichaelD/laughloop.git
cd laughloop/laughloop
npm install
cp .env.example .env.local
```

Set the following in `laughloop/.env.local`:

```text
GEMINI_API_KEY=your_key_here
GEMMA_MODEL=gemma-4-26b-a4b-it
DEMO_MODE=false
```

Then run:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The API key is server-only; never use a `NEXT_PUBLIC_` prefix or commit `.env.local`.

An approved offline replay can demonstrate its fixed reviewed scenarios without an API key. Unique premises and custom audiences require live model access.

## Verify the project

```bash
cd laughloop
npm run lint
npm test
npm run build
```

Maintainers with the ignored private study inputs can additionally run
`npm run study:validate` and `npm run study:analyze`.

## Human evaluation

The `/study` route is a blinded local-first study workflow. It compares the production pipeline's audience-conditioned rank-1 candidate against a fair generic Gemma baseline generated from the same premise without audience context or the full pipeline's ranking and revision information.

All 18 stimulus pairs and protocol version `1.0` were explicitly approved on July 17, 2026. The public packet is source-free; the source manifest, source key, blinding secret, and labeled review packet remain outside version control. No human-study result is claimed until valid responses are collected; the final results graphic refuses to render before 60 real primary comparisons.

## Repository guide

- [`laughloop/README.md`](laughloop/README.md) — detailed app behavior, study commands, settings, safety, and limitations.
- [`PROJECT_BUILD_GUIDE.md`](PROJECT_BUILD_GUIDE.md) — product rationale, architecture, evaluation design, and hackathon plan.
- [`laughloop/docs/HUMAN_EVALUATION_PROTOCOL.md`](laughloop/docs/HUMAN_EVALUATION_PROTOCOL.md) — blinded-study protocol.
- The source-labeled stimulus review packet is intentionally maintained as an ignored private artifact.

## Responsible use and limitations

- Audience profiles emphasize venue, relationship, familiarity, tone, and explicit boundaries—not demographic stereotypes.
- Estimated audience fit is not a universal humor score, calibrated laughter probability, or guarantee.
- Gemma writes and evaluates in separate roles, but the panel remains a hypothesis generator rather than independent human ground truth.
- Human reactions remain the authority; feedback stays in the browser unless the user exports it.
- The planned study is a small convenience sample and cannot support population-level claims about humor preference.

## Project status

The working application, reviewed offline replay, and blinded-study infrastructure are in active development for the July 2026 hackathon submission. Public demo and video links will be added once published.
