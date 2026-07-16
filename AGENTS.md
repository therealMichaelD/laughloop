# Repository Instructions for Coding Agents

## Project source of truth

Read [`PROJECT_BUILD_GUIDE.md`](./PROJECT_BUILD_GUIDE.md) before making material product, architecture, model, evaluation, or submission decisions. That document contains the complete hackathon requirements and project plan. Keep it updated when an implementation decision changes the plan.

## Objective

Build **LaughLoop**, a Gemma-powered joke-writing copilot that:

1. Accepts a premise and audience profile.
2. Generates exactly three structurally different joke candidates.
3. Evaluates anonymous randomized candidates through a separate audience-panel call.
4. Shows estimated audience fit, reasons, risks, and uncertainty.
5. Applies a human-selected punch-up operation.
6. Records human feedback for evaluation and calibration.

The recommended competition track is **Humor Understanding**. The project should be positioned as audience-conditioned humor understanding applied to human-led creation.

## Deadline and scope

The supplied competition brief lists **July 19, 2026** as the submission deadline. Verify the live Kaggle countdown before relying on that date or time.

Prioritize, in order:

1. Reliable end-to-end workflow
2. Clear Gemma integration
3. Compare-one-premise-across-two-audiences demo
4. Human evaluation data
5. Public repository, video, writeup, and demo reliability
6. Visual polish
7. Stretch features

Do not add authentication, payments, social features, a complex database, large-model fine-tuning, or critical-path audio analysis before every required deliverable is complete.

## Default technical direction

- Next.js and TypeScript for the application
- `@google/genai` for model access
- `gemma-4-26b-a4b-it` as the default hosted model
- Zod or equivalent validation for every model response
- Server-only model calls and API key handling
- Client-side storage and export for feedback unless persistent storage becomes necessary
- Cached, clearly identified golden outputs for demo fallback

Do not change the primary framework or model without documenting the reason in `PROJECT_BUILD_GUIDE.md`.

## Model pipeline requirements

Keep writer, evaluator, and rewriter as separate calls.

- Writer: exactly three candidates using distinct comedic mechanisms; no paraphrased duplicates.
- Evaluator: opaque IDs, randomized order, no hidden generation reasoning, multiple audience viewpoints, explicit disagreement and uncertainty.
- Rewriter: one user-selected operation, one primary rewrite, preserve required wording and voice.

Callbacks are allowed only when earlier context exists.

Do not present raw model scores as objective funniness or calibrated laughter probability. Use “estimated audience fit” unless human calibration supports a probabilistic interpretation.

## Data and validation

- Validate request inputs and model outputs.
- Retry malformed structured output at most once with a repair instruction.
- Preserve the user's work when a request fails.
- Never commit real API keys, private participant information, or unreviewed production logs.
- Use anonymous IDs for human testing.
- Keep prompts and schemas visible in the public repository for judge review.

## Responsible humor requirements

- Prefer contextual audience attributes over demographic stereotypes.
- Respect user-defined avoided topics and edge tolerance.
- Do not treat any audience as homogeneous.
- Show uncertainty and plausible disagreement.
- Avoid demeaning protected groups, targeted harassment, and harm encouragement.
- Preserve human authorship and editing control.

## Quality gates

Before calling a feature complete:

- Verify the happy path manually.
- Add proportional tests for deterministic logic and schemas.
- Test loading, empty, timeout, rate-limit, and invalid-model-output states.
- Confirm API keys remain server-side.
- Check that the feature strengthens the two-minute demo or a judging criterion.
- Update documentation when behavior or setup changes.

Before submission:

- Run a fresh-clone setup test.
- Verify the public demo in a signed-out browser.
- Verify the video is public and no more than two minutes.
- Verify the repository is public and contains explicit Gemma usage.
- Verify the Kaggle writeup is submitted rather than saved as a draft.

## Working style

- Preserve existing user changes.
- Prefer small, reviewable changes over broad speculative scaffolding.
- Do not silently weaken the project's central audience-conditioned thesis.
- When uncertain, choose the smallest implementation that makes the core loop reliable and demonstrable.
- Record important decisions in the guide instead of leaving them only in chat or code comments.
