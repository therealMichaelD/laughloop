# LaughLoop

LaughLoop is a Gemma-powered joke-writing copilot that helps a human write for a particular room. It creates exactly three structurally different directions, ranks anonymous shuffled candidates with a separate audience-panel call, applies one targeted rewrite, and records the real reaction for later calibration.

Audience-fit results are product heuristics. They are not objective funniness scores, calibrated laughter probabilities, or guarantees about every person in an audience.

![LaughLoop product comparison showing different winning jokes for an NYC tech meetup and a family dinner](public/product-screenshot.png)

[Open the public reviewed demo](https://laughloop-psi.vercel.app/) ·
[Watch the captioned demo video](https://laughloop-psi.vercel.app/laughloop-demo.webm)

![LaughLoop architecture showing separate Gemma calls, deterministic blinding and ranking, human editing, and anonymous study analysis](public/architecture.svg)

## Day 3 evidence system

LaughLoop now includes a dedicated blinded human-study workflow at `/study`. It compares the production pipeline’s deterministic rank-1 audience-conditioned candidate with a fair generic candidate from the same Gemma model. The generic baseline receives the same premise and comparable writer settings, but no audience context, mechanism-diversity requirement, panel score, revision advice, or competing candidate.

The frozen corpus contains 12 primary baseline trials across 12 premises and all four audience presets, plus six predictor-validation trials and six predeclared order-stability candidate sets. The owner explicitly approved all 18 pairs for participant testing on July 17, 2026. The published participant packet is blinded and source-free. The completed frozen order experiment kept the same top choice in four of six sets (66.7%) and produced 72.2% pairwise-order agreement.

Human-evaluation protocol version `1.0` also received explicit owner approval on July 17, 2026. The production and synthetic participant flows passed a clean browser check the same day. The export-return decision is frozen: participants reply to their invitation email with the exported JSON attached. Collection can begin as soon as the public study URL is inserted into the invitation.

Current real-data status: **0 participants, 0 primary comparisons, study not started**. No result or win-rate claim is made. The final `public/results.svg` generator refuses to run before 60 valid real primary comparisons exist.

The protocol is in [`docs/HUMAN_EVALUATION_PROTOCOL.md`](docs/HUMAN_EVALUATION_PROTOCOL.md), aggregate-only status is generated into [`docs/DAY_3_RESULTS.md`](docs/DAY_3_RESULTS.md), and the source-labeled review packet remains an ignored private maintainer artifact.

### Blinding, assignment, and local data

- A server-only loader validates the public packet and private source key.
- The participant client receives only premise, contextual audience fields, joke text, and random-looking opaque candidate IDs.
- Source, comparison kind, mechanism, rank, score, model metadata, and explanations never enter participant-facing data.
- A private keyed projection creates opaque IDs and the packet's frozen candidate order, so public generation code cannot reconstruct the source mapping.
- Deterministic assignment selects six primary and two predictor trials, balances audience coverage, and independently flips left/right orientation for each participant.
- Partial answers, completed answers, and assignment survive refresh in versioned `localStorage`.
- Anonymous exports include exact shown orientation and ratings but no source labels, prompts, scores, names, emails, IP addresses, or browser fingerprint.
- Participants return an export in exactly one way: reply to the invitation email with the exported JSON file attached. The organizer must detach the file without adding the sender's identity to its filename or study data.
- Development-only `/study?preview=1` is visibly synthetic; preview exports are marked `synthetic_preview` and the analyzer excludes them.
- Returned raw exports belong in `data/study/raw/`, which is Git-ignored. Optional comments never enter logs or aggregate artifacts.

### Study commands

```bash
npm run study:generate   # create stimuli; add -- --replace-drafts to replace unapproved drafts
npm run study:replace -- --trial=trial-07  # regenerate only explicitly rejected drafts
npm run study:review     # regenerate the human review packet and automatic flags
npm run study:validate   # validate manifest, public packet, source key, stability data, and aggregates
npm run study:publish    # refuses until the manifest and every trial have human approval
npm run study:analyze    # validate, deduplicate, and aggregate ignored raw exports
npm run study:stability  # checkpointed live permutation experiment; approval required
npm run study:graphic    # final graphic; refuses below 60 real primary comparisons
```

For layout QA only, `npm run study:graphic -- --preview` creates an unmistakably watermarked, Git-ignored synthetic preview. It is not a study result and should not be submitted.

The canonical manifest, source key, keyed-blinding secret, source-labeled review packet, frozen stability plan, and stability checkpoint are intentionally Git-ignored. Maintainers keep them locally. A production deployment of `/study` must set server-only `STUDY_KEY_JSON` to a minified copy of the private `data/study/study-key.json`; never expose it through a `NEXT_PUBLIC_` variable. The public app still lints, tests, and builds without the private key, while assignment requests fail closed until the server is configured.

## Day 2 workflow

1. Enter a premise and choose one of four audience presets or build a custom contextual audience.
2. `POST /api/generate` resolves the audience on the server and asks `gemma-4-26b-a4b-it` for exactly three structurally distinct candidates.
3. Zod validates the response, unique mechanisms, and near-duplicate protection. Malformed model output gets one repair attempt.
4. `POST /api/evaluate` assigns fresh opaque IDs, shuffles candidate order, and asks a separate Gemma panel to analyze the room.
5. Deterministic application code calculates estimated fit, rank, disagreement, the displayed panel-agreement label, and risk from three contextual panel viewpoints.
6. The human can keep the same premise, choose another audience, and generate a completely independent Room B run.
7. The human selects any ranked candidate and one punch-up operation. `POST /api/rewrite` returns exactly one validated rewrite.
8. The original and rewrite remain side by side. The human can edit and copy the rewrite without replacing the original.
9. A real reaction can be saved anonymously in the browser and exported as versioned JSON.

Generation, evaluation, and rewriting remain separate Gemma calls. If ranking fails, candidates stay visible. If rewriting fails, the original and previous successful rewrite remain intact.

## Audiences and room comparison

The four checked-in presets are:

- NYC tech meetup — topic-savvy strangers, dry/clever tone, light edge.
- Family dinner — mixed familiarity, warm/accessible tone, clean boundaries.
- College open mic — energetic, absurd, conversational, medium edge.
- Corporate all-hands — concise, inclusive, low-reputational-risk material.

Presets are validated at module load. Custom audiences expose venue, relationship, topic familiarity, optional locale and age context, tone, energy, edge tolerance, avoided topics, and notes. Comma-separated fields are trimmed and deduplicated before Zod validation. All three endpoints use the same `AudienceSelection` contract and `resolveAudience()` implementation.

Room A and Room B are independent run objects containing immutable audience snapshots. Room B must use the exact Room A premise and a different audience. A new incompatible Room A invalidates stale Room B state, and the comparison component also refuses to render mismatched premises.

## Targeted rewrite

Supported operations:

- Shorten the setup
- Increase the surprise
- Add specificity
- Add a tag
- Make it safer for this room
- Make it bolder without targeting a protected group
- Preserve wording more closely
- Shift point of view
- Improve spoken rhythm

The rewriter receives only the premise, selected candidate, matching visible evaluation, resolved audience, one operation, optional preserve lines, and a maximum word count. It uses temperature `0.65`, minimal thinking, and a 1,400-token output cap. Validation rejects lists, partial results, missing risk/change metadata, normalized no-op edits, ineffective shorten/add-tag operations, lost required lines, and over-length rewrites. One repair attempt is allowed.

## Feedback and export

Feedback is stored under `laughloop.feedback.v1` in `localStorage`. An anonymous `participant-…` identifier is generated once and reused; names and email addresses are not collected. Each record contains the audience snapshot, premise, exact tested text, original/rewritten variant, predicted rank and fit snapshot, 1–5 reaction, observed outcome, would-use response, prediction comparison, optional comment, and ISO timestamp.

Malformed stored records are ignored instead of crashing the page. Duplicate saves are prevented by a content fingerprint. Exported files have this shape:

```json
{
  "schemaVersion": 1,
  "exportedAt": "2026-07-16T00:00:00.000Z",
  "records": []
}
```

Only valid records are exported, using a filename such as `laughloop-feedback-2026-07-16.json`.

## Session cache

Successful writer, evaluator, and rewriter responses are stored in versioned `sessionStorage` entries for rehearsal reuse. Stable keys include the schema version, model, prompt version, normalized inputs, candidate content where applicable, selected operation, and generation settings. They exclude API keys, request IDs, durations, timestamps, and evaluator-only opaque IDs.

Every cached value is validated with the same response schema used for live responses. Corrupt or old-version entries are removed and the live call continues. Reused results are labeled `Reused this session's validated result`, and every live run has a force-fresh control.

## Reviewed offline replay

Four complete two-room scenarios live in `lib/server/golden-cases.ts`:

1. Confidently wrong AI — NYC tech meetup and family dinner.
2. Video-meeting silence — corporate all-hands and college open mic.
3. Self-checkout as unpaid work — family dinner and NYC tech meetup.
4. Group-chat indecision — close friends and corporate all-hands.

Fixtures contain three candidates, panel evaluations, deterministic ranks, at least one rewrite, model/prompt metadata, and a `reviewStatus`. The server validates every fixture at module load and tests them without calling the model API.

All four scenarios received human content, safety, and cache-completeness approval by July 17, 2026. Only `reviewStatus: "approved"` cases can enter the offline replay, modified candidates are rejected, and each fixture exposes only its reviewed cached rewrite operation. Any future draft fixture remains unavailable until it passes the same review and tests.

The default live playground accepts any valid premise with a preset or custom room and calls Gemma. The reviewed offline replay is a separate outage-safe path: it uses the same visible components and three routes, is labeled `Reviewed offline replay — fixed cached output`, accepts exact approved premise/audience/candidate combinations only, and does not access `GEMINI_API_KEY`.

## Architecture

```text
Browser premise + AudienceSelection
  → POST /api/generate
  → server-only writer prompt + Gemma
  → Zod validation (one repair maximum)
  → three visible structural directions
  → POST /api/evaluate
  → server-only opaque IDs + cryptographic shuffle
  → separate contextual panel prompt + Gemma
  → deterministic fit/risk/disagreement ranking
  → human selects one candidate + one operation
  → POST /api/rewrite
  → one validated rewrite beside the preserved original
  → anonymous browser feedback + JSON export
```

Client components never import from `lib/server/`. The Gemini API key, model client, prompts, live calls, fixture gate, blinding, validation, and scoring stay on the server. Browser state manages the two run snapshots, session cache, manual editing, clipboard actions, and local feedback.

The Day 3 study adds a narrow server-only assignment endpoint. It uses the private source key only to select trial kinds and then returns already-oriented participant-safe trials. No model call occurs while a participant completes the study.

## Model settings

| Stage | Temperature | Output cap | Thinking | Role |
|---|---:|---:|---|---|
| Writer | 0.9 | 2,400 tokens | Minimal | Three structurally distinct candidates |
| Evaluator | 0.2 | 5,400 tokens | Minimal | Three contextual viewpoints, no final app rank |
| Rewriter | 0.65 | 1,400 tokens | Minimal | One selected operation, one primary rewrite |

The Google SDK has a 45-second timeout per model attempt. The browser allows 98 seconds so the initial attempt plus the single permitted structured-output repair can finish, then stops with preserved work and a recovery action.

## Local setup

Requirements: Node.js 20 or newer and, for live mode, a Gemini API key with hosted Gemma access.

```bash
cd laughloop
npm install
cp .env.example .env.local
```

Configure `.env.local`:

```text
GEMINI_API_KEY=your_key_here
GEMMA_MODEL=gemma-4-26b-a4b-it
DEMO_MODE=false
NEXT_PUBLIC_SITE_URL=http://localhost:3000
PUBLIC_RATE_LIMIT_MAX=24
PUBLIC_RATE_LIMIT_WINDOW_MS=600000
```

`NEXT_PUBLIC_SITE_URL` is a non-secret canonical origin for share metadata; set it to the verified public origin when not deploying on Vercel. `GEMINI_API_KEY` is unnecessary for an approved offline replay. Start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification

```bash
npm run lint
npm test
npm run test:e2e
npm run build
```

The Playwright check uses installed Chrome, starts the app with
`DEMO_MODE=true`, and substitutes approved fixtures for its live-workspace
feedback pass, so it never requires a Gemini key or paid model call.

Maintainers with the ignored private study inputs should also run
`npm run study:validate` and `npm run study:analyze`.

The suite covers schemas, four audience presets, custom normalization, opaque blinding and shuffling, deterministic scoring, structured-output repair, targeted rewrite contracts and no-op rejection, independent run state, stale-comparison rejection, feedback parsing/deduplication/export, stable cache keys/version invalidation, and golden-fixture review gating.

## Security and responsible humor

- `GEMINI_API_KEY` is read only in server code and is never prefixed with `NEXT_PUBLIC_`.
- `.env.local` and all `.env*` files are ignored except the documented placeholder `.env.example`.
- `.vercelignore` independently excludes local environment files, private study source mappings, raw exports, and review artifacts from deployment archives.
- Live writer, evaluator, and rewriter routes share a server-side fixed-window limit of 24 model-backed requests per 10 minutes by default. Reviewed replay requests consume no model quota and bypass that limiter.
- Public-limit and provider-quota responses use safe 429 errors and `Retry-After` without exposing provider traces.
- Development logs accept only request ID, stage, duration, success, safe error code, source, and model—never prompts, output, provider traces, private feedback, or credentials.
- Audience adaptation uses venue, relationship, familiarity, requested tone, and explicit boundaries rather than demographic stereotypes.
- The panel exposes disagreement and uncertainty and never claims universal funniness.
- The human selects, edits, copies, rejects, and tests the material.

## Known limitations

- Gemma participates in both writing and evaluation, so the panel is a hypothesis generator rather than independent ground truth.
- Scores are not calibrated against enough human outcomes to be probabilities.
- Feedback is intentionally local to one browser until exported.
- Reviewed offline replay is intentionally limited to exact approved fixtures; unique premises and rooms require the live playground and model API.
- The public rate limiter is per server instance, so it is a basic hackathon abuse control rather than a globally strict distributed quota.
- The owner approved all 18 human-study trials for participant testing on July 17, 2026; source-bearing review data remains private.
- No real Day 3 participant response has been imported yet, so human-effect estimates are unavailable and calibration is `insufficient_data`.
- The order experiment changed the top choice in two of six frozen sets, reinforcing that panel output is an estimate rather than ground truth.
- The small planned convenience sample will describe only this study, not population-level or universal humor preference.

## Submission materials

- [`public/product-screenshot.png`](public/product-screenshot.png) is the final in-product comparison capture.
- [`public/laughloop-demo.webm`](public/laughloop-demo.webm) is the reproducible captioned public demo cut.
- [`docs/KAGGLE_SUBMISSION.md`](docs/KAGGLE_SUBMISSION.md) contains the concise writeup and final Kaggle checklist.
- [`docs/VIDEO_SCRIPT.md`](docs/VIDEO_SCRIPT.md) contains a timed two-minute demo script.
- [`docs/STUDY_RECRUITMENT.md`](docs/STUDY_RECRUITMENT.md) contains the participant invitation and the single export-return instruction.
- [`docs/SUBMISSION_LINKS.md`](docs/SUBMISSION_LINKS.md) contains machine-findable publication handoff values without fake URLs in this README.

## Team and license

LaughLoop was built by **Michael Dang**, responsible for product, engineering, model pipeline, evaluation, and submission. The repository is released under the [MIT License](../LICENSE).
