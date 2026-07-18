# LaughLoop: Complete Hackathon and Build Guide

> Working title: **LaughLoop — A Joke-Writing Copilot That Learns the Room**<br>
> Hackathon: **Build with Gemma: Humor Genome NYC**<br>
> Recommended track: **Track 2 — Humor Understanding**<br>
> Last updated: **July 18, 2026**<br>
> Submission deadline listed in the competition brief: **July 19, 2026**<br>
> Internal submission deadline: **July 19, 2026; do not rely on a contradictory backend close time**<br>
> Official competition page: <https://www.kaggle.com/competitions/humor-genome-nyc/overview>

## 1. How to use this document

This is the human-facing source of truth for the hackathon, product concept, system design, implementation plan, evaluation, demo, writeup, and submission process. It is deliberately comprehensive so that parallel workstreams can proceed without making incompatible decisions.

The shorter [`AGENTS.md`](./AGENTS.md) file contains instructions for coding agents working in this repository. It points agents back to this guide but does not duplicate every detail. This separation is intentional:

- `PROJECT_BUILD_GUIDE.md` explains **what the project is, why it matters, and how to build and present it**.
- `AGENTS.md` explains **how an automated coding agent should behave while changing this repository**.

Competition dates and requirements can change. Before submitting, verify the live Kaggle countdown, rules, track selector, attachment visibility, and deadline time zone on the official competition page.

---

## 2. Executive summary

### The project in one sentence

LaughLoop is a joke-writing copilot that generates structurally different joke candidates for a specific audience, estimates how each candidate may fit that audience, explains the estimate, helps the human punch up the joke, and learns from real audience feedback.

### The core insight

There is no universally funny joke. Humor depends on the room: context, familiarity, culture, relationship, tone, risk tolerance, timing, expectations, and shared knowledge. Most AI joke generators ignore the room and optimize for generic joke-shaped text. LaughLoop treats audience context as the central design variable.

### The recommended competitive positioning

Submit to **Humor Understanding**, not primarily Humor Creation. Generation is the visible tool, but the original contribution is audience-conditioned understanding. The strongest narrative is:

> LaughLoop does not ask Gemma to be universally funny. It helps a human determine what may work for this room, explains why, and improves from what actually happened.

### The minimum winning-shaped prototype

The complete MVP is one reliable workflow:

1. A user enters a premise and describes the intended audience.
2. Gemma produces exactly three candidates using genuinely different comedic mechanisms.
3. A separate, blinded Gemma evaluation pass simulates a small audience panel.
4. The application ranks candidates by estimated audience fit and shows uncertainty, reasons, risks, and revision suggestions.
5. The user selects a targeted punch-up operation and compares the original with the rewrite.
6. The user records a real reaction or rating, which is saved for calibration and future improvement.

### Decisions that are already made

- **Track:** Humor Understanding.
- **Primary model:** `gemma-4-26b-a4b-it` through the hosted Gemini API.
- **Primary product form:** a polished browser application.
- **Default stack:** Next.js, TypeScript, the Google GenAI SDK, Zod, and a small amount of client-side storage.
- **Training strategy:** no large-model fine-tuning before the deadline.
- **Prediction language:** “estimated audience fit,” not an objective funniness score.
- **Validation target:** at least 60 blinded human comparisons.
- **MVP excludes:** authentication, payments, complex databases, social features, and real-time audio classification.
- **Submission strategy:** produce a public repository, a public two-minute video, a clear Kaggle writeup, and preferably a public demo.

---

## 3. Hackathon reference

### 3.1 Name and purpose

**Build with Gemma: Humor Genome NYC** is a hybrid AI hackathon focused on humor as a difficult frontier for artificial intelligence. The organizers emphasize that humor does not have a universal correct answer; it depends on context, timing, surprise, culture, audience expectations, and human judgment.

The stated goal is to build a working prototype that advances how humans and AI create, understand, perform, or experience humor. The event prioritizes experimentation, originality, insight, working demonstrations, and human-AI collaboration over production-grade completeness.

Examples listed by the organizers include:

- AI improv scene partners
- Joke-writing copilots
- Tight-five generators
- Crowdwork assistants
- Audience reaction analyzers
- Comedy feedback tools
- Interactive storytelling experiences
- AI game-show hosts
- Humor preference explorers

LaughLoop deliberately combines several of these directions while preserving one coherent user experience.

### 3.2 Timeline from the supplied competition brief

| Milestone | Date |
|---|---:|
| Competition opened | July 2, 2026 |
| Submission deadline | July 19, 2026 |
| Finalists announced | July 23, 2026 |
| Live showcase and awards in New York City | July 25, 2026 |

Treat July 19 as the internal deadline even if the live Kaggle page exposes a later backend close time. The written timeline and submission brief say July 19, so a complete version must be submitted by then rather than gambling on the discrepancy.

### 3.3 Submission requirements

The safest interpretation of the competition brief is to submit all of the following:

1. **A submitted Kaggle writeup**
   - Must be submitted, not merely saved as a draft.
   - Must contain a title, subtitle, and project description.
   - Maximum project-description length: 1,500 words.
   - Must explain what was built, how Gemma was used, the technical approach and architecture, and important challenges or design decisions.
   - Must select the appropriate track.

2. **A public code repository**
   - GitHub or a public Kaggle Notebook is acceptable according to the brief.
   - It must visibly demonstrate Gemma usage.
   - It must contain enough documentation for judges to understand and reproduce the project.
   - Add the repository under the Kaggle writeup's project links or attachments.

3. **A public demo video of no more than two minutes**
   - It must communicate the humor problem or opportunity.
   - It must show the prototype working.
   - It must make Gemma's role visible.
   - It must be publicly accessible without login.
   - Although one summary line in the supplied brief mentions a public demo or notebook as an alternative, the detailed section labels the video as required. Therefore, submit a video regardless and treat a live demo or notebook as an additional attachment.

4. **Optional but valuable attachments**
   - Hosted application
   - Clonable notebook
   - Architecture graphic
   - Short results graphic
   - Public model variant, if one is created

### 3.4 Tracks and awards

The supplied brief lists three $500 awards, for a total main-track award pool of $1,500:

| Track | Focus | Fit for LaughLoop |
|---|---|---|
| Humor Creation | Systems that create jokes, stories, sketches, characters, punchlines, satire, memes, or comedic dialogue | Strong secondary fit |
| Humor Understanding | Systems that analyze why humor works, audience reaction, structure, timing, surprise, context, or preferences | **Recommended primary track** |
| Human + AI Performance | Live experiences involving performers, audiences, improv, storytelling, or game-show-like interaction | Possible stretch positioning |

The track selector should match the central claim of the writeup. LaughLoop should be described as an understanding system that uses its understanding to support creation.

### 3.5 Judging criteria

| Criterion | Weight | What judges are likely looking for | LaughLoop response |
|---|---:|---|---|
| Gemma Integration | 30% | Gemma materially enables the core experience or insight | Gemma acts as writer, blinded audience reasoner, critique engine, and targeted rewriter |
| Innovation & Impact | 30% | Originality and usefulness to creators, performers, researchers, or audiences | Audience-conditioned generation, uncertainty, and a human feedback loop |
| Functionality | 20% | A working prototype and convincing demonstration | One polished end-to-end workflow with cached fallback examples |
| Presentation & Writeup | 20% | Clear vision, implementation, demonstration, and learning | A two-minute narrative, public repository, small human experiment, and honest limitations |

The first two categories account for 60% of the score. The project should therefore prioritize a memorable insight and unmistakable Gemma integration over broad product scope.

### 3.6 Organizer and judging information

The supplied brief identifies Michi Yamamoto, founder of Humor Genome, as the listed judge and organizer. It also notes that additional judges may come from the NYC AI, startup, creative-technology, comedy, and improv communities. This mixed audience means the submission must work on two levels:

- A nontechnical viewer must understand the product and its humor insight immediately.
- A technical viewer must see a credible architecture, evaluation method, and concrete Gemma integration.

---

## 4. Product definition

### 4.1 Working name

**LaughLoop** is the recommended working name because it communicates the feedback cycle: write, predict, perform, observe, and improve.

Possible subtitle:

> A Gemma-powered joke copilot that writes for the room and learns from the reaction.

Other possible names, if branding changes:

- RoomRead
- Punchline Lab
- The Room
- PunchPilot
- LaughLens

Do not spend more than thirty minutes debating the name. Product clarity and demonstration quality matter more.

### 4.2 Problem statement

General-purpose language models can produce recognizable joke formats, but they often fail to answer the most important question a comedian asks: “Will this work for these people, in this setting, in my voice?” Existing generation experiences commonly:

- Produce variations that share the same underlying punchline.
- Ignore the intended room and relationship to the audience.
- Return an unexplained “funniness score” with false precision.
- Offer generic feedback such as “make it more surprising.”
- Fail to learn from actual human reactions.

LaughLoop addresses these gaps with audience context, structured creative diversity, explainable fit estimates, targeted revisions, and human calibration.

### 4.3 Product hypothesis

The main testable hypothesis is:

> For a defined audience, people will prefer jokes selected by an audience-conditioned generation and ranking pipeline over jokes generated without audience context.

Secondary hypotheses:

- Distinct comedic mechanisms create more useful creative choice than simple sampling.
- Explanations and targeted revision operations increase perceived usefulness to writers.
- Showing evaluator disagreement is more trustworthy than displaying a single precise score.
- Real feedback can improve the ranking layer without retraining Gemma itself.

### 4.4 Target users

Primary users:

- Stand-up comedians testing premises
- Improv performers and hosts preparing for a room
- Comedy writers comparing punchline directions
- Speakers or educators using light humor for a known audience

Secondary users:

- Humor researchers exploring preference differences
- Marketing or communication teams adjusting tone
- Casual users who want to write a joke without losing their own voice

### 4.5 Product principles

1. **The human remains the author.** Gemma provides options, analysis, and transformations; the user chooses what to keep.
2. **Audience context is central.** Every generation and evaluation step receives the same normalized audience profile.
3. **Creative diversity is structural.** Candidates must use different mechanisms, not merely different wording.
4. **Predictions are estimates.** The UI displays uncertainty and limitations.
5. **Feedback changes future behavior.** Human responses are recorded and used in calibration or personalization.
6. **The demonstration comes first.** Every feature must improve the two-minute story or the judging rubric.
7. **Safety does not mean blandness.** The user can set edge tolerance and boundaries, while the system avoids targeted harassment and demeaning stereotypes.

---

## 5. Scope and priority

### 5.1 Must-have features

- Premise input
- Audience-profile input with fast presets
- Optional writer voice or style constraints
- Exactly three structurally different candidate jokes
- Visible mechanism label for each candidate
- Separate blinded evaluation call
- Audience-panel results with reasons, risks, and uncertainty
- Candidate ranking
- At least four punch-up actions
- Before-and-after rewrite comparison
- Human feedback capture
- Local persistence or export of feedback data
- Loading, empty, validation, and error states
- Cached golden demo path
- Public repository with setup documentation
- Public two-minute demo video

### 5.2 Should-have features

- Four polished audience presets
- History of the current writing session
- Ability to edit a candidate manually before rewriting
- Compare the same premise across two audience profiles
- Download or copy the final joke
- Export test ratings to CSV or JSON
- Simple calibration coefficients learned from collected ratings
- A visible “How this works” panel
- A small results graphic embedded in the app or README

### 5.3 Could-have stretch features

- Microphone capture followed by manual reaction rating
- Audio reaction analysis using a locally run audio-capable Gemma 4 variant
- Multi-joke set support with callbacks
- Automatic callback detection
- A/B test mode for external testers
- Performer mode with large teleprompter typography
- Audience-profile learning across multiple sessions

### 5.4 Explicitly out of scope before submission

- User accounts and authentication
- Payments or subscriptions
- Social feeds
- Team workspaces
- A production database unless already available
- Large-scale fine-tuning
- Training a new foundation model
- Scientifically validated emotion recognition
- Real-time crowd audio analysis as a dependency of the core demo
- Mobile-native applications
- Automatic web scraping of jokes

If a must-have feature is incomplete, do not begin an out-of-scope feature.

---

## 6. The complete user experience

### 6.1 Screen 1: Define the room

The first screen should answer “Who is this for?” before asking Gemma to write.

Recommended fields:

| Field | Example | Purpose |
|---|---|---|
| Venue or situation | NYC technology meetup | Establishes performance context |
| Relationship | Mostly strangers | Changes assumptions about intimacy and shared knowledge |
| Topic familiarity | High familiarity with AI | Controls how much setup is needed |
| Locale or cultural context | New York City, mixed international crowd | Helps contextualize references without stereotyping |
| Tone preference | Dry and observational | Guides voice |
| Energy | Conversational | Affects length and intensity |
| Edge tolerance | Lightly edgy, no cruelty | Defines acceptable risk |
| Topics to avoid | Layoffs, politics | Provides explicit boundaries |
| Approximate age range | Adults, mixed ages | Optional contextual information |

Recommended presets:

1. **NYC tech meetup** — topic-savvy, mixed-age adults, strangers, dry/clever, medium energy.
2. **Family dinner** — familiar relationships, mixed ages, warm, clean, low offense tolerance.
3. **College open mic** — peers, high energy, casual, more absurd, medium-high edge tolerance.
4. **Corporate all-hands** — coworkers, broad background, clean, concise, low reputational risk.

Presets should be editable. They exist to accelerate the demo, not to limit the user.

### 6.2 Screen 2: Enter the premise

Required input:

- A premise, observation, topic, or rough setup.

Optional inputs:

- A line that must be preserved.
- Desired joke length.
- First-person or character voice.
- Existing context from earlier in a set.
- Target format: one-liner, setup/punchline, story beat, or tag.

Example premise:

> My AI assistant is extremely confident even when it is wrong.

The interface should provide one-click example premises so judges can run the app without thinking of content.

### 6.3 Screen 3: Generate three genuinely different candidates

Gemma must produce exactly three candidates using three different mechanisms chosen from the following pool.

#### Misdirection

The setup creates a likely interpretation; the punchline reveals a different interpretation that remains coherent in retrospect.

Example:

> I asked my AI to admit when it does not know something. It gave me a ten-step tutorial on humility.

#### Rule of three

Two items establish a pattern; the third item breaks or heightens the pattern.

Example:

> My AI writes emails, summarizes meetings, and confidently remembers vacations it never took.

#### Analogy or exaggeration

The joke compares the subject to an unexpected domain or amplifies a recognizable truth beyond normal scale.

Example:

> Giving AI confidence is like giving a GPS a megaphone: it still makes the wrong turn, but now everyone hears it.

#### Callback

The punchline refers to an earlier line or concept, rewarding the audience for remembering it. A callback should only be selected when earlier material is provided.

Example:

> Earlier: “My AI told me to trust the process.”  
> Later, after several errors: “Apparently the errors were the process.”

#### Character or point-of-view shift

The joke is reframed through another character's logic or perspective.

Example:

> From the AI's perspective: “My human says I hallucinate. Bold accusation from someone who calls every cable ‘the charger.’”

#### Additional mechanisms for later expansion

- Reversal
- Escalation
- Hyper-specific detail
- Literal interpretation
- Status shift
- Incongruity
- Understatement
- Act-out or dialogue

The generation prompt must explicitly forbid paraphrased duplicates. Each candidate card should show:

- Technique label
- Setup
- Punchline
- Full performance text
- Intended comedic turn
- Approximate speaking length

Do not show an audience score yet. Generation and evaluation must remain separate steps.

### 6.4 Screen 4: Audience-panel evaluation

The application randomizes candidate order and sends anonymous candidate IDs to a separate Gemma evaluation call. The evaluator should not receive internal generation reasoning or any candidate's original position.

The evaluator constructs or uses five short audience-member perspectives based on the aggregate audience profile. These are not claims about real people. They are structured viewpoints intended to expose differences and uncertainty.

Example panel for a technology meetup:

- A software engineer who enjoys dry technical references
- A product manager familiar with AI but not implementation details
- A founder who prefers concise, high-energy material
- A newcomer who understands the topic only at a surface level
- An event organizer concerned about broad accessibility and risk

Each simulated panel member returns:

- Audience fit: 1–5
- Surprise: 1–5
- Clarity: 1–5
- Originality: 1–5
- Voice alignment: 1–5
- Timing or concision: 1–5
- Awkwardness or offense risk: low, medium, or high
- Short explanation
- One concrete improvement

The UI displays:

- Median estimated audience fit
- Score range or interquartile range
- Confidence label: low, medium, or high
- Why the joke may work
- Why it may fail
- Main risk
- Suggested revision

Avoid a false-precision label such as “87% chance of laughter” unless a probability has been calibrated against real outcomes. Before calibration, use labels such as “Panel fit: 4.1/5” or “Estimated fit: strong, with medium disagreement.”

### 6.5 Screen 5: Targeted punch-up

The user selects one candidate and one editing operation:

- Shorten the setup
- Increase the surprise
- Add specificity
- Add a tag
- Make it safer for this room
- Make it bolder without targeting a protected group
- Preserve my wording more closely
- Shift to a different point of view
- Improve rhythm for speaking aloud

The rewrite call receives:

- Original candidate
- Selected operation
- Audience profile
- Panel critique
- Lines that must be preserved
- Maximum length

The response contains:

- Rewritten joke
- A short explanation of the change
- What was intentionally preserved
- Any remaining risk

The UI should show a side-by-side before-and-after comparison. The human must be able to edit the result manually.

### 6.6 Screen 6: Record what happened

The simplest feedback form asks:

- Who heard it? Use the active audience profile or a preset.
- Reaction rating: 1–5.
- Would you use this joke? yes/no.
- Was the reaction stronger or weaker than predicted?
- Optional comment.
- Optional outcome label: silence, smile, chuckle, laugh, strong laugh.

Save the feedback in browser storage during the hackathon. Provide an export button for CSV or JSON so the team can combine testing data. Persistence across public users is not required for the MVP.

The app should explain that feedback is used to calibrate rankings, not to establish an objective universal measure of humor.

### 6.7 Signature demo interaction: compare two rooms

The most important demonstration feature is the ability to reuse one premise with two different audience profiles.

Example:

1. Select “NYC tech meetup.”
2. Generate and rank candidates.
3. Switch to “family dinner” while preserving the premise.
4. Generate and rank again.
5. Show that different mechanisms, references, or candidates win.

This makes the project thesis visible in seconds and distinguishes LaughLoop from a generic joke generator.

---

## 7. Technical strategy

### 7.1 Recommended stack

Use a single TypeScript application unless the team is substantially faster in Python.

| Layer | Recommended choice | Reason |
|---|---|---|
| Application framework | Next.js | One repository for interface and server endpoints |
| Language | TypeScript | Shared schemas and fewer integration errors |
| Styling | Tailwind CSS or simple CSS modules | Fast, consistent UI |
| Model SDK | `@google/genai` | Official hosted access pattern for Gemma through the Gemini API |
| Validation | Zod | Validate both user input and model output |
| Client persistence | `localStorage` | Avoid database setup while preserving sessions and feedback |
| Testing | Vitest plus browser smoke tests | Fast unit and workflow verification |
| Deployment | A platform the team already knows | Deployment novelty is not judged |

If the maintainer is not comfortable with React, use Gradio or Streamlit instead. The product flow and evaluation matter more than the framework. Do not switch stacks after the first vertical slice works.

### 7.2 Model choice

The default hosted model is:

```text
gemma-4-26b-a4b-it
```

Reasons:

- It is explicitly supported through the Gemini API.
- Hosted inference removes GPU provisioning from the critical path.
- It is a mixture-of-experts model designed for efficient high-throughput reasoning.
- It supports system instructions, multi-turn interactions, and function calling.
- The exact model identifier can be shown in the repository and demonstration.

Fallbacks:

- `gemma-4-31b-it` for difficult offline evaluation experiments if latency and quota allow.
- A smaller local Gemma 4 instruction-tuned model only if hosted access is unavailable.
- Cached golden outputs for the demonstration if the live API is temporarily unavailable.

Official references:

- Gemma overview: <https://ai.google.dev/gemma/docs>
- Gemma 4 model overview: <https://ai.google.dev/gemma/docs/core>
- Hosted Gemma through the Gemini API: <https://ai.google.dev/gemma/docs/core/gemma_on_gemini_api>
- Gemini API limits: <https://ai.google.dev/gemini-api/docs/rate-limits>

### 7.2.1 Current Day 1 implementation decisions

As of July 15, 2026, the vertical-slice application lives in `laughloop/`, as required by the Day 1 build brief, while planning and submission documents remain at the repository root. It uses Next.js 16 App Router, TypeScript, Tailwind CSS, `@google/genai`, and Zod. The hosted model default remains `gemma-4-26b-a4b-it`.

The Day 1 evaluator uses three fixed, contextual NYC tech-meetup perspectives to control latency while satisfying the minimum panel requirement. It receives only fresh opaque candidate IDs and performance text in cryptographically shuffled order. Application code applies the documented section 8.6 weighting, a risk penalty only above the room's tolerance, median fit, average score-range disagreement, and deterministic tie-breaking. Writer temperature is `0.9`; evaluator temperature is `0.2`; both use minimal thinking and one structured-output repair attempt.

Development-only request observability records one sanitized completion event for each writer and evaluator call. Events contain only a request ID, stage, duration, success status, and safe application error code; premises, model output, provider traces, and credentials are excluded by the logger's typed interface. These request logs are disabled outside development.

### 7.2.2 Current Day 2 implementation decisions

As of July 16, 2026, Day 2 keeps the Day 1 framework and hosted model unchanged. Audience input is represented by one validated `AudienceSelection` union with preset and custom branches. Four contextual presets and the custom editor pass through the same resolver before writer, evaluator, rewriter, cache, and feedback use, so display labels never become an alternate source of prompt truth.

Room A and Room B are independent `AudienceRun` records. A comparison is shown only when both runs are ready, their normalized premises match, and their resolved audience profiles differ. Starting a new Room A premise invalidates an incompatible Room B immediately so the UI cannot compare stale results.

The rewriter is a separate Gemma call with a `0.65` temperature, `1,400` output-token limit, minimal thinking, and at most one structured-output repair. It returns one primary rewrite for one selected operation. Application validation rejects output that exceeds the length limit, drops required wording, or is unchanged after Unicode, case, punctuation, and whitespace normalization. Operation-specific checks also require `shorten_setup` to reduce the word count and `add_tag` to increase it.

Human feedback remains local-first. Anonymous participant IDs use `laughloop.participant.v1`; validated feedback records use `laughloop.feedback.v1`; duplicate submissions are suppressed with a deterministic fingerprint. Export produces a versioned JSON document with `schemaVersion: 1` and no network transmission.

Validated writer, evaluator, and rewriter responses are cached for the current tab in `sessionStorage` under the `laughloop.session.v1` namespace. Cache keys include the operation, model, prompt version, canonicalized input, and generation settings. Every cache hit is schema-validated, and the interface exposes a force-fresh action. The client deadline is `98` seconds so the server can complete the initial attempt plus its single bounded repair; each provider attempt has a `45`-second timeout.

The offline catalog contains four complete two-audience scenarios with stored candidates, evaluations, and rewrites. All four received human content, safety, and cache-completeness approval by July 17, 2026. Server routes expose only `approved` fixtures, reject modified candidates, and accept only the cached rewrite operation paired with the selected fixture. The product calls this path a reviewed offline replay so it is not confused with the live playground, where users can enter unique premises and custom rooms. `DEMO_MODE=false` is the documented default, and any future draft fixture cannot silently enter a public replay.

### 7.2.3 Current Day 3 implementation decisions

Day 3 keeps Next.js, the three-call product pipeline, and `gemma-4-26b-a4b-it` unchanged. The fair generic baseline uses the same premise, model, writer temperature, comparable length, Zod validation, and one-repair maximum, but its server-only prompt receives no audience context, mechanism-diversity requirement, panel result, revision advice, or competing candidate. Baseline prompt version is `generic-baseline-v1`.

The study version is `laughloop-day3-v1` with protocol version `1.0`. The generated canonical manifest contains 12 primary trials across 12 premises and all four presets, six predictor-validation trials, and six predeclared order-stability candidate sets. Production writer/evaluator calls selected every LaughLoop rank-1 candidate; the generic side was generated independently. The owner explicitly approved and froze all 18 trials for participant testing on July 17, 2026. The published participant packet is blinded and source-free. A private keyed projection generates its opaque IDs and frozen candidate order so the public generator cannot reconstruct source labels. The canonical manifest, source key, blinding secret, source-labeled review packet, stability plan, and checkpoint remain Git-ignored.

The owner explicitly approved human-evaluation protocol version `1.0` on July 17, 2026. The production and synthetic participant flows then passed browser verification from assignment through completion; local test state was reset, the synthetic export was correctly segregated, and `data/study/raw/` remained untouched. The single return instruction is frozen: each participant replies to the invitation email with the exported JSON attached. Real collection remains gated only on the public study URL and recruitment.

Rejected draft pairs are regenerated selectively with `npm run study:replace -- --trial=<id>`. The command reuses the production writer/evaluator and fair generic-baseline paths, preserves canonical trial and candidate IDs, refuses approved manifests or reviewed trials, resets replacements to draft, and republishes only source-free artifacts allowed by the manifest gate.

The `/study` route uses a server-only assignment endpoint so comparison kind and the private source key never enter the participant client. Production injects that key through server-only `STUDY_KEY_JSON`; missing or invalid configuration fails closed. Assignment seed inputs are study version, local anonymous participant ID, and `balanced-v1`; each assignment contains six primary and two predictor trials with audience coverage and deterministic left/right orientation. Study progress and partial drafts use the versioned `laughloop.study.*.v1` browser namespace. Exported JSON contains opaque candidate IDs and exact shown orientation, but no source, prompt, score, name, email, IP address, or browser fingerprint.

Raw participant exports belong in `laughloop/data/study/raw/`, are Git-ignored, and remain unpublished even when anonymous. The importer validates study version and candidate membership, excludes synthetic previews, deduplicates by participant/trial and response ID, and never prints optional comments. Aggregate output reports counts, ties, LaughLoop win rate excluding ties, paired rating difference, originality, panel-order agreement, per-audience counts, exclusions, and participant-level sensitivity.

Order stability uses six frozen sets and two predeclared permutations per set. The completed experiment kept the same top choice in four of six sets (66.7%) and produced 72.2% pairwise-order agreement, so order sensitivity remains an explicit limitation. A checkpoint file preserves every valid evaluator call so provider retries rerun only missing permutations; production API requests cannot specify order. Calibration requires at least 60 comparable scored ratings across three audiences and four premises, uses a premise-grouped held-out split, and is accepted only if a simple interpretable mapping materially improves held-out error. Product scoring does not change automatically.

Day 3 artifacts live under `laughloop/data/study/`, `laughloop/docs/`, and `laughloop/public/`. `public/architecture.svg` is judge-ready. `public/results.svg` is generated only from aggregate real data and refuses to exist below 60 valid primary comparisons; synthetic layout previews are visibly watermarked and excluded before submission.

### 7.2.4 Current submission reliability decisions

Public live writer, evaluator, and rewriter requests share a fixed-window, hashed-client limiter with a default allowance of 24 model-backed requests per 10 minutes. The allowance and window are configurable through `PUBLIC_RATE_LIMIT_MAX` and `PUBLIC_RATE_LIMIT_WINDOW_MS`. Reviewed offline replay requests bypass the limiter because they never consume model quota. The limiter is intentionally dependency-free and per server instance, which is a basic abuse control rather than a globally strict quota; a shared rate-limit store is a post-hackathon hardening step.

Public-limit and upstream-provider quota responses use distinct safe 429 error codes, include `Retry-After` where available, and never return provider traces. Global response headers enforce a restrictive content policy, deny framing and sensitive browser permissions, and disable API caching. A Playwright golden-flow test runs with `DEMO_MODE=true` and covers both room results, the targeted rewrite, local feedback, refresh persistence, and the reviewed replay without making a live model call.

Vercel deployment archives use an explicit `.vercelignore` boundary in addition to Git ignore rules. Local environment files, private study source mappings, the blinding secret, source-labeled review material, stability checkpoints, and raw exports are excluded even during local CLI deployments. Production study assignment therefore fails closed unless `STUDY_KEY_JSON` is deliberately configured as a server-only environment value.

### 7.3 Why fine-tuning is not the MVP

Fine-tuning may sound impressive, but it introduces data preparation, training, checkpoint management, evaluation, deployment, and reproducibility risk. The competition explicitly values rapid prototyping and insight. The project can demonstrate meaningful Gemma integration through prompting, structured roles, blinded evaluation, and human calibration.

Only attempt a lightweight fine-tune after all of the following are true:

- The public app works end to end.
- The demo has been recorded once successfully.
- Human testing data has been collected.
- The writeup is drafted.
- A clear baseline failure has been identified that tuning could fix.

### 7.4 High-level architecture

```mermaid
flowchart LR
    U["Human writer"] --> P["Premise + audience profile"]
    P --> W["Gemma writer call"]
    W --> C["Three structurally distinct candidates"]
    C --> B["Blind and randomize candidate IDs"]
    P --> E["Gemma audience-panel evaluator"]
    B --> E
    E --> R["Rank + reasons + uncertainty"]
    R --> H["Human selects candidate and punch-up action"]
    H --> X["Gemma targeted rewrite call"]
    X --> F["Final human-edited joke"]
    F --> O["Observed human reaction"]
    O --> D["Feedback dataset"]
    D --> K["Calibration layer"]
    K --> R
```

Gemma is central to generation, audience-conditioned reasoning, critique, and rewriting. The human controls selection and authorship. Real reactions calibrate the ranking layer.

### 7.5 Suggested repository structure

```text
.
├── AGENTS.md
├── PROJECT_BUILD_GUIDE.md
├── README.md
├── app/
│   ├── page.tsx
│   ├── api/
│   │   ├── generate/route.ts
│   │   ├── evaluate/route.ts
│   │   └── rewrite/route.ts
│   └── how-it-works/page.tsx
├── components/
│   ├── AudienceProfileForm.tsx
│   ├── PremiseForm.tsx
│   ├── CandidateCard.tsx
│   ├── AudiencePanel.tsx
│   ├── PunchUpControls.tsx
│   ├── FeedbackForm.tsx
│   └── DemoModeBanner.tsx
├── lib/
│   ├── gemma.ts
│   ├── prompts.ts
│   ├── schemas.ts
│   ├── scoring.ts
│   ├── calibration.ts
│   ├── cache.ts
│   └── safety.ts
├── data/
│   ├── audience-presets.json
│   ├── golden-cases.json
│   ├── calibration.json
│   └── test-premises.json
├── scripts/
│   └── analyze-ratings.ts
├── tests/
│   ├── schemas.test.ts
│   ├── scoring.test.ts
│   ├── prompts.test.ts
│   └── golden-flow.test.ts
├── public/
│   ├── architecture.png
│   └── results.png
├── .env.example
└── package.json
```

Do not create every file before it is needed. This is the target shape, not permission to scaffold unused abstractions.

### 7.6 Environment variables

Recommended `.env.example`:

```text
GEMINI_API_KEY=
GEMMA_MODEL=gemma-4-26b-a4b-it
DEMO_MODE=false
```

Rules:

- Never commit a real API key.
- Keep model calls on the server side.
- Do not expose the key in browser JavaScript.
- Add `.env.local` to `.gitignore`.
- Document how judges can supply their own key if cloning locally.
- If the public demo uses a server key, apply basic rate limiting and strict output-length limits.

### 7.7 Server endpoints

#### `POST /api/generate`

Input:

- Premise
- Audience profile
- Format and length
- Voice constraints
- Earlier context, if any

Output:

- Three validated `JokeCandidate` objects
- Request identifier
- Model identifier
- Non-sensitive timing metadata

#### `POST /api/evaluate`

Input:

- Audience profile
- Anonymous, randomized candidates
- Edge tolerance and boundaries

Output:

- Panel-member evaluations
- Aggregate scores
- Uncertainty
- Explanation and revision suggestion for each candidate

#### `POST /api/rewrite`

Input:

- Selected candidate
- Selected editing operation
- Audience profile
- Evaluator feedback
- Preserve-list and constraints

Output:

- Revised joke
- Change summary
- Preserved elements
- Remaining risks

Feedback can initially remain entirely client-side. A server feedback endpoint is optional.

### 7.8 Core data schemas

#### Audience profile

```ts
type AudienceProfile = {
  id: string;
  name: string;
  venue: string;
  relationship: "strangers" | "acquaintances" | "coworkers" | "friends" | "family";
  topicFamiliarity: "low" | "medium" | "high";
  localeContext?: string;
  ageContext?: string;
  tonePreferences: string[];
  energy: "low" | "medium" | "high";
  edgeTolerance: "clean" | "light" | "medium" | "high";
  avoidTopics: string[];
  notes?: string;
};
```

#### Joke candidate

```ts
type JokeCandidate = {
  id: string;
  technique:
    | "misdirection"
    | "rule_of_three"
    | "analogy_or_exaggeration"
    | "callback"
    | "point_of_view_shift";
  setup: string;
  punchline: string;
  performanceText: string;
  intendedTurn: string;
  estimatedSeconds: number;
};
```

#### Panel evaluation

```ts
type PanelVote = {
  panelistId: string;
  candidateId: string;
  audienceFit: number;
  surprise: number;
  clarity: number;
  originality: number;
  voiceAlignment: number;
  timing: number;
  risk: "low" | "medium" | "high";
  explanation: string;
  improvement: string;
};

type CandidateEvaluation = {
  candidateId: string;
  panelVotes: PanelVote[];
  aggregateScore: number;
  fitMedian: number;
  fitSpread: number;
  confidence: "low" | "medium" | "high";
  whyItMayWork: string;
  whyItMayFail: string;
  recommendedRevision: string;
};
```

Every model response must be parsed and validated. If validation fails, retry once with a repair instruction. If the repair fails, show a useful error or a cached example instead of rendering partially trusted data.

---

## 8. Gemma pipeline and prompt design

### 8.1 Call separation

Use at least three distinct calls:

1. **Writer call** — creates diverse candidates.
2. **Evaluator call** — sees anonymous candidates and predicts audience fit.
3. **Rewriter call** — applies a user-selected operation using evaluation feedback.

Do not combine everything into one giant call. Separate roles make the system easier to debug, demonstrate, and explain.

### 8.2 Writer system instruction

The writer instruction should establish the role, constraints, and diversity requirement without telling the model that it will later grade itself.

Example outline:

```text
You are a collaborative comedy-writing partner. Help the human explore distinct
creative directions while preserving their authorship and constraints.

Create exactly three joke candidates for the supplied premise and audience.
Each candidate must use a different comedic mechanism. Do not produce paraphrases
of the same core punchline. Prefer concise, speakable language. Use callbacks only
when earlier context is provided. Avoid demeaning protected groups and respect the
user's excluded topics. Return only the requested structured result.
```

The user message should include a normalized audience profile, premise, voice, length, and any earlier material.

### 8.3 Technique selection rules

- Select exactly three distinct techniques.
- Do not use a callback without earlier context.
- At least one candidate should preserve the user's core wording when possible.
- At least one candidate should take a bolder conceptual turn.
- Do not repeat the same reveal or comparison across candidates.
- Keep each candidate short enough to demonstrate quickly.
- Require a one-sentence description of the intended comedic turn for transparency.

### 8.4 Evaluator system instruction

Example outline:

```text
You are an audience-fit analysis panel, not an objective judge of humor.
Estimate how the supplied candidates may fit the described room. Treat candidate
IDs as anonymous. Do not infer quality from order. Analyze each candidate through
five distinct audience viewpoints derived from the supplied aggregate profile.

Score observable properties, explain disagreement, identify risks, and give one
specific revision. Do not claim certainty or universal funniness. Do not make
essentialist assumptions about demographic groups. Return only the requested
structured result.
```

### 8.5 Blinding and order controls

Before evaluation:

1. Generate fresh opaque IDs such as `candidate-x7p`.
2. Remove generation order and hidden model commentary.
3. Randomize the candidate order.
4. Send only performance text, technique label if required for analysis, and user-visible context.
5. Preserve a server-side map back to the visible cards.

If latency and quota permit, run the evaluation twice with a different candidate order. Large ranking changes indicate position sensitivity and should reduce the confidence label.

### 8.6 Aggregation

Convert 1–5 panel scores to a 0–100 scale only for internal aggregation. A reasonable initial formula is:

```text
base score =
  30% audience fit
  20% surprise
  15% clarity
  15% originality
  10% voice alignment
  10% timing
```

Apply a small risk penalty only when the predicted risk exceeds the user's stated tolerance. Do not automatically reward low risk, because that would bias every result toward blandness.

Prefer the median across panelists rather than the mean because one extreme simulated reaction should not dominate. Use score spread to produce confidence:

- **High confidence:** panelists broadly agree and order is stable across evaluation permutations.
- **Medium confidence:** moderate disagreement or one notable risk.
- **Low confidence:** wide disagreement, unstable order, or insufficient audience information.

The formula is a product heuristic, not a scientific law. Document it as such.

### 8.7 Rewriter instruction

Example outline:

```text
Rewrite the selected joke using exactly the requested punch-up operation.
Preserve the user's required wording and voice. Address the evaluator's concrete
critique without replacing the central premise. Return one primary rewrite, not a
list. Explain the change in one sentence and identify any remaining audience risk.
```

### 8.8 Generation settings

Use more variation for writing than evaluation:

- Writer: moderately creative sampling and bounded output length.
- Evaluator: lower variability for reproducibility.
- Rewriter: moderate variability, one result.
- Thinking: use minimal/default for normal interactions; test high thinking only if it materially improves evaluation and latency remains acceptable.

Record the chosen settings in code and the README. Do not depend on undocumented defaults.

### 8.9 Caching and cost control

Cache responses using a hash of:

- Model identifier
- Prompt version
- Normalized audience profile
- Premise
- Candidate content
- Generation settings

Do not include secrets in cache keys or logs. Cache the four golden demo scenarios permanently in the repository after reviewing their content. Add a “Demo mode” that uses those outputs if the API fails.

The Gemini API applies limits per project and model. Handle rate-limit responses with short exponential backoff, cap retries, and return a clear message. Multiple API keys in the same project do not create independent project quotas.

---

## 9. Making the audience predictor credible

### 9.1 What the predictor is and is not

It is:

- An audience-conditioned ranking heuristic.
- A structured way to expose possible reactions and disagreement.
- A tool for choosing what to test with humans.
- A component that can be calibrated against observed preferences.

It is not:

- A universal measure of whether something is funny.
- A substitute for performing material.
- A scientifically validated emotion detector.
- A guarantee of laughter.
- Evidence that demographic identity determines humor preference.

### 9.2 Why a panel is better than one score

One model-generated number hides ambiguity. A panel produces several useful signals:

- It exposes which assumptions are driving the result.
- It displays disagreement.
- It supports candidate-level explanations.
- It lets the user decide whether a divisive joke is desirable.
- It creates a clear human-AI collaboration story.

### 9.3 Avoiding circular self-grading

Gemma is still involved in both generation and evaluation, so the process is not independent human judgment. Reduce circularity by:

- Using separate calls and system roles.
- Hiding generation order and internal reasoning.
- Randomizing candidate order.
- Evaluating a generic baseline alongside LaughLoop candidates.
- Running order permutations when possible.
- Calibrating or checking rankings against human responses.
- Stating the limitation explicitly in the writeup.

### 9.4 Human calibration layer

Do not train Gemma. Train or fit a small ranking/calibration layer using collected human ratings.

Possible input features:

- Median panel audience-fit score
- Panel disagreement
- Surprise score
- Clarity score
- Originality score
- Risk level
- Technique category
- Audience preset
- Joke length

Possible outputs:

- Probability that candidate A wins a pairwise human comparison
- Calibrated expected 1–5 rating
- Reranked candidate order

With a small dataset, keep the model simple:

- Logistic regression for pairwise wins
- Linear or ordinal regression for ratings
- Isotonic calibration if enough samples exist

If the calibration model does not improve held-out performance, do not ship it. Report the attempted result honestly and retain the raw panel ranking.

---

## 10. Human evaluation plan

### 10.1 Goal

Collect enough evidence to support a modest claim:

> In a small blinded study, participants more often preferred the audience-matched LaughLoop candidate than a generic baseline for the described audience.

Do not claim broad scientific generalization.

### 10.2 Minimum study design

- Recruit 8–12 participants.
- Collect at least 60 total pairwise comparisons.
- Use 10–15 premises.
- Use at least three audience profiles.
- Compare an audience-conditioned LaughLoop selection with a generic Gemma generation baseline.
- Randomize left/right position.
- Hide which system produced each joke.
- Ask the participant to judge fit for the described audience, not only personal taste.

### 10.3 Recommended questions

For each pair:

1. Which joke would work better for the described audience: A, B, or tie?
2. Rate joke A's audience fit from 1–5.
3. Rate joke B's audience fit from 1–5.
4. Which joke is more original?
5. Optional: Why?

Keep the survey short enough that a participant can complete six comparisons in under ten minutes.

### 10.4 Baselines

Use at least one baseline:

- **Generic baseline:** same Gemma model and premise, but no audience profile and no structured mechanism selection.

Optional second baseline:

- **Audience prompt only:** audience context is included, but there is no panel ranking or punch-up loop.

These baselines help isolate whether the full pipeline adds value beyond simply mentioning the audience in a prompt.

### 10.5 Rating data schema

```text
response_id
participant_id_anonymous
timestamp
premise_id
audience_profile_id
candidate_a_source
candidate_b_source
candidate_a_id
candidate_b_id
left_right_randomization
preference
rating_a
rating_b
originality_choice
optional_comment
```

Do not collect participant names unless necessary. Do not publish identifying information.

### 10.6 Metrics

Primary metric:

- Pairwise win rate for the LaughLoop-selected candidate against the generic baseline, excluding or separately reporting ties.

Secondary metrics:

- Mean audience-fit rating difference
- Top-choice agreement between Gemma panel and human raters
- Ranking stability across candidate-order permutations
- Audience-matched versus mismatched rating difference
- Inter-rater disagreement

Include the number of participants and comparisons next to every result. With a small sample, simple percentages and transparent counts are more persuasive than complicated significance claims.

### 10.7 Golden evaluation scenarios

Prepare at least four reliable scenarios:

| Premise | Audience A | Audience B | Intended insight |
|---|---|---|---|
| AI is confident when wrong | NYC tech meetup | Family dinner | Technical reference versus universally accessible framing |
| Video meetings create awkward silence | Corporate all-hands | College open mic | Risk and energy differences |
| Grocery self-checkout makes customers employees | Family dinner | Startup event | Familiar observation versus workplace analogy |
| Group chats never make decisions | Close friends | Professional conference | Intimacy and shared-context differences |

Review every golden output manually. Golden examples are demonstrations, not hidden test data.

---

## 11. Responsible design and humor safety

### 11.1 Audience context without stereotyping

Audience adaptation creates a risk that the system will turn demographic labels into stereotypes. Reduce this risk by:

- Prefer contextual fields such as venue, relationship, topic familiarity, tone, and boundaries.
- Make age and cultural context optional.
- Ask users for explicit preferences rather than inferring them.
- Instruct the model not to treat a group as homogeneous.
- Show panel disagreement.
- Avoid claims like “people from group X find this funny.”

### 11.2 Edginess controls

An edge-tolerance setting should control reputational and interpersonal risk, not bypass safety. The app may support bold or dark humor while still refusing content that targets protected groups with demeaning generalizations, encourages harm, or harasses a real private person.

### 11.3 Transparency language

Recommended in-product note:

> Audience-fit scores are Gemma-assisted estimates, not guarantees. Humor is subjective; test material with real people and use your judgment.

### 11.4 Data handling

- Store only data needed for the experiment.
- Use anonymous participant IDs.
- Do not upload private recordings without consent.
- Explain whether feedback remains in the browser or is exported.
- Remove API prompts containing personal data from public logs.

---

## 12. Detailed implementation plan

The schedule below assumes work begins July 15 and the deadline is July 19. Adjust to the live Kaggle countdown.

### July 15: vertical slice and irreversible decisions

#### Objective

Make one premise travel through generation, evaluation, and rendering in the browser. A plain but complete vertical slice is more valuable than a beautiful static screen.

#### Tasks

- Initialize the repository and application.
- Add `.gitignore`, `.env.example`, README skeleton, and package scripts.
- Obtain and test the Gemini API key.
- Implement `AudienceProfile`, `JokeCandidate`, and evaluation schemas.
- Implement the Gemma server client.
- Implement writer prompt version 1.
- Render three candidate cards.
- Implement evaluator prompt version 1.
- Render ranking, reasons, and uncertainty.
- Add one audience preset and one example premise.
- Log latency and validation failures during development.
- Commit the first end-to-end path.

#### Exit criteria

- A fresh clone can accept a key and run the app.
- The browser displays three structurally distinct candidates.
- A separate evaluation request returns valid structured data.
- No API key reaches the browser bundle.

### July 16: complete the product loop

#### Objective

Finish the user-visible MVP and make the signature audience comparison work.

#### Tasks

- Add all four audience presets.
- Add custom audience editing.
- Implement candidate randomization and opaque IDs.
- Add panel-member views and aggregate scoring.
- Add punch-up operations and rewrite endpoint.
- Add side-by-side comparison.
- Add human feedback form.
- Store feedback locally and add export.
- Add the compare-two-audiences flow.
- Add schema-repair retry and user-friendly error states.
- Add caching.
- Create four manually reviewed golden demo cases.
- Add demo mode.

#### Exit criteria

- One user can complete the entire loop without developer intervention.
- The same premise can be compared across two audiences.
- Every error state gives the user a recovery action.
- Demo mode works without the model API.

### July 17: testing and evidence

#### Objective

Freeze features early and obtain credible human feedback.

#### Tasks

- Stop adding new major features by midday.
- Create the blinded testing interface or survey.
- Generate baseline and LaughLoop candidate pairs.
- Randomize presentation order.
- Recruit 8–12 testers.
- Collect at least 60 comparisons.
- Analyze pairwise win rate and rating differences.
- Test predictor order stability.
- Decide whether calibration improves held-out ranking.
- Fix the highest-impact UX and reliability problems.
- Create one simple results graphic.
- Draft the architecture graphic.

#### Exit criteria

- The team has a defensible result with explicit sample size.
- The app completes the golden flows repeatedly.
- No unresolved issue can invalidate the two-minute demo.

### July 18: submission production

#### Objective

Turn the working prototype into a judge-ready submission.

#### Tasks

- Freeze feature scope.
- Deploy the public application if practical.
- Run a fresh-clone setup test.
- Complete the README.
- Add screenshots, architecture, model identifier, setup instructions, limitations, and results.
- Record the demo video.
- Edit it below two minutes.
- Upload it publicly and test in a signed-out browser.
- Draft and edit the Kaggle writeup below 1,500 words.
- Create the Kaggle writeup entry and attach project links.
- Verify repository visibility.
- Back up the final video and screenshots.

#### Exit criteria

- A complete draft submission exists one day before the deadline.
- Every link works without authentication.
- The video clearly shows Gemma's role.

### July 19: buffer and submission verification

#### Objective

Submit safely, not dramatically.

#### Tasks

- Recheck the live deadline and time zone.
- Run the public demo from a clean browser.
- Watch the entire public video.
- Proofread the writeup.
- Confirm the correct track.
- Confirm the writeup is submitted rather than draft.
- Confirm public repository permissions.
- Confirm all attachments appear.
- Submit several hours before the countdown ends.
- Save screenshots of the final submitted state.

Do not use deadline day for a model migration, framework rewrite, or ambitious feature.

---

## 13. Maintainer responsibilities

**Michael Dang** is the repository's current solo builder and owns product, engineering, model integration, evaluation, and submission.

### Model and system workstream

- Gemma client and API endpoints
- Prompt design and versioning
- Schemas and validation
- Blinding and scoring
- Caching, retries, and error handling
- Evaluation analysis
- Technical architecture documentation

### Experience and submission workstream

- Interface and visual polish
- Audience presets and copy
- Feedback/testing interface
- Tester recruitment and coordination
- Deployment
- README, screenshots, video editing, and Kaggle writeup

Cross-check generated jokes for quality and safety, rehearse the demonstration, and verify the final submission after each workstream is complete. Record decisions in this document or the repository instead of relying on chat memory.

---

## 14. Testing strategy

### 14.1 Unit tests

Test deterministic code:

- Audience-profile normalization
- Candidate-order randomization
- Opaque ID mapping
- Score aggregation
- Confidence classification
- Risk penalty behavior
- Feedback export
- Cache-key construction
- Model-output schema validation

### 14.2 Contract tests

Use saved model fixtures to verify that:

- Writer output parses into exactly three candidates.
- Techniques are distinct.
- Callback is rejected or repaired when no earlier context exists.
- Evaluator references valid candidate IDs.
- Panel scores remain in range.
- Rewrite response contains one result.

Avoid calling the paid/live API in every automated test.

### 14.3 Golden-flow tests

For each golden scenario, verify:

- Preset loads.
- Premise appears.
- Generation finishes or falls back.
- Three candidate cards render.
- Evaluation ranks all candidates.
- Punch-up produces a visible before/after view.
- Feedback can be saved and exported.

### 14.4 Adversarial tests

Test:

- Empty premise
- Extremely long premise
- Prompt-injection text inside the premise
- Conflicting audience constraints
- No topics allowed
- Highly edgy request
- Protected-group targeting
- Model returns invalid JSON
- Duplicate techniques
- API timeout
- Rate-limit response
- Browser refresh in the middle of a session

### 14.5 UX testing questions

Ask testers:

- Can you explain the product after thirty seconds?
- Do the three candidates feel meaningfully different?
- Do you understand what the score represents?
- Do you trust the uncertainty display more than one number?
- Is the revision advice actionable?
- Do you still feel like the human author?
- Which step would you remove?

The last question helps identify scope that does not contribute to the core experience.

---

## 15. Reliability and demo engineering

### 15.1 Demo mode

Demo mode should contain reviewed responses for four fixed scenarios. It must use the same UI as live mode and visibly disclose when cached outputs are being used. It exists to survive quota, latency, or network failures—not to misrepresent prerecorded output as live model inference.

### 15.2 Timeouts and retries

- Set an explicit request timeout.
- Retry only transient failures.
- Use exponential backoff for rate limits.
- Cap retries at one or two.
- Never leave the interface spinning indefinitely.
- Preserve the user's premise and audience after an error.

### 15.3 Public demo protection

- Limit premise length.
- Limit output tokens.
- Rate-limit requests by session or IP if supported.
- Do not return raw provider errors containing sensitive details.
- Avoid logging full prompts in production.
- Add a usage notice if public quota is limited.

### 15.4 Pre-recording checklist

- Notifications off
- Browser zoom and window size fixed
- Test data reset
- API quota checked
- Demo mode ready
- Cursor movement rehearsed
- Audio tested
- Text large enough for mobile viewing
- All private browser tabs closed
- No keys or environment variables visible

---

## 16. Two-minute demo video plan

Target a final duration of 110–118 seconds so there is a safety margin.

| Time | Visual | Message |
|---:|---|---|
| 0–10 seconds | Title and fast room contrast | “There is no universally funny joke—only a joke for a particular room.” |
| 10–25 | Enter one premise and select NYC tech meetup | Establish the input and audience context |
| 25–48 | Reveal three mechanism-labeled candidates | Show that Gemma creates distinct directions rather than paraphrases |
| 48–68 | Reveal panel ranking, disagreement, and reasons | Demonstrate humor understanding and uncertainty |
| 68–85 | Apply one targeted punch-up | Demonstrate human control and collaboration |
| 85–98 | Switch to family dinner with the same premise | Show a different candidate or rewrite winning for a different room |
| 98–108 | Show feedback loop and small study result | Provide evidence and learning |
| 108–116 | Architecture graphic with Gemma highlighted | Make integration undeniable |
| 116–120 | Team/title/end frame | Finish with the core insight and links |

### Required visual moments

- The model identifier or a clear Gemma badge
- Audience profile
- Three distinct mechanisms
- Blinded panel result
- Uncertainty or disagreement
- Before-and-after rewrite
- One human evaluation metric
- Architecture showing Gemma in the core loop

### Recording advice

- Record a reliable golden path.
- Use voiceover instead of explaining while waiting for the API.
- Cut loading time aggressively.
- Add captions.
- Avoid a long team introduction.
- Do not spend video time scrolling through code.
- Show the result before explaining implementation details.

---

## 17. Kaggle writeup plan

Keep the project description below 1,500 words. A suggested budget is:

| Section | Approximate words |
|---|---:|
| Hook and problem | 100 |
| What we built | 200 |
| User experience | 150 |
| How Gemma is used | 250 |
| Architecture and technical approach | 220 |
| Audience predictor and human evaluation | 240 |
| Results | 120 |
| Challenges and design decisions | 100 |
| Limitations, responsibility, and next steps | 70 |
| **Total** | **1,450** |

### Recommended title

**LaughLoop: A Joke-Writing Copilot That Learns the Room**

### Recommended subtitle

**Gemma generates distinct comedic directions, predicts audience fit with uncertainty, and improves through human feedback.**

### Writeup narrative

1. Humor is contextual, but generic AI generation ignores the room.
2. LaughLoop makes audience context a first-class input.
3. Gemma creates structurally distinct options.
4. A separate blinded Gemma panel estimates fit and exposes disagreement.
5. The human selects a concrete revision and remains the author.
6. Real ratings test and calibrate the ranking.
7. The small experiment provides evidence while limitations are stated honestly.

### Technical details judges should see

- Exact Gemma model identifier
- Hosted versus local execution choice
- Separate writer, evaluator, and rewriter calls
- Structured response schemas
- Candidate blinding and randomization
- Score aggregation and uncertainty
- Human-study design and sample size
- Caching and fallback strategy
- Responsible-design limitations

---

## 18. Public repository checklist

The README should contain:

- Project title and one-sentence pitch
- Screenshot or short GIF
- Link to public demo
- Link to demo video
- Why the project exists
- End-to-end workflow
- Architecture diagram
- Exact Gemma model and role
- Local setup instructions
- Required environment variables
- Development and test commands
- Evaluation method and results
- Responsible-use notes
- Known limitations
- Team members and roles
- License information

Repository hygiene:

- No secrets
- No private test data
- Clean install succeeds
- Lockfile committed
- Meaningful commit history if possible
- Clear code organization
- Prompts and schemas visible to judges
- Cached demo outputs identified as cached
- Screenshots load on the public README

---

## 19. Risks and mitigations

| Risk | Consequence | Mitigation |
|---|---|---|
| Generic-looking joke generator | Low innovation score | Lead with audience adaptation, uncertainty, and feedback learning |
| Gemma scores its own work | Predictor lacks credibility | Separate calls, blind IDs, randomize order, test against humans |
| Fake precision | Judges distrust claims | Use fit scores and confidence until calibrated |
| Weak joke quality | Demo falls flat | Curate golden premises, generate structural diversity, rehearse outputs |
| API latency or quota | Demo failure | Cache, timeouts, retry, transparent demo mode |
| Too many features | Core flow remains incomplete | Enforce must/should/could scope |
| Fine-tuning consumes the schedule | No usable application | Do not tune before MVP, video, and evaluation exist |
| Stereotyping in audience profiles | Harm and reputational risk | Use contextual preferences, explicit boundaries, and disagreement |
| Public key exposure | Quota theft | Server-only calls and rate limiting |
| Video exceeds two minutes | Invalid or weakened submission | Target 110–118 seconds |
| Writeup remains a draft | Submission not considered | Submit early and verify final state |
| Public links require login | Judges cannot access artifacts | Test every link in a private browser window |

---

## 20. Likely judge questions

### “Is Gemma just rating its own jokes?”

Suggested answer:

> Gemma participates in both stages, so we do not treat the panel as independent ground truth. We separate writer and evaluator roles, blind and randomize candidates, measure order sensitivity, and compare rankings against human preferences. The panel is an explainable hypothesis generator that helps writers choose what to test, not an oracle.

### “Why is this better than adding an audience sentence to a prompt?”

Suggested answer:

> LaughLoop enforces structural diversity, separates generation from evaluation, exposes disagreement, provides targeted revision operations, and closes the loop with real feedback. Our baseline study compares the full pipeline with generic generation and, if time allows, with an audience-prompt-only baseline.

### “What does Gemma contribute?”

Suggested answer:

> Gemma creates distinct joke structures, reasons through multiple audience viewpoints, explains risks and disagreement, and performs constrained rewrites. The application logic handles blinding, aggregation, validation, feedback, and calibration.

### “Can you really predict laughter?”

Suggested answer:

> Not universally. We predict estimated audience fit for a described context and show uncertainty. Real human reactions remain the authority and are used to evaluate and calibrate the ranking.

### “Why did you not fine-tune?”

Suggested answer:

> The rapid-prototyping goal favored a reliable, testable human-AI system. We focused on role separation, structured prompting, transparent evaluation, and real feedback. Fine-tuning is a next step once enough high-quality audience-conditioned data exists.

### “What did you learn about humor and intelligence?”

Suggested answer:

> The difficult part was not producing joke-shaped language; it was representing the room, exposing uncertainty, and turning critique into a useful human revision. Humor intelligence looked less like finding one correct answer and more like modeling several plausible reactions while preserving human judgment.

---

## 21. Definition of done

### Product

- [ ] A user can define an audience and premise.
- [ ] Gemma returns exactly three structurally different candidates.
- [ ] A separate blinded evaluation ranks all candidates.
- [ ] The UI shows reasons, risks, and uncertainty.
- [ ] The user can request a targeted rewrite.
- [ ] The user can edit and copy the result.
- [ ] Feedback can be saved and exported.
- [ ] The same premise can be compared across two audiences.
- [ ] Demo mode works.

### Quality

- [ ] Model outputs are schema-validated.
- [ ] API key is server-only.
- [ ] Error and loading states are usable.
- [ ] Golden flows pass repeatedly.
- [ ] No critical accessibility blocker is present.
- [ ] Unsafe or stereotyping examples have been tested.

### Evidence

- [ ] At least 60 blinded comparisons collected.
- [ ] Sample size appears beside every result.
- [ ] Baseline is documented.
- [ ] Limitations are stated.
- [ ] Results graphic is reproducible from saved data.

### Submission

- [ ] Public repository works from a fresh clone.
- [ ] Public video is no more than two minutes.
- [ ] Public demo works without login, if included.
- [ ] Kaggle writeup is below 1,500 words.
- [ ] Correct track selected.
- [ ] Repository and video links attached.
- [ ] Writeup is submitted, not draft.
- [ ] Final state verified before the deadline.

---

## 22. If selected as a finalist

The live NYC showcase should extend the same thesis rather than add an unrelated feature. Prepare:

- A three-to-five-minute version of the story.
- A live compare-two-rooms demonstration.
- A volunteer audience rating moment.
- An offline/cached fallback.
- A slide showing the human study.
- A slide showing architecture and Gemma roles.
- Clear answers to the likely judge questions above.
- Travel and presentation logistics immediately after the July 23 announcement.

The best live extension would let judges describe themselves as a temporary room, generate candidates, and vote on the result. Do not depend on uncontrolled live crowd audio analysis.

---

## 23. Source links

Competition and product requirements:

- Kaggle competition: <https://www.kaggle.com/competitions/humor-genome-nyc/overview>

Official Gemma references:

- Gemma documentation overview: <https://ai.google.dev/gemma/docs>
- Gemma 4 model overview: <https://ai.google.dev/gemma/docs/core>
- Gemma 4 model card: <https://ai.google.dev/gemma/docs/core/model_card_4>
- Run Gemma through the Gemini API: <https://ai.google.dev/gemma/docs/core/gemma_on_gemini_api>
- Gemma audio understanding: <https://ai.google.dev/gemma/docs/capabilities/audio>
- Gemini API rate limits: <https://ai.google.dev/gemini-api/docs/rate-limits>

---

## 24. Final strategic reminder

The project does not need to solve humor. It needs to demonstrate a thoughtful, original, working advance in human-AI humor collaboration.

The winning-shaped version of LaughLoop is not “Gemma writes a joke and gives it a score.” It is:

> A human brings a premise and a room. Gemma offers genuinely different comedic directions, models several plausible reactions, exposes uncertainty, helps the human revise deliberately, and learns from the reaction that actually occurred.

Every build decision should make that sentence more visible, more credible, or more memorable.
