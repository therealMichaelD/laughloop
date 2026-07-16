# LaughLoop — Day 2 Build Specification

> Purpose: execution brief for a fresh Codex session.
>
> Day 2 objective: complete the user-visible MVP loop and make LaughLoop's signature “same premise, different room” demonstration reliable.
>
> Repository root: `/Users/michaeldang/Documents/Ai joke creator + predictor`
>
> Application directory: `laughloop/`

## 1. Instructions to the coding agent

Before changing code:

1. Read the root [`AGENTS.md`](./AGENTS.md) completely.
2. Read [`PROJECT_BUILD_GUIDE.md`](./PROJECT_BUILD_GUIDE.md) completely. It is the product and competition source of truth.
3. Read this file completely.
4. Inspect the current working tree, application structure, package scripts, tests, environment-variable names, and existing implementation.
5. Read `laughloop/AGENTS.md` and follow its Next.js-version instructions before editing application code.
6. Preserve all existing user changes. Do not overwrite working Day 1 behavior.

Do not assume this document's description of the code is perfectly current. Verify each claim against the working tree. If implementation and documentation disagree, preserve working behavior, identify the discrepancy, and update documentation when the intended behavior is clear.

Work autonomously through the complete Day 2 vertical slice. Do not stop after scaffolding components or schemas. Continue until the Day 2 definition of done is satisfied or a blocker genuinely requires human input.

Do not expose, print, copy, or commit the real Gemini API key. Do not create a remote repository, push code, deploy, install a paid service, or transmit private test data without explicit user authorization.

## 2. Product outcome for Day 2

At the end of Day 2, a user must be able to complete this entire flow:

1. Enter one premise.
2. Select or customize an audience.
3. Generate exactly three structurally different jokes.
4. Receive a separate blinded audience-panel ranking with fit, disagreement, confidence, risk, reasons, and revision advice.
5. Select one candidate and one concrete punch-up operation.
6. Receive one validated rewrite from a separate Gemma call.
7. Compare the original and rewrite side by side.
8. Edit and copy the rewritten joke.
9. Record what happened with a real audience.
10. Save that feedback locally and export it.
11. Reuse the same premise with a second audience and compare the two room-specific results.
12. Run a transparent golden demo without a working model API.

The product should make this thesis obvious:

> There is no universally funniest joke. LaughLoop helps a human explore what may work for this room, shows plausible disagreement, supports a deliberate rewrite, and learns from the reaction that actually occurred.

## 3. Day 1 foundation: inspect and preserve

The Day 1 implementation was previously verified to contain:

- Next.js 16 App Router, TypeScript, Tailwind CSS, `@google/genai`, and Zod.
- A fixed NYC tech-meetup audience.
- `POST /api/generate` and `POST /api/evaluate`.
- A server-only Gemma client using `gemma-4-26b-a4b-it`.
- Exactly three writer candidates with unique comedic mechanisms.
- Near-duplicate validation.
- One repair attempt for malformed structured output.
- Separate writer and evaluator calls.
- Fresh opaque evaluator IDs and cryptographic shuffling.
- Three panel perspectives and deterministic application-side ranking.
- Candidate preservation and ranking retry behavior.
- Fit, disagreement, confidence, risk, reasons, and revision advice in the UI.
- Schemas for later rewrite requests and human feedback.
- Unit tests for schemas, blinding, scoring, safe errors, and repair behavior.

Previously verified commands:

```bash
cd laughloop
npm run lint
npm test
npm run build
```

Previously observed test count: 18 passing tests across five test files. Re-run everything; do not rely on this historical result.

### Day 1 cleanup gate

Before adding Day 2 features, check these previously identified omissions:

1. **Version control**
   - The last audit found no Git repository at either the project root or application directory.
   - If Git is still uninitialized, initialize it at the outer project root so `AGENTS.md`, `PROJECT_BUILD_GUIDE.md`, this file, and `laughloop/` share one repository.
   - Confirm `laughloop/.env.local` is ignored before staging anything.
   - Do not create a remote or push.
   - Do not stage or commit unknown user changes automatically.

2. **Safe development observability**
   - Add a small server-only logging helper if sanitized request logging is still absent.
   - Development logs may contain request ID, pipeline stage, duration, success/failure, safe error code, cache source, and model identifier.
   - Never log the API key, raw provider error, complete premise, complete prompt, complete model output, private participant information, or unreviewed production data.
   - Logging must not change API response behavior.

Do not redesign the working writer/evaluator pipeline while closing these gaps.

## 4. Day 2 scope

### Required

- Four polished audience presets.
- Editable custom audience profile.
- Existing writer and evaluator generalized beyond NYC.
- Same-premise comparison across two audiences.
- Targeted punch-up controls.
- Separate `POST /api/rewrite` Gemma call.
- One validated primary rewrite.
- Side-by-side original/rewrite view.
- Manual editing and copy control.
- Human feedback form.
- Versioned local feedback storage.
- Feedback export, with JSON required.
- Stable cache-key construction.
- Session-level response reuse where safe.
- Four schema-validated golden demo cases.
- Transparent demo mode that works without `GEMINI_API_KEY`.
- Recovery action for every model-dependent stage.
- Tests and documentation proportional to the new behavior.

### Already complete unless inspection proves otherwise

Do not rebuild these simply because they appear in the July 16 checklist:

- Candidate randomization.
- Opaque evaluator IDs.
- Panel-member vote display.
- Aggregate scoring.
- Writer/evaluator response repair.
- Candidate preservation when evaluation fails.
- Basic loading and safe provider-error handling.

Generalize or extend these only where Day 2 requires it.

### Explicitly out of scope

- Authentication or accounts.
- Payments.
- Social sharing or feeds.
- A production database.
- Multi-user synchronization.
- Fine-tuning Gemma.
- Audio reaction classification.
- Real-time microphone analysis.
- Scientific claims about laughter probability.
- Deployment, unless the user separately requests it.
- Full human-study administration; that begins on Day 3.
- Major visual redesign unrelated to the demo flow.

## 5. Architecture constraints

### Server-only responsibilities

Keep all of these on the server:

- Gemini API key.
- Google GenAI client.
- Writer, evaluator, and rewriter system instructions.
- Live Gemma calls.
- Model-output validation and repair.
- Evaluator blinding and shuffling.
- Deterministic audience-fit scoring.
- Golden-fixture validation before returning data.
- Safe request logging.

Server modules should continue to import `server-only` directly or indirectly. Client components must never import anything from `lib/server/`.

### Client responsibilities

The browser may manage:

- Form state.
- Active audience selection.
- Custom audience editing.
- Primary and comparison run state.
- Loading and recovery UI.
- Local feedback records.
- Session cache.
- JSON export.
- Manual rewrite editing.
- Clipboard actions.

Do not make a Client Component an `async` component. Perform asynchronous work inside handlers or effects. Avoid hydration mismatches by loading `localStorage` or `sessionStorage` only after the component mounts.

### Endpoint boundaries

Retain separate route handlers:

```text
POST /api/generate
POST /api/evaluate
POST /api/rewrite
```

The rewrite must not be folded into generation or evaluation. The separation is part of the product thesis and judging story.

### No server process-memory cache

Do not add a module-level `Map`, LRU cache, or other in-process server cache as the product cache. Serverless processes are not durable or shared. Day 2 should use:

- A versioned browser-session cache for recent live responses.
- Checked-in, schema-validated golden fixtures for demo mode.

If a durable hosted cache is considered later, document it as a post-hackathon option rather than adding infrastructure today.

## 6. Recommended target file structure

Adapt this to the current code rather than moving files solely to match the tree:

```text
laughloop/
├── app/
│   ├── api/
│   │   ├── generate/route.ts
│   │   ├── evaluate/route.ts
│   │   └── rewrite/route.ts
│   ├── error.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── LaughLoopClient.tsx
│   ├── AudienceSelector.tsx
│   ├── AudienceEditor.tsx
│   ├── CandidateCard.tsx
│   ├── EvaluationCard.tsx
│   ├── ComparisonView.tsx
│   ├── PunchUpControls.tsx
│   ├── RewriteComparison.tsx
│   ├── FeedbackForm.tsx
│   ├── FeedbackExport.tsx
│   ├── DemoModeBanner.tsx
│   └── StatusNotice.tsx
├── data/
│   ├── audience-presets.ts
│   └── golden-cases.json
├── lib/
│   ├── schemas.ts
│   ├── audience.ts
│   ├── client/
│   │   ├── feedback-store.ts
│   │   ├── session-cache.ts
│   │   └── export-feedback.ts
│   └── server/
│       ├── gemma.ts
│       ├── prompts.ts
│       ├── writer.ts
│       ├── evaluator.ts
│       ├── rewriter.ts
│       ├── blinding.ts
│       ├── scoring.ts
│       ├── validated-generation.ts
│       ├── golden-cases.ts
│       ├── logging.ts
│       └── errors.ts
└── tests/
    ├── schemas.test.ts
    ├── audiences.test.ts
    ├── blinding.test.ts
    ├── scoring.test.ts
    ├── validated-generation.test.ts
    ├── rewriter.test.ts
    ├── feedback.test.ts
    ├── cache.test.ts
    └── golden-cases.test.ts
```

Only create files that are used. Small cohesive modules are preferred over speculative abstractions.

## 7. Core state model

Avoid continuing to add unrelated top-level state variables to one very large client component. Introduce a clear run model that can represent two audiences independently.

Recommended conceptual type:

```ts
type RunStatus =
  | "idle"
  | "generating"
  | "evaluating"
  | "ready"
  | "generation_error"
  | "evaluation_error";

type AudienceRun = {
  runId: string;
  premise: string;
  audience: AudienceProfile;
  source: "live" | "session_cache" | "golden_demo";
  status: RunStatus;
  candidates: JokeCandidate[];
  evaluations: CandidateEvaluation[];
  generationError?: string;
  evaluationError?: string;
};
```

The UI should maintain:

- One primary run.
- Zero or one comparison run.
- One active rewrite associated with one candidate from one run.
- Locally stored feedback records.

Do not mutate a completed run when starting the comparison. The side-by-side demonstration needs both results at the same time.

## 8. Phase 0 — establish a clean baseline

### Tasks

1. Inspect all current files and recent changes.
2. Run the existing lint, test, and build commands.
3. Run the current Day 1 browser flow once if a key is configured.
4. Confirm the current API key remains server-only.
5. Confirm the real key does not appear in compiled client assets.
6. Confirm `.env.local` is ignored.
7. Close the Git and sanitized-logging gaps described above if still present.

### Stop rule

If the existing Day 1 happy path is broken, repair it before adding Day 2 features. Do not build new features on a failing core loop.

### Acceptance check

```text
Premise → 3 unique candidates → separate blinded ranking
```

must still work before Phase 1 begins.

## 9. Phase 1 — implement four audiences and custom editing

### Required presets

Create or retain these four presets:

1. **NYC tech meetup**
   - Venue: evening technology meetup in New York City.
   - Relationship: mostly strangers.
   - Topic familiarity: high.
   - Tone: dry, clever, observational.
   - Energy: medium.
   - Edge tolerance: light.
   - Avoid: layoffs, demeaning stereotypes, targeted harassment.

2. **Family dinner**
   - Venue: informal family meal.
   - Relationship: family.
   - Topic familiarity: mixed or low.
   - Tone: warm, accessible, affectionate.
   - Energy: low or medium.
   - Edge tolerance: clean.
   - Avoid: cruelty, explicit content, humiliating a family member.

3. **College open mic**
   - Venue: casual campus open mic.
   - Relationship: mostly peers and strangers.
   - Topic familiarity: medium.
   - Tone: energetic, absurd, conversational.
   - Energy: high.
   - Edge tolerance: medium.
   - Avoid: protected-group stereotypes, targeted harassment, harm encouragement.

4. **Corporate all-hands**
   - Venue: workplace-wide meeting.
   - Relationship: coworkers.
   - Topic familiarity: mixed.
   - Tone: concise, inclusive, lightly observational.
   - Energy: medium.
   - Edge tolerance: clean or light.
   - Avoid: layoffs, individual employee performance, sexual content, politics.

Validate every preset at module load with `AudienceProfileSchema`. A malformed checked-in preset should fail loudly during development or tests.

### Audience selection contract

Built-in presets should remain authoritative on the server. Custom audiences must be fully validated.

Prefer a discriminated request shape similar to:

```ts
type AudienceSelection =
  | { kind: "preset"; presetId: AudiencePresetId }
  | { kind: "custom"; profile: AudienceProfile };
```

Create one server-side resolver used by generation, evaluation, and rewriting:

```ts
resolveAudience(selection): AudienceProfile
```

This prevents the three endpoints from normalizing audience data differently.

### Custom editor fields

Provide a small editable form for:

- Audience name.
- Venue or situation.
- Relationship.
- Topic familiarity.
- Optional locale/context.
- Optional age context.
- Tone preferences.
- Energy.
- Edge tolerance.
- Avoided topics.
- Optional notes.

Tone preferences and avoided topics may be entered as comma-separated text in the UI, but convert them to trimmed, deduplicated arrays before validation.

Do not infer personality, politics, or humor preferences from protected demographic labels. Favor venue, relationship, knowledge, tone, and explicit boundaries.

### Evaluator generalization

The current evaluator may contain NYC-specific fixed perspectives. Replace them with three stable contextual roles that adapt to any supplied audience without stereotyping:

1. A high-familiarity or enthusiastic audience member.
2. A typical or less-specialized audience member.
3. A host/organizer perspective focused on accessibility and risk.

Gemma may describe those perspectives in audience-specific terms, but IDs and required coverage should remain deterministic. Keep exactly three votes per candidate for Day 2 latency control.

### UI behavior

- Show the active audience clearly before generation.
- Changing the audience must not erase the premise.
- Changing the audience must not silently relabel an already completed run.
- If a completed run exists, ask the user to generate for the new room or start comparison mode.
- Validate custom audience input before calling the API.

### Tests

- Every preset passes `AudienceProfileSchema`.
- Preset IDs are unique.
- The server resolves each preset correctly.
- A malformed custom profile is rejected.
- Comma-separated fields normalize and deduplicate correctly.
- Generate, evaluate, and rewrite use the same resolved profile.
- Evaluator prompts contain no hardcoded NYC panel roles when another audience is active.

## 10. Phase 2 — build the compare-two-rooms interaction

This is the signature demonstration. Prioritize clarity over a complicated dashboard.

### Required flow

1. The user completes a primary run.
2. A button appears: **Compare another room**.
3. The premise remains unchanged and locked to the comparison unless the user explicitly starts over.
4. The user selects a second preset or custom audience.
5. LaughLoop runs the writer and evaluator again for the second audience.
6. The screen displays the two results side by side or in clearly paired sections.
7. Each side shows its audience, winning joke, mechanism, estimated fit, disagreement, risk, and one key explanation.
8. The interface explains that scores are heuristic within each simulated room and are not calibrated probabilities.

Generate and evaluate separately for each room. Do not merely reuse the same ranking label with a different audience name.

### Comparison view

The comparison should answer, at a glance:

- Which joke won for Room A?
- Which joke won for Room B?
- Did the winning mechanism change?
- What audience context explains the difference?
- Was one result more divisive or risky?

Avoid claims such as “family audiences always prefer X.” Use contextual language such as “The family-dinner panel favored the more accessible framing in this run.”

### State and recovery

- A failed comparison run must not erase the completed primary run.
- Generation failure should offer **Retry comparison generation**.
- Evaluation failure should preserve comparison candidates and offer **Retry comparison ranking**.
- The user must be able to cancel the comparison without modifying the primary result.
- Prevent identical audience selection on both sides unless the UI explicitly labels it as a reproducibility rerun.

### Tests

- Primary and comparison state are independent.
- Premise remains identical across both runs.
- Changing comparison audience cannot mutate primary audience.
- A failed comparison keeps primary results visible.
- Winners are mapped to the correct candidates.
- The view never labels scores as laughter probabilities.

## 11. Phase 3 — implement the targeted rewriter

### Supported operations

Support at least these operations:

- `shorten_setup`
- `increase_surprise`
- `add_specificity`
- `add_tag`
- `make_safer`
- `make_bolder`
- `preserve_wording`
- `shift_point_of_view`
- `improve_spoken_rhythm`

The UI may initially feature four high-value buttons prominently—shorten setup, increase surprise, add specificity, and add a tag—while placing the remaining operations in a compact menu. All operations should still be supported by the schema and server.

### Request schema

Extend the existing rewrite request as needed. It should contain:

- Premise.
- Resolved audience profile or validated audience selection.
- Original selected candidate.
- Relevant candidate evaluation.
- Exactly one operation.
- Optional lines to preserve.
- Maximum word count or performance-length constraint.

Do not send unrelated candidates or hidden writer reasoning. The rewriter needs the selected joke, visible critique, audience context, and requested operation—not the whole session.

### Response schema

Add a strict response schema similar to:

```ts
type RewriteResult = {
  rewrittenText: string;
  changeSummary: string;
  preservedElements: string[];
  remainingRisk: "low" | "medium" | "high";
};

type RewriteResponse = {
  requestId: string;
  model: string;
  durationMs: number;
  rewrite: RewriteResult;
};
```

Gemma must return exactly one primary rewrite. Reject lists of alternatives or missing fields. Apply the existing JSON parse, Zod validation, and one-repair-attempt utility.

### Rewriter prompt requirements

The rewriter system instruction must:

- Apply exactly the selected operation.
- Preserve the central premise.
- Preserve explicitly required wording.
- Preserve the user's voice as much as possible.
- Address the evaluator's concrete critique.
- Return one rewrite, not multiple options.
- Keep the result concise and speakable.
- Respect audience boundaries and responsible-humor rules.
- Avoid explaining hidden reasoning.
- Return only the required JSON object.

Suggested initial settings:

- Temperature around `0.6`–`0.7`.
- Minimal/default thinking.
- Bounded output tokens appropriate for one short rewrite.
- The same explicit server timeout pattern as writer/evaluator.

Record the final settings in code and README rather than depending on SDK defaults.

### Route handler

Create `laughloop/app/api/rewrite/route.ts` using the same safe pattern as the existing routes:

1. Parse JSON safely.
2. Validate the request.
3. Resolve the audience on the server.
4. Call the dedicated rewriter.
5. Validate and repair at most once.
6. Return safe metadata and result.
7. Map errors through the shared safe-error layer.
8. Emit only sanitized development logs.

### Rewrite UI

After evaluation:

- Allow the user to select a candidate.
- Show the active audience and selected revision advice.
- Allow exactly one operation per rewrite request.
- Show a loading state without hiding the original.
- Display original and rewrite side by side.
- Make rewritten text editable in a textarea.
- Include a copy button and visible copy-success/failure state.
- Include **Try this operation again** and **Choose another operation** recovery paths.
- Preserve the previous successful rewrite if a later rewrite request fails.

Do not automatically replace the original candidate. The human decides what to keep.

### Tests

- Rewrite request accepts every supported operation.
- Exactly one operation is required.
- Rewrite output contains exactly one result.
- Missing change summary or risk is rejected.
- Malformed output triggers one repair attempt only.
- A second malformed output becomes a safe error.
- The route uses the selected audience.
- The rewriter prompt contains the chosen operation and preserve list.
- Failed rewriting does not delete the original candidate or previous rewrite.

## 12. Phase 4 — human feedback and local export

Feedback is the “loop” in LaughLoop. It should be small, understandable, and usable for Day 3 testing.

### Feedback form

For a selected original or rewritten joke, collect:

- Anonymous participant/session ID.
- Active audience profile ID or a custom-audience snapshot.
- Premise ID or premise text needed for analysis.
- Candidate ID.
- Whether the recorded joke is original or rewritten.
- The exact joke text that was tested.
- Predicted rank and estimated fit snapshot, if available.
- Reaction rating from 1–5.
- Would use this joke: yes/no.
- Prediction comparison: weaker, matched, or stronger than expected.
- Outcome: silence, smile, chuckle, laugh, or strong laugh.
- Optional comment.
- ISO timestamp.

Do not collect a participant's real name, email address, or other identifying information.

### Storage

Use a versioned browser key such as:

```text
laughloop.feedback.v1
```

Requirements:

- Load storage only after client mount.
- Parse all loaded data with Zod.
- Ignore or quarantine malformed records instead of crashing the page.
- Generate an anonymous local participant ID once and reuse it.
- Avoid duplicate records when the Save button is clicked twice.
- Show the number of locally saved records.
- Provide a clear-all action with an explicit confirmation in the UI.
- Explain that records remain in this browser until exported or cleared.

### Export

JSON export is required. CSV export is optional only if it would take more than approximately thirty minutes after JSON export works.

The JSON file should contain:

```json
{
  "schemaVersion": 1,
  "exportedAt": "ISO timestamp",
  "records": []
}
```

Use a filename such as:

```text
laughloop-feedback-2026-07-16.json
```

Validate records before exporting. Do not export malformed storage data.

### User language

Include a note:

> Feedback helps compare Gemma-assisted estimates with real reactions. It does not create an objective universal measure of humor.

### Tests

- Valid records round-trip through serialization.
- Malformed stored data does not crash loading.
- Anonymous participant ID persists locally.
- Duplicate save attempts are prevented.
- JSON export contains schema version and timestamp.
- Export excludes invalid records.
- Clearing feedback does not clear the current joke-writing run.

## 13. Phase 5 — session cache

The session cache reduces repeated model calls during rehearsal without adding infrastructure.

### Cache scope

Cache successful, validated results only:

- Writer response.
- Evaluator response.
- Rewrite response.

Use `sessionStorage` by default so private or rough premises do not persist indefinitely. Feedback remains in `localStorage` because the user explicitly saves it.

### Cache key inputs

Build a stable canonical cache key from:

- Cache schema version.
- Model identifier.
- Prompt version.
- Operation type: writer, evaluator, or rewriter.
- Normalized audience profile.
- Premise.
- Candidate content where applicable.
- Selected rewrite operation where applicable.
- Generation settings that affect output.

Do not include:

- API key.
- Request ID.
- Duration.
- Timestamps.
- Random evaluator IDs.

Use stable key ordering and a deterministic hash. Web Crypto is acceptable in the browser. Test that semantically identical normalized inputs produce the same key and meaningful input changes produce a different key.

### Cache behavior

- Read only after inputs have been validated and normalized.
- Validate cached values with the same response schemas used for live responses.
- Ignore malformed or old-version cache entries.
- Clearly mark the source as `session_cache` in application state.
- Provide a small “Reused this session's validated result” label.
- Allow the user to force a fresh live run.
- Never label session cache as a live Gemma call.

## 14. Phase 6 — golden cases and transparent demo mode

### Golden scenarios

Prepare these four scenarios from the project guide:

1. AI is confident when wrong
   - NYC tech meetup
   - Family dinner

2. Video meetings create awkward silence
   - Corporate all-hands
   - College open mic

3. Grocery self-checkout makes customers employees
   - Family dinner
   - NYC tech/startup audience

4. Group chats never make decisions
   - Close-friends custom audience or the nearest supported contextual profile
   - Professional/corporate audience

Each golden case should contain complete, schema-valid data for the UI path it supports:

- Premise.
- Audience profile.
- Three distinct candidates.
- Panel evaluations and deterministic rankings.
- At least one targeted rewrite.
- Source metadata.
- Prompt/model version metadata.
- Review status.

### Human review gate

Golden humor output must be manually reviewed before it is represented as demonstration-ready.

The coding agent may:

1. Generate draft golden outputs using the live pipeline.
2. Validate and save them as draft fixtures.
3. Present the drafts for human review.

The coding agent must not silently mark model output as human-reviewed. Use a field such as:

```ts
reviewStatus: "draft" | "approved"
```

Demo mode may expose only approved fixtures. If approval is the only remaining blocker, report it clearly with the exact file and review action required.

### Demo-mode behavior

Demo mode must:

- Work without `GEMINI_API_KEY`.
- Use the same visible components as live mode.
- Be clearly labeled **Demo mode — reviewed cached output**.
- Allow only supported golden premise/audience combinations.
- Never send arbitrary user input to a fake response generator.
- Never imply that cached output was generated live.
- Provide a clear path back to live mode.
- Preserve the user's current live work when switching modes where practical.

Use server-side `DEMO_MODE` configuration or an explicit validated request mode. Do not expose secrets. If requests contain `mode: "demo"`, resolve only exact approved fixtures and reject unknown combinations.

Add to `.env.example` if it is not already present:

```text
DEMO_MODE=false
```

### Fixture validation

- Validate golden data at test time.
- Ensure exactly three unique mechanisms.
- Ensure every evaluation maps to a real candidate.
- Ensure ranks are exactly 1–3.
- Ensure every candidate has the required panel votes.
- Ensure draft fixtures cannot be returned by demo mode.
- Ensure no fixture contains secrets or private participant data.

## 15. Phase 7 — recovery states and reliability

Every failure must leave the user with intact work and a clear next action.

### Generation failure

- Preserve premise and audience.
- Preserve any earlier completed run.
- Show **Retry generation**.
- If an approved golden case matches, offer transparent demo mode rather than switching silently.

### Evaluation failure

- Preserve candidates.
- Show **Retry blinded ranking**.
- Never regenerate candidates merely to retry evaluation.

### Rewrite failure

- Preserve original, operation, selected candidate, and previous successful rewrite.
- Show **Retry rewrite**.

### Feedback-storage failure

- Keep the unsaved form visible.
- Explain that browser storage failed or is full.
- Offer immediate JSON export of the in-memory record when possible.

### Cache failure

- Ignore corrupted cache and continue with a live call.
- Do not crash or show raw cached JSON.

### Clipboard failure

- Keep rewritten text selectable and editable.
- Show a concise “Copy failed—select the text manually” message.

### Timeouts and retries

- Keep explicit client and server timeouts.
- Keep structured-output repair at one attempt.
- Retry transient provider failures at most once if adding transient retry behavior.
- Do not retry invalid user input.
- Do not leave indefinite loading states.

## 16. Responsible humor and transparency requirements

These requirements apply to all presets, custom audiences, evaluator perspectives, rewrites, golden fixtures, and feedback copy:

- Adapt to context, not demographic stereotypes.
- Respect avoided topics and edge tolerance.
- Do not treat an audience as homogeneous.
- Show disagreement and uncertainty.
- Avoid demeaning protected groups.
- Avoid targeted harassment of private people.
- Avoid encouraging harm.
- Let the human select, edit, copy, reject, and test material.
- Describe scores as estimated audience fit.
- Never describe them as an objective funniness score or calibrated laughter probability.
- Clearly label live, session-cached, and golden-demo results.

## 17. Testing requirements

### Automated tests

At minimum, retain existing tests and add coverage for:

- All four preset schemas.
- Custom audience normalization and rejection.
- Audience resolution shared by all three endpoints.
- Non-NYC evaluator perspectives.
- Primary/comparison state separation where deterministic logic is extracted.
- Rewrite request and response schemas.
- Exactly one rewrite result.
- Rewrite repair and safe failure.
- Feedback storage parsing.
- Feedback JSON export.
- Cache-key determinism.
- Cache version invalidation.
- Golden fixture validation.
- Demo mode refusing draft/unknown fixtures.
- Demo mode working without API-key access.

Avoid paid live model calls in the normal unit-test suite. Use fixtures for contract tests.

### Manual browser flows

Verify these flows manually:

1. NYC tech premise → generation → ranking → rewrite → edit → copy → feedback save → export.
2. Same premise across NYC tech meetup and family dinner.
3. At least one non-NYC preset through the full live writer/evaluator path.
4. Custom audience through generation and evaluation.
5. Evaluation failure followed by ranking retry without candidate loss.
6. Rewrite failure without original loss.
7. Demo mode with the API key temporarily unavailable.
8. Session-cache reuse with a visible cache label.
9. Force-fresh run bypassing the cache.
10. Page refresh followed by valid feedback-history restoration.

### Required commands

Run and fix all failures:

```bash
cd laughloop
npm run lint
npm test
npm run build
```

If the production build fails only because the restricted environment blocks a temporary process or port, rerun it with the appropriate sandbox permission and document that distinction. Do not misreport a sandbox failure as an application failure or vice versa.

### Security checks

- No `NEXT_PUBLIC_` API key.
- No real key in source files.
- No real key in compiled client assets.
- `.env.local` ignored.
- Golden fixtures contain no secret.
- Feedback export contains no participant names or emails.
- Client components do not import server modules.

## 18. Documentation requirements

Update `laughloop/README.md` with:

- Four audience presets and custom audience behavior.
- Compare-two-rooms workflow.
- Rewrite endpoint and supported operations.
- Local feedback storage and export.
- Session-cache behavior.
- Demo-mode disclosure.
- `DEMO_MODE` environment variable.
- Model settings for writer, evaluator, and rewriter.
- Updated test commands and test scope.
- Clear statement that fit estimates are heuristics.

Update `PROJECT_BUILD_GUIDE.md` only when an implementation decision materially changes the documented plan. Add a concise “Current Day 2 implementation decisions” section after implementation so future sessions know:

- How audience selection is represented.
- How comparison runs are stored.
- Rewriter settings.
- Feedback storage key and export format.
- Cache strategy.
- Demo-mode fixture strategy.

Do not claim golden outputs are reviewed until a human approves them.

## 19. Recommended implementation order and timeboxes

These are priorities, not reasons to stop with partially working features.

### Block 1 — baseline and Day 1 cleanup: 30–60 minutes

- Audit current state.
- Run existing gates.
- Close Git/observability gaps if present.

### Block 2 — audiences: 60–90 minutes

- Four presets.
- Custom editor.
- Shared audience resolver.
- Generalize prompts and endpoints.

### Block 3 — compare two rooms: 60–90 minutes

- Independent run state.
- Comparison controls and view.
- Recovery behavior.

### Block 4 — rewriter: 90–150 minutes

- Schemas, prompt, server call, route.
- Controls, original/rewrite view, editing and copy.
- Tests.

### Block 5 — feedback loop: 60–90 minutes

- Form.
- Versioned local storage.
- JSON export.
- Tests.

### Block 6 — cache and demo mode: 90–150 minutes

- Stable session cache.
- Golden fixture schema.
- Draft fixtures.
- Transparent demo path.
- Human approval checkpoint.

### Block 7 — reliability and documentation: 60–90 minutes

- Error recovery.
- Full tests and build.
- Two live flows and one offline demo flow.
- README and guide update.

If time becomes constrained, prioritize in this order:

1. Rewrite loop.
2. Compare two rooms.
3. Feedback save/export.
4. Approved demo mode.
5. Custom audience editor.
6. Session-cache polish.

Do not sacrifice validation, key security, or preservation of user work.

## 20. Day 2 definition of done

Day 2 is complete only when every applicable item below is true.

### Product loop

- [ ] User can select any of four audience presets.
- [ ] User can create and validate a custom audience.
- [ ] Writer and evaluator work for non-NYC audiences.
- [ ] User can compare the same premise across two audiences.
- [ ] Both room results remain visible and correctly labeled.
- [ ] User can select a candidate and one punch-up operation.
- [ ] A separate Gemma rewriter returns one validated rewrite.
- [ ] Original and rewrite appear side by side.
- [ ] Rewrite is editable and copyable.
- [ ] User can save a real-reaction feedback record.
- [ ] Saved feedback survives refresh.
- [ ] Feedback can be exported as valid versioned JSON.

### Reliability

- [ ] Generation failure preserves prior work and offers retry.
- [ ] Evaluation failure preserves candidates and offers retry.
- [ ] Rewrite failure preserves original and previous rewrite.
- [ ] Malformed model output receives at most one repair attempt.
- [ ] Session cache is validated and visibly labeled.
- [ ] User can force a fresh live run.
- [ ] Demo mode works without the model API.
- [ ] Demo mode is visibly identified as cached output.
- [ ] Only human-approved fixtures can appear in demo mode.

### Quality and security

- [ ] Lint passes.
- [ ] All automated tests pass.
- [ ] Production build passes.
- [ ] At least two complete live flows pass consecutively.
- [ ] At least one complete demo flow passes without an API key.
- [ ] No browser console errors occur during golden flows.
- [ ] API key remains server-only and absent from client assets.
- [ ] No private participant data is stored or exported.
- [ ] Scores are labeled as estimated audience fit.
- [ ] Live, session-cache, and golden-demo sources are distinguishable.

### Repository and documentation

- [ ] Git exists at the intended root, if the user authorized initialization.
- [ ] `.env.local` is ignored.
- [ ] `.env.example` documents required variables without a key.
- [ ] README describes the complete Day 2 flow.
- [ ] Project guide records material implementation decisions.
- [ ] No required Day 2 feature remains as pseudocode or a TODO.

## 21. End-of-session report format

At completion, report:

1. **Outcome** — whether Day 2 is complete.
2. **Implemented** — concise list of user-visible features.
3. **Architecture** — important server/client and storage decisions.
4. **Verification** — exact lint, test, build, browser, security, and demo evidence.
5. **Golden review** — which fixtures are approved versus still drafts.
6. **Remaining blocker** — only genuine blockers, with the exact user action required.
7. **Run instructions** — exact command and local URL.
8. **Files changed** — grouped by purpose.

Do not claim completion if live rewriting, feedback export, room comparison, or offline demo mode has not actually been verified.

## 22. Prompt for starting a fresh Codex session

Use this prompt in a new session:

```text
Read AGENTS.md, PROJECT_BUILD_GUIDE.md, and DAY_2_BUILD.md completely, then implement and verify the complete Day 2 LaughLoop build in laughloop/.

Inspect and preserve the working Day 1 pipeline. Do not rebuild completed functionality. Work autonomously through audiences, compare-two-rooms, the separate targeted rewriter, side-by-side editing, local human feedback and export, session caching, schema-validated golden cases, and transparent offline demo mode.

Run lint, tests, the production build, security checks, live browser flows, and an API-free demo flow. Continue until the Day 2 definition of done is satisfied or a blocker genuinely requires my input. Never expose or commit the API key, never mark a golden output human-reviewed without my approval, and do not deploy or push to a remote unless I explicitly ask.
```
