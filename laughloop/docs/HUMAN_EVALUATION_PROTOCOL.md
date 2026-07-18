# LaughLoop Human Evaluation Protocol

> Study version: `laughloop-day3-v1`
> Protocol version: `1.0`
> Status: **owner-approved on July 17, 2026; all 18 stimuli and the export-return path are frozen; recruitment pending**
> Model: `gemma-4-26b-a4b-it`

## Research question

For a described audience, which joke would work better: the audience-conditioned candidate selected by LaughLoop or a generic candidate produced by the same Gemma model without audience context?

## Hypothesis

Participants will prefer the LaughLoop-selected candidate more often than the generic Gemma baseline when judging fit for the described audience.

This is a small product evaluation, not a scientific or clinical study. It does not establish universal humor preferences, demographic causality, objective funniness, or a calibrated probability of laughter.

## Design

- Recruit 10–12 participants if possible; eight is the fallback minimum.
- Collect at least 60 valid primary baseline comparisons.
- Freeze at least 12 primary trials across 10–15 safe premises and at least three contextual audience presets.
- Freeze at least six predictor-validation trials comparing two differently ranked LaughLoop candidates.
- Assign six primary and two predictor-validation trials to each participant.
- Keep source, comparison kind, mechanism, panel rank, model score, and evaluator explanation hidden.
- Deterministically randomize trial selection and left/right orientation from study version, anonymous participant ID, and assignment version.
- Do not stop collection early because a provisional result looks favorable.

## Participant framing

> You will see short pairs of jokes for a described room. Choose which joke you think would work better for that room, rate each joke’s audience fit, and choose which feels more original. There are no universally correct answers. Responses are anonymous and used only to evaluate this prototype.

Participants should judge the described room, not only their personal taste. They may stop at any time.

## Questions per pair

1. Which joke would work better for the described audience: Joke A, Joke B, or tie/about the same?
2. Rate Joke A’s audience fit from 1 to 5.
3. Rate Joke B’s audience fit from 1 to 5.
4. Which joke feels more original: Joke A, Joke B, or tie/about the same?
5. Optional short comment, limited to 1,000 characters.

All questions except the comment are required. A preference is never inferred from ratings.

## Fair generic baseline

The baseline uses the same `gemma-4-26b-a4b-it` model, same premise, writer temperature `0.9`, comparable maximum length, structured JSON validation, and one repair maximum. Its instruction asks for one concise, speakable joke and universal safety constraints.

It receives no audience name, venue, relationship, familiarity, tone, edge tolerance, audience avoided-topic list, mechanism-diversity instruction, panel ranking, revision advice, or competing LaughLoop candidate. One frozen baseline is generated per premise. Audience information is never used to select among baseline samples.

For the LaughLoop side, the production writer generates exactly three structurally different candidates for the frozen audience snapshot, the production evaluator receives opaque shuffled candidates, and deterministic application logic selects rank 1. The team must not replace rank 1 with a personally preferred joke.

## Stimulus review and freeze

Every pair remains `draft` until the owner reviews it for coherence, speakability, comparable formatting, fair baseline generation, deterministic LaughLoop selection, source leakage, broad safety, and accidental duplication. Schema validity is not human approval.

Only trials marked `approved` in an approved manifest may enter the public packet. After the first real participant starts, do not change candidate text, IDs, trial IDs, assignment logic, required questions, source key, or study version. A material correction requires a new study version.

## Anonymous data handling

The study collects no name, email, phone number, demographic profile, precise location, IP address in the export, audio, video, or browser fingerprint. A browser-local opaque participant ID is reused for the study version.

Progress remains in `localStorage` and can be exported as versioned JSON. No participant-response database is used. Returned exports are stored unchanged in `data/study/raw/`, whose contents are Git-ignored. Optional comments are private raw data and are never printed in analysis logs or copied into aggregate artifacts.

The development-only `/study?preview=1` flow is visibly marked synthetic. Its exports carry `dataProvenance: "synthetic_preview"` and the analyzer excludes them.

### Export return path

Every participant receives exactly this instruction:

> **Reply to the invitation email with the exported JSON file attached.**

No upload folder, chat channel, form, or alternate return route is offered. Email is transport only: the organizer detaches the JSON without renaming it after the sender, does not add the sender's address to study data, and does not publish a mapping between email identities and anonymous participant IDs. The exported file itself contains no name or email address.

## Validity and deduplication

The importer rejects malformed files, wrong study versions, synthetic previews, unknown trials, unknown candidates, and candidate IDs used in the wrong trial. It keeps at most one response per `(studyVersion, anonymousParticipantId, trialId)`. Exact repeated exports do not add counts; for conflicting completed duplicates, the latest valid `answeredAt` wins and the conflict is recorded.

## Metrics

Primary metric:

```text
LaughLoop win rate excluding ties =
  LaughLoop wins / (LaughLoop wins + generic-baseline wins)
```

Report participant count, primary comparisons, wins, losses, ties, and the tie rule together. Secondary descriptive metrics are paired audience-fit rating difference, originality choice, human agreement with panel ordering on predictor-validation pairs, per-audience counts, participant-level win-share sensitivity, and evaluator order stability.

Ordinal ratings are summarized descriptively; no population-level significance claim is planned. Per-audience groups with very small counts are exploratory.

## Evaluator order stability

Freeze six candidate sets spanning at least three audiences before running the experiment. Evaluate each set under two predeclared permutations while keeping premise, audience, candidate text, model, prompt, settings, and deterministic scoring constant. Each call uses fresh opaque IDs. Report all valid planned runs, top-choice agreement, pairwise order agreement, maximum score movement, and confidence-label changes. Do not rerun valid calls to seek a favorable result.

## Calibration decision

The primary baseline study alone cannot calibrate the numeric panel score because the generic candidate has no comparable LaughLoop panel estimate. Calibration may use predictor-validation ratings or other valid scored human outcomes.

Do not attempt a held-out calibration with fewer than 60 scored ratings, three audiences, four premises, and more than one participant. When the threshold is met, split by premise, compare a simple linear calibration with the current score-to-rating mapping using held-out mean absolute error, and accept only a material improvement without leakage. Acceptance does not automatically change product scoring; integration requires a separately versioned review and safe fallback.

## Required owner checkpoints

Before collection, the owner must:

1. Approve this protocol. **Completed July 17, 2026.**
2. Review every stimulus pair and approve or reject it. **Completed July 17, 2026.**
3. Freeze the manifest and publish the source-free packet. **Completed July 17, 2026.**
4. Verify the production and synthetic browser flows and clear local test state. **Completed July 17, 2026.** The synthetic export contained eight responses, carried `dataProvenance: "synthetic_preview"`, contained no source or model-score fields, and was not imported into `data/study/raw/`.
5. Confirm how participants should return their anonymous JSON exports. **Completed July 17, 2026: reply to the invitation email with the exported JSON attached.**
6. Recruit and coordinate testers without coaching them toward LaughLoop.
7. Confirm whether optional comments may ever be quoted; the default remains private.

## Reproduction commands

```bash
npm run study:generate
npm run study:validate
npm run study:publish
npm run study:analyze
npm run study:stability
npm run study:graphic
```

`study:publish`, `study:stability`, and the final `study:graphic` intentionally refuse to proceed before their human-review or real-data thresholds are satisfied.
