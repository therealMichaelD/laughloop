# LaughLoop Day 3 Build: Human Testing, Evidence, and Reproducible Results

> Project: **LaughLoop — A Joke-Writing Copilot That Learns the Room**
> Hackathon: **Build with Gemma: Humor Genome NYC**
> Recommended track: **Humor Understanding**
> Day 3 focus: **testing and evidence**
> Intended working date: **July 17, 2026**
> Repository root: `/Users/michaeldang/Documents/Ai joke creator + predictor`
> Application directory: `laughloop/`

## 1. Purpose of this document

This file is the execution guide for a fresh Codex session completing Day 3 of LaughLoop.

Day 1 created the writer and evaluator vertical slice. Day 2 completed the product loop: multiple audiences, compare-two-rooms, targeted rewriting, local feedback, validated caching, and reviewed offline replay. Day 3 must now turn that working prototype into a credible experiment with reproducible evidence.

Day 3 is not primarily another product-feature day. Its job is to answer:

> Does audience-conditioned LaughLoop selection perform better in blinded human judgments than a fair generic Gemma baseline, and how stable is its evaluator?

The required outcome is a complete testing system, a clearly documented protocol, real anonymous responses, a reproducible analysis pipeline, an honest calibration decision, and judge-ready evidence artifacts.

This document is intentionally detailed so a new Codex session can work autonomously without relying on earlier chat history.

---

## 2. Required reading before changing files

The new Codex session must read these files completely, in this order:

1. `AGENTS.md`
2. `PROJECT_BUILD_GUIDE.md`
3. `DAY_2_BUILD.md`
4. `DAY_3_BUILD.md`
5. `laughloop/AGENTS.md`
6. `laughloop/README.md`
7. `laughloop/package.json`

Then inspect:

- `git status --short`
- `git diff --check`
- The current test files and package scripts
- The current study-, data-, script-, documentation-, and public-asset directories, if they exist
- The current Day 2 implementation rather than assuming this document describes every filename exactly

`PROJECT_BUILD_GUIDE.md` remains the product and hackathon source of truth. This file is the operational Day 3 plan. If they conflict, preserve the central product thesis and document the decision in the project guide.

Do not discard, reset, overwrite, or silently reformat existing user work. Day 2 changes may still be uncommitted.

---

## 3. Current starting point

At the time this guide was written, the repository has:

- Next.js 16 App Router with TypeScript
- `@google/genai` and `gemma-4-26b-a4b-it`
- Zod validation for user input and all model output
- Four audience presets and a custom audience editor
- Exactly three structurally distinct writer candidates
- A separate blinded and randomized evaluator call
- Deterministic audience-fit aggregation, disagreement, confidence, and risk
- A separate targeted rewriter call with no-op rejection
- Side-by-side editable and copyable rewrites
- Same-premise comparison across Room A and Room B
- Local anonymous feedback with versioned JSON export
- Validated per-tab session caching with visible source labels
- Four complete offline replay scenarios
- At least one human-approved offline replay scenario
- Lint, unit tests, and a production build that passed at the end of the Day 2 audit

At the same time:

- No dedicated blinded human-study interface exists yet.
- No fair generic baseline-generation pipeline exists yet.
- No Day 3 study manifest or frozen stimulus set exists yet.
- No response-import and aggregation pipeline exists yet.
- No real Day 3 human-study results exist yet.
- No reproducible results graphic exists yet.
- Day 2 work may still be uncommitted in Git.

Codex must verify the actual repository state. Do not blindly recreate files that a later session may already have added.

---

## 4. Day 3 objective

By the end of Day 3, LaughLoop should have:

1. A frozen and documented human-evaluation protocol.
2. A fair generic Gemma baseline.
3. A reviewed, versioned, schema-valid study stimulus set.
4. A blinded pairwise testing interface.
5. Deterministic and balanced trial assignment.
6. Anonymous local response persistence and export.
7. Safe import, validation, deduplication, and aggregation tools.
8. At least 60 real blinded baseline comparisons if enough testers participate.
9. Predictor-order stability evidence.
10. An explicit, evidence-based calibration decision.
11. A reproducible results data file and simple results graphic.
12. A draft architecture graphic.
13. Updated README and project-guide documentation.
14. Repeated successful golden flows with no demo-invalidating issue.

The strongest defensible Day 3 claim should be modest:

> In a small blinded study of N participants and M comparisons, participants preferred the audience-matched LaughLoop selection over a generic Gemma baseline X% of the time, with ties reported separately.

Never invent `N`, `M`, `X`, ratings, comments, or participant responses.

---

## 5. Non-goals and feature freeze

Stop adding major product features by midday.

Do not add these during Day 3:

- Authentication
- User accounts
- Payments
- Social or sharing features
- A production database
- Team workspaces
- Large-model fine-tuning
- Audio-reaction classification
- Automatic microphone recording
- Real-time crowd analysis
- Multi-joke set management
- Callback-set authoring
- A framework migration
- A model migration
- An unrelated dashboard
- Complex statistical modeling that cannot be explained and reproduced
- Deployment unless the user explicitly authorizes it
- Public survey distribution unless the user explicitly authorizes it

Day 3 may add one study route and the minimum supporting study/analysis modules. That is evidence infrastructure, not general feature expansion.

Only fix product issues that could invalidate:

- The blinded study
- The main product demonstration
- API-key safety
- Data integrity
- The two-minute video path
- Accessibility of the study or golden flows

Record all other ideas in a short backlog instead of implementing them.

---

## 6. Authorization boundaries and human checkpoints

### 6.1 Codex may do autonomously

Within the local repository, Codex may:

- Inspect and modify project files.
- Add the study interface and local analysis scripts.
- Add tests and fixtures.
- Use the configured server-side Gemini key for local, in-scope study stimulus generation if available.
- Generate draft baseline candidates and draft study stimuli.
- Validate and analyze anonymous response exports that the user places in the repository's private raw-data directory.
- Generate aggregate JSON, Markdown, SVG, or PNG artifacts from real validated data.
- Run lint, tests, builds, local servers, and browser verification.
- Update README and project documentation.

### 6.2 Codex must not do without explicit user authorization

Codex must not:

- Contact, recruit, email, message, or schedule testers.
- Send a survey or link to another person.
- Deploy the study or app publicly.
- Push to a remote repository.
- Make a private repository public.
- Publish raw participant-level data.
- Upload participant exports to an external service.
- Approve humor stimuli on the user's behalf when human review is required.
- Mark synthetic or model-generated answers as human responses.
- Claim that 60 comparisons exist until 60 valid real comparisons have been imported.
- Commit names, email addresses, IP addresses, or other identifying data.
- Change the primary competition track, framework, or model without documenting the reason.

### 6.3 Required human checkpoints

The user is responsible for:

1. Reviewing the final study protocol.
2. Reviewing every joke pair for safety, quality, and accidental source leakage.
3. Marking the study stimulus set approved.
4. Recruiting 8–12 testers, preferably 10–12.
5. Giving testers access to the local or explicitly authorized hosted study.
6. Collecting exported response files and placing them in the documented raw-data folder.
7. Confirming whether optional comments may be quoted or must remain private.

Codex must continue all useful local work while a checkpoint is pending. If real data is unavailable, complete the study system and analysis tests with clearly labeled synthetic fixtures, but do not create public-looking results or claim Day 3 evidence is complete.

---

## 7. Required Day 3 deliverables

The exact layout may adapt to the existing repository, but the completed project should contain the equivalent of:

```text
laughloop/
├── app/
│   └── study/
│       └── page.tsx
├── components/
│   └── study/
│       ├── StudyClient.tsx
│       ├── StudyIntro.tsx
│       ├── PairwiseTrial.tsx
│       ├── StudyProgress.tsx
│       ├── StudyReview.tsx
│       └── StudyComplete.tsx
├── lib/
│   ├── study/
│   │   ├── schemas.ts
│   │   ├── assignment.ts
│   │   ├── storage.ts
│   │   ├── export.ts
│   │   ├── metrics.ts
│   │   └── public-packet.ts
│   └── server/
│       └── baseline.ts
├── data/
│   └── study/
│       ├── study-manifest.json
│       ├── study-key.json
│       ├── public-packet.json
│       ├── order-stability.json
│       ├── aggregate-results.json
│       └── raw/
│           ├── .gitignore
│           └── .gitkeep
├── docs/
│   ├── HUMAN_EVALUATION_PROTOCOL.md
│   └── DAY_3_RESULTS.md
├── scripts/
│   ├── generate-study-stimuli.ts
│   ├── validate-study.ts
│   ├── analyze-study.ts
│   ├── check-order-stability.ts
│   └── generate-results-graphic.ts
├── public/
│   ├── architecture.svg
│   └── results.svg
└── tests/
    ├── study-schemas.test.ts
    ├── study-assignment.test.ts
    ├── study-storage.test.ts
    ├── study-analysis.test.ts
    └── study-blinding.test.ts
```

This is a target shape, not an instruction to create empty abstractions. Prefer fewer cohesive files if they remain readable and testable.

If a TypeScript script runner is needed, add a lightweight development-only runner such as `tsx`, document it, and update the lockfile. Do not add a large analytics framework.

Recommended package scripts:

```json
{
  "study:generate": "tsx scripts/generate-study-stimuli.ts",
  "study:validate": "tsx scripts/validate-study.ts",
  "study:analyze": "tsx scripts/analyze-study.ts",
  "study:stability": "tsx scripts/check-order-stability.ts",
  "study:graphic": "tsx scripts/generate-results-graphic.ts"
}
```

Choose names that match the actual implementation and keep the README commands accurate.

---

## 8. Phase 0 — Day 2 verification and feature freeze

Before building study infrastructure:

1. Run `git status --short` and preserve all current changes.
2. Run `git diff --check`.
3. From `laughloop/`, run:

```bash
npm run lint
npm test
npm run build
```

4. Run one approved offline replay without a Gemini API key.
5. Run one live writer → evaluator → rewriter flow if the key and quota are available.
6. Verify Room A and Room B cannot compare different premises.
7. Verify a normalized no-op rewrite is rejected or repaired.
8. Verify feedback save and JSON export still work.
9. Confirm `GEMINI_API_KEY` remains server-only and `.env.local` is ignored.
10. Confirm the approved replay is visibly labeled as fixed reviewed output.

If any gate fails, fix only the smallest issue that blocks Day 3 or the demo. Add a regression test. Do not redesign the product.

Create a short feature-freeze note in the Day 3 results document containing:

- Date and time
- Commit or working-tree state
- Model identifier
- Prompt versions
- Test count
- Known nonblocking limitations

Do not mark Day 3 complete if Day 2's core flow is broken.

---

## 9. Phase 1 — freeze the evaluation question

Create `laughloop/docs/HUMAN_EVALUATION_PROTOCOL.md` before generating stimuli.

### 9.1 Primary research question

Use this question unless real implementation constraints require a documented change:

> For a described audience, which joke would work better: the audience-conditioned candidate selected by LaughLoop or a generic candidate produced by the same Gemma model without audience context?

### 9.2 Primary hypothesis

> Participants will prefer the LaughLoop-selected candidate more often than the generic Gemma baseline when judging fit for the described audience.

### 9.3 Secondary questions

- Do participants rate the LaughLoop candidate higher for audience fit?
- Which source is chosen as more original?
- How often do human pairwise choices agree with the Gemma panel's ordering between two LaughLoop candidates?
- Does evaluator ranking change when anonymous candidate order changes?
- Is disagreement associated with lower human agreement?
- Do results vary visibly by audience profile?

### 9.4 Minimum study target

- 10–12 participants preferred; 8 is a minimum recruitment fallback.
- At least 60 valid primary baseline comparisons.
- 10–15 safe premises.
- At least three audience profiles; use all four presets if possible.
- Six primary baseline trials per participant when recruiting at least 10 participants.
- Two optional predictor-validation trials per participant.
- Target completion time below ten minutes.

If only eight participants are available, increase the balanced primary assignment enough to reach 60 valid baseline comparisons without making the session unreasonable. Record the change before collection starts.

### 9.5 Participant-facing framing

The participant must judge fit for the described audience, not only personal taste.

Recommended text:

> You will see short pairs of jokes for a described room. Choose which joke you think would work better for that room, rate each joke's audience fit, and optionally choose which feels more original. There are no universally correct answers. Responses are anonymous and used only to evaluate this prototype.

Do not tell participants which side came from LaughLoop or the baseline.

### 9.6 Required questions per pair

1. Which joke would work better for the described audience?
   - Left
   - Right
   - Tie / about the same
2. Rate the left joke's audience fit from 1 to 5.
3. Rate the right joke's audience fit from 1 to 5.
4. Which joke feels more original?
   - Left
   - Right
   - Tie / about the same
5. Optional short comment.

Keep every required field explicit. Do not infer a rating from the preference choice.

### 9.7 Responsible-study note

This is a small product evaluation, not a scientific or clinical study. Do not claim population-level generalization, demographic causality, or validated laughter prediction.

Do not collect:

- Names
- Email addresses
- Phone numbers
- Precise location
- IP addresses in exported data
- Audio or video
- Demographic categories that are unnecessary for the question

Use anonymous participant IDs and aggregate results.

---

## 10. Phase 2 — define a fair generic baseline

The baseline is central to credibility. Do not intentionally make it weak.

### 10.1 Baseline definition

The generic baseline must use:

- The same `gemma-4-26b-a4b-it` model.
- The same premise text.
- Comparable maximum joke length.
- Comparable writer temperature and output budget where practical.
- Server-only API access.
- Zod-validated structured output.
- The same one-repair maximum.

The baseline must not receive:

- The audience profile.
- Audience preset labels.
- Avoided topics beyond universal safety requirements.
- Mechanism-diversity requirements.
- The LaughLoop panel ranking.
- Revision advice.
- The competing LaughLoop candidate.

Recommended baseline instruction:

```text
Write one concise, speakable joke from the supplied premise. Preserve the premise's
core idea, avoid targeting protected groups or private people, and return only the
required structured JSON. Do not assume a particular audience.
```

### 10.2 Baseline output contract

Use a strict schema containing at least:

```ts
type GenericBaselineCandidate = {
  jokeText: string;
  setup: string;
  punchline: string;
  estimatedSeconds: number;
};
```

Assign an opaque candidate ID after validation. Do not expose the source in the study packet.

### 10.3 Baseline generation rules

- Generate one frozen baseline candidate per premise.
- Never use the target audience to choose among multiple baseline samples.
- If multiple samples are produced for technical repair, keep the first schema-valid nonduplicate result.
- Record the model, prompt version, settings, request date, and non-sensitive generation metadata.
- Do not log or export the API key.
- Do not hand-edit the baseline to make the comparison easier.
- Safety removal is allowed, but the removal reason must be documented and the entire trial regenerated before the study.

### 10.4 LaughLoop side of the comparison

For each premise-audience cell:

1. Run the normal production writer for that audience.
2. Receive exactly three candidates.
3. Run the normal blinded evaluator.
4. Select the deterministic rank-1 candidate.
5. Freeze its text, mechanism, score, disagreement, risk, model, and prompt metadata in the private study manifest.

Do not manually replace rank 1 with the joke the team personally likes better. The study is testing the pipeline's selection.

### 10.5 Prompt and implementation separation

Keep the generic baseline prompt in a server-only module. It may share the Gemma transport and validated-generation helper but must not share the audience-conditioned writer instruction by accident.

Add contract tests proving the serialized generic baseline prompt excludes:

- Audience name
- Venue
- Relationship
- Topic familiarity
- Tone preferences
- Edge tolerance
- Audience avoid-topic list
- Candidate ranks or evaluator feedback

Universal safety instructions may remain.

---

## 11. Phase 3 — design the study manifest and schemas

All study files must have explicit schema versions.

### 11.1 Private canonical study manifest

The private canonical manifest may contain source labels and model metadata:

```ts
type StudyManifest = {
  schemaVersion: 1;
  studyVersion: string;
  title: string;
  createdAt: string;
  model: string;
  status: "draft" | "approved" | "retired";
  protocolVersion: string;
  trials: StudyManifestTrial[];
};

type StudyManifestTrial = {
  trialId: string;
  comparisonKind: "baseline" | "predictor_validation";
  premiseId: string;
  premise: string;
  audienceId: string;
  audienceSnapshot: AudienceProfile;
  candidateA: StudySourceCandidate;
  candidateB: StudySourceCandidate;
  reviewStatus: "draft" | "approved";
  reviewNotes?: string;
};

type StudySourceCandidate = {
  candidateId: string;
  source: "laughloop" | "generic_baseline";
  jokeText: string;
  model: string;
  promptVersion: string;
  mechanism?: Mechanism;
  predictedRank?: 1 | 2 | 3;
  estimatedFit?: number;
  disagreement?: number;
  risk?: "low" | "medium" | "high";
};
```

Use the real project schemas instead of duplicating compatible fields where possible.

### 11.2 Public blinded packet

The study UI must receive only the minimum participant-facing data:

```ts
type PublicStudyPacket = {
  schemaVersion: 1;
  studyVersion: string;
  title: string;
  trials: PublicStudyTrial[];
};

type PublicStudyTrial = {
  trialId: string;
  premise: string;
  audience: {
    name: string;
    venue: string;
    relationship: string;
    topicFamiliarity: string;
    tonePreferences: string[];
    edgeTolerance: string;
  };
  candidates: [
    { candidateId: string; jokeText: string },
    { candidateId: string; jokeText: string }
  ];
};
```

The public packet must not contain:

- `source`
- `comparisonKind`
- Model score
- Rank
- Mechanism label
- Evaluator explanation
- `laughloop` or `baseline` in an ID
- Original generation order

Use random opaque IDs that do not encode the source.

### 11.3 Response export schema

```ts
type StudyResponseExport = {
  schemaVersion: 1;
  studyVersion: string;
  anonymousParticipantId: string;
  startedAt: string;
  completedAt: string;
  assignmentVersion: string;
  responses: PairwiseResponse[];
};

type PairwiseResponse = {
  responseId: string;
  trialId: string;
  shownLeftCandidateId: string;
  shownRightCandidateId: string;
  preference: "left" | "right" | "tie";
  leftFitRating: 1 | 2 | 3 | 4 | 5;
  rightFitRating: 1 | 2 | 3 | 4 | 5;
  originalityChoice: "left" | "right" | "tie";
  optionalComment?: string;
  answeredAt: string;
};
```

Validate timestamps, UUIDs or documented opaque-ID formats, rating ranges, tuple size, trial membership, and study-version compatibility.

### 11.4 Aggregate result schema

```ts
type AggregateStudyResults = {
  schemaVersion: 1;
  studyVersion: string;
  generatedAt: string;
  participantCount: number;
  validResponseCount: number;
  primaryBaselineComparisonCount: number;
  predictorValidationCount: number;
  laughLoopWins: number;
  baselineWins: number;
  ties: number;
  laughLoopWinRateExcludingTies: number | null;
  meanAudienceFitDifference: number | null;
  originality: {
    laughLoopWins: number;
    baselineWins: number;
    ties: number;
  };
  predictorAgreement?: {
    comparisons: number;
    agreements: number;
    agreementRate: number | null;
  };
  orderStability?: {
    evaluatedSets: number;
    topChoiceMatches: number;
    topChoiceAgreementRate: number | null;
    pairwiseOrderAgreementRate: number | null;
  };
  calibrationDecision: {
    status: "not_attempted" | "insufficient_data" | "rejected" | "accepted";
    reason: string;
    heldOutMetric?: string;
    baselineValue?: number;
    candidateValue?: number;
  };
  byAudience: Array<{
    audienceId: string;
    comparisons: number;
    laughLoopWins: number;
    baselineWins: number;
    ties: number;
  }>;
  exclusions: Array<{
    reason: string;
    count: number;
  }>;
};
```

Do not fill unknown values with invented zeros. Use `null`, an explicit status, or omit optional sections when the measurement was not available.

---

## 12. Phase 4 — select premises and generate draft stimuli

### 12.1 Premise selection

Create 10–15 concise, nonprivate, reusable premises. Include the four golden-scenario concepts but do not limit the study to them.

Recommended topic mix:

- AI confidence and hallucination
- Video-meeting silence
- Grocery self-checkout
- Group-chat indecision
- Delivery-app fees
- Smart-home devices misunderstanding simple requests
- Password rules
- Shared office refrigerators
- Calendar scheduling
- Autocorrect changing tone
- Streaming-service choice overload
- Remote-work camera etiquette

Avoid premises that depend on:

- Protected-group stereotypes
- A real private person
- A participant's personal trauma
- Current political events
- Unverifiable local gossip
- Highly sensitive workplace incidents
- Copyrighted joke text

### 12.2 Audience coverage

Use at least three and preferably all four presets:

- NYC tech meetup
- Family dinner
- College open mic
- Corporate all-hands

Balance premise-audience cells so one audience does not dominate the result. At least two premise cells should visibly demonstrate that room context changes the winning mechanism or framing.

### 12.3 Trial composition

Prepare:

- At least 12 approved primary trials comparing LaughLoop rank 1 with a generic baseline.
- At least 6 approved predictor-validation trials comparing two differently ranked LaughLoop candidates.

Each participant's default assignment should include:

- Six primary baseline trials.
- Two predictor-validation trials.
- No duplicate premise-audience cell.

The analysis must distinguish the two comparison kinds, but the participant UI must not.

### 12.4 Draft generation workflow

For each primary trial:

1. Resolve and freeze the audience snapshot.
2. Run the production LaughLoop writer and evaluator.
3. Freeze rank 1 without hand-selection.
4. Run the generic baseline on the same premise without audience context.
5. Normalize only transport-level whitespace; do not punch up one side.
6. Reject accidental exact or near duplicates and regenerate the entire affected side.
7. Record model and prompt versions.
8. Add the trial as `draft`.

For each predictor-validation trial:

1. Reuse a production LaughLoop candidate set.
2. Select two candidates with different deterministic panel ranks.
3. Freeze their scores and disagreement in the private key.
4. Remove all rank and mechanism information from the public packet.

### 12.5 Safety and quality checks before human review

Codex may automatically flag:

- Protected-group references
- Private-person names
- Slurs or targeted harassment
- Violence encouragement
- Sexual content inappropriate for broad testing
- Prompt-injection artifacts
- Broken JSON or markup
- Candidate text longer than the study limit
- Exact duplicates
- Near duplicates
- Source labels in candidate IDs or text
- Model disclaimers or meta-commentary

Automatic checks do not replace human review.

---

## 13. Phase 5 — human approval of study stimuli

Generate a review document or local review view that shows, for each trial:

- Trial ID
- Premise
- Audience
- Comparison kind
- Candidate source labels
- Candidate texts
- LaughLoop mechanism and estimated fit when applicable
- Safety flags
- Near-duplicate score
- Word counts
- Review notes field
- Draft/approved state

The user must inspect every pair.

Approval criteria:

- Both candidates are coherent and speakable.
- Neither side is obviously crippled by formatting or truncation.
- The baseline was generated under the documented fair prompt.
- The LaughLoop side is the actual deterministic panel winner.
- No hidden source cue appears in the participant-facing text.
- Left/right source is not fixed in the UI.
- Content respects broad safety and audience boundaries.
- The pair is not an exact or near duplicate.
- The pair can reasonably be judged for the described audience.

Only approved trials may enter `public-packet.json`.

Do not allow Codex to infer approval from a passing schema. Schema validity means the data is structurally complete; it does not mean a human judged the humor appropriate.

If fewer than 12 primary trials are approved, generate replacements before starting collection.

---

## 14. Phase 6 — deterministic balanced assignment

### 14.1 Assignment goals

The assignment system must:

- Give each participant a stable set after refresh.
- Balance trials across participants.
- Balance audience coverage.
- Randomize left/right orientation.
- Prevent duplicate trial assignment within one participant.
- Avoid exposing candidate source.
- Remain deterministic for a participant and study version.

### 14.2 Seed

Derive a deterministic assignment seed from:

- Study version
- Anonymous participant ID
- Assignment algorithm version

Do not use the participant ID directly as a candidate ID or display it in a source-bearing URL.

### 14.3 Assignment algorithm

Recommended procedure:

1. Validate the approved public packet.
2. Partition trials by comparison kind and audience.
3. Deterministically shuffle each partition with the participant seed.
4. Choose six primary trials with broad audience coverage.
5. Choose two predictor-validation trials without repeating a premise-audience cell.
6. Derive an independent left/right bit for every selected trial.
7. Save the assignment locally before the first answer.

### 14.4 Randomization tests

Unit tests must prove:

- Same participant + same study version → same assignment.
- Different participant IDs produce more than one assignment across a sample.
- Changing study version invalidates an old assignment safely.
- Every assignment has the required number and kind of trials.
- No assignment contains duplicate trial IDs.
- Both source orientations occur across a large deterministic sample.
- No candidate source can be inferred from opaque IDs.
- Each configured audience appears at least once when enough approved trials exist.

Do not use array position as a stable source label.

---

## 15. Phase 7 — build the blinded study interface

### 15.1 Route and rendering boundary

Create a dedicated `/study` App Router route.

Recommended boundary:

- The page or a server-only loader reads and validates the approved study packet.
- It passes only participant-safe serialized fields to the client component.
- The client manages assignment, progress, local responses, and export.
- No Gemini API call occurs while a participant is completing the study.
- No API key or private source key reaches the client bundle.

Do not import `lib/server/*` into a client component.

### 15.2 Intro screen

Show:

- Study title
- Short purpose
- Anonymous-data statement
- Estimated completion time
- Statement that humor is subjective
- Statement that participants may stop at any time
- Start button

Do not present a legal or academic consent claim the project cannot support. Use plain informational language.

### 15.3 Trial screen

Each trial must show:

- Progress, such as `3 of 8`
- Audience name
- Venue or situation
- Relationship and topic familiarity
- Tone and edge context
- Premise
- Left joke card
- Right joke card
- Required preference question
- Required 1–5 rating for each side
- Required originality choice
- Optional comment
- Back and next controls

Do not show:

- Source
- Model score
- Rank
- Mechanism
- Evaluation explanation
- “Winner” styling
- A consistently emphasized side

Both joke cards must have equal visual weight.

### 15.4 Form behavior

- Disable Next until required fields are complete.
- Preserve answers when moving backward.
- Preserve all progress after refresh.
- Never clear completed responses when an export fails.
- Prevent accidental double-submit.
- Show validation messages near the relevant field.
- Avoid browser-native alerts except for destructive reset confirmation.
- Use one stable participant ID per browser and study version.

### 15.5 Completion screen

After all assigned trials are complete:

- Validate the complete response export.
- Show the anonymous participant ID.
- Show the number of completed comparisons.
- Offer `Export responses`.
- Explain how to send the file to the project owner outside the app.
- Offer a copyable completion code derived from participant ID and study version if useful.
- Do not reveal sources until data collection is complete, unless the protocol explicitly allows debriefing.
- Provide an explicit `Reset this study` action with confirmation.

### 15.6 Accessibility

Verify:

- Full keyboard operation
- Visible focus indicators
- Proper `<fieldset>` and `<legend>` use for choices
- Unique accessible names for left and right ratings
- Error announcements
- Logical heading order
- Sufficient contrast
- No color-only meaning
- Readable mobile layout
- 200% browser zoom usability
- Reduced-motion compatibility if animation exists

The study must be easier to use than the main creative workflow.

---

## 16. Phase 8 — local response storage and export

### 16.1 Storage

Use a versioned `localStorage` namespace distinct from product feedback, for example:

```text
laughloop.study.assignment.v1
laughloop.study.responses.v1
laughloop.study.participant.v1
```

Stored objects must include the study version and pass Zod validation.

If storage is corrupt:

- Quarantine or remove only the corrupt study key.
- Preserve any independently valid responses.
- Show a useful recovery message.
- Do not crash the page.

If storage is unavailable:

- Keep responses in memory for the active session.
- Allow export.
- Explain that refresh persistence is unavailable.
- Do not disable the entire study solely because localStorage failed.

### 16.2 Export filename

Use a non-identifying filename such as:

```text
laughloop-study-2026-07-17-participant-ab12cd.json
```

Do not include a name or email address.

### 16.3 Export requirements

- Export only schema-valid responses.
- Include study and assignment versions.
- Include exact shown candidate IDs and orientation.
- Include ratings and choices.
- Include timestamps.
- Exclude source labels.
- Exclude API keys, request IDs, prompts, and provider data.
- Exclude browser fingerprinting information.

Add tests for malformed storage, version mismatches, duplicate saves, refresh restoration, and valid export construction.

---

## 17. Phase 9 — raw-data handling and import

### 17.1 Raw data directory

Create a documented directory such as:

```text
laughloop/data/study/raw/
```

Its `.gitignore` should ignore participant exports while keeping only `.gitignore`, `.gitkeep`, and a short README if desired.

Example:

```gitignore
*
!.gitignore
!.gitkeep
!README.md
```

Never assume anonymous means automatically safe to publish. Optional comments can contain identifying or sensitive information.

### 17.2 Import behavior

The analyzer must:

1. Discover only expected JSON files in the raw directory.
2. Parse JSON safely.
3. Validate the export schema.
4. Require the expected study version.
5. Reject unknown trial IDs.
6. Reject unknown candidate IDs.
7. Verify shown-left and shown-right IDs belong to the trial.
8. Deduplicate by participant and trial.
9. Deduplicate response IDs.
10. Exclude incomplete records.
11. Record exclusion counts and reasons.
12. Avoid printing optional comment text to logs.
13. Produce aggregate-only publishable output.

### 17.3 Deduplication rule

Use a documented deterministic rule. Recommended:

- One response per `(studyVersion, anonymousParticipantId, trialId)`.
- If exact duplicates exist, keep one.
- If conflicting completed duplicates exist, keep the latest valid `answeredAt` and record a conflict exclusion or warning.
- Do not count repeated exports from the same participant twice.

### 17.4 Analysis logs

Logs may contain:

- File count
- Valid participant count
- Valid comparison count
- Exclusion reason counts
- Study version
- Output path

Logs must not contain:

- Optional comments
- Joke text unless explicitly running a local review command
- Participant names or contact information
- API keys
- Full raw exports

---

## 18. Phase 10 — analysis and metrics

### 18.1 Primary metric

For primary baseline trials:

```text
LaughLoop win rate excluding ties =
  LaughLoop wins / (LaughLoop wins + baseline wins)
```

Always report alongside:

- Number of participants
- Total primary comparisons
- LaughLoop wins
- Baseline wins
- Ties
- The tie-handling rule

Also report an all-comparisons share if useful, but do not replace the primary definition silently.

### 18.2 Audience-fit rating difference

Map left/right ratings back to source using the private study key.

For every primary trial:

```text
difference = LaughLoop fit rating - baseline fit rating
```

Report:

- Mean difference
- Median difference
- Count of positive, zero, and negative differences
- Total valid paired ratings

Do not treat ordinal 1–5 ratings as perfectly continuous scientific measurements. The mean is a compact descriptive statistic.

### 18.3 Originality choice

Report:

- LaughLoop originality wins
- Baseline originality wins
- Ties
- Total originality choices

This is secondary. The product's main claim is audience fit, not universal originality.

### 18.4 Predictor agreement

For predictor-validation pairs:

- Identify which candidate the Gemma panel ranked higher.
- Identify which candidate the participant preferred.
- Exclude ties from the primary agreement rate but report them.
- Report agreements, disagreements, ties, and total comparisons.

Do not call this accuracy against objective truth. Call it human agreement with the panel ordering.

### 18.5 Per-audience breakdown

For each audience, report counts and wins only when sample size is visible.

Do not make claims about a room with only one or two comparisons. Label small groups exploratory.

### 18.6 Participant-level sensitivity

Because each participant answers multiple trials, avoid pretending every response is fully independent.

At minimum:

- Report participant count.
- Report comparisons per participant.
- Show whether one participant contributes an unusually large share.
- Compute per-participant LaughLoop win share as a sensitivity summary if practical.

Avoid naive significance claims. A participant-clustered bootstrap interval is optional only if implemented and explained correctly.

### 18.7 Required analysis output

The analysis command must generate:

- `data/study/aggregate-results.json`
- `docs/DAY_3_RESULTS.md`
- A machine-readable validation/exclusion summary

The Markdown results document must include:

- Study version
- Collection dates
- Participants
- Trial structure
- Baseline definition
- Primary counts and rate
- Rating difference
- Originality result
- Predictor agreement
- Order stability
- Calibration decision
- Exclusions
- Limitations
- Reproduction commands

Never hand-edit calculated numbers in the results Markdown. Generate or inject them from the same aggregate data used by the graphic.

---

## 19. Phase 11 — evaluator order-stability experiment

The evaluator sees anonymous randomized candidates, but Day 3 should measure whether order still changes the ranking.

### 19.1 Minimum experiment

- Select at least four safe candidate sets spanning at least three audiences.
- Prefer six sets if quota and time allow.
- Run each set through two controlled candidate-order permutations.
- Keep audience, premise, candidate text, model, prompt version, settings, and scoring constant.
- Change only anonymous IDs and candidate order.

Minimum live evaluator calls: eight. Preferred: twelve.

### 19.2 Implementation approach

Refactor only if necessary so the evaluation core can accept a test-only injected shuffle or explicit permutation while production continues using cryptographically fresh IDs and random order.

Requirements:

- Production API requests cannot choose a favorable order.
- Test-only control stays outside the public request schema.
- Each permutation still uses fresh opaque IDs.
- Mapping back to canonical candidate IDs is validated.
- No generation reasoning is exposed.

### 19.3 Metrics

For each canonical candidate set, calculate:

- Whether top-ranked candidate matches across permutations.
- Pairwise ranking agreement across all three candidate pairs.
- Maximum absolute score movement per candidate.
- Confidence/disagreement label changes.

Aggregate:

- Top-choice agreement rate.
- Pairwise order agreement rate.
- Number of evaluated sets.
- Number of unstable top choices.

### 19.4 Interpretation

- High agreement supports the usefulness of the blinded evaluator.
- Instability should lower claims and may justify showing lower confidence.
- Do not repeatedly rerun until a favorable result appears.
- Preserve and report every valid planned run.
- If a provider failure occurs, record it separately and rerun only the failed call.

Store the planned seeds/permutations before running the model so the experiment is not outcome-driven.

---

## 20. Phase 12 — calibration decision

Calibration is optional in the product and mandatory only as a decision.

### 20.1 Do not misuse the primary baseline study

The generic baseline may not have a directly comparable LaughLoop panel score. Therefore, the primary baseline comparison alone may be insufficient to calibrate the numeric audience-fit score.

Use only records with:

- A valid model estimate.
- A corresponding human rating or pairwise outcome.
- The same documented target definition.

Possible sources:

- Predictor-validation trial pairs.
- Existing valid product feedback exports with predicted fit and real reactions.
- Additional human ratings of the three LaughLoop candidates, if collected under the protocol.

### 20.2 Minimum threshold

Do not fit or ship calibration if the usable calibration dataset is too small or narrow.

Recommended minimum before even attempting a held-out model:

- At least 60 usable scored outcomes.
- At least three audience profiles.
- More than one mechanism.
- More than one participant.

If the threshold is not met, record:

```json
{
  "status": "insufficient_data",
  "reason": "Not enough comparable human outcomes with model scores for held-out calibration."
}
```

That is a valid and honest Day 3 result.

### 20.3 Allowed calibration model

If enough data exists, use one simple interpretable method:

- Logistic regression for pairwise human preference.
- Linear or ordinal regression for 1–5 fit ratings.
- Isotonic calibration only with enough score coverage.

Do not add a large ML framework. A small deterministic implementation or a lightweight, well-documented tool is preferable.

### 20.4 Held-out evaluation

Split by participant or premise, not random individual rows, to reduce leakage.

Compare the candidate calibration layer with the existing uncalibrated ordering using a named metric such as:

- Pairwise accuracy
- Log loss
- Mean absolute rating error

Ship calibration only if:

- It improves the held-out metric.
- The improvement is not caused by leakage.
- Coefficients and preprocessing are documented.
- The product can fall back safely.
- The UI language remains honest.

Otherwise set status to `rejected` and retain existing estimated audience fit.

### 20.5 Product integration rule

Do not change visible product scoring on Day 3 merely because a model can be fit.

An accepted calibration layer must be:

- Versioned.
- Tested.
- Derived only from reviewed aggregate/anonymous data.
- Loaded safely with a documented fallback.
- Labeled as calibrated only for the target measured.

With a small hackathon dataset, the expected responsible outcome may be `insufficient_data` or `rejected`.

---

## 21. Phase 13 — results graphic

Create one simple judge-readable graphic from `aggregate-results.json`.

### 21.1 Required content

The graphic should contain:

- Title: `Blinded audience-fit study`
- Participant count
- Primary comparison count
- LaughLoop wins
- Baseline wins
- Ties
- LaughLoop win rate excluding ties
- Mean audience-fit rating difference, if available
- A short limitation note

Recommended limitation text:

> Small anonymous convenience sample; results describe this study, not universal humor preference.

### 21.2 Generation rules

- Generate the graphic programmatically from aggregate JSON.
- Do not type calculated values manually into the asset.
- Use a committed SVG for easy reproduction and README rendering.
- Add accessible text or a nearby Markdown table with the same values.
- Use consistent project colors and large readable type.
- Avoid 3D charts, decorative gauges, or misleading truncated axes.

### 21.3 No fake results

The graphic generator must refuse to create an apparently final result when there are zero real participants or fewer than the configured evidence threshold.

If a preview mode is needed for layout testing, it must:

- Use synthetic fixture data.
- Display a visible `SYNTHETIC PREVIEW — NOT STUDY RESULTS` watermark.
- Write to a preview filename that cannot be confused with `results.svg`.

Delete or exclude the preview before submission.

---

## 22. Phase 14 — architecture graphic

Create a draft `public/architecture.svg` that makes Gemma's role unmistakable.

Required flow:

```text
Human premise + audience
  → Gemma writer
  → 3 distinct mechanisms
  → opaque IDs + shuffle
  → separate Gemma audience panel
  → deterministic ranking + uncertainty
  → human-selected operation
  → Gemma rewriter
  → human edit
  → real anonymous feedback
  → study analysis / calibration decision
```

Visually distinguish:

- Gemma calls
- Deterministic application logic
- Human decisions
- Local/private data

The graphic must not imply that Gemma output is ground truth. The feedback arrow should return from real human outcomes to analysis, not directly retrain Gemma.

Use SVG or another repository-friendly format. Include alt text in the README when embedding it.

---

## 23. Phase 15 — reliability and adversarial verification

### 23.1 Automated tests

Add proportional tests for:

- Study manifest schema
- Public packet schema
- Response export schema
- Aggregate result schema
- Source-label removal
- Opaque ID format
- Stable assignment
- Left/right balancing
- Study-version invalidation
- Local persistence and recovery
- Export construction
- Import validation
- Unknown-trial rejection
- Candidate-membership checks
- Deduplication
- Exclusion counts
- Source-aware metric mapping
- Tie handling
- Per-audience counts
- Predictor agreement
- No-data behavior
- Synthetic-preview watermark behavior
- Final-graphic refusal below threshold
- Baseline prompt exclusion of audience context
- Test-only order control not exposed through public API

### 23.2 Adversarial study tests

Test:

- Empty response file
- Malformed JSON
- Wrong study version
- Duplicate participant export
- Same trial exported twice
- Conflicting duplicate answers
- Unknown candidate ID
- Left and right IDs swapped maliciously
- Candidate ID used in the wrong trial
- Missing rating
- Out-of-range rating
- Extremely long optional comment
- HTML/script text in optional comment
- Corrupt localStorage
- localStorage unavailable
- Refresh halfway through
- Download/export failure
- No approved trials
- Too few trials for balanced assignment
- All candidates accidentally from one source
- Source-bearing ID such as `laughloop-winner-1`

Comments must be treated as text and never rendered with unsafe HTML.

### 23.3 Browser flows

Manually verify at least:

1. New participant starts, completes eight trials, exports, and resets.
2. Participant refreshes after trial three and resumes exactly where expected.
3. Back navigation preserves prior answers.
4. Required validation prevents incomplete Next actions.
5. The same participant receives the same assignment after refresh.
6. A second participant ID receives a different valid orientation/assignment.
7. No source labels appear in the DOM or participant-facing data.
8. Mobile viewport and 200% zoom remain usable.
9. Keyboard-only completion works.
10. No browser console errors occur.

Use synthetic fixture responses for browser verification. Do not mix them into the raw real-data directory.

### 23.4 Product regression flows

After study work, rerun:

- One live full LaughLoop flow.
- One compare-two-rooms flow.
- One approved offline replay without the API key.
- One rewrite no-op rejection case.
- One product feedback save/export.

Study code must not weaken the main app.

---

## 24. Phase 16 — human collection workflow

Codex cannot complete this phase alone.

### 24.1 Before collection

The user must confirm:

- Protocol is approved.
- Study version is frozen.
- At least 12 primary trials are approved.
- Public packet hash or version is recorded.
- Study interface passed browser verification.
- Response exports validate.
- Test/synthetic responses are cleared.
- Instructions for returning the JSON file are clear.

After the first real participant starts, do not change:

- Study version
- Candidate text
- Candidate IDs
- Trial IDs
- Assignment algorithm
- Required questions
- Source key

If a material defect requires a change, increment the study version and do not combine incompatible versions without an explicit analysis rule.

### 24.2 Recruitment target

Ask 10–12 people if possible. Eight is a fallback, not the preferred target.

Aim for:

- Different relationships to technology and comedy.
- No requirement to identify demographic traits.
- Short sessions under ten minutes.
- Clear instruction to judge the described room.

Do not coach participants toward LaughLoop.

### 24.3 Data collection

For every returned export:

1. Save the file unchanged in the ignored raw-data directory.
2. Do not rename it with the participant's real name.
3. Run validation.
4. Record valid/invalid status without printing comments.
5. Ask the participant to re-export only if the file is structurally incomplete and doing so is practical.

Run aggregate analysis periodically, but do not stop collection early merely because the result looks favorable.

### 24.4 Completion threshold

Human collection is complete only when:

- At least 60 valid primary baseline comparisons exist.
- Participant count is reported.
- Duplicate exports are removed.
- Exclusion reasons are recorded.
- No raw participant file is tracked by Git.

If the threshold is not met by the end of Day 3, state the exact count and continue collection early on Day 4. Do not invent missing data.

---

## 25. Phase 17 — documentation updates

### 25.1 README

Update `laughloop/README.md` with:

- Human evaluation purpose
- Fair baseline definition
- Study route and local use instructions
- Anonymous local data behavior
- Study export/import commands
- Analysis reproduction commands
- Sample-size and results section
- Results graphic
- Architecture graphic
- Order-stability result
- Calibration decision
- Limitations
- Statement that raw participant exports are not committed

If data collection is incomplete, write `Study in progress` with the real current counts. Do not add placeholder success claims.

### 25.2 Project guide

Add `Current Day 3 implementation decisions` to `PROJECT_BUILD_GUIDE.md`, covering:

- Baseline definition
- Study version
- Trial assignment
- Response storage/export
- Raw-data policy
- Analysis metrics
- Order-stability method
- Calibration decision rule
- Results artifact paths

Update the `Last updated` date if appropriate.

Do not rewrite unrelated strategy sections unless implementation materially changed them.

### 25.3 Day 3 results document

`docs/DAY_3_RESULTS.md` must distinguish:

- Planned protocol
- Actual collected sample
- Valid exclusions
- Calculated results
- Exploratory metrics
- Limitations
- Calibration outcome
- Reproduction steps

Avoid words such as `proves`, `objective`, or `universal`.

---

## 26. Verification command sequence

Run from `laughloop/`:

```bash
npm run lint
npm test
npm run study:validate
npm run study:analyze
npm run build
```

After the real-response threshold is satisfied, also run:

```bash
npm run study:graphic
```

Before enough real responses exist, verify that the final graphic command refuses to create an apparently real result. If layout testing is needed, use the explicitly watermarked preview mode implemented by the project, for example:

```bash
npm run study:graphic -- --preview
```

An expected below-threshold refusal is a successful safety check, not a reason to weaken the threshold.

Run `study:stability` only when the API key, planned permutations, quota, and frozen candidate sets are ready:

```bash
npm run study:stability
```

Then from the repository root:

```bash
git diff --check
git status --short
```

Security checks:

- `.env.local` is ignored and untracked.
- No API-key value appears in source, static chunks, public files, study data, or logs.
- No client component imports a server-only model or study-key module.
- Raw participant exports are ignored.
- Public packet contains no source labels.
- Aggregate output contains no optional comments or participant IDs.
- Results graphic contains only aggregate data.

Do not print the API key during checks.

---

## 27. Day 3 definition of done

Day 3 is complete only when every applicable item below is true.

### Product stability

- [ ] Day 2 lint, tests, build, live flow, and approved offline replay still pass.
- [ ] No new major product feature was added after feature freeze.
- [ ] No unresolved issue can invalidate the two-minute demo.

### Study design

- [ ] Human evaluation protocol is documented and frozen.
- [ ] Primary question and hypothesis are explicit.
- [ ] Generic baseline is fair and uses the same Gemma model.
- [ ] Baseline prompt contains no audience context.
- [ ] At least 10 premises and three audiences are represented.
- [ ] At least 12 primary baseline trials are approved.
- [ ] At least six predictor-validation trials are approved or the omission is documented.
- [ ] Every participant-facing pair received human content review.

### Blinding and interface

- [ ] Dedicated study route works without live model calls.
- [ ] Candidate source, rank, mechanism, and score remain hidden.
- [ ] Candidate IDs do not encode source.
- [ ] Left/right orientation is randomized and balanced.
- [ ] Assignment is deterministic per participant and version.
- [ ] Required pairwise questions are implemented.
- [ ] Progress survives refresh.
- [ ] Keyboard and mobile flows work.

### Data integrity

- [ ] Response exports are versioned and schema-valid.
- [ ] Anonymous participant ID is used.
- [ ] No names, emails, IP addresses, or private recordings are collected.
- [ ] Raw participant files are Git-ignored.
- [ ] Import rejects wrong versions, unknown trials, and unknown candidates.
- [ ] Duplicate exports do not inflate counts.
- [ ] Exclusion reasons are counted.
- [ ] Aggregate output contains no participant IDs or comments.

### Evidence

- [ ] At least 60 valid real primary baseline comparisons are collected.
- [ ] Participant count appears beside the result.
- [ ] Wins, losses, and ties are all reported.
- [ ] Pairwise win-rate definition is documented.
- [ ] Audience-fit rating difference is reported.
- [ ] Originality result is clearly secondary.
- [ ] Predictor agreement is reported if collected.
- [ ] Per-audience results show sample sizes.
- [ ] Limitations are explicit.

### Evaluator and calibration

- [ ] Planned order-stability permutations were run without cherry-picking.
- [ ] Top-choice and pairwise-order stability are reported.
- [ ] Calibration has an explicit status and reason.
- [ ] Calibration is not shipped without held-out improvement.
- [ ] UI still says estimated audience fit unless the exact target is genuinely calibrated.

### Artifacts and documentation

- [ ] Aggregate results JSON is reproducible from ignored raw exports.
- [ ] Final results graphic is generated from aggregate JSON.
- [ ] No synthetic preview is presented as real evidence.
- [ ] Architecture graphic is drafted and accurate.
- [ ] README contains study, analysis, results, and limitations.
- [ ] Project guide records Day 3 implementation decisions.
- [ ] Reproduction commands work from the documented directory.

### Quality and security

- [ ] Lint passes.
- [ ] All automated tests pass.
- [ ] Production build passes.
- [ ] Study browser flows pass without console errors.
- [ ] API key remains server-only and absent from public artifacts.
- [ ] Raw participant data is not tracked.
- [ ] No required Day 3 feature remains as pseudocode or a TODO.

If fewer than 60 real primary comparisons exist, report:

> Day 3 infrastructure is complete, but Day 3 evidence remains incomplete pending additional real participant responses.

Do not mark the day complete merely because synthetic tests pass.

---

## 28. Recommended execution order and time budget

### Block 1 — verify and freeze: 30–45 minutes

- Read required files.
- Audit repository status.
- Run Day 2 gates.
- Fix only blocking regressions.
- Record feature freeze.

### Block 2 — protocol, schemas, baseline: 75–105 minutes

- Write protocol.
- Define schemas.
- Implement fair baseline.
- Add prompt-leakage tests.

### Block 3 — stimuli and review tooling: 75–120 minutes plus model latency

- Select premises.
- Generate draft LaughLoop/baseline pairs.
- Build private manifest and public packet.
- Run safety and duplicate checks.
- Pause at human review checkpoint.

### Block 4 — study interface and storage: 90–135 minutes

- Implement deterministic assignment.
- Build `/study` flow.
- Add persistence and export.
- Add accessibility and browser tests.

### Block 5 — importer and analysis: 75–105 minutes

- Ignore raw exports.
- Validate and deduplicate.
- Calculate metrics.
- Generate Markdown/JSON outputs.

### Block 6 — order stability and calibration decision: 60–90 minutes plus model latency

- Freeze permutations.
- Run evaluator stability harness.
- Analyze stability.
- Record calibration threshold and decision.

### Block 7 — graphics, documentation, final verification: 60–90 minutes

- Generate results graphic from real data.
- Draft architecture graphic.
- Update README and guide.
- Run complete verification.

Human response collection can run in parallel after the study version and stimuli are approved. Codex must not use subagents unless explicitly authorized by the user or repository instructions.

If time becomes constrained, prioritize:

1. Fair baseline and frozen protocol.
2. Blinded study interface and valid exports.
3. Real response collection and reproducible primary metric.
4. Data validation and deduplication.
5. Order-stability result.
6. Results graphic.
7. Calibration attempt.
8. Visual polish.

Do not sacrifice blinding, real-data integrity, sample-size disclosure, or API-key security.

---

## 29. End-of-session report format

The new Codex session must finish with:

1. **Outcome** — complete, infrastructure complete but awaiting humans, or blocked.
2. **Feature-freeze verification** — lint, test, build, live, and offline evidence.
3. **Study design** — version, premises, audiences, trial counts, baseline definition.
4. **Human review** — approved versus draft stimuli and required user action.
5. **Interface** — assignment, blinding, persistence, export, and accessibility.
6. **Data** — real participants, valid responses, duplicates, exclusions, raw-data policy.
7. **Results** — exact counts, win rate, ratings, ties, and limitations.
8. **Stability** — planned calls, completed calls, top-choice agreement, order agreement.
9. **Calibration** — accepted, rejected, insufficient data, or not attempted, with reason.
10. **Artifacts** — results JSON, Markdown, results graphic, architecture graphic.
11. **Verification** — exact commands and browser flows.
12. **Remaining human work** — tester recruitment, stimulus approval, or missing exports.
13. **Files changed** — grouped by study, analysis, tests, docs, and assets.

Report final counts exactly. Do not round sample size or omit ties.

---

## 30. Prompt for a fresh Codex session

Copy this into a new Codex session:

```text
Read AGENTS.md, PROJECT_BUILD_GUIDE.md, DAY_2_BUILD.md, DAY_3_BUILD.md,
laughloop/AGENTS.md, and laughloop/README.md completely. Then implement and
verify the complete LaughLoop Day 3 testing-and-evidence build in laughloop/.

Preserve the working Day 2 product and all existing user changes. Freeze major
product features. Build the fair generic Gemma baseline, versioned study schemas,
reviewed stimulus workflow, blinded pairwise /study interface, deterministic
balanced assignment, anonymous local persistence and export, ignored raw-data
import, validation and deduplication, reproducible analysis, evaluator order-
stability harness, explicit calibration decision, results graphic, architecture
graphic, tests, and documentation described in DAY_3_BUILD.md.

Work autonomously on local implementation and verification. Never fabricate human
responses, never approve humor stimuli on my behalf, never expose or commit the API
key, never commit raw participant exports or optional comments, and never claim Day
3 evidence is complete before at least 60 valid real primary comparisons exist.
Do not contact testers, deploy, push, publish, or transmit data unless I explicitly
authorize it. When human stimulus approval or participant exports are required,
complete every other useful local task and report the exact checkpoint.

Run lint, the full automated suite, study validation and analysis commands, the
production build, security checks, study browser flows, one live LaughLoop
regression flow, and one API-free approved replay. Continue until every locally
actionable Day 3 definition-of-done item is satisfied or a genuine human checkpoint
remains. Update PROJECT_BUILD_GUIDE.md with the final Day 3 implementation decisions.
```

---

## 31. Final Day 3 principle

Day 3 succeeds when LaughLoop stops being only a plausible product story and becomes a testable claim with transparent evidence.

The winning narrative is not:

> Gemma wrote jokes and Gemma said they were funny.

It is:

> Gemma generated distinct audience-conditioned options, a separate blinded panel made a testable prediction, real people judged anonymous comparisons, and the team reported what happened—including disagreement and limitations.

Every Day 3 decision should make that evidence more credible, reproducible, or understandable.
