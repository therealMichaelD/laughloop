# Kaggle submission package

## Submission fields

**Title:** LaughLoop: A Joke-Writing Copilot That Learns the Room

**Subtitle:** Gemma creates distinct comedic directions, estimates audience fit with disagreement, and helps a human revise for the room.

**Track:** Humor Understanding

**Public artifacts:**

- Repository: <https://github.com/therealMichaelD/laughloop>
- Reviewed public demo: <https://laughloop-psi.vercel.app>
- Captioned demo video: <https://laughloop-psi.vercel.app/laughloop-demo.webm>

## Project description

### The problem

There is no universally funny joke. A line that works at an NYC tech meetup may miss at a family dinner because humor depends on shared context, familiarity, relationship, tone, timing, and risk tolerance. Most AI joke generators still optimize for generic joke-shaped text.

LaughLoop turns the room into a first-class input. A human brings one premise and one or two audience profiles. The product creates distinct directions, estimates how each may fit the described room, explains disagreement, supports one deliberate punch-up, and records what happened when a human tests the material.

### What we built

The signature interaction compares the same premise across two audiences. For each room, LaughLoop:

1. asks Gemma for exactly three candidates using different comedic mechanisms;
2. blinds and shuffles those candidates;
3. asks a separate Gemma audience panel to analyze plausible reactions;
4. ranks candidates with deterministic application logic;
5. shows estimated fit, reasons, risks, and panel disagreement; and
6. lets the human apply one focused rewrite while preserving the original.

The result is not “AI writes a joke and grades itself.” It is a human-led loop for exploring how a joke’s mechanism and framing change with the room.

### How Gemma is used

LaughLoop uses the hosted `gemma-4-26b-a4b-it` model through the Google GenAI SDK in three separate server-only roles.

The **writer** creates exactly three structurally distinct, speakable candidates. The **evaluator** receives fresh opaque IDs in randomized order and reasons through contextual audience viewpoints without seeing generation position or hidden writer rationale. The **rewriter** applies exactly one human-selected operation, such as shortening the setup, increasing surprise, adding specificity, or making a line safer for the room.

Writer, evaluator, and rewriter outputs use explicit Zod schemas. Invalid structured output receives at most one repair attempt. The browser preserves existing work on timeout or failure, and API keys never enter client code.

### Architecture and reliability

Next.js and TypeScript connect the browser workflow to server-only Gemma calls. Deterministic code handles candidate blinding, score aggregation, risk adjustments, tie-breaking, storage, study assignment, and analysis.

The audience panel is intentionally presented as an estimate, not objective funniness or a calibrated probability of laughter. Weighted 0–100 values remain internal; the interface emphasizes fit median, risk, and panel agreement. Gemma participates in both writing and evaluation, so its panel is a transparent hypothesis generator—not independent ground truth.

A reviewed offline replay uses the same visible workflow with fixed, human-approved outputs. It is clearly disclosed and provides a guaranteed demonstration path when model latency, network access, or quota is unreliable. Live public endpoints use bounded inputs and output lengths, safe quota errors, and server-side abuse controls.

The frozen evaluator-order experiment is complete. Four of six candidate sets kept the same top choice (66.7%), and pairwise-order agreement was 72.2%. We report that movement directly because it is useful evidence of uncertainty, not a result to hide.

### Human evaluation

We designed a blinded, local-first study with 12 primary trials across 12 premises and all four audience presets, plus six predictor-validation trials. Both primary candidates use the same Gemma model and premise; the fair generic baseline omits audience context, structural-diversity requirements, panel ranking, and revision context.

Each participant completes six primary and two predictor comparisons. Candidate source, comparison kind, mechanism, model score, and rank are hidden. Left/right orientation is deterministic per anonymous participant. Responses stay in the browser until the participant exports JSON.

Protocol version `1.0` and all 18 pairs were approved and frozen on July 17, 2026. At the current repository checkpoint, **0 real participants and 0 primary comparisons** have been imported, so we make no win-rate or effect claim. The final results graphic refuses to render before 60 valid real primary comparisons exist. This explicit gate prevents synthetic previews or undersized samples from becoming submission evidence.

The repository publishes the source-free packet, protocol, schemas, analyzer, and aggregate-only report. It excludes the private source map, blinding secret, source-labeled review data, raw exports, and optional comments.

### Responsible design

Audience profiles emphasize venue, relationship, topic familiarity, tone, energy, and explicit avoided topics rather than demographic stereotypes. The panel exposes plausible disagreement instead of treating a room as homogeneous. The human can select, edit, copy, reject, and test every suggestion.

LaughLoop does not solve humor or guarantee laughter. It demonstrates a practical idea: humor intelligence is less about producing one “correct” joke and more about modeling several plausible reactions while preserving human judgment.

### Team

LaughLoop was built by Michael Dang, responsible for product, engineering, model pipeline, evaluation, and submission.

## Final submission checklist

Treat **July 19, 2026** as the internal deadline even if a backend close time appears later.

- [ ] Replace every pending value in [`SUBMISSION_LINKS.md`](SUBMISSION_LINKS.md) with a real public artifact.
- [ ] Confirm the GitHub repository opens signed out and the root README, social preview, architecture image, and MIT license render.
- [ ] Upload `public/social-preview.png` as the GitHub repository social preview and verify the card.
- [ ] Confirm source-bearing study files, `.env.local`, API keys, and participant exports are absent from GitHub.
- [ ] Run a fresh-clone install, lint, test, and production build.
- [ ] Open the public demo signed out; run the reviewed two-room replay and one `/study` assignment.
- [ ] Confirm live endpoints have abuse controls and safe quota errors.
- [ ] Capture and add a final product screenshot or short GIF after the UI freeze.
- [ ] Record the script in [`VIDEO_SCRIPT.md`](VIDEO_SCRIPT.md), keep it at or below two minutes, upload it publicly, and watch it signed out.
- [ ] If real data has been imported, copy results only from `DAY_3_RESULTS.md`; otherwise retain the explicit 0-participant statement.
- [ ] Paste the project description, keep it below 1,500 words, and select **Humor Understanding**.
- [ ] Attach the verified repository, live demo, public video, architecture graphic, and results graphic only if its 60-comparison gate passes.
- [ ] Submit the Kaggle writeup; do not leave it as a draft.
- [ ] Reopen the final Kaggle entry signed out and save a screenshot of the submitted state.
