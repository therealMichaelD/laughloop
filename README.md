# LaughLoop

> A Gemma-powered joke-writing copilot that writes for the room, not for a mythical universal audience.

LaughLoop helps a human turn one premise into material for a specific audience. It generates three structurally different comedic directions, uses a separate blinded panel call to estimate audience fit and disagreement, applies one human-selected punch-up, and records real reactions for later evaluation.

![LaughLoop demo: one premise, two rooms, a different winning joke for each, then one human-chosen punch-up](laughloop/docs/demo.gif)

[Open the public reviewed demo](https://laughloop-psi.vercel.app/) ·
[Watch the captioned demo video](https://laughloop-psi.vercel.app/laughloop-demo.webm)

## The winning insight

Humor is contextual: a line that works at an NYC tech meetup may miss at a family dinner. LaughLoop makes that difference visible by comparing the same premise across two rooms and showing how the winning mechanism, likely fit, and revision advice change.

![LaughLoop product comparison: one premise produces different winning directions for an NYC tech meetup and a family dinner](laughloop/public/product-screenshot.png)

It is built for the **Humor Understanding** track of the Build with Gemma: Humor Genome NYC hackathon. The contribution is not merely joke generation; audience context, uncertainty, human choice, and real feedback are part of the writing loop.

## What it does

1. The writer enters one premise and chooses one or two contextual audience profiles.
2. Gemma produces exactly three candidates with distinct comedic mechanisms.
3. A separate Gemma audience-panel call receives only opaque IDs in shuffled order, then explains likely fit, disagreement, and risks.
4. Deterministic application code ranks candidates by estimated audience fit.
5. The human compares rooms, chooses a punch-up operation, receives one constrained rewrite, and can edit it directly.
6. Anonymous browser-local feedback captures what happened and can be exported for evaluation.

Audience-fit estimates are product heuristics—not objective funniness scores, calibrated laughter probabilities, or guarantees.

## Gemma integration

The hosted model is [`gemma-4-26b-a4b-it`](https://ai.google.dev/gemma/docs/core/gemma_on_gemini_api), accessed only from server-side Next.js routes through `@google/genai`.

| Call | Purpose |
|---|---|
| Writer | Creates three structurally distinct, validated joke candidates. |
| Evaluator | Analyzes anonymized, randomized candidates through contextual audience viewpoints. |
| Rewriter | Applies one user-selected punch-up while preserving stated constraints. |

Zod validates every model response. A malformed structured response gets at most one repair attempt; the interface preserves the user's existing work when a request cannot complete.

## Architecture

![LaughLoop architecture: separate Gemma writer, audience-panel evaluator, and rewriter calls with human feedback](laughloop/public/architecture.svg)

Gemma handles generation, audience-conditioned reasoning, critique, and rewriting. Application code handles validation, blinding, ranking, privacy boundaries, storage, and aggregate analysis. The human remains the author and final judge.

## Quick start

Requirements: Node.js 20+ and, for live generation, a Gemini API key with hosted Gemma access.

```bash
git clone https://github.com/therealMichaelD/laughloop.git
cd laughloop/laughloop
npm install
cp .env.example .env.local
```

Configure `laughloop/.env.local`:

```text
GEMINI_API_KEY=your_key_here
GEMMA_MODEL=gemma-4-26b-a4b-it
DEMO_MODE=false
NEXT_PUBLIC_SITE_URL=http://localhost:3000
PUBLIC_RATE_LIMIT_MAX=24
PUBLIC_RATE_LIMIT_WINDOW_MS=600000
```

Then run:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The API key is server-only; never use a `NEXT_PUBLIC_` prefix or commit `.env.local`.

The reviewed offline replay demonstrates four fixed, human-approved two-room scenarios without an API key. Unique premises and custom audiences require live model access.

Public live model calls are guarded by a server-side fixed-window limit (24 model-backed requests per 10 minutes by default) and safe quota responses. The reviewed replay consumes no model quota and remains the guaranteed demonstration path.

## Verify the project

```bash
cd laughloop
npm run lint
npm test
npm run build
```

Maintainers with the ignored private study inputs can additionally run `npm run study:validate` and `npm run study:analyze`.

## Human evaluation

The `/study` route runs a blinded, local-first comparison. Both sides use the same Gemma model and premise; the fair generic baseline omits audience context, structural-diversity requirements, panel ranking, and revision context.

Protocol version `1.0` and all 18 stimulus pairs were explicitly approved and frozen on July 17, 2026. Ten participants completing six primary comparisons each reaches the 60-comparison target.

Current real-data checkpoint: **0 participants and 0 primary comparisons**. No win rate or human-effect claim is reported. The final results graphic refuses to render before 60 valid real primary comparisons exist.

Participants receive one return instruction: **reply to the invitation email with the exported JSON file attached**. The export itself contains no name, email, source label, prompt, model score, IP address, or browser fingerprint.

### Public/private study boundary

The repository publishes the source-free participant packet, protocol, schemas, analysis code, and aggregate-only status. It deliberately excludes the source manifest, source key, blinding secret, source-labeled review packet, stability inputs, raw participant exports, and optional comments. Production assignment fails closed unless the server-only `STUDY_KEY_JSON` value is configured.

## Evidence status

- Frozen corpus: 12 primary baseline trials, six predictor-validation trials, and six predeclared order-stability sets.
- Evaluator order stability: four of six sets kept the same top choice (66.7%); pairwise-order agreement was 72.2%. The movement is a documented limitation, not hidden.
- Human collection: 0 participants, 0 primary comparisons at the current checkpoint.
- Calibration: insufficient data; no calibration layer is loaded.
- Results: generated only from validated real exports, with sample size shown beside every claim.

See [`laughloop/docs/DAY_3_RESULTS.md`](laughloop/docs/DAY_3_RESULTS.md) for the generated aggregate-only report and [`laughloop/docs/HUMAN_EVALUATION_PROTOCOL.md`](laughloop/docs/HUMAN_EVALUATION_PROTOCOL.md) for the approved protocol.

## Documentation

- [`laughloop/README.md`](laughloop/README.md) — detailed behavior, settings, study commands, and limitations.
- [`PROJECT_BUILD_GUIDE.md`](PROJECT_BUILD_GUIDE.md) — product rationale, architecture, evaluation design, and hackathon plan.
- [`laughloop/docs/KAGGLE_SUBMISSION.md`](laughloop/docs/KAGGLE_SUBMISSION.md) — ready-to-paste writeup and submission checklist.
- [`laughloop/docs/VIDEO_SCRIPT.md`](laughloop/docs/VIDEO_SCRIPT.md) — timed two-minute demonstration script.
- [`laughloop/docs/STUDY_RECRUITMENT.md`](laughloop/docs/STUDY_RECRUITMENT.md) — participant invitation and collection procedure.
- [`laughloop/docs/SUBMISSION_LINKS.md`](laughloop/docs/SUBMISSION_LINKS.md) — machine-findable publication handoff values.

## Responsible use and limitations

- Audience profiles emphasize venue, relationship, familiarity, tone, and explicit boundaries—not demographic stereotypes.
- Gemma writes and evaluates in separate roles, but the panel remains a hypothesis generator rather than independent human ground truth.
- Human reactions remain the authority; feedback stays in the browser unless the user exports it.
- The planned convenience sample cannot support population-level claims about humor preference.
- The reviewed replay is intentionally fixed and disclosed; it is a reliability path, not a claim of live inference.

## Team

**Michael Dang** — product, engineering, model pipeline, evaluation, and submission.

## License

LaughLoop is available under the [MIT License](LICENSE).
